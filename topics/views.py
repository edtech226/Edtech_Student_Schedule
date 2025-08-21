from datetime import date
from calendar import monthrange
from django.http import JsonResponse
from django.shortcuts import render
from django.utils import timezone
from django.db.models import Count

from .models import Topic

def student_schedule(request):
    """
    Page with calendar (left) + topics list (right).
    JS fetches data; server enforces lock rules by date.
    """
    return render(request, "topics/student_schedule.html")

def topics_for_date(request):
    """
    GET /api/topics/?date=YYYY-MM-DD
    - Future dates => {"locked": True, "topics": []}
    - Today/past   => {"locked": False, "topics": [{"title": "..."}]}
    """
    qdate = request.GET.get("date")
    try:
        selected = date.fromisoformat(qdate) if qdate else timezone.localdate()
    except Exception:
        selected = timezone.localdate()

    today = timezone.localdate()
    if selected > today:
        return JsonResponse({"date": str(selected), "topics": [], "locked": True})

    qs = Topic.objects.filter(scheduled_date=selected).order_by("title")
    payload = [{"title": t.title} for t in qs]
    return JsonResponse({"date": str(selected), "topics": payload, "locked": False})

def calendar_for_month(request):
    """
    GET /api/calendar/?year=YYYY&month=MM
    Returns { day: count } for dates in that month that have topics.
    Used to render small dots under days on the calendar.
    """
    try:
        year = int(request.GET.get("year"))
        month = int(request.GET.get("month"))
    except (TypeError, ValueError):
        today = timezone.localdate()
        year, month = today.year, today.month

    first_day = date(year, month, 1)
    last_day = date(year, month, monthrange(year, month)[1])

    counts = (
        Topic.objects
        .filter(scheduled_date__range=(first_day, last_day))
        .values("scheduled_date")
        .annotate(n=Count("id"))
    )

    result = { d["scheduled_date"].day: d["n"] for d in counts }
    return JsonResponse({"year": year, "month": month, "days": result})
