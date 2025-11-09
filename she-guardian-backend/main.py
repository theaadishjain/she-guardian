from dotenv import load_dotenv
load_dotenv()
from fastapi import FastAPI, Request, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Optional
from langgraph_flow import route_message, check_proactive_triggers, end_conversation_session, get_user_state, create_safety_flow
from memory import save_message, save_feedback
from emergency_services import emergency_services, send_alert, send_fake_call_alert
from database import get_db, User, ChatSession, ChatMessage, EmergencyContact
from auth import get_current_user
from auth_routes import router as auth_router
from sqlalchemy.orm import Session
import asyncio
from datetime import datetime
import google.generativeai as genai
import os
import traceback

app = FastAPI(title="SHE-Guardian API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include authentication routes
app.include_router(auth_router)

# Configure Gemini
genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))
model = genai.GenerativeModel('gemini-pro')

class ChatRequest(BaseModel):
    message: str
    user_id: int

class ChatResponse(BaseModel):
    response: str
    threat_level: Optional[str] = None
    suggestion: Optional[str] = None

class AlertRequest(BaseModel):
    user_location: Optional[dict] = None
    threat_level: str = "High Risk"
    user_id: int
    contacts: List[dict] = []

class EscalateRequest(BaseModel):
    action: str
    user_id: int
    user_location: Optional[dict] = None
    contacts: List[dict] = []

class EmergencyContactCreate(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None
    relation_type: Optional[str] = None

class EmergencyContactResponse(BaseModel):
    id: int
    name: str
    phone: str
    email: Optional[str] = None
    relation_type: Optional[str] = None

    class Config:
        from_attributes = True

class ProactiveRequest(BaseModel):
    user_id: int

class FeedbackRequest(BaseModel):
    rating: int
    comment: str = ""
    user_id: int

@app.get("/")
def read_root():
    return {"message": "SHE-Guardian API is running"}

@app.post("/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Handle chat messages with user authentication."""
    if request.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    try:
        # Get or create chat session
        active_session = db.query(ChatSession).filter(
            ChatSession.user_id == current_user.id,
            ChatSession.session_end.is_(None)
        ).first()
        
        if not active_session:
            active_session = ChatSession(user_id=current_user.id)
            db.add(active_session)
            db.commit()
            db.refresh(active_session)
        
        # Save user message
        user_message = ChatMessage(
            session_id=active_session.id,
            sender="user",
            message=request.message
        )
        db.add(user_message)
        
        # Get AI response using real LangGraph flow
        state = get_user_state(current_user.id)
        result = await route_message(request.message, state=state)
        print("LangGraph flow result:", result)  # Debug log
        ai_response = result.get("response", "I'm here to help you stay safe.")
        threat_level = result.get("threat_level")
        suggestion = result.get("suggestion")
        
        # Save AI message
        ai_message = ChatMessage(
            session_id=active_session.id,
            sender="ai",
            message=ai_response,
            threat_level=threat_level,
            message_metadata={"suggestion": suggestion} if suggestion else None
        )
        db.add(ai_message)
        
        # Update session threat level if needed
        if threat_level and threat_level != "Low Risk":
            active_session.threat_level = threat_level
        
        db.commit()
        
        return ChatResponse(
            response=ai_response,
            threat_level=threat_level,
            suggestion=suggestion
        )
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/chat/start")
async def start_chat_session(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Start a new chat session for the user."""
    try:
        # End any active session
        active_session = db.query(ChatSession).filter(
            ChatSession.user_id == current_user.id,
            ChatSession.session_end.is_(None)
        ).first()
        if active_session:
            active_session.session_end = datetime.utcnow()
            db.commit()
        # Create new session
        new_session = ChatSession(user_id=current_user.id)
        db.add(new_session)
        db.commit()
        db.refresh(new_session)
        return {
            "session_id": new_session.id,
            "session_start": new_session.session_start,
            "session_end": new_session.session_end,
            "threat_level": new_session.threat_level,
            "messages": []
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/chat/history")
async def get_chat_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get user's chat history."""
    try:
        sessions = db.query(ChatSession).filter(
            ChatSession.user_id == current_user.id
        ).order_by(ChatSession.session_start.desc()).all()
        
        history = []
        for session in sessions:
            messages = db.query(ChatMessage).filter(
                ChatMessage.session_id == session.id
            ).order_by(ChatMessage.timestamp).all()
            
            session_data = {
                "session_id": session.id,
                "session_start": session.session_start,
                "session_end": session.session_end,
                "threat_level": session.threat_level,
                "messages": [
                    {
                        "id": msg.id,
                        "sender": msg.sender,
                        "message": msg.message,
                        "timestamp": msg.timestamp,
                        "threat_level": msg.threat_level
                    }
                    for msg in messages
                ]
            }
            history.append(session_data)
        
        return history
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/alert")
async def alert_contacts(
    request: AlertRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Send emergency alert to contacts."""
    if request.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    try:
        # Get user's emergency contacts
        contacts = db.query(EmergencyContact).filter(
            EmergencyContact.user_id == current_user.id
        ).all()
        
        contact_list = [
            {
                "name": contact.name,
                "phone": contact.phone,
                "email": contact.email
            }
            for contact in contacts
        ]
        
        # Add any additional contacts from request
        contact_list.extend(request.contacts)
        
        if not contact_list:
            raise HTTPException(status_code=400, detail="No emergency contacts found")
        
        # Send alert
        result = await send_alert(
            user_location=request.user_location,
            threat_level=request.threat_level,
            contacts=contact_list
        )
        
        return {"message": "Alert sent successfully", "result": result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/escalate")
async def escalate_emergency(
    request: EscalateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Handle emergency escalation actions."""
    if request.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    try:
        if request.action == "fake_call":
            # Get user's emergency contacts
            contacts = db.query(EmergencyContact).filter(
                EmergencyContact.user_id == current_user.id
            ).all()
            
            contact_list = [
                {
                    "name": contact.name,
                    "phone": contact.phone,
                    "email": contact.email
                }
                for contact in contacts
            ]
            
            # Add any additional contacts from request
            contact_list.extend(request.contacts)
            
            result = await send_fake_call_alert(
                user_location=request.user_location,
                contacts=contact_list
            )
            
            return {"message": "Fake call initiated", "result": result}
        elif request.action == "share_location":
            # Add logic for sharing location with contacts
            contacts = db.query(EmergencyContact).filter(
                EmergencyContact.user_id == current_user.id
            ).all()
            contact_list = [
                {
                    "name": contact.name,
                    "phone": contact.phone,
                    "email": contact.email
                }
                for contact in contacts
            ]
            contact_list.extend(request.contacts)
            # Simulate sending location alert
            result = await send_alert(
                user_location=request.user_location,
                threat_level="Location Shared",
                contacts=contact_list
            )
            return {"message": "Location shared with contacts", "result": result}
        else:
            raise HTTPException(status_code=400, detail="Invalid action")
            
    except Exception as e:
        db.rollback()
        print("Exception in /escalate:", e)
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))

# Emergency Contact Management
@app.get("/contacts", response_model=List[EmergencyContactResponse])
async def get_emergency_contacts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get user's emergency contacts."""
    contacts = db.query(EmergencyContact).filter(
        EmergencyContact.user_id == current_user.id
    ).all()
    return contacts

@app.post("/contacts", response_model=EmergencyContactResponse)
async def create_emergency_contact(
    contact_data: EmergencyContactCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new emergency contact."""
    contact = EmergencyContact(
        user_id=current_user.id,
        name=contact_data.name,
        phone=contact_data.phone,
        email=contact_data.email,
        relation_type=contact_data.relation_type
    )
    
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return contact

@app.delete("/contacts/{contact_id}")
async def delete_emergency_contact(
    contact_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete an emergency contact."""
    contact = db.query(EmergencyContact).filter(
        EmergencyContact.id == contact_id,
        EmergencyContact.user_id == current_user.id
    ).first()
    
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    
    db.delete(contact)
    db.commit()
    return {"message": "Contact deleted successfully"}

@app.post("/proactive")
async def proactive(req: ProactiveRequest):
    """Check and trigger proactive check-in"""
    state = get_user_state(req.user_id)
    result = await check_proactive_triggers(state)
    
    if result:
        save_message("bot", result["response"])
        return {
            "reply": result["response"],
            "trigger_reason": result["trigger_reason"]
        }
    else:
        return {"reply": None, "trigger_reason": None}

@app.post("/feedback")
async def feedback(req: FeedbackRequest):
    """Store user feedback and generate reflection"""
    # Save feedback
    feedback_data = {
        "rating": req.rating,
        "comment": req.comment,
        "timestamp": datetime.now().isoformat()
    }
    save_feedback(feedback_data)
    
    # Get user state and generate reflection
    state = get_user_state(req.user_id)
    reflection_result = await end_conversation_session(state)
    
    return {
        "status": "Feedback received. Thank you!",
        "reflection": reflection_result
    }

@app.get("/start")
async def start():
    """Legacy proactive endpoint"""
    proactive_msg = "Hey! It's getting a bit late and I noticed you're still out. Just checking in — everything good? Want me to hang around for a bit? 😊"
    return {"reply": proactive_msg}

@app.get("/health")
async def health():
    """Health check endpoint"""
    return {"status": "healthy", "service": "SHE-Guardian Backend"}

@app.post("/chat/end")
async def end_chat_session(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """End the current active chat session for the user."""
    try:
        active_session = db.query(ChatSession).filter(
            ChatSession.user_id == current_user.id,
            ChatSession.session_end.is_(None)
        ).first()
        if active_session:
            active_session.session_end = datetime.utcnow()
            db.commit()
            return {"message": "Session ended"}
        else:
            return {"message": "No active session to end"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/chat/session/{session_id}")
async def delete_chat_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a chat session and its messages for the current user."""
    try:
        session = db.query(ChatSession).filter(
            ChatSession.id == session_id,
            ChatSession.user_id == current_user.id
        ).first()
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        # Delete all messages in the session
        db.query(ChatMessage).filter(ChatMessage.session_id == session_id).delete()
        db.delete(session)
        db.commit()
        return {"message": "Session deleted"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000) 