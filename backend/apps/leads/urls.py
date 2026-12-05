from django.urls import path
from . import views

urlpatterns = [
    path('', views.LeadListCreateView.as_view(), name='lead-list'),
    path('stats/', views.LeadStatsView.as_view(), name='lead-stats'),
    path('<int:pk>/', views.LeadDetailView.as_view(), name='lead-detail'),
    path('<int:pk>/assign/', views.LeadAssignView.as_view(), name='lead-assign'),
]
