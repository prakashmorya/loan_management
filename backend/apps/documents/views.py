from rest_framework import generics, parsers
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend

from .models import Document
from .serializers import DocumentSerializer, DocumentUploadSerializer
from apps.accounts.permissions import IsOwnerOrAdmin
from apps.loans.models import LoanApplication


class DocumentListCreateView(generics.ListCreateAPIView):
    parser_classes = [parsers.MultiPartParser, parsers.FormParser, parsers.JSONParser]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['document_type', 'loan_application']

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return DocumentUploadSerializer
        return DocumentSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role in ['admin', 'super_admin']:
            return Document.objects.all()
        return Document.objects.filter(loan_application__created_by=user)

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)


class DocumentDetailView(generics.RetrieveDestroyAPIView):
    queryset = Document.objects.all()
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrAdmin]
