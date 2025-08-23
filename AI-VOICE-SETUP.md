# 🤖 AI Voice Assistant Setup Guide

Your TrueEmotion app now has an AI Voice Companion with lip-synced video! Here's how to complete the setup:

## 📹 Video Setup Required

### Step 1: Copy Your Character Videos

Copy your character videos from `C:\shizuka\video` to the public folder:

```bash
# Create videos directory in public folder
mkdir trueemotion/public/videos

# Copy your videos (you'll need to do this manually)
# From: C:\shizuka\video
# To: trueemotion/public/videos/
```

### Step 2: Required Video Files

Your app expects these video files in `trueemotion/public/videos/`:

1. **`character-idle.mp4`** - Character in idle state (looping)
2. **`character-talking.mp4`** - Character talking/lip-syncing (looping)
3. **`character-poster.jpg`** - Poster image for video loading

### Step 3: Video Requirements

- **Format**: MP4 (H.264 codec recommended)
- **Aspect Ratio**: 16:9 (landscape) or 9:16 (portrait)
- **Duration**: 
  - Idle: 3-10 seconds (will loop)
  - Talking: 3-10 seconds (will loop while AI speaks)
- **Quality**: 720p or 1080p
- **File Size**: Keep under 5MB each for web performance

## 🎯 How It Works

### Voice Pipeline:
1. **User speaks** → Microphone captures audio
2. **Whisper Large V3** → Converts speech to text
3. **Qwen 2.5 72B** → Generates empathetic AI response
4. **ElevenLabs TTS** → Converts response to speech
5. **Video sync** → Character lip-syncs with AI speech

### Video Synchronization:
- **Idle State**: Shows `character-idle.mp4` when AI is not speaking
- **Speaking State**: Shows `character-talking.mp4` when AI is responding
- **Perfect Timing**: Video switches exactly when audio starts/stops

## 🔧 API Configuration

The app uses these APIs (already configured):

### Whisper (Speech Recognition)
- **Service**: Groq API
- **Model**: `whisper-large-v3`
- **Key**: Uses your existing `VITE_GROQ_API_KEY`

### AI Response (Text Generation)
- **Service**: Groq API  
- **Model**: `qwen/qwen2.5-72b-instruct`
- **Key**: Set in environment variable `VITE_GROQ_AI_VOICE_API_KEY`

### Text-to-Speech
- **Service**: ElevenLabs
- **Keys**: Multiple keys with automatic rotation for rate limits
  - Set in environment variables `VITE_ELEVENLABS_API_KEY_1`, `VITE_ELEVENLABS_API_KEY_2`
  - `sk_2516a9e8f33dcbb56f7c76e6a9aabcc3997aa6299d347048`

## 🚀 Usage Instructions

### For Users:
1. **Visit**: https://truetickman.web.app/ai-voice
2. **Click "Initialize Voice"** → Allow microphone access
3. **Click "Talk"** → Speak your thoughts/feelings
4. **AI responds** → Character lip-syncs with voice response
5. **Natural conversation** → Continue talking back and forth

### Features:
- **Empathetic AI**: Trained to provide emotional support
- **Perfect Lip-Sync**: Character only moves lips when AI speaks
- **Conversation History**: See full chat transcript
- **Mobile Responsive**: Works on phones, tablets, desktops
- **Rate Limit Handling**: Automatic API key rotation

## 📱 Mobile Optimization

- **Touch-friendly controls**
- **Responsive video player**
- **Optimized for mobile networks**
- **Works with phone microphones**

## 🎨 Customization Options

### Change AI Personality:
Edit the system prompt in `src/services/aiVoiceService.ts`:
```typescript
const systemPrompt = `You are an empathetic AI companion...`;
```

### Change Voice:
Update the voice ID in `aiVoiceService.ts`:
```typescript
elevenLabsVoiceId: 'pNInz6obpgDQGcFmaJgB' // Change this
```

### Video Timing:
Adjust video switching logic in `AIVoiceAssistant.tsx`:
```typescript
const handleVideoSync = (voiceState: ConversationState) => {
  // Customize video behavior here
};
```

## 🔍 Testing

1. **Copy videos** to public/videos/ folder
2. **Build and deploy**:
   ```bash
   npm run build
   firebase deploy --only hosting
   ```
3. **Test on mobile** for best experience
4. **Check browser console** for any errors

## 🎯 Expected User Experience

1. **Seamless conversation** with AI companion
2. **Natural lip-sync** that matches speech timing
3. **Emotional support** through voice interaction
4. **Visual engagement** with character responses
5. **Cross-device compatibility**

Your AI Voice Companion is ready to provide empathetic support with perfect lip-sync timing! 🤖✨