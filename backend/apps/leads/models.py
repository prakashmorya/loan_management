from django.conf import settings
from django.db import models


class Lead(models.Model):
    STATUS_CHOICES = [
        ('new', 'New'),
        ('contacted', 'Contacted'),
        ('qualified', 'Qualified'),
        ('converted', 'Converted'),
        ('lost', 'Lost'),
    ]

    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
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

    SOURCE_CHOICES = [
        ('call', 'Phone Call'),
        ('walk_in', 'Walk In'),
        ('referral', 'Referral'),
        ('website', 'Website'),
        ('social', 'Social Media'),
        ('other', 'Other'),
    ]

    customer_name = models.CharField(max_length=255)
    mobile = models.CharField(max_length=15)
    email = models.EmailField(blank=True, null=True)
    location = models.CharField(max_length=255, blank=True, null=True)
    product = models.CharField(max_length=50, choices=PRODUCT_CHOICES, blank=True, null=True)
    loan_amount = models.DecimalField(max_digits=15, decimal_places=2, blank=True, null=True)
    source = models.CharField(max_length=20, choices=SOURCE_CHOICES, default='call')
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='medium')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='new')
    notes = models.TextField(blank=True, null=True)
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_leads',
        limit_choices_to={'role': 'employee'},
    )
    assigned_at = models.DateTimeField(blank=True, null=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_leads',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.customer_name} ({self.mobile})"

    class Meta:
        db_table = 'leads'
        ordering = ['-created_at']
