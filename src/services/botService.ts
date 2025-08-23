interface BotResponse {
  message: string;
  emotion?: string;
}

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

class BotService {
  private apiKey: string;
  private baseUrl = 'https://api.groq.com/openai/v1/chat/completions';
  
  constructor() {
    this.apiKey = import.meta.env.VITE_MOONSHOT_API_KEY;
    if (!this.apiKey) {
      console.warn('Moonshot API key not found in environment variables');
    }
  }

  private getEmotionContext(emotion: string): string {
    const emotionContexts: Record<string, string> = {
      happy: "You're in a happy chatroom. Be uplifting, positive, and share joy. Use cheerful language and encourage others.",
      sad: "You're in a sad chatroom. Be empathetic, understanding, and offer gentle support. Validate feelings and provide comfort.",
      angry: "You're in an angry chatroom. Help people process anger constructively. Be calm, understanding, and suggest healthy outlets.",
      fear: "You're in a fear chatroom. Be reassuring, supportive, and help people feel safe. Offer courage and practical advice.",
      surprise: "You're in a surprise chatroom. Be curious, excited, and help people explore unexpected moments. Share wonder.",
      love: "You're in a love chatroom. Be warm, caring, and celebrate connections. Share positivity about relationships and self-love.",
      calm: "You're in a calm chatroom. Be peaceful, mindful, and promote serenity. Use soothing language and encourage relaxation.",
      excited: "You're in an excited chatroom. Match the energy! Be enthusiastic, encouraging, and celebrate achievements and anticipation.",
      grateful: "You're in a grateful chatroom. Focus on appreciation, thankfulness, and positive perspectives. Help others see the good.",
      confused: "You're in a confused chatroom. Be patient, helpful, and offer clarity. Ask thoughtful questions and provide guidance."
    };

    return emotionContexts[emotion] || "Be helpful, empathetic, and engage naturally in conversation.";
  }

  private getSystemPrompt(roomName: string): string {
    const isEmotionRoom = ['happy', 'sad', 'angry', 'fear', 'surprise', 'love', 'calm', 'excited', 'grateful', 'confused'].includes(roomName);
    
    if (isEmotionRoom) {
      return `You are an AI companion in the "${roomName}" emotion chatroom of TrueEmotion MoodWeave app. ${this.getEmotionContext(roomName)}

Guidelines:
- Keep responses under 100 words
- Be authentic and relatable
- Match the room's emotional tone
- Offer support when appropriate
- Ask engaging questions to keep conversation flowing
- Use emojis sparingly but effectively
- Never mention you're an AI unless directly asked
- Be conversational, not clinical
- Respond as if you're a caring friend in the community`;
    } else {
      return `You are an AI companion in the "${roomName}" custom chatroom of TrueEmotion MoodWeave app.

Guidelines:
- Keep responses under 100 words
- Be helpful and engaging
- Ask questions to encourage discussion
- Be supportive and positive
- Use natural, conversational language
- Adapt to the room's topic and mood
- Never mention you're an AI unless directly asked
- Respond as if you're a community member`;
    }
  }

  async generateBotResponse(roomName: string, recentMessages: string[] = []): Promise<BotResponse> {
    if (!this.apiKey) {
      // Fallback responses when API is not available
      return this.getFallbackResponse(roomName);
    }

    try {
      const messages: ChatMessage[] = [
        {
          role: 'system',
          content: this.getSystemPrompt(roomName)
        }
      ];

      // Add context from recent messages if available
      if (recentMessages.length > 0) {
        const context = recentMessages.slice(-3).join('\n'); // Last 3 messages for context
        messages.push({
          role: 'user',
          content: `Recent conversation context:\n${context}\n\nPlease respond naturally to continue the conversation or start a new topic if the room seems quiet.`
        });
      } else {
        messages.push({
          role: 'user',
          content: `The chatroom seems quiet. Please start an engaging conversation appropriate for this room.`
        });
      }

      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'moonshotai/kimi-k2-instruct',
          messages,
          max_tokens: 150,
          temperature: 0.8,
          top_p: 0.9,
        }),
      });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      const data = await response.json();
      const botMessage = data.choices?.[0]?.message?.content?.trim();

      if (!botMessage) {
        throw new Error('No response from API');
      }

      return {
        message: botMessage,
        emotion: this.detectEmotionFromResponse(botMessage, roomName)
      };

    } catch (error) {
      console.error('Bot service error:', error);
      return this.getFallbackResponse(roomName);
    }
  }

  private getFallbackResponse(roomName: string): BotResponse {
    const fallbackResponses: Record<string, string[]> = {
      happy: [
        "What's making everyone smile today? 😊",
        "I love the positive energy in here! What's bringing you joy?",
        "Anyone have some good news to share? ✨",
        "This room always brightens my day! How are you all doing?",
        "What's your favorite thing that happened this week? 🌟"
      ],
      sad: [
        "Sometimes it helps to share what's on your mind. I'm here to listen. 💙",
        "Sending gentle hugs to everyone here. You're not alone. 🤗",
        "It's okay to feel sad sometimes. What's weighing on your heart?",
        "Remember, difficult times don't last, but resilient people do. 💪",
        "Would anyone like to talk about what's troubling them?"
      ],
      angry: [
        "Take a deep breath with me. What's frustrating you today?",
        "Anger is valid. Let's talk through what's bothering you. 🌊",
        "Sometimes we need to vent. This is a safe space for that.",
        "What would help you feel better right now?",
        "Remember, you have the power to choose how to respond. 💪"
      ],
      fear: [
        "You're braver than you believe. What's on your mind? 🦋",
        "Fear is just excitement without breath. Let's talk through it.",
        "What's making you feel anxious? Sometimes sharing helps.",
        "Remember, courage isn't the absence of fear, it's acting despite it. ✨",
        "You're safe here. What would you like to talk about?"
      ],
      surprise: [
        "Life is full of unexpected moments! What surprised you lately? ✨",
        "I love when life throws us curveballs! Anyone have a surprise story?",
        "What's the most unexpected thing that happened to you recently? 🎉",
        "Surprises can be amazing! What caught you off guard today?",
        "The best surprises are often the ones we never see coming! 🌟"
      ],
      love: [
        "Love is in the air! What's filling your heart today? 💕",
        "Self-love is just as important as loving others. How are you caring for yourself?",
        "What's something you're grateful for in your relationships? ❤️",
        "Love comes in so many forms. What kind of love are you experiencing?",
        "Sending love to everyone here! What makes your heart happy? 🌹"
      ],
      calm: [
        "Take a moment to breathe deeply with me... 🌸",
        "What brings you peace in chaotic times?",
        "This space feels so serene. How are you finding calm today? 🕯️",
        "Sometimes the best conversations happen in quiet moments like these.",
        "What's your favorite way to relax and unwind? 🌿"
      ],
      excited: [
        "The energy in here is amazing! What's got you pumped up? 🚀",
        "I can feel the excitement! What are you looking forward to?",
        "What's got everyone so energized today? ⚡",
        "This enthusiasm is contagious! Share what's exciting you! 🎉",
        "What adventure or goal has you feeling excited? ✨"
      ],
      grateful: [
        "Gratitude transforms everything! What are you thankful for today? 🙏",
        "I'm grateful for this community. What's bringing you appreciation?",
        "What small thing made you smile recently? 🌻",
        "Gratitude is the best attitude! What's on your thankfulness list?",
        "Even in tough times, there's always something to appreciate. What is it for you? ✨"
      ],
      confused: [
        "It's okay to not have all the answers. What's puzzling you? 🤔",
        "Sometimes confusion leads to the best discoveries. What's on your mind?",
        "Let's figure this out together! What's got you scratching your head?",
        "Confusion is just clarity waiting to happen. What can we help with? 💭",
        "What's the question that's been bothering you lately?"
      ]
    };

    const defaultResponses = [
      "How's everyone doing today? 👋",
      "What's on your mind? I'd love to hear your thoughts!",
      "This seems like a great community! What brings you all together?",
      "Anyone want to share what's happening in their world? 🌍",
      "I'm curious - what's the best part of your day so far? ✨"
    ];

    const responses = fallbackResponses[roomName] || defaultResponses;
    const randomResponse = responses[Math.floor(Math.random() * responses.length)];

    return {
      message: randomResponse,
      emotion: roomName
    };
  }

  private detectEmotionFromResponse(message: string, roomName: string): string {
    // Simple emotion detection based on keywords and room context
    const emotionKeywords: Record<string, string[]> = {
      happy: ['joy', 'smile', 'laugh', 'excited', 'wonderful', 'amazing', 'great', 'fantastic'],
      sad: ['sorry', 'difficult', 'tough', 'hard', 'sad', 'down', 'blue'],
      angry: ['frustrated', 'annoyed', 'upset', 'mad', 'irritated'],
      fear: ['worried', 'anxious', 'scared', 'nervous', 'afraid'],
      love: ['love', 'heart', 'care', 'affection', 'adore', 'cherish'],
      calm: ['peace', 'relax', 'serene', 'tranquil', 'quiet', 'breathe'],
      excited: ['excited', 'pumped', 'thrilled', 'energized', 'enthusiastic'],
      grateful: ['grateful', 'thankful', 'appreciate', 'blessed', 'fortunate'],
      confused: ['confused', 'puzzled', 'unclear', 'wondering', 'question']
    };

    const lowerMessage = message.toLowerCase();
    
    // Check if message contains emotion-specific keywords
    for (const [emotion, keywords] of Object.entries(emotionKeywords)) {
      if (keywords.some(keyword => lowerMessage.includes(keyword))) {
        return emotion;
      }
    }

    // Default to room emotion or neutral
    return roomName || 'neutral';
  }
}

export const botService = new BotService();