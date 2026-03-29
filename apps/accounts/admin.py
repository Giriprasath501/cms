from django.contrib import admin
from .models import User, TechnicianProfile


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = (
        "email",
        "full_name",
        "role",
        "organization",
        "is_active",
        "is_staff",
        "date_joined",
    )

    list_filter = ("role", "is_active", "organization")
    search_fields = ("email", "full_name", "phone")
    ordering = ("-date_joined",)


@admin.register(TechnicianProfile)
class TechnicianProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "skills", "is_available")
    list_filter = ("is_available",)
    search_fields = ("user__full_name",)