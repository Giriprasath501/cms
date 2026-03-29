from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.utils.text import slugify
from .models import Organization, Department
from .serializers import OrganizationSerializer, DepartmentSerializer
from complaints.models import Complaint
import uuid


class OrganizationListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        orgs = Organization.objects.filter(is_active=True)
        serializer = OrganizationSerializer(orgs, many=True)
        return Response(serializer.data)


class OrganizationDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        if user.role == 'super_admin':
            orgs = Organization.objects.prefetch_related('departments').all()
            serializer = OrganizationSerializer(orgs, many=True)
            return Response(serializer.data)
        if not user.organization:
            return Response({"error": "No organization assigned."}, status=status.HTTP_404_NOT_FOUND)
        serializer = OrganizationSerializer(user.organization)
        return Response(serializer.data)


class DepartmentListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        if not user.organization:
            return Response([])
        depts = Department.objects.filter(organization=user.organization, is_active=True)
        serializer = DepartmentSerializer(depts, many=True)
        return Response(serializer.data)

    def post(self, request):
        if request.user.role != 'admin':
            return Response({"error": "Only admins can create departments."}, status=status.HTTP_403_FORBIDDEN)
        
        serializer = DepartmentSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(organization=request.user.organization)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class OrgStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        if not user.organization:
            return Response({"error": "No organization assigned."}, status=status.HTTP_404_NOT_FOUND)
        org = user.organization
        qs = Complaint.objects.filter(organization=org)
        stats = {
            "total_complaints": qs.count(),
            "submitted":   qs.filter(status='submitted').count(),
            "in_progress": qs.filter(status='in_progress').count(),
            "resolved":    qs.filter(status='resolved').count(),
            "closed":      qs.filter(status='closed').count(),
            "critical":    qs.filter(priority='critical').count(),
            "departments": DepartmentSerializer(
                Department.objects.filter(organization=org), many=True
            ).data,
        }
        return Response(stats)

class OrganizationCreateView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):

        name = request.data.get("name")

        if Organization.objects.filter(name=name).exists():
            return Response(
                {"error": "Organization already exists"},
                status=status.HTTP_400_BAD_REQUEST
            )

        slug = f"{slugify(name)}-{str(uuid.uuid4())[:6]}"

        org = Organization.objects.create(
            name=name,
            slug=slug,
            email=request.data.get("email"),
            phone=request.data.get("phone"),
            address=request.data.get("address"),
        )

        serializer = OrganizationSerializer(org)

        return Response(serializer.data, status=status.HTTP_201_CREATED)
