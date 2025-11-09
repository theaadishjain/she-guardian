import React, { useState, useEffect } from "react";
import ChatWindow from "./components/ChatWindow";
import Sidebar from "./components/Sidebar";
import Auth from "./components/Auth";
import "./index.css";

function App() {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [chatHistory, setChatHistory] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  // Helper to wrap fetch and auto-logout on 401
  const authFetch = async (...args) => {
    const response = await fetch(...args);
    if (response.status === 401) {
      handleLogout();
      setSessionExpired(true);
      throw new Error('Session expired');
    }
    return response;
  };

  useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");
    
    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
      setIsAuthenticated(true);
    }
    
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchChatHistory();
    }
  }, [isAuthenticated, user]);

  const fetchChatHistory = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await authFetch("http://localhost:8000/chat/history", {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const history = await response.json();
        setChatHistory(history);
        if (history.length > 0) {
          setSelectedSession(history[0]);
        } else {
          setSelectedSession(null);
        }
      }
    } catch (error) {
      if (error.message !== 'Session expired') {
        console.log("Error loading chat history:", error);
      }
    }
  };

  const handleLogin = (userData) => {
    setUser(userData);
    setIsAuthenticated(true);
    setSessionExpired(false);
    fetchChatHistory();
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setIsAuthenticated(false);
    setChatHistory([]);
    setSelectedSession(null);
  };

  const handleSelectSession = (session) => {
    setSelectedSession(session);
  };

  const handleNewChat = async () => {
    const token = localStorage.getItem("token");
    // End current session
    await authFetch("http://localhost:8000/chat/end", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    // Start new session
    let newSession = null;
    const response = await authFetch("http://localhost:8000/chat/start", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (response.ok) {
      newSession = await response.json();
    }
    await fetchChatHistory();
    if (newSession) {
      setSelectedSession(newSession);
    } else {
      setSelectedSession(null);
    }
  };

  const handleDeleteSession = async (session) => {
    const token = localStorage.getItem("token");
    await authFetch(`http://localhost:8000/chat/session/${session.session_id}`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    await fetchChatHistory();
    // If the deleted session was selected, select the first available session
    if (selectedSession && selectedSession.session_id === session.session_id) {
      if (chatHistory.length > 1) {
        setSelectedSession(chatHistory.find(s => s.session_id !== session.session_id));
      } else {
        setSelectedSession(null);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading SHE-Guardian...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Auth onLogin={handleLogin} sessionExpired={sessionExpired} />;
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar for desktop, collapsible on mobile */}
      <Sidebar
        user={user}
        onLogout={handleLogout}
        chatHistory={chatHistory}
        onSelectSession={handleSelectSession}
        onNewChat={handleNewChat}
        onDeleteSession={handleDeleteSession}
      />
      <div className="flex-1 flex flex-col">
        {/* Mobile sidebar toggle */}
        <div className="md:hidden p-2">
          <button
            className="text-gray-700 px-3 py-2 rounded hover:bg-gray-200"
            onClick={() => setSidebarOpen((o) => !o)}
          >
            ☰ Menu
          </button>
        </div>
        <ChatWindow
          user={user}
          selectedSession={selectedSession}
          onNewChat={handleNewChat}
        />
      </div>
    </div>
  );
}

export default App; 