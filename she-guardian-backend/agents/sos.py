import json
from datetime import datetime

PROMPT = "Fake call message: 'Hey sweetie, just checking if you reached safe. Want me to stay on call till you're in?'"

# Mock emergency contacts (in real app, this would be from database)
EMERGENCY_CONTACTS = [
    {"name": "Mom", "phone": "+1234567890", "email": "mom@example.com"},
    {"name": "Best Friend", "phone": "+0987654321", "email": "friend@example.com"},
    {"name": "Emergency Contact", "phone": "911", "email": "emergency@example.com"}
]

def alert_emergency_contacts(user_location=None, threat_level="High Risk"):
    """Alert emergency contacts about the situation"""
    alert_data = {
        "timestamp": datetime.now().isoformat(),
        "threat_level": threat_level,
        "user_location": user_location or "Unknown",
        "message": f"SHE-Guardian Alert: User may be in danger. Threat level: {threat_level}",
        "contacts_notified": []
    }
    
    for contact in EMERGENCY_CONTACTS:
        # In real implementation, this would send SMS/email
        alert_data["contacts_notified"].append({
            "name": contact["name"],
            "method": "SMS/Email",
            "status": "sent"
        })
    
    return alert_data

def start_fake_call():
    """Simulate starting a fake call"""
    call_data = {
        "timestamp": datetime.now().isoformat(),
        "call_type": "fake_call",
        "message": "Hey sweetie, just checking if you reached safe. Want me to stay on call till you're in?",
        "duration": "5 minutes",
        "status": "active"
    }
    return call_data

def share_location_with_contacts(location_data):
    """Share user location with emergency contacts"""
    if not location_data:
        location_data = "Unknown location"
    
    location_share = {
        "timestamp": datetime.now().isoformat(),
        "location": location_data,
        "shared_with": [contact["name"] for contact in EMERGENCY_CONTACTS],
        "status": "shared"
    }
    return location_share

def sos_agent(action="all", user_location=None, threat_level="High Risk"):
    """Main SOS agent function"""
    if action == "alert_contacts":
        return alert_emergency_contacts(user_location, threat_level)
    elif action == "fake_call":
        return start_fake_call()
    elif action == "share_location":
        return share_location_with_contacts(user_location)
    elif action == "all":
        # Perform all SOS actions
        alert_result = alert_emergency_contacts(user_location, threat_level)
        call_result = start_fake_call()
        location_result = share_location_with_contacts(user_location)
        
        return {
            "status": "SOS triggered successfully",
            "actions": {
                "contacts_alerted": alert_result,
                "fake_call_started": call_result,
                "location_shared": location_result
            },
            "message": "Emergency contacts notified, fake call started, and location shared. Stay safe!"
        }
    else:
        return {"error": "Invalid SOS action"} 