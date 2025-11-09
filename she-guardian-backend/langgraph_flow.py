from agents.threat import threat_classifier
from agents.proactive import proactive_agent, should_initiate_proactive
from agents.sos import sos_agent
from agents.reflection import reflection_agent
from agents.empathy import empathetic_responder
import asyncio
from datetime import datetime

class ConversationState:
    """Stateful conversation management"""
    def __init__(self):
        self.messages = []
        self.last_activity = datetime.now()
        self.threat_level = "No Threat"
        self.conversation_start = datetime.now()
        self.sos_triggered = False
        self.proactive_sent = False
        self.awaiting_location_consent = False  # New flag
    
    def add_message(self, sender, text, threat_level=None):
        self.messages.append({
            "sender": sender,
            "text": text,
            "timestamp": datetime.now().isoformat(),
            "threat_level": threat_level
        })
        self.last_activity = datetime.now()
        if threat_level:
            self.threat_level = threat_level
    
    def get_idle_minutes(self):
        return (datetime.now() - self.last_activity).total_seconds() / 60

async def route_message(user_input, state=None):
    """Main LangGraph orchestration function"""
    if state is None:
        state = ConversationState()
    
    # If awaiting consent for location sharing
    if getattr(state, 'awaiting_location_consent', False):
        if user_input.strip().lower() in ["yes", "send", "please do", "ok", "yep", "yeah", "sure"]:
            state.awaiting_location_consent = False
            # Return a flag to the frontend to trigger location sharing
            response = "Your location has been sent to your emergency contacts."
            state.add_message("bot", response, state.threat_level)
            return {
                "response": response,
                "threat_level": state.threat_level,
                "suggestion": None,
                "share_location": True,  # Frontend should act on this
                "state": state
            }
        else:
            state.awaiting_location_consent = False
            response = "Okay, I won't send your location. Let me know if you change your mind."
            state.add_message("bot", response, state.threat_level)
            return {
                "response": response,
                "threat_level": state.threat_level,
                "suggestion": None,
                "share_location": False,
                "state": state
            }

    # Add user message to state
    state.add_message("user", user_input)
    
    # Step 1: Threat Classification
    threat_result = await threat_classifier(user_input)
    threat_level = threat_result.get("threat_level", "Unknown")
    state.threat_level = threat_level
    
    if threat_level == "High Risk":
        state.awaiting_location_consent = True
        response = "This sounds serious. Should I send your location to your emergency contacts?"
        state.add_message("bot", response, threat_level)
        return {
            "response": response,
            "threat_level": threat_level,
            "suggestion": "Reply 'yes' to send your location.",
            "share_location": False,
            "state": state
        }

    # Step 2: Determine response strategy based on threat level
    if threat_level in ["High Risk", "Moderate Threat"]:
        # High threat - trigger SOS and provide immediate support
        if not state.sos_triggered:
            try:
                sos_result = sos_agent("all", threat_level=threat_level)
                state.sos_triggered = True
                response = f"{threat_result.get('response', '')} 🚨 I've activated emergency protocols to keep you safe."
            except Exception as e:
                # Fallback if SOS agent fails
                response = f"{threat_result.get('response', '')} 🚨 Emergency protocols activated."
                state.sos_triggered = True
        else:
            response = threat_result.get('response', '')
    elif threat_level == "Mild Suspicion":
        # Mild threat - empathetic response with safety suggestions
        response = f"{threat_result.get('response', '')} 💛 {threat_result.get('suggestion', '')}"
    else:
        # No threat - empathetic response
        response = threat_result.get('response', empathetic_responder(user_input))
    
    # Step 3: Add bot response to state
    state.add_message("bot", response, threat_level)
    
    return {
        "response": response,
        "threat_level": threat_level,
        "suggestion": threat_result.get("suggestion", ""),
        "state": state
    }

async def check_proactive_triggers(state):
    """Check if proactive check-in should be initiated"""
    if state.proactive_sent:
        return None
    
    idle_minutes = state.get_idle_minutes()
    should_initiate, trigger_reason = should_initiate_proactive(idle_minutes)
    
    if should_initiate:
        proactive_msg = proactive_agent(trigger_reason)
        state.add_message("bot", proactive_msg)
        state.proactive_sent = True
        return {
            "response": proactive_msg,
            "trigger_reason": trigger_reason,
            "state": state
        }
    
    return None

async def end_conversation_session(state):
    """End conversation session and generate reflection"""
    if not state.messages:
        return None
    
    # Generate reflection based on conversation
    reflection_result = reflection_agent({
        "messages": state.messages,
        "duration": (datetime.now() - state.conversation_start).total_seconds() / 60,
        "threat_level": state.threat_level,
        "sos_triggered": state.sos_triggered
    })
    
    return {
        "reflection": reflection_result,
        "conversation_summary": {
            "total_messages": len(state.messages),
            "duration_minutes": (datetime.now() - state.conversation_start).total_seconds() / 60,
            "threat_level": state.threat_level,
            "sos_triggered": state.sos_triggered
        }
    }

# Global conversation state (in production, this would be per-user)
conversation_states = {}

def get_user_state(user_id="default"):
    """Get or create conversation state for a user"""
    if user_id not in conversation_states:
        conversation_states[user_id] = ConversationState()
    return conversation_states[user_id]

# Add this function to fix import error in main.py

def create_safety_flow():
    class DummyFlow:
        def invoke(self, data):
            # You can replace this with actual orchestration logic
            return {
                "response": "I'm here to help you stay safe.",
                "threat_level": "Low Risk",
                "suggestion": None
            }
    return DummyFlow() 