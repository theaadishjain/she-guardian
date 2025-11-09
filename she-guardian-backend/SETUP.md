# SHE-Guardian Backend Setup

## Prerequisites
- Python 3.8+
- pip (Python package manager)

## Installation

1. **Clone the repository and navigate to the backend directory:**
   ```bash
   cd she-guardian-backend
   ```

2. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Set up environment variables:**
   Create a `.env` file in the backend directory with the following variables:
   ```env
   # Google Gemini API Key
   GOOGLE_API_KEY=your_google_api_key_here
   
   # JWT Secret Key (change this in production)
   SECRET_KEY=your-super-secret-key-change-in-production
   
   # Database URL (SQLite for development, PostgreSQL for production)
   DATABASE_URL=sqlite:///./she_guardian.db
   
   # Twilio Configuration (optional)
   TWILIO_ACCOUNT_SID=your_twilio_account_sid
   TWILIO_AUTH_TOKEN=your_twilio_auth_token
   TWILIO_PHONE_NUMBER=your_twilio_phone_number
   
   # SendGrid Configuration (optional)
   SENDGRID_API_KEY=your_sendgrid_api_key
   SENDGRID_FROM_EMAIL=your_verified_sender_email
   ```

4. **Get your Google Gemini API Key:**
   - Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Create a new API key
   - Add it to your `.env` file

5. **Run the application:**
   ```bash
   python main.py
   ```
   
   Or using uvicorn directly:
   ```bash
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

## Features

### 🔐 **User Authentication**
- **Registration**: Users can create accounts with email, password, and name
- **Login**: Secure JWT-based authentication
- **User-specific data**: Each user has their own chat history and contacts

### 💬 **Chat System**
- **Real-time chat**: Powered by Google Gemini AI
- **Threat detection**: Automatic threat level assessment
- **Chat history**: Persistent conversation storage
- **Session management**: Track conversation sessions

### 🚨 **Emergency Features**
- **Emergency contacts**: Manage trusted contacts
- **Alert system**: Send emergency alerts via SMS/email
- **Fake call**: Simulate incoming calls for safety
- **Location sharing**: Share location with emergency contacts

### 🛡️ **Safety Features**
- **Threat classification**: AI-powered threat assessment
- **Proactive monitoring**: Check for safety concerns
- **Emergency escalation**: Automatic emergency response
- **Reflection system**: Post-session safety analysis

## API Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `GET /auth/me` - Get current user info

### Chat
- `POST /chat` - Send message and get AI response
- `GET /chat/history` - Get user's chat history

### Emergency Contacts
- `GET /contacts` - Get user's emergency contacts
- `POST /contacts` - Add new emergency contact
- `DELETE /contacts/{id}` - Delete emergency contact

### Emergency Actions
- `POST /alert` - Send emergency alert to contacts
- `POST /escalate` - Handle emergency escalation

## Database Schema

The application uses SQLAlchemy with the following models:

- **User**: User accounts and authentication
- **ChatSession**: Chat conversation sessions
- **ChatMessage**: Individual chat messages
- **EmergencyContact**: User's emergency contacts

## Security Features

- **Password hashing**: Bcrypt password encryption
- **JWT tokens**: Secure authentication tokens
- **User isolation**: Each user can only access their own data
- **Input validation**: Pydantic model validation
- **CORS protection**: Configured for frontend access

## Development

### Running in Development Mode
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### API Documentation
Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

### Database
The application automatically creates the database and tables on first run. For production, consider using PostgreSQL instead of SQLite.

## Production Deployment

1. **Use a production database** (PostgreSQL recommended)
2. **Set a strong SECRET_KEY**
3. **Configure proper CORS settings**
4. **Use HTTPS in production**
5. **Set up proper logging**
6. **Configure environment variables securely**

## Troubleshooting

### Common Issues

1. **Import errors**: Make sure all dependencies are installed
2. **Database errors**: Check DATABASE_URL in .env file
3. **API key errors**: Verify GOOGLE_API_KEY is set correctly
4. **CORS errors**: Check frontend URL in CORS settings

### Logs
Check the console output for detailed error messages and debugging information 