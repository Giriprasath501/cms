from rest_framework import serializers
from .models import Complaint


class ComplaintSerializer(serializers.ModelSerializer):
    submitted_by_name = serializers.SerializerMethodField()
    assigned_to_name = serializers.SerializerMethodField()
    department_name = serializers.SerializerMethodField()
    organization_name = serializers.SerializerMethodField()

    class Meta:
        model = Complaint
        fields = [
            'id', 'reference_number', 'title', 'description', 'category',
            'status', 'priority', 'is_anonymous',
            'organization', 'organization_name',
            'department', 'department_name',
            'submitted_by', 'submitted_by_name',
            'assigned_to', 'assigned_to_name',
            'created_at', 'updated_at', 'resolved_at',
        ]
        read_only_fields = ['id', 'reference_number', 'created_at', 'updated_at', 'organization_name',
                            'department_name', 'submitted_by_name', 'assigned_to_name']

    def get_submitted_by_name(self, obj):
        if obj.is_anonymous:
            return "Anonymous"
        return obj.submitted_by.full_name if obj.submitted_by else None

    def get_assigned_to_name(self, obj):
        return obj.assigned_to.full_name if obj.assigned_to else "Unassigned"

    def get_department_name(self, obj):
        return obj.department.name if obj.department else None

    def get_organization_name(self, obj):
        return obj.organization.name if obj.organization else None


class ComplaintCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Complaint
        fields = ['title', 'description', 'department', 'priority', 'is_anonymous']

    def create(self, validated_data):
        user = self.context['request'].user
        validated_data['submitted_by'] = user
        validated_data['organization'] = user.organization
        complaint = super().create(validated_data)
        
        
        
        return complaint


class ComplaintStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Complaint
        fields = ['status']


class ComplaintComplainantUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Complaint
        fields = ['title', 'description', 'priority', 'is_anonymous']
