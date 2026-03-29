from django.db.models import Q
from rest_framework.views import APIView
from rest_framework.generics import ListCreateAPIView, RetrieveUpdateAPIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from .models import Complaint
from .serializers import ComplaintSerializer, ComplaintCreateSerializer, ComplaintStatusUpdateSerializer
from accounts.models import User
from .utils import auto_assign_technician


class ComplaintListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        role = request.user.role
        qs = Complaint.objects.select_related(
            'submitted_by', 'assigned_to', 'department', 'organization'
        )
        
        # Search filter
        search_query = request.query_params.get('search', None)
        if search_query:
            qs = qs.filter(
                Q(title__icontains=search_query) |
                Q(description__icontains=search_query) |
                Q(reference_number__icontains=search_query)
            )

        if role == User.Role.COMPLAINANT:
            qs = qs.filter(submitted_by=request.user)
        elif role == User.Role.TECHNICIAN:
            qs = qs.filter(assigned_to=request.user)
        elif role == User.Role.ORG_ADMIN:
            qs = qs.filter(organization=request.user.organization)
        # superuser sees all (handled by PermissionsMixin's is_superuser)
        serializer = ComplaintSerializer(qs.order_by('-created_at'), many=True)
        return Response(serializer.data)

    def post(self, request):
        if not request.user.organization:
            return Response(
                {"error": "You must belong to an organization to submit complaints."},
                status=status.HTTP_400_BAD_REQUEST
            )
        serializer = ComplaintCreateSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            complaint = serializer.save()
            # Trigger AI auto-assignment
            auto_assign_technician(complaint)
            return Response(ComplaintSerializer(complaint).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ComplaintDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, pk, user):
        try:
            complaint = Complaint.objects.select_related(
                'submitted_by', 'assigned_to', 'department', 'organization'
            ).get(pk=pk)
            return complaint
        except Complaint.DoesNotExist:
            return None

    def get(self, request, pk):
        complaint = self.get_object(pk, request.user)
        if not complaint:
            return Response({"error": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(ComplaintSerializer(complaint).data)

    def patch(self, request, pk):
        complaint = self.get_object(pk, request.user)
        if not complaint:
            return Response({"error": "Not found."}, status=status.HTTP_404_NOT_FOUND)

        user = request.user
        if user.role == User.Role.COMPLAINANT:
            if complaint.submitted_by != user:
                return Response({"error": "You can only edit your own complaints."}, status=status.HTTP_403_FORBIDDEN)
            if complaint.status not in [Complaint.Status.SUBMITTED, Complaint.Status.IN_PROGRESS]:
                return Response({"error": "You can only edit ongoing complaints."}, status=status.HTTP_400_BAD_REQUEST)
            
            from .serializers import ComplaintComplainantUpdateSerializer
            serializer = ComplaintComplainantUpdateSerializer(complaint, data=request.data, partial=True)
        else:
            # Technicians and admins can update status
            serializer = ComplaintStatusUpdateSerializer(complaint, data=request.data, partial=True)

        if serializer.is_valid():
            serializer.save()
            return Response(ComplaintSerializer(complaint).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        complaint = self.get_object(pk, request.user)
        if not complaint:
            return Response({"error": "Not found."}, status=status.HTTP_404_NOT_FOUND)

        user = request.user
        if user.role == User.Role.COMPLAINANT:
            if complaint.submitted_by != user:
                return Response({"error": "You can only delete your own complaints."}, status=status.HTTP_403_FORBIDDEN)
            if complaint.status not in [Complaint.Status.SUBMITTED, Complaint.Status.IN_PROGRESS]:
                return Response({"error": "You can only delete ongoing complaints."}, status=status.HTTP_400_BAD_REQUEST)
        elif user.role != User.Role.ORG_ADMIN:
             return Response({"error": "Only admins or the submitter can delete complaints."}, status=status.HTTP_403_FORBIDDEN)

        complaint.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
