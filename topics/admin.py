from django.contrib import admin
from .models import Topic

@admin.register(Topic)
class TopicAdmin(admin.ModelAdmin):
    list_display = ("scheduled_date", "title")
    list_filter = ("scheduled_date",)
    search_fields = ("title",)
