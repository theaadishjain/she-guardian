import React, { useState, useRef, useEffect } from "react";
import MessageBubble from "./MessageBubble";
import TypingIndicator from "./TypingIndicator";
import EmergencyButtons from "./EmergencyButtons";
import ContactManager from "./ContactManager";
import FakeCallSimulator from "./FakeCallSimulator";

const initialMessages = [
  { sender: "bot", text: "Hey! It's getting a bit late and I noticed you're still out. Just checking in — everything good? Want me to hang around for a bit? 😊" },
];

function ThreatBadge({ level }) {
  if (!level) return null;
  let color = "bg-gray-300";
  if (level.includes("No Threat")) color = "bg-green-400";
  else if (level.includes("Mild")) color = "bg-yellow-300";
  else if (level.includes("Moderate")) color = "bg-orange-400";
  else if (level.includes("High")) color = "bg-red-500";
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs text-white font-semibold ${color} ml-2`}>
      {level}
    </span>
  );
}

export default function ChatWindow({ user, selectedSession, onNewChat }) {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [showLocation, setShowLocation] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [showReflection, setShowReflection] = useState(false);
  const [showContactManager, setShowContactManager] = useState(false);
  const [showFakeCall, setShowFakeCall] = useState(false);
  const [reflectionData, setReflectionData] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [sessionActive, setSessionActive] = useState(true);
  const [emergencyContacts, setEmergencyContacts] = useState([]);
  const [isAlerting, setIsAlerting] = useState(false);
  const [isSharingLocation, setIsSharingLocation] = useState(false);
  const messagesEndRef = useRef(null);

  // Load messages for selected session
  useEffect(() => {
    if (selectedSession && selectedSession.messages) {
      const mappedMessages = (selectedSession.messages || []).map(msg => ({
        ...msg,
        text: msg.text || msg.message,
      }));
      setMessages(mappedMessages);
    } else if (selectedSession === null) {
      setMessages([]);
    }
  }, [selectedSession]);

  const loadChatHistory = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`http://localhost:8000/chat/history`, {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const history = await response.json();
        // The history loading logic is now handled by selectedSession
      }
    } catch (error) {
      console.log("Error loading chat history:", error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage = {
      id: Date.now(),
      text: inputMessage,
      sender: "user",
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setIsTyping(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: inputMessage,
          user_id: user.id,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const aiMessage = {
          id: Date.now() + 1,
          text: data.response,
          sender: "ai",
          timestamp: new Date().toISOString(),
        };
        setMessages(prev => [...prev, aiMessage]);
      } else {
        throw new Error("Failed to get response");
      }
    } catch (error) {
      console.error("Error sending message:", error);
      const errorMessage = {
        id: Date.now() + 1,
        text: "I'm sorry, I'm having trouble connecting right now. Please try again.",
        sender: "ai",
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleFakeCall = () => {
    setShowFakeCall(true);
  };

  const handleCallEnd = () => {
    setShowFakeCall(false);
  };

  // Load emergency contacts from localStorage
  useEffect(() => {
    const savedContacts = localStorage.getItem("emergencyContacts");
    if (savedContacts) {
      setEmergencyContacts(JSON.parse(savedContacts));
    }
  }, []);

  // Proactive trigger function
  const handleProactiveCheck = async () => {
    setIsTyping(true);
    try {
      const res = await fetch("http://localhost:8000/proactive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: user.id }),
      });
      const data = await res.json();
      if (data.reply) {
        setMessages((msgs) => [
          ...msgs,
          {
            sender: "bot",
            text: data.reply,
            threat_level: "Proactive Check",
            suggestion: "This was a proactive check-in based on time/location/idle activity.",
          },
        ]);
      }
    } catch (err) {
      console.error("Proactive check failed:", err);
    } finally {
      setIsTyping(false);
    }
  };

  // Enhanced emergency button handlers
  const handleAlert = async () => {
    if (isAlerting) return; // Prevent multiple clicks
    
    setIsAlerting(true);
    try {
      const res = await fetch("http://localhost:8000/escalate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "alert_contacts",
          user_location: userLocation,
          threat_level: "High Risk",
          user_id: user.id,
          contacts: emergencyContacts
        }),
      });
      const data = await res.json();
      setShowAlert(true);
      console.log("Alert result:", data);
    } catch (err) {
      console.error("Alert failed:", err);
      setShowAlert(true);
    } finally {
      setIsAlerting(false);
    }
  };

  const handleShareLocation = async () => {
    if (isSharingLocation) return; // Prevent multiple clicks
    setIsSharingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const location = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy
          };
          setUserLocation(location);

          // 1. Send a chat message with the location link
          const locationMessage = {
            id: Date.now(),
            text: `My current location: https://maps.google.com/?q=${location.lat},${location.lng}`,
            sender: "user",
            timestamp: new Date().toISOString(),
          };
          setMessages(prev => [...prev, locationMessage]);

          // 2. Call /escalate to alert contacts
          let success = false;
          try {
            const token = localStorage.getItem("token");
            const res = await fetch("http://localhost:8000/escalate", {
              method: "POST",
              headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
              body: JSON.stringify({
                action: "share_location",
                user_location: location,
                user_id: user.id,
                contacts: emergencyContacts
              }),
            });
            if (res.ok) {
              success = true;
              const data = await res.json();
              console.log("Location share result:", data);
            } else {
              console.error("Location share failed: Backend error");
            }
          } catch (err) {
            console.error("Location share failed:", err);
          } finally {
            setShowLocation(true);
            setIsSharingLocation(false);
            // Always show confirmation in chat, but indicate if there was an error
            const confirmMessage = {
              id: Date.now() + 1,
              text: success
                ? "Your location has been shared with your emergency contacts."
                : "Tried to share your location, but there was a problem alerting your contacts.",
              sender: "ai",
              timestamp: new Date().toISOString(),
            };
            setMessages(prev => [...prev, confirmMessage]);
          }
        },
        () => {
          setShowLocation(true);
          setIsSharingLocation(false);
        }
      );
    } else {
      setShowLocation(true);
      setIsSharingLocation(false);
    }
  };

  // Feedback collection
  const handleFeedbackSubmit = async (rating, comment = "") => {
    try {
      const res = await fetch("http://localhost:8000/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating: rating,
          comment: comment,
          user_id: user.id
        }),
      });
      const data = await res.json();
      setReflectionData(data.reflection);
      setShowFeedback(false);
      setShowReflection(true);
      setSessionActive(false);
    } catch (err) {
      console.error("Feedback submission failed:", err);
    }
  };

  // New Chat handler
  const handleNewChat = () => {
    setMessages([]);
    setInputMessage("");
    setSessionActive(true);
    if (onNewChat) onNewChat();
  };

  return (
    <div className="flex-1 flex flex-col bg-white">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">SHE-Guardian</h1>
            <p className="text-sm text-gray-500">
              Welcome back, {user?.name || "User"}! How can I help you today?
            </p>
          </div>
          <EmergencyButtons 
            onFakeCall={handleFakeCall}
            onAlert={handleAlert}
            onShareLocation={handleShareLocation}
            isAlerting={isAlerting}
            isSharingLocation={isSharingLocation}
          />
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">🛡️</span>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Welcome to SHE-Guardian
            </h3>
            <p className="text-gray-600 mb-4">
              I'm here to support you and help keep you safe. Feel free to chat with me about anything.
            </p>
            <div className="space-y-2 text-sm text-gray-500">
              <p>💬 Ask me anything - I'm here to listen and help</p>
              <p>🚨 Use emergency features if you feel unsafe</p>
              <p>📞 Fake call feature available for uncomfortable situations</p>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <MessageBubble
              key={message.id}
              sender={message.sender}
              text={message.text}
              timestamp={message.timestamp}
            />
          ))
        )}
        
        {isTyping && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 p-4">
        <div className="flex space-x-4">
          <div className="flex-1">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message..."
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
              rows="1"
              style={{ minHeight: "44px", maxHeight: "120px" }}
            />
          </div>
          <button
            onClick={sendMessage}
            disabled={!inputMessage.trim() || isTyping}
            className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Send
          </button>
        </div>
      </div>

      {/* Fake Call Simulator */}
      <FakeCallSimulator
        isOpen={showFakeCall}
        onClose={() => setShowFakeCall(false)}
        onCallEnd={handleCallEnd}
      />

      {/* Session end feedback */}
      {!sessionActive && (
        <div className="p-4 bg-gray-50 border-t">
          <button
            onClick={() => setShowFeedback(true)}
            className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 transition"
          >
            📝 End Session & Give Feedback
          </button>
        </div>
      )}

      {/* Modals */}
      {showAlert && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 shadow-lg text-center">
            <h2 className="text-lg font-bold mb-2">Contact Alerted</h2>
            <p className="mb-4">Your emergency contacts have been notified.</p>
            <button className="bg-blue-500 text-white px-4 py-2 rounded" onClick={() => setShowAlert(false)}>Close</button>
          </div>
        </div>
      )}
      
      {showLocation && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 shadow-lg text-center">
            <h2 className="text-lg font-bold mb-2">Location Shared</h2>
            <p className="mb-4">Your location has been shared with SHE-Guardian and emergency contacts.</p>
            <button className="bg-blue-500 text-white px-4 py-2 rounded" onClick={() => setShowLocation(false)}>Close</button>
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {showFeedback && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 shadow-lg text-center max-w-md">
            <h2 className="text-lg font-bold mb-4">How was your experience?</h2>
            <div className="flex justify-center gap-2 mb-4">
              {[1, 2, 3, 4, 5].map((rating) => (
                <button
                  key={rating}
                  onClick={() => handleFeedbackSubmit(rating)}
                  className="bg-blue-500 text-white px-3 py-2 rounded hover:bg-blue-600 transition"
                >
                  {rating}
                </button>
              ))}
            </div>
            <button className="bg-gray-500 text-white px-4 py-2 rounded" onClick={() => setShowFeedback(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Reflection Modal */}
      {showReflection && reflectionData && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 shadow-lg text-center max-w-lg">
            <h2 className="text-lg font-bold mb-4">Session Reflection</h2>
            <p className="mb-4">{reflectionData.reflection?.message || "Thank you for your feedback!"}</p>
            {reflectionData.conversation_summary && (
              <div className="text-sm text-gray-600 mb-4">
                <p>Messages: {reflectionData.conversation_summary.total_messages}</p>
                <p>Duration: {Math.round(reflectionData.conversation_summary.duration_minutes)} minutes</p>
                <p>Threat Level: {reflectionData.conversation_summary.threat_level}</p>
              </div>
            )}
            <button className="bg-blue-500 text-white px-4 py-2 rounded" onClick={() => setShowReflection(false)}>Close</button>
          </div>
        </div>
      )}

      {/* Contact Manager Modal */}
      <ContactManager 
        isOpen={showContactManager}
        onClose={() => setShowContactManager(false)}
        onContactsUpdate={setEmergencyContacts}
      />
    </div>
  );
}

// Add fade-in animation
// In your index.css or a global CSS file, add:
// @keyframes fadein { from { opacity: 0; } to { opacity: 1; } }
// .animate-fadein { animation: fadein 0.5s; } 