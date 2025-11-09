import React, { useState, useEffect } from "react";
import ContactManager from "./ContactManager";
import EmergencyButtons from "./EmergencyButtons";

export default function Sidebar({ user, onLogout, chatHistory, onSelectSession, onNewChat, onDeleteSession }) {
  const [activeTab, setActiveTab] = useState("chat");
  const [showContactManager, setShowContactManager] = useState(false);
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    if (chatHistory) {
      setSessions(chatHistory);
    }
  }, [chatHistory]);

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to logout?")) {
      onLogout();
    }
  };

  const handleSessionClick = (session) => {
    if (onSelectSession) onSelectSession(session);
  };

  const handleDeleteSession = (session, e) => {
    e.stopPropagation(); // Prevent selecting the session
    if (window.confirm("Delete this chat session?")) {
      if (onDeleteSession) onDeleteSession(session);
    }
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden md:flex md:w-80 lg:w-96 flex-col bg-white border-r border-gray-200">
        {/* User Profile Section */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
              <span className="text-purple-600 font-semibold text-lg">
                {user?.name?.charAt(0) || "U"}
              </span>
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900">{user?.name || "User"}</h3>
              <p className="text-sm text-gray-500">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              title="Logout"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab("chat")}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === "chat"
                ? "text-purple-600 border-b-2 border-purple-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            💬 Chat
          </button>
          <button
            onClick={() => setActiveTab("contacts")}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === "contacts"
                ? "text-purple-600 border-b-2 border-purple-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            👥 Contacts
          </button>
          <button
            onClick={() => setActiveTab("emergency")}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === "emergency"
                ? "text-purple-600 border-b-2 border-purple-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            🚨 Emergency
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === "chat" && (
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center justify-between">
                Chat History
                <button
                  onClick={onNewChat}
                  className="ml-2 px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-xs"
                >
                  + New Chat
                </button>
              </h3>
              <div className="space-y-3">
                {sessions && sessions.length > 0 ? (
                  sessions.map((session) => (
                    <div
                      key={session.session_id}
                      className="p-3 bg-purple-50 rounded-lg cursor-pointer hover:bg-purple-100 group flex items-center justify-between"
                      onClick={() => handleSessionClick(session)}
                    >
                      <div className="flex-1">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-purple-700">Session {session.session_id}</span>
                          <span className="text-xs text-gray-500">{new Date(session.session_start).toLocaleString()}</span>
                        </div>
                        <div className="text-xs text-gray-500">
                          {session.threat_level ? `Threat: ${session.threat_level}` : "No threat"}
                        </div>
                      </div>
                      <button
                        className="ml-2 text-gray-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Delete chat session"
                        onClick={(e) => handleDeleteSession(session, e)}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))
                ) : (
                <div className="p-3 bg-purple-50 rounded-lg">
                  <p className="text-sm text-purple-700">
                    Your chat history will appear here. Each conversation is saved securely for your safety.
                  </p>
                </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "contacts" && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Emergency Contacts</h3>
                <button
                  onClick={() => setShowContactManager(true)}
                  className="text-purple-600 hover:text-purple-700 text-sm font-medium"
                >
                  Manage
                </button>
              </div>
              <div className="space-y-3">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">
                    Add emergency contacts to quickly alert them in case of danger.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "emergency" && (
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Emergency Tools</h3>
              <EmergencyButtons />
            </div>
          )}
        </div>

        {/* Safety Tips */}
        <div className="p-6 border-t border-gray-200">
          <h4 className="text-sm font-medium text-gray-900 mb-3">💡 Safety Tips</h4>
          <div className="space-y-2 text-xs text-gray-600">
            <p>• Trust your instincts - if something feels wrong, it probably is</p>
            <p>• Share your location with trusted contacts</p>
            <p>• Keep emergency contacts updated</p>
            <p>• Use the fake call feature if you feel unsafe</p>
          </div>
        </div>
      </div>

      {/* Contact Manager Modal */}
      {showContactManager && (
        <ContactManager
          isOpen={showContactManager}
          onClose={() => setShowContactManager(false)}
        />
      )}
    </>
  );
} 