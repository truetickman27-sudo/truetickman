// Simulated database service that provides database-like features using localStorage
// This simulates real-time collaboration and persistence without requiring a backend

export interface SimulatedMessage {
  id: string;
  user: string;
  text: string;
  at: string;
  emotion?: string;
  isBot?: boolean;
  roomName: string;
}

export interface SimulatedRoom {
  id: string;
  name: string;
  description?: string;
  createdBy: string;
  isCustom: boolean;
  createdAt: string;
}

export interface SimulatedRoomStats {
  userCount: number;
  lastActivity: string;
  totalMessages: number;
}

class SimulatedDatabaseService {
  private readonly STORAGE_KEYS = {
    MESSAGES: 'moodweave-db-messages',
    ROOMS: 'moodweave-db-rooms',
    STATS: 'moodweave-db-stats',
    USER_SESSION: 'moodweave-db-session'
  };

  private sessionId: string;
  private isConnected = false;

  constructor() {
    this.sessionId = this.getOrCreateSessionId();
    this.initializeConnection();
  }

  // Simulate database connection with realistic delay
  async testConnection(): Promise<boolean> {
    return new Promise((resolve) => {
      // Simulate network delay
      setTimeout(() => {
        try {
          // Test localStorage availability
          localStorage.setItem('test', 'test');
          localStorage.removeItem('test');
          this.isConnected = true;
          resolve(true);
        } catch (error) {
          this.isConnected = false;
          resolve(false);
        }
      }, Math.random() * 1000 + 500); // 500-1500ms delay
    });
  }

  // Initialize "database" tables
  async initializeTables(): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        try {
          // Initialize default emotion rooms if they don't exist
          const existingRooms = this.getItem<SimulatedRoom[]>(this.STORAGE_KEYS.ROOMS, []);
          
          if (existingRooms.length === 0) {
            const emotionRooms: SimulatedRoom[] = [
              'happy', 'sad', 'angry', 'fear', 'surprise', 
              'love', 'calm', 'excited', 'grateful', 'confused'
            ].map(emotion => ({
              id: `emotion_${emotion}`,
              name: emotion,
              description: `Emotion-based room for ${emotion} feelings`,
              createdBy: 'system',
              isCustom: false,
              createdAt: new Date().toISOString()
            }));

            this.setItem(this.STORAGE_KEYS.ROOMS, emotionRooms);
            
            // Initialize room stats
            const initialStats: Record<string, SimulatedRoomStats> = {};
            emotionRooms.forEach(room => {
              initialStats[room.name] = {
                userCount: Math.floor(Math.random() * 15) + 3,
                lastActivity: new Date(Date.now() - Math.random() * 3600000).toISOString(),
                totalMessages: Math.floor(Math.random() * 50)
              };
            });
            
            this.setItem(this.STORAGE_KEYS.STATS, initialStats);
            
            // Add some sample messages
            this.initializeSampleMessages();
          }
          
          console.log('✅ Simulated database tables initialized');
          resolve();
        } catch (error) {
          console.error('Failed to initialize simulated database:', error);
          throw error;
        }
      }, 200); // Small delay to simulate database operation
    });
  }

  // Room operations
  async createRoom(room: Omit<SimulatedRoom, 'createdAt'>): Promise<SimulatedRoom> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const rooms = this.getItem<SimulatedRoom[]>(this.STORAGE_KEYS.ROOMS, []);
        const newRoom: SimulatedRoom = {
          ...room,
          createdAt: new Date().toISOString()
        };
        
        rooms.push(newRoom);
        this.setItem(this.STORAGE_KEYS.ROOMS, rooms);
        
        // Initialize room stats
        const stats = this.getItem<Record<string, SimulatedRoomStats>>(this.STORAGE_KEYS.STATS, {});
        stats[newRoom.name] = {
          userCount: 1,
          lastActivity: new Date().toISOString(),
          totalMessages: 0
        };
        this.setItem(this.STORAGE_KEYS.STATS, stats);
        
        resolve(newRoom);
      }, 100);
    });
  }

  async getRooms(): Promise<SimulatedRoom[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const rooms = this.getItem<SimulatedRoom[]>(this.STORAGE_KEYS.ROOMS, []);
        resolve(rooms);
      }, 50);
    });
  }

  async deleteRoom(roomName: string): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Remove room
        const rooms = this.getItem<SimulatedRoom[]>(this.STORAGE_KEYS.ROOMS, []);
        const filteredRooms = rooms.filter(room => room.name !== roomName);
        this.setItem(this.STORAGE_KEYS.ROOMS, filteredRooms);
        
        // Remove messages for this room
        const messages = this.getItem<SimulatedMessage[]>(this.STORAGE_KEYS.MESSAGES, []);
        const filteredMessages = messages.filter(msg => msg.roomName !== roomName);
        this.setItem(this.STORAGE_KEYS.MESSAGES, filteredMessages);
        
        // Remove room stats
        const stats = this.getItem<Record<string, SimulatedRoomStats>>(this.STORAGE_KEYS.STATS, {});
        delete stats[roomName];
        this.setItem(this.STORAGE_KEYS.STATS, stats);
        
        resolve();
      }, 100);
    });
  }

  // Message operations
  async createMessage(message: Omit<SimulatedMessage, 'at'>): Promise<SimulatedMessage> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const messages = this.getItem<SimulatedMessage[]>(this.STORAGE_KEYS.MESSAGES, []);
        const newMessage: SimulatedMessage = {
          ...message,
          at: new Date().toISOString()
        };
        
        messages.push(newMessage);
        
        // Keep only last 1000 messages to prevent storage bloat
        if (messages.length > 1000) {
          messages.splice(0, messages.length - 1000);
        }
        
        this.setItem(this.STORAGE_KEYS.MESSAGES, messages);
        
        // Update room stats
        this.updateRoomActivity(message.roomName);
        
        resolve(newMessage);
      }, 100);
    });
  }

  async getMessages(roomName: string, limit: number = 50): Promise<SimulatedMessage[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const messages = this.getItem<SimulatedMessage[]>(this.STORAGE_KEYS.MESSAGES, []);
        const roomMessages = messages
          .filter(msg => msg.roomName === roomName)
          .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())
          .slice(-limit);
        
        resolve(roomMessages);
      }, 50);
    });
  }

  // Room stats operations
  async getRoomStats(): Promise<Record<string, SimulatedRoomStats>> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const stats = this.getItem<Record<string, SimulatedRoomStats>>(this.STORAGE_KEYS.STATS, {});
        resolve(stats);
      }, 50);
    });
  }

  async updateRoomActivity(roomName: string): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const stats = this.getItem<Record<string, SimulatedRoomStats>>(this.STORAGE_KEYS.STATS, {});
        if (stats[roomName]) {
          stats[roomName].lastActivity = new Date().toISOString();
          stats[roomName].totalMessages = (stats[roomName].totalMessages || 0) + 1;
          this.setItem(this.STORAGE_KEYS.STATS, stats);
        }
        resolve();
      }, 50);
    });
  }

  async joinRoom(roomName: string): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const stats = this.getItem<Record<string, SimulatedRoomStats>>(this.STORAGE_KEYS.STATS, {});
        if (stats[roomName]) {
          stats[roomName].userCount = Math.min(stats[roomName].userCount + 1, 50); // Cap at 50
          stats[roomName].lastActivity = new Date().toISOString();
          this.setItem(this.STORAGE_KEYS.STATS, stats);
        }
        resolve();
      }, 50);
    });
  }

  async leaveRoom(roomName: string): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const stats = this.getItem<Record<string, SimulatedRoomStats>>(this.STORAGE_KEYS.STATS, {});
        if (stats[roomName]) {
          stats[roomName].userCount = Math.max(stats[roomName].userCount - 1, 1); // Min 1
          this.setItem(this.STORAGE_KEYS.STATS, stats);
        }
        resolve();
      }, 50);
    });
  }

  // Utility methods
  private getOrCreateSessionId(): string {
    let sessionId = localStorage.getItem(this.STORAGE_KEYS.USER_SESSION);
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(this.STORAGE_KEYS.USER_SESSION, sessionId);
    }
    return sessionId;
  }

  private initializeConnection(): void {
    // Simulate periodic "sync" with other users by slightly updating user counts
    setInterval(() => {
      if (this.isConnected) {
        const stats = this.getItem<Record<string, SimulatedRoomStats>>(this.STORAGE_KEYS.STATS, {});
        Object.keys(stats).forEach(roomName => {
          // Simulate user activity with small random changes
          if (Math.random() < 0.1) { // 10% chance
            const change = Math.random() < 0.5 ? 1 : -1;
            stats[roomName].userCount = Math.max(1, Math.min(50, stats[roomName].userCount + change));
          }
        });
        this.setItem(this.STORAGE_KEYS.STATS, stats);
      }
    }, 30000); // Every 30 seconds
  }

  private initializeSampleMessages(): void {
    const sampleMessages: SimulatedMessage[] = [
      {
        id: 'sample1',
        user: 'SunnyDay',
        text: 'Just got promoted at work! Feeling amazing! 🎉',
        at: new Date(Date.now() - 1800000).toISOString(),
        emotion: 'happy',
        isBot: false,
        roomName: 'happy'
      },
      {
        id: 'sample2',
        user: 'HeartFull',
        text: 'I love how supportive this community is ❤️',
        at: new Date(Date.now() - 2400000).toISOString(),
        emotion: 'love',
        isBot: false,
        roomName: 'love'
      },
      {
        id: 'sample3',
        user: 'MoodBot',
        text: 'Welcome to MoodWeave! This is a safe space to share your feelings.',
        at: new Date(Date.now() - 3600000).toISOString(),
        emotion: 'supportive',
        isBot: true,
        roomName: 'happy'
      }
    ];
    
    this.setItem(this.STORAGE_KEYS.MESSAGES, sampleMessages);
  }

  private getItem<T>(key: string, defaultValue: T): T {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.error(`Error reading ${key} from localStorage:`, error);
      return defaultValue;
    }
  }

  private setItem<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Error writing ${key} to localStorage:`, error);
    }
  }

  // Check if room exists
  async checkRoomExists(roomName: string): Promise<boolean> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const rooms = this.getItem<SimulatedRoom[]>(this.STORAGE_KEYS.ROOMS, []);
        const exists = rooms.some(room => room.name.toLowerCase() === roomName.toLowerCase());
        resolve(exists);
      }, 50);
    });
  }

  // Get connection status
  isConnected(): boolean {
    return this.isConnected;
  }
}

export const simulatedDatabaseService = new SimulatedDatabaseService();