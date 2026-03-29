from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from .serializers import LoginSerializer, UserSerializer, RegisterSerializer, UserUpdateSerializer
from rest_framework_simplejwt.tokens import RefreshToken # Add this import
from organizations.models import Organization
from .models import User

class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if serializer.is_valid():
            return Response(serializer.validated_data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_401_UNAUTHORIZED)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)


class UserListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != User.Role.ORG_ADMIN:
            return Response({"error": "Only admins can list users."}, status=status.HTTP_403_FORBIDDEN)
        
        users = User.objects.filter(organization=request.user.organization)
        serializer = UserSerializer(users, many=True)
        return Response(serializer.data)


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        
        if request.user.is_authenticated:
            # Authenticated loop: Only admins can create users for their own org
            if request.user.role != 'admin':
                return Response({"error": "Only admins can register new users."}, status=status.HTTP_403_FORBIDDEN)

            if serializer.is_valid():
                # Force the organization to be the same as the admin's
                user = serializer.save(organization=request.user.organization)
                return Response({
                    "message": "User created successfully",
                    "user": UserSerializer(user).data,
                }, status=status.HTTP_201_CREATED)
        else:
            # Unauthenticated loop: Only allowed for initial admin setup
            role = request.data.get('role')
            org_id = request.data.get('organization')

            if role != 'admin':
                return Response({"error": "Unauthorized registration attempt."}, status=status.HTTP_401_UNAUTHORIZED)
            
            # Security check: Does this org already have an admin?
            if org_id and User.objects.filter(organization_id=org_id, role='admin').exists():
                return Response({"error": "Organization already has an administrator."}, status=status.HTTP_403_FORBIDDEN)

            if serializer.is_valid():
                user = serializer.save()
                # For the initial setup, we return tokens so createorg.tsx can log them in
                refresh = RefreshToken.for_user(user)
                return Response({
                    "access": str(refresh.access_token),
                    "refresh": str(refresh),
                    "user": UserSerializer(user).data,
                }, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
class UserDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, pk, organization):
        try:
            return User.objects.get(pk=pk, organization=organization)
        except User.DoesNotExist:
            return None

    def patch(self, request, pk):
        if request.user.role != 'admin':
            return Response({"error": "Only admins can edit users."}, status=status.HTTP_403_FORBIDDEN)
        
        user = self.get_object(pk, request.user.organization)
        if not user:
            return Response({"error": "User not found or not in your organization."}, status=status.HTTP_404_NOT_FOUND)
        
        serializer = UserUpdateSerializer(user, data=request.data, partial=True)
        if serializer.is_valid():
            # Special handling for technician skills if provided
            role = request.data.get('role')
            if role == 'technician' or (user.role == 'technician' and not role):
                skills = request.data.get('skills')
                if skills is not None:
                    from .models import TechnicianProfile
                    profile, _ = TechnicianProfile.objects.get_or_create(user=user)
                    profile.skills = skills
                    profile.save()

            serializer.save()
            return Response(UserSerializer(user).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        if request.user.role != 'admin':
            return Response({"error": "Only admins can delete users."}, status=status.HTTP_403_FORBIDDEN)
        
        user = self.get_object(pk, request.user.organization)
        if not user:
            return Response({"error": "User not found or not in your organization."}, status=status.HTTP_404_NOT_FOUND)
        
        if user == request.user:
            return Response({"error": "You cannot delete yourself."}, status=status.HTTP_400_BAD_REQUEST)
        
        user.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
