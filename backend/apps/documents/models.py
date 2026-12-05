from django.db import models
from django.conf import settings


class Document(models.Model):
    DOCUMENT_TYPES = [
        ('aadhaar', 'Aadhaar Card'),
        ('pan', 'PAN Card'),
        ('bank_statement', 'Bank Statement'),
        ('salary_slip', 'Salary Slip'),
        ('income_proof', 'Income Proof'),
        ('property_doc', 'Property Document'),
        ('photo', 'Photograph'),
        ('application_form', 'Application Form'),
        ('other', 'Other'),
    ]

    loan_application = models.ForeignKey(
        'loans.LoanApplication', on_delete=models.CASCADE,
        related_name='documents'
    )
    file = models.FileField(upload_to='documents/%Y/%m/%d/')
    document_type = models.CharField(max_length=50, choices=DOCUMENT_TYPES)
    description = models.CharField(max_length=255, blank=True, null=True)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, related_name='uploaded_documents'
    )
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.get_document_type_display()} - {self.loan_application}"

    class Meta:
        db_table = 'documents'
        ordering = ['-uploaded_at']
