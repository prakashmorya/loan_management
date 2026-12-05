from django.db import models


class Institution(models.Model):
    TYPE_CHOICES = [
        ('bank', 'Bank'),
        ('nbfc', 'NBFC'),
    ]

    institution_name = models.CharField(max_length=255)
    type = models.CharField(max_length=10, choices=TYPE_CHOICES)
    contact_person = models.CharField(max_length=255, blank=True, null=True)
    contact_email = models.EmailField(blank=True, null=True)
    contact_phone = models.CharField(max_length=15, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.institution_name} ({self.get_type_display()})"

    class Meta:
        db_table = 'institutions'
        ordering = ['institution_name']
