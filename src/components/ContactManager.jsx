import React, { useState, useEffect } from "react";

export default function ContactManager({ isOpen, onClose, onContactsUpdate }) {
  const [contacts, setContacts] = useState([
    { id: 1, name: "Mom", phone: "+1234567890", email: "mom@example.com", isPrimary: true },
    { id: 2, name: "Best Friend", phone: "+0987654321", email: "friend@example.com", isPrimary: false },
  ]);
  const [editingContact, setEditingContact] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    isPrimary: false
  });

  useEffect(() => {
    // Load contacts from localStorage
    const savedContacts = localStorage.getItem("emergencyContacts");
    if (savedContacts) {
      const parsedContacts = JSON.parse(savedContacts);
      setContacts(parsedContacts);
    }
  }, []);

  // Sync with parent component when contacts change
  useEffect(() => {
    if (onContactsUpdate) {
      onContactsUpdate(contacts);
    }
  }, [contacts, onContactsUpdate]);

  const saveContacts = (newContacts) => {
    setContacts(newContacts);
    localStorage.setItem("emergencyContacts", JSON.stringify(newContacts));
    if (onContactsUpdate) {
      onContactsUpdate(newContacts);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      alert("Please provide a name for the contact");
      return;
    }
    
    if (!formData.phone.trim() && !formData.email.trim()) {
      alert("Please provide at least a phone number or email address");
      return;
    }
    
    // Basic validation for phone number (if provided)
    if (formData.phone.trim() && !/^[\+]?[1-9][\d]{0,15}$/.test(formData.phone.replace(/\s/g, ''))) {
      alert("Please enter a valid phone number");
      return;
    }
    
    // Basic validation for email (if provided)
    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      alert("Please enter a valid email address");
      return;
    }

    if (editingContact) {
      // Update existing contact
      const updatedContacts = contacts.map(contact =>
        contact.id === editingContact.id ? { ...formData, id: contact.id } : contact
      );
      saveContacts(updatedContacts);
      setEditingContact(null);
    } else {
      // Add new contact
      const newContact = {
        ...formData,
        id: Date.now()
      };
      saveContacts([...contacts, newContact]);
    }

    setFormData({ name: "", phone: "", email: "", isPrimary: false });
  };

  const handleEdit = (contact) => {
    setEditingContact(contact);
    setFormData(contact);
  };

  const handleDelete = (contactId) => {
    if (window.confirm("Are you sure you want to delete this contact?")) {
      const updatedContacts = contacts.filter(contact => contact.id !== contactId);
      saveContacts(updatedContacts);
    }
  };

  const handleCancel = () => {
    setEditingContact(null);
    setFormData({ name: "", phone: "", email: "", isPrimary: false });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 shadow-lg max-w-md w-full max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold">Emergency Contacts</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">✕</button>
        </div>

        {/* Contact Form */}
        <form onSubmit={handleSubmit} className="mb-6 p-4 bg-gray-50 rounded">
          <h3 className="font-semibold mb-3">
            {editingContact ? "Edit Contact" : "Add New Contact"}
          </h3>
          
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Name *"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-200"
              required
            />
            
            <input
              type="tel"
              placeholder="Phone Number"
              value={formData.phone}
              onChange={(e) => setFormData({...formData, phone: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
            
            <input
              type="email"
              placeholder="Email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
            
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.isPrimary}
                onChange={(e) => setFormData({...formData, isPrimary: e.target.checked})}
                className="mr-2"
              />
              Primary Contact (will be contacted first)
            </label>
          </div>

          <div className="flex gap-2 mt-4">
            <button
              type="submit"
              className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
            >
              {editingContact ? "Update" : "Add"}
            </button>
            {editingContact && (
              <button
                type="button"
                onClick={handleCancel}
                className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Contacts List */}
        <div className="space-y-3">
          <h3 className="font-semibold">Your Contacts</h3>
          {contacts.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No emergency contacts added yet.</p>
          ) : (
            contacts.map(contact => (
              <div key={contact.id} className="p-3 border border-gray-200 rounded flex justify-between items-center">
                <div>
                  <div className="font-semibold">
                    {contact.name}
                    {contact.isPrimary && <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Primary</span>}
                  </div>
                  {contact.phone && <div className="text-sm text-gray-600">{contact.phone}</div>}
                  {contact.email && <div className="text-sm text-gray-600">{contact.email}</div>}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(contact)}
                    className="text-blue-500 hover:text-blue-700 text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(contact.id)}
                    className="text-red-500 hover:text-red-700 text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-6 text-center">
          <button
            onClick={onClose}
            className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
} 