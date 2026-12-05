from django.db import connection
from django.http import JsonResponse


def health_check(request):
    """Lightweight health check for uptime monitors and hosting platforms."""
    try:
        with connection.cursor() as cursor:
            cursor.execute('SELECT 1')
            cursor.fetchone()
    except Exception:
        return JsonResponse(
            {'status': 'error', 'database': 'unavailable'},
            status=503,
        )

    return JsonResponse({'status': 'ok', 'database': 'ok'})


def models_stub(request):
    """Compatibility endpoint for clients that probe an OpenAI-style /v1/models.

    Nothing in this project depends on it; returning an empty list keeps
    third-party probes from generating 404 noise in the server logs.
    """
    return JsonResponse({'object': 'list', 'data': []})
