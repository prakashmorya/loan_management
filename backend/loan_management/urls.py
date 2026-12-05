from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework import permissions
from drf_yasg.views import get_schema_view
from drf_yasg import openapi

from .health import health_check, models_stub

schema_view = get_schema_view(
    openapi.Info(
        title="Loan Management API",
        default_version='v1',
        description="API for Loan Department Management System",
    ),
    public=True,
    permission_classes=[permissions.AllowAny],
)

urlpatterns = [
    path('health', health_check, name='health-check'),
    path('health/', health_check),
    path('api/health/', health_check, name='api-health-check'),
    path('v1/models', models_stub, name='v1-models'),
    path('v1/models/', models_stub),
    path('admin/', admin.site.urls),
    path('api/auth/', include('apps.accounts.urls')),
    path('api/institutions/', include('apps.institutions.urls')),
    path('api/loans/', include('apps.loans.urls')),
    path('api/leads/', include('apps.leads.urls')),
    path('api/documents/', include('apps.documents.urls')),
    path('api/shared/', include('apps.shared.urls')),
    path('api/docs/', schema_view.with_ui('swagger', cache_timeout=0), name='schema-swagger-ui'),
    path('api/redoc/', schema_view.with_ui('redoc', cache_timeout=0), name='schema-redoc'),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
