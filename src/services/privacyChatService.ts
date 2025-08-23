import { detectEmotion } from './emotionService';

export interface ChatMessage {
  id: string;
  user: string;
  text: string;
  at: string;
  emotion?: string;
  isBot?: boolean;
}

export interface ChatRoom {
  id: string;
  name: string;
  description?: string;
  createdBy: string;
  isCustom: boolean;
  createdAt: string;
}

export interface RoomStats {
  userCount: number;
  lastActivity: string;
}

// In-memory storage for current session only
class PrivacyChatService {
  private sessionMessages: Record<string, ChatMessage[]> = {};
  private sessionRooms: ChatRoom[] = [];
  private sessionStats: Record<string, RoomStats> = {};
  private initialized = false;

  // Initialize with default emotion rooms (no database needed)
  async initialize(): Promise<boolean> {
    if (this.initialized) return true;

    // Create default emotion rooms
    const emotionRooms = [
      'happy', 'sad', 'angry', 'fear', 'surprise', 
      'love', 'calm', 'excited', 'grateful', 'confused'
    ];

    emotionRooms.forEach(emotion => {
      const room: ChatRoom = {
        id: `emotion-${emotion}`,
        name: emotion,
        description: `Share your ${emotion} feelings in a supportive environment`,
        createdBy: 'system',
        isCustom: false,
        createdAt: new Date().toISOString()
      };
      this.sessionRooms.push(room);
      this.sessionMessages[emotion] = [];
      this.sessionStats[emotion] = {
        userCount: 0,
        lastActivity: new Date().toISOString()
      };
    });

    // Load custom rooms from localStorage (room metadata only, not messages)
    const savedCustomRooms = localStorage.getItem('moodweave-custom-rooms');
    if (savedCustomRooms) {
      try {
        const customRooms = JSON.parse(savedCustomRooms);
        customRooms.forEach((room: ChatRoom) => {
          this.sessionRooms.push(room);
          this.sessionMessages[room.name] = [];
          this.sessionStats[room.name] = {
            userCount: 0,
            lastActivity: room.createdAt
          };
        });
      } catch (error) {
        console.error('Failed to load custom rooms:', error);
      }
    }

    this.initialized = true;
    console.log('✅ Privacy-focused chat service initialized (no database storage)');
    return true;
  }

  // Get rooms (emotion + custom)
  async getRooms(): Promise<{ emotionRooms: ChatRoom[], customRooms: ChatRoom[] }> {
    await this.initialize();
    
    const emotionRooms = this.sessionRooms.filter(room => !room.isCustom);
    const customRooms = this.sessionRooms.filter(room => room.isCustom);
    
    return { emotionRooms, customRooms };
  }

  // Create custom room (save metadata to localStorage, messages stay in memory)
  async createRoom(name: string, description: string, createdBy: string): Promise<ChatRoom> {
    await this.initialize();

    const room: ChatRoom = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: name.trim(),
      description: description.trim() || `A custom room for ${name}`,
      createdBy,
      isCustom: true,
      createdAt: new Date().toISOString()
    };

    this.sessionRooms.push(room);
    this.sessionMessages[room.name] = [];
    this.sessionStats[room.name] = {
      userCount: 0,
      lastActivity: room.createdAt
    };

    // Save custom rooms metadata to localStorage (not messages)
    const customRooms = this.sessionRooms.filter(r => r.isCustom);
    localStorage.setItem('moodweave-custom-rooms', JSON.stringify(customRooms));

    return room;
  }

  // Delete custom room
  async deleteRoom(roomName: string): Promise<void> {
    this.sessionRooms = this.sessionRooms.filter(room => room.name !== roomName);
    delete this.sessionMessages[roomName];
    delete this.sessionStats[roomName];

    // Update localStorage
    const customRooms = this.sessionRooms.filter(r => r.isCustom);
    localStorage.setItem('moodweave-custom-rooms', JSON.stringify(customRooms));
  }

  // Send message (stored only in memory for current session)
  async sendMessage(roomName: string, userName: string, messageText: string): Promise<ChatMessage> {
    await this.initialize();

    // Detect emotion
    const emotionResult = await detectEmotion(messageText);
    const emotion = emotionResult.confidence > 0.6 ? emotionResult.emotion : undefined;

    const message: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      user: userName,
      text: messageText,
      at: new Date().toISOString(),
      emotion,
      isBot: false
    };

    // Store in memory only
    if (!this.sessionMessages[roomName]) {
      this.sessionMessages[roomName] = [];
    }
    this.sessionMessages[roomName].push(message);

    // Update room stats
    this.sessionStats[roomName] = {
      userCount: Math.max(1, this.sessionStats[roomName]?.userCount || 1),
      lastActivity: message.at
    };

    // Track user stats if profile system is available
    try {
      const { userProfileService } = await import('./userProfileService');
      if (userProfileService.getCurrentProfile()) {
        await userProfileService.trackMessage(emotion);
      }
    } catch (error) {
      // Profile service not available, continue without tracking
    }

    // Keep only last 100 messages per room to prevent memory issues
    if (this.sessionMessages[roomName].length > 100) {
      this.sessionMessages[roomName] = this.sessionMessages[roomName].slice(-100);
    }

    return message;
  }

  // Send bot message using intelligent AI
  async sendBotMessage(roomName: string): Promise<ChatMessage> {
    await this.initialize();

    try {
      // Get recent messages for context
      const recentMessages = this.getMessagesSync(roomName, 5);
      const recentTexts = recentMessages
        .filter(msg => !msg.isBot)
        .slice(-3)
        .map(msg => `${msg.user}: ${msg.text}`);

      // Import bot service dynamically
      const { botService } = await import('./botService');
      
      // Generate intelligent response
      const botResponse = await botService.generateBotResponse(roomName, recentTexts);

      const message: ChatMessage = {
        id: `bot-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        user: "MoodBot 🤖",
        text: botResponse.message,
        at: new Date().toISOString(),
        emotion: botResponse.emotion || roomName,
        isBot: true
      };

      // Store in memory only
      if (!this.sessionMessages[roomName]) {
        this.sessionMessages[roomName] = [];
      }
      this.sessionMessages[roomName].push(message);

      // Update room stats
      this.sessionStats[roomName] = {
        userCount: Math.max(1, this.sessionStats[roomName]?.userCount || 1),
        lastActivity: message.at
      };

      return message;

    } catch (error) {
      console.error('Error generating bot message:', error);
      
      // Fallback to simple messages
      const fallbackMessages = [
        "Hope everyone is doing well today! 💙",
        "Remember, it's okay to feel what you're feeling",
        "This too shall pass ✨",
        "Sending positive vibes to everyone here",
        "You're not alone in this journey",
        "Take a deep breath, you've got this",
        "Every emotion is valid and important"
      ];

      const message: ChatMessage = {
        id: `bot-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        user: "MoodBot 🤖",
        text: fallbackMessages[Math.floor(Math.random() * fallbackMessages.length)],
        at: new Date().toISOString(),
        emotion: "supportive",
        isBot: true
      };

      if (!this.sessionMessages[roomName]) {
        this.sessionMessages[roomName] = [];
      }
      this.sessionMessages[roomName].push(message);

      return message;
    }
  }

  // Get messages (from memory only)
  async getMessages(roomName: string, limit: number = 50): Promise<ChatMessage[]> {
    await this.initialize();
    return this.getMessagesSync(roomName, limit);
  }

  private getMessagesSync(roomName: string, limit: number = 50): ChatMessage[] {
    const messages = this.sessionMessages[roomName] || [];
    return messages.slice(-limit);
  }

  // Get room stats
  async getRoomStats(): Promise<Record<string, RoomStats>> {
    await this.initialize();
    return { ...this.sessionStats };
  }

  // Join room (update stats only)
  async joinRoom(roomName: string): Promise<void> {
    await this.initialize();
    
    if (this.sessionStats[roomName]) {
      this.sessionStats[roomName] = {
        userCount: Math.max(1, this.sessionStats[roomName].userCount + 1),
        lastActivity: new Date().toISOString()
      };
    }

    // Track room joined if profile system is available
    try {
      const { userProfileService } = await import('./userProfileService');
      if (userProfileService.getCurrentProfile()) {
        await userProfileService.trackRoomJoined();
      }
    } catch (error) {
      // Profile service not available, continue without tracking
    }
  }

  // Leave room (update stats only)
  async leaveRoom(roomName: string): Promise<void> {
    if (this.sessionStats[roomName]) {
      this.sessionStats[roomName] = {
        userCount: Math.max(0, this.sessionStats[roomName].userCount - 1),
        lastActivity: new Date().toISOString()
      };
    }
  }

  // Check if room exists
  async checkRoomExists(roomName: string): Promise<boolean> {
    await this.initialize();
    return this.sessionRooms.some(room => room.name.toLowerCase() === roomName.toLowerCase());
  }

  // Get connection status (always true for privacy mode)
  isDatabaseAvailable(): boolean {
    return false; // Intentionally false to indicate no database storage
  }

  // Clear all session data (privacy feature)
  clearSessionData(): void {
    this.sessionMessages = {};
    this.sessionStats = {};
    console.log('🗑️ All chat messages cleared from memory for privacy');
  }

  // Get privacy info
  getPrivacyInfo(): string {
    const totalMessages = Object.values(this.sessionMessages).reduce((sum, msgs) => sum + msgs.length, 0);
    return `Privacy Mode: ${totalMessages} messages in memory (session only), 0 messages in database`;
  }
}

export const privacyChatService = new PrivacyChatService();