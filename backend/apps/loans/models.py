from django.db import models
from django.conf import settings
from apps.institutions.models import Institution


class Customer(models.Model):
    EMPLOYMENT_CHOICES = [
        ('salaried', 'Salaried'),
        ('self_employed', 'Self Employed'),
        ('business', 'Business'),
        ('professional', 'Professional'),
        ('other', 'Other'),
    ]

    customer_name = models.CharField(max_length=255)
    mobile = models.CharField(max_length=15)
    email = models.EmailField(blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    aadhaar_number = models.CharField(max_length=20, blank=True, null=True)
    pan_number = models.CharField(max_length=20, blank=True, null=True)
    employment_type = models.CharField(max_length=20, choices=EMPLOYMENT_CHOICES, blank=True, null=True)
    income = models.DecimalField(max_digits=12, decimal_places=2, blank=True, null=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='customers')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.customer_name} ({self.mobile})"

    class Meta:
        db_table = 'customers'
        ordering = ['-created_at']


class LoanApplication(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('in_review', 'In Review'),
        ('disbursed', 'Disbursed'),
        ('closed', 'Closed'),
    ]

    PRODUCT_CHOICES = [
        ('home_loan', 'Home Loan'),
        ('personal_loan', 'Personal Loan'),
        ('business_loan', 'Business Loan'),
        ('car_loan', 'Car Loan'),
        ('education_loan', 'Education Loan'),
        ('gold_loan', 'Gold Loan'),
        ('mortgage_loan', 'Mortgage Loan'),
        ('other', 'Other'),
    ]

    SOURCING_CHOICES = [
        ('direct', 'Direct'),
        ('dsa', 'DSA'),
        ('reference', 'Reference'),
        ('online', 'Online'),
        ('other', 'Other'),
    ]

    s_no = models.AutoField(primary_key=True)
    login_date = models.DateField(blank=True, null=True)
    los_app_id = models.CharField(max_length=100, blank=True, null=True, db_column='los/app_id')
    location = models.CharField(max_length=255, blank=True, null=True)
    contact_no = models.CharField(max_length=15, blank=True, null=True)
    product = models.CharField(max_length=50, choices=PRODUCT_CHOICES, blank=True, null=True)
    customer = models.ForeignKey(Customer, on_delete=models.SET_NULL, null=True, blank=True, related_name='loans')
    bank_nbfc = models.ForeignKey(Institution, on_delete=models.SET_NULL, null=True, blank=True, related_name='loans')
    loan_type = models.CharField(max_length=50, blank=True, null=True)
    loan_amount = models.DecimalField(max_digits=15, decimal_places=2, blank=True, null=True)
    tenure = models.IntegerField(blank=True, null=True, help_text="Tenure in months")
    interest_rate = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    valuation = models.DecimalField(max_digits=15, decimal_places=2, blank=True, null=True)
    cibil = models.IntegerField(blank=True, null=True)
    cross_sell = models.TextField(blank=True, null=True)
    insurance = models.CharField(max_length=255, blank=True, null=True)
    vehicle_no = models.CharField(max_length=50, blank=True, null=True)
    sales_manager = models.CharField(max_length=255, blank=True, null=True)
    rm = models.CharField(max_length=255, blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    remarks = models.TextField(blank=True, null=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='loans')
    sourcing = models.CharField(max_length=20, choices=SOURCING_CHOICES, blank=True, null=True, db_column='sourcing')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Loan #{self.s_no} - {self.customer}"

    class Meta:
        db_table = 'loan_applications'
        ordering = ['-created_at']


class LoanStatusHistory(models.Model):
    loan = models.ForeignKey(LoanApplication, on_delete=models.CASCADE, related_name='status_history')
    old_status = models.CharField(max_length=20, blank=True, null=True)
    new_status = models.CharField(max_length=20)
    changed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    remarks = models.TextField(blank=True, null=True)
    changed_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.loan}: {self.old_status} -> {self.new_status}"

    class Meta:
        db_table = 'loan_status_history'
        ordering = ['-changed_at']


class LoanNote(models.Model):
    loan = models.ForeignKey(LoanApplication, on_delete=models.CASCADE, related_name='notes')
    note = models.TextField()
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Note on #{self.loan.s_no}"

    class Meta:
        db_table = 'loan_notes'
        ordering = ['-created_at']
