# TrueEmotion - MoodWeave Platform

A comprehensive emotional wellness platform that helps users understand, track, and connect through their emotions.

## 🌟 Features

### Core Functionality
- **Emotion Detection**: AI-powered emotion recognition from text and voice
- **Emotion Chat Rooms**: Connect with others experiencing similar emotions
- **Personal Journal**: Private journaling with emotion tracking and analytics
- **Community Stories**: Share and discover emotional experiences
- **Mood Analytics**: Track emotional patterns and insights over time

### Technical Features
- **Hybrid Storage**: Database-first with localStorage fallback
- **Real-time Updates**: Live chat and instant notifications
- **Offline Support**: Works without internet connection
- **Privacy-First**: Complete data control and privacy options
- **Responsive Design**: Works on all devices

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL database (or use localStorage fallback)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/truetickman27-sudo/trueemotion.git
   cd trueemotion
   ```

2. **Install dependencies**
   ```bash
   # Frontend
   npm install
   
   # Backend
   cd server
   npm install
   ```

3. **Environment Setup**
   ```bash
   # Copy environment template
   cp server/.env.example server/.env
   
   # Add your database URL to server/.env
   DATABASE_URL=your_postgresql_connection_string
   ```

4. **Start the application**
   ```bash
   # Start backend server (Terminal 1)
   cd server
   npm start
   
   # Start frontend (Terminal 2)
   npm run dev
   ```

5. **Open your browser**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3001

## 🏗️ Architecture

### Frontend (React + TypeScript)
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with custom components
- **State Management**: React hooks and context
- **Routing**: React Router
- **UI Components**: Custom component library

### Backend (Node.js + Express)
- **Runtime**: Node.js with Express
- **Database**: PostgreSQL with connection pooling
- **API**: RESTful endpoints with proper error handling
- **Real-time**: WebSocket support for live features

### Key Services
- **Emotion Service**: AI-powered emotion detection
- **Hybrid Services**: Database-first with localStorage fallback
- **API Service**: Centralized API communication
- **Chat Service**: Real-time messaging system

## 📊 Database Schema

### Core Tables
- `users` - User profiles and authentication
- `stories` - Community story posts
- `story_comments` - Comments on stories
- `story_likes` - Story like tracking
- `journal_entries` - Personal journal entries
- `rooms` - Chat room definitions
- `messages` - Chat messages
- `room_stats` - Room activity statistics

## 🎯 Emotion Detection

MoodWeave uses a custom-trained emotion detection model:
- **Training Data**: 62,000+ emotion-labeled examples
- **Supported Emotions**: Happy, Sad, Angry, Fear, Surprise, Love, Calm, Excited, Grateful, Confused
- **Accuracy**: High-precision emotion classification
- **Privacy**: 100% offline processing, no external APIs

## 🔒 Privacy & Security

- **Data Ownership**: Users own their data completely
- **Offline-First**: Core features work without internet
- **No Tracking**: No analytics or user tracking
- **Secure Storage**: Encrypted data transmission
- **Privacy Controls**: Granular privacy settings

## 🛠️ Development

### Project Structure
```
trueemotion/
├── src/                    # Frontend source
│   ├── components/         # React components
│   ├── services/          # API and business logic
│   ├── pages/             # Route components
│   └── utils/             # Utility functions
├── server/                # Backend source
│   ├── server.js          # Main server file
│   └── .env               # Environment variables
├── public/                # Static assets
└── docs/                  # Documentation
```

### Available Scripts
```bash
# Frontend
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build

# Backend
npm start            # Start server
npm run dev          # Start with nodemon
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Emotion detection model trained on curated emotional text datasets
- UI components inspired by modern design systems
- Community-driven feature development

## 📞 Support

For support, email support@trueemotion.com or join our community discussions.

---

**Built with ❤️ for emotional wellness and human connection**