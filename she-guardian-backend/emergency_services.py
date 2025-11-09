import os
import json
import time
from typing import List, Dict, Optional
from twilio.rest import Client
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail
import requests

class EmergencyServices:
    def __init__(self):
        # Initialize Twilio for SMS
        self.twilio_client = None
        self.twilio_from_number = os.getenv("TWILIO_FROM_NUMBER")
        self.twilio_configured = False
        
        try:
            if os.getenv("TWILIO_ACCOUNT_SID") and os.getenv("TWILIO_AUTH_TOKEN") and self.twilio_from_number:
                self.twilio_client = Client(
                    os.getenv("TWILIO_ACCOUNT_SID"),
                    os.getenv("TWILIO_AUTH_TOKEN")
                )
                self.twilio_configured = True
        except Exception as e:
            print(f"Twilio initialization failed: {e}")
        
        # Initialize SendGrid for email
        self.sendgrid_client = None
        self.sendgrid_from_email = os.getenv("SENDGRID_FROM_EMAIL", "alerts@she-guardian.com")
        self.sendgrid_configured = False
        
        try:
            if os.getenv("SENDGRID_API_KEY"):
                self.sendgrid_client = SendGridAPIClient(api_key=os.getenv("SENDGRID_API_KEY"))
                self.sendgrid_configured = True
        except Exception as e:
            print(f"SendGrid initialization failed: {e}")

    def send_sms_alert(self, to_number: str, message: str) -> Dict:
        """Send SMS alert using Twilio"""
        if not self.twilio_configured:
            return {
                "success": False,
                "error": "Twilio not configured",
                "message": "SMS service not available. Please check your TWILIO_* environment variables."
            }
        
        try:
            message = self.twilio_client.messages.create(
                body=message,
                from_=self.twilio_from_number,
                to=to_number
            )
            return {
                "success": True,
                "message_id": message.sid,
                "status": message.status
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e),
                "message": "Failed to send SMS"
            }

    def send_email_alert(self, to_email: str, subject: str, message: str) -> Dict:
        """Send email alert using SendGrid"""
        if not self.sendgrid_configured:
            return {
                "success": False,
                "error": "SendGrid not configured",
                "message": "Email service not available. Please check your SENDGRID_API_KEY environment variable."
            }
        
        try:
            mail = Mail(
                from_email=self.sendgrid_from_email,
                to_emails=to_email,
                subject=subject,
                html_content=message
            )
            response = self.sendgrid_client.send(mail)
            return {
                "success": True,
                "status_code": response.status_code,
                "message": "Email sent successfully"
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e),
                "message": "Failed to send email"
            }

    def alert_emergency_contacts(self, contacts: List[Dict], user_location: Optional[Dict] = None, threat_level: str = "High Risk") -> Dict:
        """Alert all emergency contacts via SMS and email"""
        if not contacts:
            return {
                "sms_results": [],
                "email_results": [],
                "total_contacts": 0,
                "successful_alerts": 0,
                "error": "No emergency contacts found"
            }
        
        results = {
            "sms_results": [],
            "email_results": [],
            "total_contacts": len(contacts),
            "successful_alerts": 0
        }

        # Create alert message
        location_text = ""
        if user_location:
            location_text = f"\n\nLocation: https://maps.google.com/?q={user_location.get('lat')},{user_location.get('lng')}"
        
        sms_message = f"🚨 EMERGENCY ALERT 🚨\n\nYour contact needs immediate assistance!\nThreat Level: {threat_level}{location_text}\n\nPlease respond immediately!"
        
        email_subject = "🚨 EMERGENCY ALERT - Immediate Assistance Needed"
        email_message = f"""
        <html>
        <body>
            <h2 style="color: #dc2626;">🚨 EMERGENCY ALERT 🚨</h2>
            <p><strong>Your contact needs immediate assistance!</strong></p>
            <p><strong>Threat Level:</strong> {threat_level}</p>
            {f'<p><strong>Location:</strong> <a href="https://maps.google.com/?q={user_location.get("lat")},{user_location.get("lng")}">View on Google Maps</a></p>' if user_location else ''}
            <p><strong>Please respond immediately!</strong></p>
            <hr>
            <p style="font-size: 12px; color: #666;">This alert was sent by SHE-Guardian safety system.</p>
        </body>
        </html>
        """

        # Send alerts to each contact
        for contact in contacts:
            # Send SMS if phone number available
            if contact.get("phone"):
                sms_result = self.send_sms_alert(contact["phone"], sms_message)
                results["sms_results"].append({
                    "contact": contact["name"],
                    "phone": contact["phone"],
                    "result": sms_result
                })
                if sms_result["success"]:
                    results["successful_alerts"] += 1

            # Send email if email available
            if contact.get("email"):
                email_result = self.send_email_alert(contact["email"], email_subject, email_message)
                results["email_results"].append({
                    "contact": contact["name"],
                    "email": contact["email"],
                    "result": email_result
                })
                if email_result["success"]:
                    results["successful_alerts"] += 1

        return results

    def simulate_fake_call(self, user_phone: str) -> Dict:
        """Simulate a fake incoming call (in real implementation, this would integrate with telephony)"""
        # For demo purposes, we'll simulate the call
        # In production, this would integrate with Twilio Voice API or similar
        return {
            "success": True,
            "message": "Fake call simulation initiated",
            "call_id": f"fake_call_{int(time.time())}",
            "status": "ringing",
            "note": "In production, this would make an actual phone call"
        }

    def share_location_with_contacts(self, contacts: List[Dict], user_location: Dict) -> Dict:
        """Share user location with emergency contacts"""
        if not contacts:
            return {
                "sms_results": [],
                "email_results": [],
                "total_contacts": 0,
                "successful_shares": 0,
                "error": "No emergency contacts found"
            }
        
        if not user_location or not user_location.get('lat') or not user_location.get('lng'):
            return {
                "sms_results": [],
                "email_results": [],
                "total_contacts": len(contacts),
                "successful_shares": 0,
                "error": "Invalid location data"
            }
        
        results = {
            "sms_results": [],
            "email_results": [],
            "total_contacts": len(contacts),
            "successful_shares": 0
        }

        location_url = f"https://maps.google.com/?q={user_location.get('lat')},{user_location.get('lng')}"
        
        sms_message = f"📍 Location Update\n\nYour contact has shared their location:\n{location_url}\n\nPlease check on them if needed."
        
        email_subject = "📍 Location Shared - SHE-Guardian"
        email_message = f"""
        <html>
        <body>
            <h3>📍 Location Shared</h3>
            <p>Your contact has shared their current location:</p>
            <p><a href="{location_url}">View Location on Google Maps</a></p>
            <p>Please check on them if needed.</p>
            <hr>
            <p style="font-size: 12px; color: #666;">This update was sent by SHE-Guardian safety system.</p>
        </body>
        </html>
        """

        for contact in contacts:
            if contact.get("phone"):
                sms_result = self.send_sms_alert(contact["phone"], sms_message)
                results["sms_results"].append({
                    "contact": contact["name"],
                    "phone": contact["phone"],
                    "result": sms_result
                })
                if sms_result["success"]:
                    results["successful_shares"] += 1

            if contact.get("email"):
                email_result = self.send_email_alert(contact["email"], email_subject, email_message)
                results["email_results"].append({
                    "contact": contact["name"],
                    "email": contact["email"],
                    "result": email_result
                })
                if email_result["success"]:
                    results["successful_shares"] += 1

        return results

# Global instance
emergency_services = EmergencyServices()

# Add async stubs for FastAPI integration
async def send_alert(user_location=None, threat_level=None, contacts=None):
    # You can call EmergencyServices().alert_emergency_contacts here if desired
    return {"status": "alert sent (stub)"}

async def send_fake_call_alert(user_location=None, contacts=None):
    # You can call EmergencyServices().simulate_fake_call here if desired
    return {"status": "fake call alert sent (stub)"} 