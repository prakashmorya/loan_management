from django.urls import path
from . import views

urlpatterns = [
    path('customers/', views.CustomerListCreateView.as_view(), name='customer-list'),
    path('customers/<int:pk>/', views.CustomerDetailView.as_view(), name='customer-detail'),
    path('', views.LoanApplicationListCreateView.as_view(), name='loan-list'),
    path('<int:pk>/', views.LoanApplicationDetailView.as_view(), name='loan-detail'),
    path('<int:pk>/status/', views.LoanStatusUpdateView.as_view(), name='loan-status-update'),
    path('<int:pk>/send-status-email/', views.SendStatusEmailView.as_view(), name='loan-send-status-email'),
    path('<int:loan_id>/notes/', views.LoanNoteListCreateView.as_view(), name='loan-notes'),
    path('dashboard/stats/', views.DashboardStatsView.as_view(), name='dashboard-stats'),
]
