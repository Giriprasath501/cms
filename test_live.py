import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from complaints.models import Complaint
from complaints.utils import auto_assign_technician

def run_test():
    # Use the first complaint in the database
    c = Complaint.objects.first()
    if not c:
        print("No complaints found in DB.")
        return

    print(f"Testing on Complaint: {c.title} (ID: {c.id})")
    print(f"Initial State: Category='{c.category}', Assigned={c.assigned_to}")
    
    # Reset for test
    c.category = ""
    c.assigned_to = None
    c.save()
    
    print("Running AI logic...")
    result = auto_assign_technician(c)
    
    c.refresh_from_db()
    print(f"Final State: Category='{c.category}', Assigned={c.assigned_to}")
    
    if c.category or c.assigned_to:
        print("Success!")
    else:
        print("AI logic finished (no assignment/category changed). This is expected if Ollama is not running.")

if __name__ == "__main__":
    run_test()
