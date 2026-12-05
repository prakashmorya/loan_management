from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status, views, filters
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend

from .models import Lead
from .serializers import (
    LeadSerializer, LeadCreateSerializer, LeadUpdateSerializer,
    EmployeeLeadUpdateSerializer, LeadAssignSerializer,
)
from apps.accounts.permissions import IsAdmin, IsAdminOrTelecaller


def leads_for_user(user):
    queryset = Lead.objects.select_related('created_by', 'assigned_to')
    if user.role in ['admin', 'super_admin']:
        return queryset
    if user.role == 'telecaller':
        return queryset.filter(created_by=user)
    return queryset.filter(assigned_to=user)


class LeadListCreateView(generics.ListCreateAPIView):
    pagination_class = None
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'priority', 'product', 'assigned_to', 'created_by']
    search_fields = ['customer_name', 'mobile', 'email', 'location', 'notes']
    ordering_fields = ['created_at', 'updated_at', 'status', 'priority', 'customer_name']

    def get_queryset(self):
        return leads_for_user(self.request.user)

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return LeadCreateSerializer
        return LeadSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAuthenticated(), IsAdminOrTelecaller()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class LeadDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return leads_for_user(self.request.user)

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            if self.request.user.role == 'employee':
                return EmployeeLeadUpdateSerializer
            return LeadUpdateSerializer
        return LeadSerializer

    def destroy(self, request, *args, **kwargs):
        lead = self.get_object()
        if request.user.role == 'employee':
            return Response(
                {'error': 'Employees cannot delete leads.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        if request.user.role == 'telecaller' and lead.created_by_id != request.user.id:
            return Response(
                {'error': 'You can only delete your own leads.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().destroy(request, *args, **kwargs)


class LeadAssignView(views.APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def post(self, request, pk):
        lead = get_object_or_404(Lead, pk=pk)
        serializer = LeadAssignSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        assigned_to_id = serializer.validated_data.get('assigned_to')
        if assigned_to_id:
            from django.contrib.auth import get_user_model
            User = get_user_model()
            lead.assigned_to = User.objects.get(pk=assigned_to_id)
            lead.assigned_at = timezone.now()
        else:
            lead.assigned_to = None
            lead.assigned_at = None

        lead.save(update_fields=['assigned_to', 'assigned_at', 'updated_at'])
        return Response(LeadSerializer(lead).data)

    def patch(self, request, pk):
        return self.post(request, pk)


class LeadStatsView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        leads = leads_for_user(request.user)
        data = {
            'total': leads.count(),
            'unassigned': leads.filter(assigned_to__isnull=True).count(),
            'assigned': leads.filter(assigned_to__isnull=False).count(),
            'new': leads.filter(status='new').count(),
            'contacted': leads.filter(status='contacted').count(),
            'qualified': leads.filter(status='qualified').count(),
            'converted': leads.filter(status='converted').count(),
            'lost': leads.filter(status='lost').count(),
        }
        return Response(data)
