from rest_framework import serializers
from .models import Customer, LoanApplication, LoanStatusHistory, LoanNote
from apps.institutions.models import Institution


class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = '__all__'
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at']


class CustomerListSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.name', read_only=True)

    class Meta:
        model = Customer
        fields = ['id', 'customer_name', 'mobile', 'email', 'employment_type', 'income', 'created_by_name', 'created_at']


class LoanStatusHistorySerializer(serializers.ModelSerializer):
    changed_by_name = serializers.CharField(source='changed_by.name', read_only=True)

    class Meta:
        model = LoanStatusHistory
        fields = ['id', 'old_status', 'new_status', 'changed_by_name', 'remarks', 'changed_at']
        read_only_fields = ['id', 'changed_at']


class LoanNoteSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.name', read_only=True)

    class Meta:
        model = LoanNote
        fields = ['id', 'note', 'created_by_name', 'created_at']
        read_only_fields = ['id', 'created_by', 'created_at']


class LoanApplicationListSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.customer_name', read_only=True)
    bank_name = serializers.CharField(source='bank_nbfc.institution_name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.name', read_only=True)
    bank_type = serializers.CharField(source='bank_nbfc.type', read_only=True)

    class Meta:
        model = LoanApplication
        fields = [
            's_no', 'login_date', 'los_app_id', 'customer_name', 'bank_name', 'bank_type',
            'loan_type', 'loan_amount', 'status', 'created_by_name', 'created_at',
            'location', 'product', 'cibil',
        ]


class DocumentSummarySerializer(serializers.Serializer):
    id = serializers.IntegerField()
    file = serializers.FileField()
    document_type = serializers.CharField()
    description = serializers.CharField()
    uploaded_at = serializers.DateTimeField()


class LoanApplicationDetailSerializer(serializers.ModelSerializer):
    customer = CustomerSerializer(read_only=True)
    bank_nbfc = serializers.CharField(source='bank_nbfc.institution_name', read_only=True)
    bank_nbfc_id = serializers.IntegerField(source='bank_nbfc.id', read_only=True)
    created_by_name = serializers.CharField(source='created_by.name', read_only=True)
    status_history = LoanStatusHistorySerializer(many=True, read_only=True)
    notes = LoanNoteSerializer(many=True, read_only=True)
    documents = DocumentSummarySerializer(many=True, read_only=True)
    customer_id = serializers.IntegerField(write_only=True, required=False)
    bank_nbfc_id = serializers.IntegerField(write_only=True, required=False)

    class Meta:
        model = LoanApplication
        fields = '__all__'
        read_only_fields = ['s_no', 'created_by', 'created_at', 'updated_at']

    def create(self, validated_data):
        validated_data.pop('customer_id', None)
        validated_data.pop('bank_nbfc_id', None)
        customer_id = self.initial_data.get('customer_id')
        bank_nbfc_id = self.initial_data.get('bank_nbfc_id')
        if customer_id:
            validated_data['customer'] = Customer.objects.get(id=customer_id)
        if bank_nbfc_id:
            validated_data['bank_nbfc'] = Institution.objects.get(id=bank_nbfc_id)
        validated_data['created_by'] = self.context['request'].user
        return super().create(validated_data)

    def update(self, instance, validated_data):
        validated_data.pop('customer_id', None)
        validated_data.pop('bank_nbfc_id', None)
        customer_id = self.initial_data.get('customer_id')
        bank_nbfc_id = self.initial_data.get('bank_nbfc_id')
        if customer_id:
            validated_data['customer'] = Customer.objects.get(id=customer_id)
        if bank_nbfc_id:
            validated_data['bank_nbfc'] = Institution.objects.get(id=bank_nbfc_id)

        old_status = instance.status
        new_status = validated_data.get('status', old_status)
        if new_status and new_status != old_status:
            LoanStatusHistory.objects.create(
                loan=instance,
                old_status=old_status,
                new_status=new_status,
                changed_by=self.context['request'].user,
                remarks=validated_data.get('remarks', ''),
            )

        return super().update(instance, validated_data)


class LoanStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = LoanApplication
        fields = ['status', 'remarks']

    def update(self, instance, validated_data):
        old_status = instance.status
        new_status = validated_data.get('status')
        instance.status = new_status
        instance.remarks = validated_data.get('remarks', instance.remarks)
        instance.save()

        LoanStatusHistory.objects.create(
            loan=instance,
            old_status=old_status,
            new_status=new_status,
            changed_by=self.context['request'].user,
            remarks=validated_data.get('remarks', ''),
        )
        return instance


class LoanNoteCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = LoanNote
        fields = ['note']
