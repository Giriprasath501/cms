import uuid
from django.db import models
from django.utils import timezone


class Complaint(models.Model):

    class Status(models.TextChoices):
        SUBMITTED   = "submitted",   "Submitted"
        IN_PROGRESS = "in_progress", "In Progress"
        RESOLVED    = "resolved",    "Resolved"
        CLOSED      = "closed",      "Closed"

    class Priority(models.TextChoices):
        LOW      = "low",      "Low"
        MEDIUM   = "medium",   "Medium"
        HIGH     = "high",     "High"
        CRITICAL = "critical", "Critical"

    id               = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    reference_number = models.CharField(max_length=20, unique=True, editable=False)

    # ── Relations ──
    organization = models.ForeignKey(
        "organizations.Organization",
        on_delete=models.CASCADE, related_name="complaints"
    )
    department = models.ForeignKey(
        "organizations.Department",
        on_delete=models.SET_NULL, null=True, blank=True
    )
    submitted_by = models.ForeignKey(
        "accounts.User",
        on_delete=models.SET_NULL, null=True, blank=True,
        related_name="submitted_complaints"
    )
    assigned_to = models.ForeignKey(
        "accounts.User",
        on_delete=models.SET_NULL, null=True, blank=True,
        related_name="assigned_complaints"
    )

    # ── Content ──
    title       = models.CharField(max_length=300)
    description = models.TextField()
    category    = models.CharField(max_length=100, blank=True, help_text="AI will fill this")
    is_anonymous= models.BooleanField(default=False)

    # ── Status ──
    status   = models.CharField(max_length=20, choices=Status.choices, default=Status.SUBMITTED)
    priority = models.CharField(max_length=10, choices=Priority.choices, default=Priority.MEDIUM)

    # ── Timestamps ──
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"[{self.reference_number}] {self.title}"

    def save(self, *args, **kwargs):
        if not self.reference_number:
            year = timezone.now().year
            while True:
                # random 5 digit hex — e.g. CMP-2025-3F7A2
                suffix = uuid.uuid4().hex[:5].upper()
                ref = f"CMP-{year}-{suffix}"
                if not Complaint.objects.filter(reference_number=ref).exists():
                    self.reference_number = ref
                    break
        super().save(*args, **kwargs)