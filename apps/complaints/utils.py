import json
import re
import logging
import ollama
from accounts.models import User, TechnicianProfile
from .models import Complaint

logger = logging.getLogger(__name__)


def parse_ai_response(raw: str):
    """Safely extracts JSON from AI response even if malformed (e.g. missing closing brace)."""
    raw = raw.strip()

    # Try direct parse first
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        pass

    # Try to find JSON block and fix missing closing braces
    match = re.search(r'\{.*', raw, re.DOTALL)
    if match:
        json_str = match.group()
        # Count braces and add missing closing ones
        open_braces = json_str.count('{')
        close_braces = json_str.count('}')
        json_str += '}' * (open_braces - close_braces)
        try:
            return json.loads(json_str)
        except json.JSONDecodeError:
            pass

    return None


def auto_assign_technician(complaint):
    print(f"=== AUTO ASSIGN STARTED for {complaint.reference_number} ===")

    techs = User.objects.filter(
        organization=complaint.organization,
        role=User.Role.TECHNICIAN,
        is_active=True,
        technician_profile__is_available=True
    ).select_related('technician_profile')

    print(f"Technicians found: {techs.count()}")

    technician_list = []
    for tech in techs:
        try:
            profile = tech.technician_profile
        except TechnicianProfile.DoesNotExist:
            print(f"No profile for {tech.email}")
            continue

        active_complaints = tech.assigned_complaints.filter(
            status__in=[Complaint.Status.SUBMITTED, Complaint.Status.IN_PROGRESS]
        ).count()

        print(f"Tech: {tech.email} | Skills: {profile.skills} | Active: {active_complaints}")

        technician_list.append({
            "id": str(tech.id),
            "name": tech.full_name,
            "skills": profile.skills,
            "active_complaints": active_complaints
        })

    print(f"Technician list sent to AI: {technician_list}")

    if not technician_list:
        print("❌ No technicians available — returning None")
        return None

    prompt = f"""
    You are an intelligent dispatcher for a complaint management system.

    Complaint:
    - Title: {complaint.title}
    - Description: {complaint.description or "No description provided."}

    Available Technicians:
    {json.dumps(technician_list, indent=2)}

    Tasks:
    1. Categorize the complaint (e.g., Plumbing, Electrical, IT, HVAC, Cleanup, General).
    2. Pick the best technician based on skill match and fewer active complaints.

    Reply ONLY with a valid JSON object:
    {{
        "category": "detected category",
        "technician_id": "id of the chosen technician",
        "reason": "short explanation"
    }}
    """

    try:
        response = ollama.chat(
            model='llama3.2',
            messages=[{"role": "user", "content": prompt}]
        )
        raw = response['message']['content'].strip()
        print(f"AI raw response: {raw}")

        # ✅ Robust parser — handles missing closing braces and extra text
        result = parse_ai_response(raw)

        if not result:
            raise ValueError(f"Could not parse JSON from AI response: {raw}")

        print(f"AI chose: {result}")

        complaint.category = result.get("category", "General")
        chosen_id = result.get("technician_id")

        best_tech = next((t for t in techs if str(t.id) == chosen_id), None)

        if best_tech:
            complaint.assigned_to = best_tech
            complaint.status = Complaint.Status.IN_PROGRESS
            logger.info(
                f"Complaint {complaint.id} assigned to {best_tech.full_name} via AI. "
                f"Category: {complaint.category}. Reason: {result.get('reason', '')}"
            )
            print(f"✅ Assigned to: {best_tech.full_name} | Category: {complaint.category}")
        else:
            logger.warning(f"AI suggested technician ID {chosen_id} which was not found or unavailable.")
            print(f"❌ Technician ID {chosen_id} not found in queryset")

        complaint.save()
        return best_tech

    except Exception as e:
        logger.error(f"AI auto-assignment failed for complaint {complaint.id}: {str(e)}")
        print(f"❌ AI auto-assignment failed: {str(e)}")
        return None