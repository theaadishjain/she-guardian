# Simple in-memory message store (not for production)
MESSAGES = []
FEEDBACK = []

def save_message(sender, text):
    MESSAGES.append({"sender": sender, "text": text})

def get_messages():
    return MESSAGES

def save_feedback(data):
    FEEDBACK.append(data) 