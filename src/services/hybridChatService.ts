import { localStorageService, type LocalMessage, type LocalRoom, type LocalRoomStats } from './localStorageService';
import { apiService, type ApiMessage, type ApiRoom, type ApiRoomStats } from './apiService';
import { detectEmotion } from './emotionService';

export interface HybridMessage {
  id: string;
  user: string;
  text: string;
  at: string;
  emotion?: string;
  isBot?: boolean;
}

export interface HybridRoom {
  id: string;
  name: string;
  description?: string;
  createdBy: string;
  isCustom: boolean;
  createdAt: string;
}

export interface HybridRoomStats {
  userCount: number;
  lastActivity: string;
}

class HybridChatService {
  private apiAvailable = false;
  private apiInitialized = false;

  // Initialize API connection
  async initializeDatabase(): Promise<boolean> {
    if (this.apiInitialized) return this.apiAvailable;
    
    try {
      // Test API connection first
      const apiConnected = await apiService.testConnection();
      if (!apiConnected) {
        console.log('⚠️ API server not available - using localStorage');
        this.apiAvailable = false;
        this.apiInitialized = true;
        return false;
      }

      // Test database connection through API
      const dbConnected = await apiService.testDatabaseConnection();
      if (dbConnected) {
        this.apiAvailable = true;
        console.log('✅ Neon PostgreSQL database connected via API!');
      } else {
        this.apiAvailable = false;
        console.log('⚠️ Database connection failed - using localStorage');
      }
    } catch (error) {
      console.log('⚠️ API connection failed - using localStorage:', error);
      this.apiAvailable = false;
    }
    
    this.apiInitialized = true;
    return this.apiAvailable;
  }

  // Get rooms from API or localStorage
  async getRooms(): Promise<{ emotionRooms: HybridRoom[], customRooms: HybridRoom[] }> {
    await this.initializeDatabase();
    
    if (this.apiAvailable) {
      try {
        const { emotionRooms, customRooms } = await apiService.getRooms();
        return {
          emotionRooms: emotionRooms.map(this.convertApiToHybridRoom),
          customRooms: customRooms.map(this.convertApiToHybridRoom)
        };
      } catch (error) {
        console.error('API getRooms failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    const { emotionRooms, customRooms } = localStorageService.getRooms();
    return {
      emotionRooms: emotionRooms.map(this.convertLocalToHybrid),
      customRooms: customRooms.map(this.convertLocalToHybrid)
    };
  }

  // Create room via API or localStorage
  async createRoom(name: string, description: string, createdBy: string): Promise<HybridRoom> {
    if (this.apiAvailable) {
      try {
        const room = await apiService.createRoom(name, description, createdBy);
        return this.convertApiToHybridRoom(room);
      } catch (error) {
        console.error('API createRoom failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    const room = localStorageService.createRoom(name, description, createdBy);
    return this.convertLocalToHybrid(room);
  }

  // Delete room via API or localStorage
  async deleteRoom(roomName: string): Promise<void> {
    if (this.apiAvailable) {
      try {
        await apiService.deleteRoom(roomName);
        return;
      } catch (error) {
        console.error('API deleteRoom failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    localStorageService.deleteRoom(roomName);
  }

  // Send message via API or localStorage
  async sendMessage(roomName: string, userName: string, messageText: string): Promise<HybridMessage> {
    // Detect emotion first
    const emotionResult = await detectEmotion(messageText);
    const emotion = emotionResult.confidence > 0.6 ? emotionResult.emotion : undefined;
    
    if (this.apiAvailable) {
      try {
        const message = await apiService.sendMessage(roomName, userName, messageText, emotion);
        return this.convertApiToHybridMessage(message);
      } catch (error) {
        console.error('API sendMessage failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    const message: LocalMessage = {
      id: Math.random().toString(36).slice(2),
      user: userName,
      text: messageText,
      at: new Date().toISOString(),
      emotion,
      isBot: false
    };
    
    localStorageService.addMessage(roomName, message);
    return this.convertLocalToHybridMessage(message);
  }

  // Get messages via API or localStorage
  async getMessages(roomName: string, limit: number = 50): Promise<HybridMessage[]> {
    if (this.apiAvailable) {
      try {
        const messages = await apiService.getMessages(roomName, limit);
        return messages.map(this.convertApiToHybridMessage);
      } catch (error) {
        console.error('API getMessages failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    const messages = localStorageService.getMessages(roomName);
    return messages.map(this.convertLocalToHybridMessage);
  }

  // Get room stats via API or localStorage
  async getRoomStats(): Promise<Record<string, HybridRoomStats>> {
    if (this.apiAvailable) {
      try {
        const stats = await apiService.getRoomStats();
        return stats;
      } catch (error) {
        console.error('API getRoomStats failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    const stats = localStorageService.getRoomStats();
    const hybridStats: Record<string, HybridRoomStats> = {};
    Object.keys(stats).forEach(roomName => {
      hybridStats[roomName] = {
        userCount: stats[roomName].userCount,
        lastActivity: stats[roomName].lastActivity
      };
    });
    return hybridStats;
  }

  // Join room via API or localStorage
  async joinRoom(roomName: string): Promise<void> {
    if (this.apiAvailable) {
      try {
        await apiService.joinRoom(roomName);
        return;
      } catch (error) {
        console.error('API joinRoom failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    localStorageService.updateRoomStats(roomName, {
      lastActivity: new Date().toISOString()
    });
  }

  // Check if room exists
  async checkRoomExists(roomName: string): Promise<boolean> {
    if (this.apiAvailable) {
      try {
        const { emotionRooms, customRooms } = await apiService.getRooms();
        const allRooms = [...emotionRooms, ...customRooms];
        return allRooms.some(room => room.name.toLowerCase() === roomName.toLowerCase());
      } catch (error) {
        console.error('API checkRoomExists failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    const { emotionRooms, customRooms } = localStorageService.getRooms();
    const allRooms = [...emotionRooms, ...customRooms];
    return allRooms.some(room => room.name.toLowerCase() === roomName.toLowerCase());
  }

  // Send bot message
  async sendBotMessage(roomName: string): Promise<HybridMessage> {
    const botMessages = [
      "Hope everyone is doing well today! 💙",
      "Remember, it's okay to feel what you're feeling",
      "This too shall pass ✨",
      "Sending positive vibes to everyone here",
      "You're not alone in this journey",
      "Take a deep breath, you've got this",
      "Every emotion is valid and important",
      "Thanks for sharing and being vulnerable",
      "This community is here for you 🤗",
      "One step at a time, one day at a time"
    ];

    const messageText = botMessages[Math.floor(Math.random() * botMessages.length)];
    
    if (this.apiAvailable) {
      try {
        const message = await apiService.sendMessage(roomName, "MoodBot", messageText, "supportive", true);
        return this.convertApiToHybridMessage(message);
      } catch (error) {
        console.error('API sendBotMessage failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    const message: LocalMessage = {
      id: Math.random().toString(36).slice(2),
      user: "MoodBot",
      text: messageText,
      at: new Date().toISOString(),
      emotion: "supportive",
      isBot: true
    };
    
    localStorageService.addMessage(roomName, message);
    return this.convertLocalToHybridMessage(message);
  }

  // Get API/database connection status
  isDatabaseAvailable(): boolean {
    return this.apiAvailable;
  }

  // Conversion helpers
  private convertApiToHybridRoom(room: ApiRoom): HybridRoom {
    return {
      id: room.id,
      name: room.name,
      description: room.description,
      createdBy: room.created_by,
      isCustom: room.is_custom,
      createdAt: room.created_at
    };
  }

  private convertLocalToHybrid(room: LocalRoom): HybridRoom {
    return {
      id: room.id,
      name: room.name,
      description: room.description,
      createdBy: room.createdBy,
      isCustom: room.isCustom,
      createdAt: room.createdAt
    };
  }

  private convertApiToHybridMessage(message: ApiMessage): HybridMessage {
    return {
      id: message.id,
      user: message.user_name,
      text: message.message_text,
      at: message.created_at,
      emotion: message.emotion,
      isBot: message.is_bot
    };
  }

  private convertLocalToHybridMessage(message: LocalMessage): HybridMessage {
    return {
      id: message.id,
      user: message.user,
      text: message.text,
      at: message.at,
      emotion: message.emotion,
      isBot: message.isBot
    };
  }
}

export const hybridChatService = new HybridChatService();