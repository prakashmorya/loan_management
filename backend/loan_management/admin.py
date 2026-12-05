from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth import get_user_model
from apps.institutions.models import Institution
from apps.loans.models import LoanApplication, Customer, LoanStatusHistory, LoanNote
from apps.documents.models import Document
from apps.shared.models import ActivityLog

User = get_user_model()


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ['name', 'email', 'phone', 'role', 'is_active', 'created_at']
    list_filter = ['role', 'is_active']
    search_fields = ['name', 'email', 'phone']
    ordering = ['-created_at']
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Personal Info', {'fields': ('name', 'phone', 'role')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser')}),
        ('Important dates', {'fields': ('last_login', 'created_at')}),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'name', 'phone', 'role', 'password1', 'password2'),
        }),
    )
    readonly_fields = ['created_at', 'last_login']


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ['customer_name', 'mobile', 'email', 'employment_type', 'created_by', 'created_at']
    list_filter = ['employment_type']
    search_fields = ['customer_name', 'mobile', 'email', 'pan_number', 'aadhaar_number']


@admin.register(Institution)
class InstitutionAdmin(admin.ModelAdmin):
    list_display = ['institution_name', 'type', 'contact_person', 'is_active']
    list_filter = ['type', 'is_active']
    search_fields = ['institution_name', 'contact_person']


@admin.register(LoanApplication)
class LoanApplicationAdmin(admin.ModelAdmin):
    list_display = ['s_no', 'customer', 'bank_nbfc', 'loan_amount', 'status', 'created_by', 'created_at']
    list_filter = ['status', 'loan_type', 'product']
    search_fields = ['customer__customer_name', 'los_app_id', 'location']
    date_hierarchy = 'created_at'


@admin.register(LoanStatusHistory)
class LoanStatusHistoryAdmin(admin.ModelAdmin):
    list_display = ['loan', 'old_status', 'new_status', 'changed_by', 'changed_at']
    list_filter = ['new_status']


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ['loan_application', 'document_type', 'uploaded_by', 'uploaded_at']
    list_filter = ['document_type']


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ['user', 'action', 'model_name', 'created_at']
    list_filter = ['action', 'model_name']
    readonly_fields = ['user', 'action', 'model_name', 'object_id', 'description', 'ip_address', 'created_at']


admin.site.site_header = 'Loan Management System Admin'
admin.site.site_title = 'Loan Management Admin'
admin.site.index_title = 'Dashboard'
