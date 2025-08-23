TrueEmotion – Tech Stack (AI, APIs, Data)

AI models and NLP
- Emotion detection: Local dataset-trained rule-based model (no external AI calls). Source: src/services/emotionService.ts
- Chat generation (MoodBot): Groq OpenAI-compatible API
  - Primary model: moonshotai/kimi-k2-instruct (via https://api.groq.com/openai/v1/chat/completions)
  - Voice assistant chat: Groq-hosted Llama 3 70B (configurable; docs also mention Qwen 2.5 72B)
- Speech-to-Text (STT): Whisper large v3 via Groq (https://api.groq.com/openai/v1/audio/transcriptions)
- Text-to-Speech (TTS): ElevenLabs API, with fallbacks to Puter.js TTS and browser speechSynthesis

Media/Content APIs
- YouTube Data API v3: Mood-based video recommendations. Source: src/services/youtubeService.ts
- Giphy API: Emotion-matched GIFs. Source: src/services/emotionService.ts

Data layers and storage
- Firebase Realtime Database (primary real-time chat)
  - Features: rooms, messages, heartbeats/active users, room stats
  - Optional cleanup: Firebase Cloud Functions v2 scheduler (functions/src/messageCleanup.ts)
  - Client config: src/config/firebase.ts; client service: src/services/realTimeChatService.ts
- Appwrite Database (journals and stories)
  - Collections: journals, stories, users
  - Client config: src/config/appwrite.ts; services: src/services/appwriteJournalService.ts, src/services/appwriteStoriesService.ts
- Local persistence modes
  - GlobalChat (world chat): localStorage-backed realtime simulation. Source: src/services/globalChatService.ts
  - Simulated database (offline/demo): localStorage tables. Source: src/services/simulatedDatabaseService.ts
  - Privacy chat mode: in-memory only, no storage. Source: src/services/privacyChatService.ts

Serverless/Backend
- Firebase Cloud Functions v2 (Node/TS) for scheduled/HTTP cleanup of old messages. Source: functions/src/messageCleanup.ts
- Experimental sample present for Genkit + Vertex AI (Gemini 2.0 Flash) in functions/lib (not required by app)

Environment variables (representative)
- AI/Media: VITE_GROQ_API_KEY, VITE_MOONSHOT_API_KEY, VITE_GIPHY_API_KEY, VITE_YOUTUBE_API_KEY
- Firebase: VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_DATABASE_URL, VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_STORAGE_BUCKET, VITE_FIREBASE_MESSAGING_SENDER_ID, VITE_FIREBASE_APP_ID
- Appwrite: VITE_APPWRITE_ENDPOINT, VITE_APPWRITE_PROJECT_ID

Notes
- Emotion detection runs fully local for speed and privacy; AI calls are used for conversational responses and voice assistant.
- Real-time chat can operate in three modes: Firebase-backed, global/localStorage, and privacy in-memory.
- TTS falls back gracefully: ElevenLabs → Puter.js → browser speech synthesis.