import json
from unittest.mock import patch, MagicMock
from django.test import TestCase
from accounts.models import User, TechnicianProfile
from organizations.models import Organization, Department
from complaints.models import Complaint
from complaints.utils import auto_assign_technician

class AIAssignmentTest(TestCase):
    def setUp(self):
        self.org = Organization.objects.create(name="Health Center", slug="health-center")
        self.dept = Department.objects.create(organization=self.org, name="Maintenance")
        
        self.complainant = User.objects.create_user(
            email="user@example.com", 
            password="password", 
            full_name="John Doe",
            role=User.Role.COMPLAINANT,
            organization=self.org
        )
        
        # Technician 1: Available, IT skills
        self.tech1 = User.objects.create_user(
            email="tech1@example.com", 
            password="password", 
            full_name="Tech One",
            role=User.Role.TECHNICIAN,
            organization=self.org
        )
        TechnicianProfile.objects.create(user=self.tech1, skills=["IT", "Networking"], is_available=True)
        
        # Technician 2: Unavailable
        self.tech2 = User.objects.create_user(
            email="tech2@example.com", 
            password="password", 
            full_name="Tech Two",
            role=User.Role.TECHNICIAN,
            organization=self.org
        )
        TechnicianProfile.objects.create(user=self.tech2, skills=["IT"], is_available=False)

        self.complaint = Complaint.objects.create(
            title="Internet is slow",
            description="The internet connection in ward 5 is very slow.",
            submitted_by=self.complainant,
            organization=self.org,
            department=self.dept
        )

    @patch('ollama.chat')
    def test_auto_assign_success(self, mock_ollama):
        # Mock AI response
        mock_ollama.return_value = {
            'message': {
                'content': json.dumps({
                    "category": "IT",
                    "technician_id": str(self.tech1.id),
                    "reason": "Expert in Networking"
                })
            }
        }
        
        assigned_tech = auto_assign_technician(self.complaint)
        
        self.complaint.refresh_from_db()
        self.assertEqual(assigned_tech, self.tech1)
        self.assertEqual(self.complaint.assigned_to, self.tech1)
        self.assertEqual(self.complaint.category, "IT")
        self.assertEqual(self.complaint.status, Complaint.Status.IN_PROGRESS)

    @patch('ollama.chat')
    def test_auto_assign_ollama_failure(self, mock_ollama):
        # Mocking an exception
        mock_ollama.side_effect = Exception("Connection Error")
        
        assigned_tech = auto_assign_technician(self.complaint)
        
        self.complaint.refresh_from_db()
        self.assertIsNone(assigned_tech)
        self.assertIsNone(self.complaint.assigned_to)
        # Should not crash and should keep original status
        self.assertEqual(self.complaint.status, Complaint.Status.SUBMITTED)

    @patch('ollama.chat')
    def test_auto_assign_no_techs_available(self, mock_ollama):
        # Set tech1 to unavailable
        profile = self.tech1.technician_profile
        profile.is_available = False
        profile.save()
        
        assigned_tech = auto_assign_technician(self.complaint)
        
        self.assertIsNone(assigned_tech)
        mock_ollama.assert_not_called()
