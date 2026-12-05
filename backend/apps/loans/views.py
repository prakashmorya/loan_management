from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.conf import settings
from rest_framework import generics, views, status, filters
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Count, Sum, Q
from django.utils import timezone
from dateutil.relativedelta import relativedelta

from .models import Customer, LoanApplication, LoanNote
from .serializers import (
    CustomerSerializer, CustomerListSerializer,
    LoanApplicationListSerializer, LoanApplicationDetailSerializer,
    LoanStatusUpdateSerializer, LoanNoteSerializer, LoanNoteCreateSerializer,
)
from apps.accounts.permissions import IsAdmin, IsOwnerOrAdmin
from apps.institutions.models import Institution

CustomUser = get_user_model()


class CustomerListCreateView(generics.ListCreateAPIView):
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['customer_name', 'mobile', 'email', 'pan_number', 'aadhaar_number']
    ordering_fields = ['customer_name', 'created_at']

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return CustomerSerializer
        return CustomerListSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role in ['admin', 'super_admin']:
            return Customer.objects.all()
        return Customer.objects.filter(created_by=user)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class CustomerDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrAdmin]


class LoanApplicationListCreateView(generics.ListCreateAPIView):
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'loan_type', 'product', 'bank_nbfc', 'created_by']
    search_fields = [
        'customer__customer_name', 'los_app_id', 'location',
        'contact_no', 'vehicle_no', 'remarks',
    ]
    ordering_fields = ['created_at', 'loan_amount', 'status', 's_no', 'login_date']

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return LoanApplicationDetailSerializer
        return LoanApplicationListSerializer

    def get_queryset(self):
        user = self.request.user
        queryset = LoanApplication.objects.select_related(
            'customer', 'bank_nbfc', 'created_by'
        )
        if user.role in ['admin', 'super_admin']:
            return queryset
        return queryset.filter(created_by=user)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class LoanApplicationDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated, IsOwnerOrAdmin]
    serializer_class = LoanApplicationDetailSerializer

    def get_queryset(self):
        user = self.request.user
        queryset = LoanApplication.objects.select_related(
            'customer', 'bank_nbfc', 'created_by'
        ).prefetch_related('status_history', 'notes__created_by', 'documents')
        if user.role in ['admin', 'super_admin']:
            return queryset
        return queryset.filter(created_by=user)


class LoanStatusUpdateView(generics.UpdateAPIView):
    serializer_class = LoanStatusUpdateSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        user = self.request.user
        if user.role in ['admin', 'super_admin']:
            return LoanApplication.objects.all()
        return LoanApplication.objects.filter(created_by=user)


class LoanNoteListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return LoanNoteCreateSerializer
        return LoanNoteSerializer

    def get_queryset(self):
        loan_id = self.kwargs.get('loan_id')
        user = self.request.user
        if user.role in ['admin', 'super_admin']:
            return LoanNote.objects.filter(loan_id=loan_id)
        return LoanNote.objects.filter(loan_id=loan_id, loan__created_by=user)

    def perform_create(self, serializer):
        loan_id = self.kwargs.get('loan_id')
        loan = LoanApplication.objects.get(s_no=loan_id)
        serializer.save(loan=loan, created_by=self.request.user)


class SendStatusEmailView(views.APIView):
    permission_classes = [IsAuthenticated, IsOwnerOrAdmin]

    def post(self, request, pk):
        try:
            loan = LoanApplication.objects.select_related('customer', 'bank_nbfc').get(pk=pk)
        except LoanApplication.DoesNotExist:
            return Response({'error': 'Loan not found'}, status=status.HTTP_404_NOT_FOUND)

        from_email = request.data.get('from_email', settings.DEFAULT_FROM_EMAIL)
        to_email = request.data.get('to_email', loan.customer.email if loan.customer else None)

        if not to_email:
            return Response({'error': 'Recipient email is required'}, status=status.HTTP_400_BAD_REQUEST)

        subject = f'Loan #{loan.s_no} - Status Update'
        message = (
            f"Dear {loan.customer.customer_name if loan.customer else 'Customer'},\n\n"
            f"Your loan application #{loan.s_no} status has been updated.\n\n"
            f"Current Status: {loan.get_status_display()}\n"
            f"Remarks: {loan.remarks or 'N/A'}\n\n"
            f"Loan Details:\n"
            f"- Product: {loan.get_product_display() if loan.product else 'N/A'}\n"
            f"- Loan Amount: ₹{loan.loan_amount}\n"
            f"- Bank/NBFC: {loan.bank_nbfc or 'N/A'}\n\n"
            f"Thank you."
        )

        try:
            send_mail(subject, message, from_email, [to_email])
            return Response({'message': 'Email sent successfully'})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class DashboardStatsView(views.APIView):
    def get(self, request):
        user = request.user
        if user.role in ['admin', 'super_admin']:
            loans = LoanApplication.objects.all()
            total_users = CustomUser.objects.count()
        else:
            loans = LoanApplication.objects.filter(created_by=user)
            total_users = None

        total_loans = loans.count()
        approved = loans.filter(status='approved').count()
        rejected = loans.filter(status='rejected').count()
        pending = loans.filter(status='pending').count()
        in_review = loans.filter(status='in_review').count()
        disbursed = loans.filter(status='disbursed').count()
        closed = loans.filter(status='closed').count()

        total_amount = loans.aggregate(Sum('loan_amount'))['loan_amount__sum'] or 0

        recent_loans = loans.order_by('-created_at')[:5]
        recent_data = LoanApplicationListSerializer(recent_loans, many=True).data

        monthly_stats = []
        current_month = timezone.localdate().replace(day=1)
        for i in range(6):
            month_start = current_month - relativedelta(months=i)
            month_end = month_start + relativedelta(months=1)
            # Use the loan's login date for reporting; fall back to creation date
            # when the login date is not filled in.
            month_loans = loans.filter(
                Q(login_date__gte=month_start, login_date__lt=month_end)
                | Q(
                    login_date__isnull=True,
                    created_at__date__gte=month_start,
                    created_at__date__lt=month_end,
                )
            )
            monthly_stats.append({
                'month': month_start.strftime('%B %Y'),
                'count': month_loans.count(),
                'amount': float(month_loans.aggregate(Sum('loan_amount'))['loan_amount__sum'] or 0),
            })

        data = {
            'total_loans': total_loans,
            'approved': approved,
            'rejected': rejected,
            'pending': pending,
            'in_review': in_review,
            'disbursed': disbursed,
            'closed': closed,
            'total_amount': float(total_amount),
            'recent_loans': recent_data,
            'monthly_stats': monthly_stats,
            'status_breakdown': {
                'pending': pending,
                'in_review': in_review,
                'approved': approved,
                'rejected': rejected,
                'disbursed': disbursed,
                'closed': closed,
            },
        }

        if total_users is not None:
            data['total_users'] = total_users

        return Response(data)
