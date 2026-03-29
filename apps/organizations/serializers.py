from rest_framework import serializers
from .models import Organization, Department
from accounts.models import User


class DepartmentSerializer(serializers.ModelSerializer):
    complaint_count = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = ['id', 'name', 'description', 'is_active', 'complaint_count']

    def get_complaint_count(self, obj):
        return obj.complaint_set.count()


class OrganizationSerializer(serializers.ModelSerializer):
    departments = DepartmentSerializer(many=True, read_only=True)
    total_users = serializers.SerializerMethodField()
    total_complaints = serializers.SerializerMethodField()

    class Meta:
        model = Organization
        fields = [
            'id', 'name', 'slug', 'email', 'phone', 'address',
            'is_active', 'created_at', 'departments', 'total_users', 'total_complaints',
        ]

    def get_total_users(self, obj):
        return obj.users.count()

    def get_total_complaints(self, obj):
        return obj.complaints.count()


class OrgStatsSerializer(serializers.Serializer):
    total_complaints = serializers.IntegerField()
    submitted = serializers.IntegerField()
    in_progress = serializers.IntegerField()
    resolved = serializers.IntegerField()
    closed = serializers.IntegerField()
    critical = serializers.IntegerField()
    departments = DepartmentSerializer(many=True)
