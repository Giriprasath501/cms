import os
import django
import json

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from accounts.models import User, TechnicianProfile
from complaints.models import Complaint
from complaints.utils import auto_assign_technician

def test_ai_assign():
    print("--- Starting AI Assignment Verification ---")
    
    # 1. Get an organization admin with a valid organization
    try:
        admin = User.objects.filter(role=User.Role.ORG_ADMIN, organization__isnull=False).first()
        if not admin:
            # Fallback: create one if none exists (though seed should have worked)
            from organizations.models import Organization
            print("No admin with organization found. Trying to find any org...")
            org = Organization.objects.first()
            if not org:
                print("Error: No Organization found in DB. Please run seed_hospital.")
                return
        else:
            org = admin.organization
        
        print(f"Testing for Organization: {org.name}")
        
        # 2. Check if we have technicians
        techs = User.objects.filter(organization=org, role=User.Role.TECHNICIAN, is_active=True)
        print(f"Available technicians: {[t.full_name for t in techs]}")
        
    except Exception as e:
        print(f"Error setting up test: {e}")
        return

    # 3. Create a test complaint
    test_title = "Water leak in the hallway"
    test_desc = "There's a significant water leak near the radiology department. It looks like a pipe burst."
    
    comp = Complaint.objects.create(
        title=test_title,
        description=test_desc,
        organization=org
    )
    
    print(f"\nCreated Complaint: {comp.title}")
    print(f"Initial Category: '{comp.category}'")
    print(f"Initial Assignment: {comp.assigned_to}")
    
    # 4. Run AI assignment
    print("\nCalling AI Assignment...")
    best_tech = auto_assign_technician(comp)
    
    # 5. Refresh from DB and check
    comp.refresh_from_db()
    
    print(f"\nAI Result:")
    print(f"Predicted Category: '{comp.category}'")
    print(f"Chosen Technician: {comp.assigned_to.full_name if comp.assigned_to else 'None'}")
    print(f"Status: {comp.status}")
    
    if comp.category and comp.assigned_to:
        print("\n✅ AI Assignment seems to be working!")
    elif not best_tech:
        print("\n⚠️ AI Assignment returned None. This could be due to lack of available technicians or Ollama not running.")
    else:
        print("\n❌ AI Assignment partially failed.")

if __name__ == "__main__":
    test_ai_assign()
