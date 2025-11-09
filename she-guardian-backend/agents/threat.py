from dotenv import load_dotenv
load_dotenv()

import os
import httpx
import re

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
# Use Gemini 1.5 Flash (Gemini 2.0 Flash) model endpoint
GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=" + GEMINI_API_KEY

PROMPT = '''Classify the user's message based on perceived threat level:

Input: "{{user_input}}"

Choose:
- No Threat
- Mild Suspicion
- Moderate Threat
- High Risk

Then, write a response as if you are a deeply caring, safety-concerned, emotionally intelligent friend. Your tone should always be warm, gentle, and supportive—never robotic or cold. Use short, reassuring sentences. Express genuine concern for the user's well-being, and offer comfort and encouragement. Use gentle, friendly emojis sparingly to convey warmth (like 💛, 😊, 🙏, 🫂, or 🚨 for urgent cases).

After your response, suggest helpful next steps like:
- Keep me on chat
- Share location
- Alert someone
- Start fake call

Respond in this JSON format:
{
  "threat_level": "...",
  "reasoning": "...",
  "response": "...",
  "suggestion": "..."
}
'''

async def threat_classifier(user_input):
    if not GEMINI_API_KEY:
        return {
            "threat_level": "Unknown",
            "reasoning": "Gemini API key not set.",
            "response": "Sorry, I can't analyze right now.",
            "suggestion": "Please try again later."
        }
    prompt = PROMPT.replace("{{user_input}}", user_input)
    payload = {
        "contents": [{"parts": [{"text": prompt}]}]
    }
    async with httpx.AsyncClient() as client:
        r = await client.post(GEMINI_API_URL, json=payload)
        print("Gemini API raw response:", r.text)  # Debug print
        try:
            resp_json = r.json()
            if r.status_code != 200:
                print("Gemini API error:", resp_json)
                return {
                    "threat_level": "Unknown",
                    "reasoning": f"Gemini API error: {resp_json.get('error', {}).get('message', 'Unknown error')}",
                    "response": "Sorry, I couldn't analyze that.",
                    "suggestion": "Please try again."
                }
            if "candidates" not in resp_json or not resp_json["candidates"]:
                print("Gemini response missing 'candidates':", resp_json)
                return {
                    "threat_level": "Unknown",
                    "reasoning": "Gemini response missing candidates.",
                    "response": "Sorry, I couldn't analyze that.",
                    "suggestion": "Please try again."
                }
            text = resp_json["candidates"][0]["content"]["parts"][0]["text"]
            # Extract JSON object from code block or plain text
            import re
            match = re.search(r'\{[\s\S]*\}', text)
            if match:
                json_str = match.group(0)
            else:
                json_str = text.strip()
            import json as pyjson
            data = pyjson.loads(json_str)
            return data
        except Exception as e:
            print("Gemini JSON parse error:", e)
            print("Full Gemini response:", r.text)
            return {
                "threat_level": "Unknown",
                "reasoning": "Could not parse Gemini response.",
                "response": "Sorry, I couldn't analyze that.",
                "suggestion": "Please try again."
            } 