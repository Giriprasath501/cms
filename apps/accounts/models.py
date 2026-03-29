import uuid
from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.utils import timezone


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("Email is required")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):

    class Role(models.TextChoices):
        ORG_ADMIN   = "admin",       "Org Admin"
        TECHNICIAN  = "technician",  "Technician"
        COMPLAINANT = "complainant", "Complainant"

    id           = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email        = models.EmailField(unique=True)
    full_name    = models.CharField(max_length=200)
    phone        = models.CharField(max_length=20, blank=True)
    role         = models.CharField(max_length=20, choices=Role.choices, default=Role.COMPLAINANT)
    organization = models.ForeignKey(
        "organizations.Organization",
        on_delete=models.SET_NULL, null=True, blank=True, related_name="users"
    )
    is_active    = models.BooleanField(default=True)
    is_staff     = models.BooleanField(default=False)
    date_joined  = models.DateTimeField(default=timezone.now)

    USERNAME_FIELD  = "email"
    REQUIRED_FIELDS = ["full_name"]
    objects = UserManager()

    def __str__(self):
        return f"{self.full_name} ({self.role})"


class TechnicianProfile(models.Model):
    """Extra info only for technicians — their skills and availability."""

    user         = models.OneToOneField(User, on_delete=models.CASCADE, related_name="technician_profile")
    skills       = models.JSONField(default=list, help_text='e.g. ["electrical", "plumbing", "IT"]')
    is_available = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.user.full_name} — {self.skills}"