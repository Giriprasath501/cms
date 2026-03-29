"""
Management command: python manage.py seed_hospital

Creates:
  - City General Hospital (org)
  - 7 departments
  - 6 users (one per role)
  - 15 dummy complaints
"""
from django.core.management.base import BaseCommand
from django.utils import timezone
from organizations.models import Organization, Department
from accounts.models import User, TechnicianProfile
from complaints.models import Complaint


PASSWORD = "Pass@1234"


class Command(BaseCommand):
    help = "Seed dummy hospital data for walkthrough"

    def handle(self, *args, **options):
        self.stdout.write(self.style.MIGRATE_HEADING("🏥  Seeding City General Hospital…"))

        # ── 1. Organization ─────────────────────────────────
        org, created = Organization.objects.get_or_create(
            slug="city-general-hospital",
            defaults=dict(
                name="City General Hospital",
                email="info@citygeneral.com",
                phone="+91-9800000001",
                address="123 Medical Avenue, Health City, HC 560001",
                is_active=True,
            ),
        )
        if created:
            self.stdout.write(f"  ✔ Created org: {org.name}")
        else:
            self.stdout.write(f"  ℹ Org already exists: {org.name}")

        # ── 2. Departments ───────────────────────────────────
        dept_data = [
            ("ICU",          "Intensive Care Unit for critical patients"),
            ("Emergency",    "24/7 emergency and trauma services"),
            ("Cardiology",   "Heart and cardiovascular care"),
            ("Orthopedics",  "Bone, joint, and musculoskeletal department"),
            ("Pharmacy",     "Medicine dispensation and drug management"),
            ("IT Support",   "Hospital information systems and technology"),
            ("HR",           "Human resources and staff management"),
        ]
        depts = {}
        for name, desc in dept_data:
            d, _ = Department.objects.get_or_create(
                organization=org, name=name,
                defaults=dict(description=desc, is_active=True)
            )
            depts[name] = d
        self.stdout.write(f"  ✔ {len(depts)} departments ready")

        # ── 3. Users ─────────────────────────────────────────
        def make_user(email, full_name, role, org=None, dept=None, is_superuser=False):
            u, created = User.objects.get_or_create(
                email=email,
                defaults=dict(
                    full_name=full_name, role=role,
                    organization=org, department=dept,
                    is_active=True,
                    is_staff=is_superuser,
                    is_superuser=is_superuser,
                ),
            )
            if created:
                u.set_password(PASSWORD)
                u.save()
            return u

        superadmin = make_user("superadmin@system.com",   "System Super Admin",   User.Role.ORG_ADMIN,  is_superuser=True)
        orgadmin   = make_user("admin@citygeneral.com",   "Dr. Priya Sharma",     User.Role.ORG_ADMIN,  org=org)
        tech       = make_user("tech@citygeneral.com",    "Arjun Mehta",          User.Role.TECHNICIAN, org=org, dept=depts["IT Support"])
        complainant1 = make_user("patient@citygeneral.com", "Raju Kumar",         User.Role.COMPLAINANT, org=org, dept=depts["Cardiology"])
        complainant2 = make_user("dr.jones@citygeneral.com", "Dr. Mark Jones",    User.Role.COMPLAINANT, org=org, dept=depts["Orthopedics"])

        # Technician profile
        TechnicianProfile.objects.get_or_create(
            user=tech,
            defaults=dict(skills=["networking", "hardware", "software"], is_available=True)
        )
        self.stdout.write(f"  ✔ 5 users ready (password: {PASSWORD})")

        # ── 4. Complaints ────────────────────────────────────
        complaints_data = [
            # (title, description, dept_key, status, priority, submitted_by, assigned_to, is_anonymous)
            ("ICU ventilator alarm malfunction",
             "Ventilator in Bed 4 has been beeping irregularly for the last 2 hours. Technician required.",
             "ICU", Complaint.Status.IN_PROGRESS, Complaint.Priority.CRITICAL, orgadmin, tech, False),

            ("Wi-Fi not working in Emergency ward",
             "The emergency ward's Wi-Fi has been down since morning. Staff cannot access patient records.",
             "Emergency", Complaint.Status.SUBMITTED, Complaint.Priority.HIGH, orgadmin, None, False),

            ("Air conditioning broken in Cardiology OPD",
             "AC unit in Cardiology OPD is not working. Patients are uncomfortable in the waiting area.",
             "Cardiology", Complaint.Status.RESOLVED, Complaint.Priority.MEDIUM, complainant1, tech, False),

            ("Pharmacy software crash",
             "The pharmacy management software crashes every time we try to print bills.",
             "Pharmacy", Complaint.Status.IN_PROGRESS, Complaint.Priority.HIGH, orgadmin, tech, False),

            ("Wheelchair shortage on Floor 3",
             "There are only 2 wheelchairs available for the entire third floor. More needed urgently.",
             "Orthopedics", Complaint.Status.SUBMITTED, Complaint.Priority.MEDIUM, complainant2, None, False),

            ("Elevator out of service - Wing B",
             "Elevator in Wing B has been non-functional since yesterday. Patients on wheelchair are affected.",
             "HR", Complaint.Status.SUBMITTED, Complaint.Priority.CRITICAL, orgadmin, None, False),

            ("Patient privacy concern in ICU",
             "Family members of other patients are frequently entering the ICU area without proper clearance.",
             "ICU", Complaint.Status.CLOSED, Complaint.Priority.HIGH, None, None, True),

            ("HR payroll system error",
             "Several nursing staff have reported missing pay for overtime hours this month.",
             "HR", Complaint.Status.IN_PROGRESS, Complaint.Priority.HIGH, orgadmin, None, False),

            ("Lab printer not working",
             "The printer connected to the laboratory system has been offline for 3 days.",
             "IT Support", Complaint.Status.RESOLVED, Complaint.Priority.MEDIUM, orgadmin, tech, False),

            ("Broken IV stand in Room 205",
             "One of the IV stands in Room 205 is broken and could tip over. Replacement needed.",
             "Cardiology", Complaint.Status.SUBMITTED, Complaint.Priority.LOW, complainant1, None, False),

            ("CCTV camera outage - Parking",
             "Two CCTV cameras in the hospital parking area are not functioning.",
             "IT Support", Complaint.Status.IN_PROGRESS, Complaint.Priority.MEDIUM, orgadmin, tech, False),

            ("Food quality complaint",
             "The food served in the patient canteen has been of poor quality for the past week.",
             "HR", Complaint.Status.SUBMITTED, Complaint.Priority.LOW, complainant2, None, True),

            ("Blood pressure monitor out of calibration",
             "The BP monitor in Emergency bay 2 is giving inconsistent readings.",
             "Emergency", Complaint.Status.RESOLVED, Complaint.Priority.HIGH, orgadmin, tech, False),

            ("Door lock malfunction - ICU Entry",
             "The keycard reader on the ICU entry door rejects valid cards intermittently.",
             "ICU", Complaint.Status.SUBMITTED, Complaint.Priority.CRITICAL, orgadmin, None, False),

            ("Staff restroom needs urgent repair",
             "The plumbing in the staff restroom on Floor 2 is leaking. Needs immediate attention.",
             "HR", Complaint.Status.CLOSED, Complaint.Priority.MEDIUM, orgadmin, None, False),
        ]

        created_count = 0
        for (title, desc, dept_key, cstatus, priority, sub_by, assigned, anon) in complaints_data:
            if Complaint.objects.filter(title=title, organization=org).exists():
                continue
            c = Complaint(
                organization=org,
                department=depts[dept_key],
                submitted_by=sub_by,
                assigned_to=assigned,
                title=title,
                description=desc,
                status=cstatus,
                priority=priority,
                is_anonymous=anon,
            )
            c.save()
            created_count += 1

        self.stdout.write(f"  ✔ {created_count} complaints created")
        self.stdout.write(self.style.SUCCESS("\n✅  Hospital seed data complete!\n"))
        self.stdout.write("  Login credentials (password for all: Pass@1234)")
        self.stdout.write("  ┌─────────────────────────────────────────────────────────────┐")
        self.stdout.write("  │ Role         │ Email                        │ Password       │")
        self.stdout.write("  ├─────────────────────────────────────────────────────────────┤")
        self.stdout.write("  │ super_admin  │ superadmin@system.com        │ Pass@1234      │")
        self.stdout.write("  │ org_admin    │ admin@citygeneral.com        │ Pass@1234      │")
        self.stdout.write("  │ technician   │ tech@citygeneral.com         │ Pass@1234      │")
        self.stdout.write("  │ complainant  │ patient@citygeneral.com      │ Pass@1234      │")
        self.stdout.write("  │ complainant  │ dr.jones@citygeneral.com     │ Pass@1234      │")
        self.stdout.write("  └─────────────────────────────────────────────────────────────┘")
