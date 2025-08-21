from django.db import models
from django.utils import timezone

class Topic(models.Model):
    """
    Minimal schema: only title and scheduled_date.
    If you already have a physical DB table named `topics`, keep db_table="topics".
    If you're mapping to an existing table and don't want Django to manage it, set managed=False.
    """
    title = models.CharField(max_length=200)
    scheduled_date = models.DateField(db_index=True)

    class Meta:
        db_table = "topics"           # maps to an existing `topics` table
        ordering = ["scheduled_date", "title"]
        # managed = False             # uncomment if the table already exists and you don't want migrations to alter it

    def __str__(self):
        return f"{self.scheduled_date} - {self.title}"

    @property
    def is_unlocked(self) -> bool:
        return self.scheduled_date <= timezone.localdate()
