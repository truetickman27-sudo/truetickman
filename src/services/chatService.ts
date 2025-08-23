import { databaseService, type DbMessage, type DbRoom, type DbRoomStats } from './databaseService';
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

class ChatService {
  // Convert database types to frontend types
  private dbMessageToMessage(dbMessage: DbMessage): ChatMessage {
    return {
      id: dbMessage.id,
      user: dbMessage.user_name,
      text: dbMessage.message_text,
      at: dbMessage.created_at,
      emotion: dbMessage.emotion || undefined,
      isBot: dbMessage.is_bot
    };
  }

  private dbRoomToRoom(dbRoom: DbRoom): ChatRoom {
    return {
      id: dbRoom.id,
      name: dbRoom.name,
      description: dbRoom.description || undefined,
      createdBy: dbRoom.created_by,
      isCustom: dbRoom.is_custom,
      createdAt: dbRoom.created_at
    };
  }

  private dbStatsToStats(dbStats: DbRoomStats): RoomStats {
    return {
      userCount: dbStats.user_count,
      lastActivity: dbStats.last_activity
    };
  }

  // Room operations
  async createRoom(name: string, description: string, createdBy: string): Promise<ChatRoom> {
    const roomData = {
      id: Math.random().toString(36).slice(2),
      name: name.trim(),
      description: description.trim() || `A custom room for ${name}`,
      created_by: createdBy,
      is_custom: true
    };

    const dbRoom = await databaseService.createRoom(roomData);
    return this.dbRoomToRoom(dbRoom);
  }

  async getRooms(): Promise<{ emotionRooms: ChatRoom[], customRooms: ChatRoom[] }> {
    const dbRooms = await databaseService.getRooms();
    
    const emotionRooms: ChatRoom[] = [];
    const customRooms: ChatRoom[] = [];

    dbRooms.forEach(dbRoom => {
      const room = this.dbRoomToRoom(dbRoom);
      if (room.isCustom) {
        customRooms.push(room);
      } else {
        emotionRooms.push(room);
      }
    });

    return { emotionRooms, customRooms };
  }

  async deleteRoom(roomName: string): Promise<void> {
    await databaseService.deleteRoom(roomName);
  }

  async joinRoom(roomName: string): Promise<void> {
    await databaseService.joinRoom(roomName);
  }

  async leaveRoom(roomName: string): Promise<void> {
    await databaseService.leaveRoom(roomName);
  }

  // Message operations
  async sendMessage(roomName: string, userName: string, messageText: string): Promise<ChatMessage> {
    // Detect emotion in the message
    const emotionResult = await detectEmotion(messageText);
    
    const messageData = {
      id: Math.random().toString(36).slice(2),
      room_name: roomName,
      user_name: userName,
      message_text: messageText,
      emotion: emotionResult.confidence > 0.6 ? emotionResult.emotion : undefined,
      is_bot: false
    };

    const dbMessage = await databaseService.createMessage(messageData);
    
    // Track mood entry if emotion confidence is high enough
    if (emotionResult.confidence > 0.6) {
      try {
        const { moodAnalyticsService } = await import('./moodAnalyticsService');
        await moodAnalyticsService.trackEmotionFromText(userName, messageText, 'chat');
      } catch (error) {
        console.error('Failed to track mood from chat message:', error);
        // Don't fail the message sending if mood tracking fails
      }
    }
    
    return this.dbMessageToMessage(dbMessage);
  }

  async sendBotMessage(roomName: string): Promise<ChatMessage> {
    try {
      // Get recent messages for context
      const recentMessages = await this.getMessages(roomName, 5);
      const recentTexts = recentMessages
        .filter(msg => !msg.isBot) // Exclude other bot messages
        .slice(-3) // Last 3 human messages
        .map(msg => `${msg.user}: ${msg.text}`);

      // Import bot service dynamically to avoid circular dependencies
      const { botService } = await import('./botService');
      
      // Generate intelligent response
      const botResponse = await botService.generateBotResponse(roomName, recentTexts);

      const messageData = {
        id: Math.random().toString(36).slice(2),
        room_name: roomName,
        user_name: "MoodBot 🤖",
        message_text: botResponse.message,
        emotion: botResponse.emotion || roomName,
        is_bot: true
      };

      const dbMessage = await databaseService.createMessage(messageData);
      return this.dbMessageToMessage(dbMessage);
    } catch (error) {
      console.error('Error generating bot message:', error);
      
      // Fallback to simple bot messages if AI service fails
      const fallbackMessages = [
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

      const messageData = {
        id: Math.random().toString(36).slice(2),
        room_name: roomName,
        user_name: "MoodBot 🤖",
        message_text: fallbackMessages[Math.floor(Math.random() * fallbackMessages.length)],
        emotion: "supportive",
        is_bot: true
      };

      const dbMessage = await databaseService.createMessage(messageData);
      return this.dbMessageToMessage(dbMessage);
    }
  }

  async getMessages(roomName: string, limit: number = 50): Promise<ChatMessage[]> {
    const dbMessages = await databaseService.getMessages(roomName, limit);
    return dbMessages.map(msg => this.dbMessageToMessage(msg));
  }

  // Stats operations
  async getRoomStats(): Promise<Record<string, RoomStats>> {
    const dbStats = await databaseService.getRoomStats();
    const stats: Record<string, RoomStats> = {};
    
    Object.keys(dbStats).forEach(roomName => {
      stats[roomName] = this.dbStatsToStats(dbStats[roomName]);
    });
    
    return stats;
  }

  // Utility methods
  async checkRoomExists(roomName: string): Promise<boolean> {
    try {
      const { emotionRooms, customRooms } = await this.getRooms();
      const allRooms = [...emotionRooms, ...customRooms];
      return allRooms.some(room => room.name.toLowerCase() === roomName.toLowerCase());
    } catch (error) {
      console.error('Error checking room existence:', error);
      return false;
    }
  }

  async getActiveRooms(): Promise<string[]> {
    try {
      const stats = await this.getRoomStats();
      return Object.keys(stats).filter(roomName => stats[roomName].userCount > 0);
    } catch (error) {
      console.error('Error getting active rooms:', error);
      return [];
    }
  }

  // Cleanup operations
  async cleanupOldMessages(daysOld: number = 7): Promise<void> {
    await databaseService.cleanupOldMessages(daysOld);
  }
}

export const chatService = new ChatService();