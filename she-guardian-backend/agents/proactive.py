from datetime import datetime, time
import random

PROMPT = "Hey! It's getting a bit late and I noticed you're still out. Just checking in — everything good? Want me to hang around for a bit? 😊"

def is_late_hours():
    """Check if current time is between 9PM and 6AM"""
    now = datetime.now().time()
    late_start = time(21, 0)  # 9PM
    early_end = time(6, 0)    # 6AM
    return now >= late_start or now <= early_end

def is_risky_location(user_location=None):
    """Mock function to check if user is in a risky location"""
    # In real implementation, this would check against a database of risky areas
    # For demo, randomly return True 30% of the time
    return random.random() < 0.3

def should_initiate_proactive(last_activity_minutes=15):
    """Determine if proactive check-in should be initiated"""
    # Check time-based triggers
    if is_late_hours():
        return True, "late_hours"
    
    # Check location-based triggers (if location provided)
    if is_risky_location():
        return True, "risky_location"
    
    # Check idle timeout (if last_activity_minutes > 15)
    if last_activity_minutes > 15:
        return True, "idle_timeout"
    
    return False, None

def proactive_agent(trigger_reason=None):
    """Generate proactive message based on trigger reason"""
    if trigger_reason == "late_hours":
        return "Hey! It's getting a bit late and I noticed you're still out. Just checking in — everything good? Want me to hang around for a bit? 😊"
    elif trigger_reason == "risky_location":
        return "I noticed you're in an area that might not be the safest. How are you feeling? Want me to stay connected with you? 💛"
    elif trigger_reason == "idle_timeout":
        return "Hey there! Just wanted to make sure you're doing okay. Everything alright? I'm here if you need anything! 😊"
    else:
        return PROMPT 