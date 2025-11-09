from datetime import datetime
import json

PROMPT = "You made it back safely — I'm so glad 💛 Was there anything I could've done better today?"

def analyze_conversation_sentiment(messages):
    """Analyze the sentiment and tone of the conversation"""
    # Count positive/negative indicators
    positive_words = ["safe", "good", "okay", "fine", "thanks", "helpful", "better"]
    negative_words = ["scared", "danger", "threat", "following", "unsafe", "worried"]
    
    positive_count = sum(1 for msg in messages if any(word in msg.get("text", "").lower() for word in positive_words))
    negative_count = sum(1 for msg in messages if any(word in msg.get("text", "").lower() for word in negative_words))
    
    if positive_count > negative_count:
        sentiment = "positive"
    elif negative_count > positive_count:
        sentiment = "negative"
    else:
        sentiment = "neutral"
    
    return {
        "sentiment": sentiment,
        "positive_indicators": positive_count,
        "negative_indicators": negative_count
    }

def extract_safety_insights(messages):
    """Extract insights about safety situations from conversation"""
    safety_keywords = ["following", "unsafe", "danger", "threat", "scared", "location", "call"]
    safety_mentions = []
    
    for msg in messages:
        if msg.get("sender") == "user":
            text = msg.get("text", "").lower()
            for keyword in safety_keywords:
                if keyword in text:
                    safety_mentions.append({
                        "keyword": keyword,
                        "message": msg.get("text"),
                        "timestamp": msg.get("timestamp", datetime.now().isoformat())
                    })
    
    return {
        "safety_concerns_detected": len(safety_mentions),
        "safety_keywords_found": safety_mentions,
        "risk_level": "high" if len(safety_mentions) > 2 else "medium" if len(safety_mentions) > 0 else "low"
    }

def analyze_response_effectiveness(feedback_data):
    """Analyze how effective the bot's responses were"""
    if not feedback_data:
        return {"effectiveness": "unknown", "suggestions": []}
    
    # Analyze feedback scores and comments
    effectiveness_score = 0
    suggestions = []
    
    for feedback in feedback_data:
        if isinstance(feedback, dict):
            score = feedback.get("rating", 0)
            effectiveness_score += score
            
            if feedback.get("comment"):
                suggestions.append(feedback.get("comment"))
    
    avg_score = effectiveness_score / len(feedback_data) if feedback_data else 0
    
    if avg_score >= 4:
        effectiveness = "excellent"
    elif avg_score >= 3:
        effectiveness = "good"
    elif avg_score >= 2:
        effectiveness = "fair"
    else:
        effectiveness = "needs_improvement"
    
    return {
        "effectiveness": effectiveness,
        "average_score": avg_score,
        "suggestions": suggestions
    }

def generate_reflection_message(conversation_data, feedback_data=None):
    """Generate a reflection message based on conversation analysis"""
    sentiment = analyze_conversation_sentiment(conversation_data.get("messages", []))
    safety_insights = extract_safety_insights(conversation_data.get("messages", []))
    effectiveness = analyze_response_effectiveness(feedback_data)
    
    # Generate personalized reflection message
    if sentiment["sentiment"] == "positive" and safety_insights["risk_level"] == "low":
        message = "I'm so glad you made it through safely! 💛 It sounds like everything worked out well. Is there anything I could have done better to support you?"
    elif safety_insights["risk_level"] == "high":
        message = "That was a really challenging situation, and I'm so proud of how you handled it! 💪 Your safety is always my priority. How are you feeling now? Was there anything I could have done differently?"
    else:
        message = "Thank you for trusting me with your safety today. 💛 How are you feeling? Is there anything I could have done better to help you feel more supported?"
    
    return {
        "message": message,
        "analysis": {
            "sentiment": sentiment,
            "safety_insights": safety_insights,
            "effectiveness": effectiveness
        },
        "timestamp": datetime.now().isoformat()
    }

def reflection_agent(conversation_data=None, feedback_data=None):
    """Main reflection agent function"""
    if not conversation_data:
        return {"message": PROMPT, "analysis": None}
    
    return generate_reflection_message(conversation_data, feedback_data) 