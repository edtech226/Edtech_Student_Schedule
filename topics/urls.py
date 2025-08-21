from django.urls import path
from . import views

urlpatterns = [
    path("", views.student_schedule, name="student-schedule"),
    path("api/topics/", views.topics_for_date, name="topics-for-date"),
    path("api/calendar/", views.calendar_for_month, name="calendar-for-month"),  # marks days that have topics
]
