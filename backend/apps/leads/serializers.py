from rest_framework import serializers
from django.contrib.auth import get_user_model

from .models import Lead

User = get_user_model()


class LeadSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.name', read_only=True)
    assigned_to_name = serializers.CharField(source='assigned_to.name', read_only=True)

    class Meta:
        model = Lead
        fields = [
            'id', 'customer_name', 'mobile', 'email', 'location', 'product',
            'loan_amount', 'source', 'priority', 'status', 'notes',
            'assigned_to', 'assigned_to_name', 'assigned_at',
            'created_by', 'created_by_name', 'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'assigned_to', 'assigned_at', 'created_by',
            'created_at', 'updated_at',
        ]


class LeadCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lead
        fields = [
            'id', 'customer_name', 'mobile', 'email', 'location', 'product',
            'loan_amount', 'source', 'priority', 'status', 'notes',
        ]


class LeadUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lead
        fields = [
            'customer_name', 'mobile', 'email', 'location', 'product',
            'loan_amount', 'source', 'priority', 'status', 'notes',
        ]


class EmployeeLeadUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lead
        fields = ['status', 'notes']


class LeadAssignSerializer(serializers.Serializer):
    assigned_to = serializers.IntegerField(required=False, allow_null=True)

    def validate_assigned_to(self, value):
        if value is None:
            return None
        try:
            user = User.objects.get(pk=value)
        except User.DoesNotExist:
            raise serializers.ValidationError('Selected user does not exist.')
        if user.role != 'employee':
            raise serializers.ValidationError('Leads can only be assigned to employees.')
        if not user.is_active:
            raise serializers.ValidationError('Selected employee is inactive.')
        return value
