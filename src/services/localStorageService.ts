// Simple localStorage-based service for offline functionality

export interface LocalMessage {
  id: string;
  user: string;
  text: string;
  at: string;
  emotion?: string;
  isBot?: boolean;
}

export interface LocalRoom {
  id: string;
  name: string;
  description?: string;
  createdBy: string;
  isCustom: boolean;
  createdAt: string;
}

export interface LocalRoomStats {
  userCount: number;
  lastActivity: string;
}

export interface LocalMoodEntry {
  id: string;
  userName: string;
  emotion: string;
  confidence: number;
  messageText?: string;
  source: 'chat' | 'detector' | 'manual';
  createdAt: string;
}

class LocalStorageService {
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

  // Room operations
  getRooms(): { emotionRooms: LocalRoom[], customRooms: LocalRoom[] } {
    const defaultEmotionRooms: LocalRoom[] = [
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

    const customRooms = this.getItem<LocalRoom[]>('moodweave-custom-rooms', []);
    
    return {
      emotionRooms: defaultEmotionRooms,
      customRooms
    };
  }

  createRoom(name: string, description: string, createdBy: string): LocalRoom {
    const customRooms = this.getItem<LocalRoom[]>('moodweave-custom-rooms', []);
    
    const newRoom: LocalRoom = {
      id: Math.random().toString(36).slice(2),
      name: name.trim(),
      description: description.trim() || `A custom room for ${name}`,
      createdBy,
      isCustom: true,
      createdAt: new Date().toISOString()
    };

    customRooms.push(newRoom);
    this.setItem('moodweave-custom-rooms', customRooms);
    
    return newRoom;
  }

  deleteRoom(roomName: string): void {
    const customRooms = this.getItem<LocalRoom[]>('moodweave-custom-rooms', []);
    const filteredRooms = customRooms.filter(room => room.name !== roomName);
    this.setItem('moodweave-custom-rooms', filteredRooms);
    
    // Also remove messages for this room
    const messages = this.getItem<Record<string, LocalMessage[]>>('moodweave-chat-messages', {});
    delete messages[roomName];
    this.setItem('moodweave-chat-messages', messages);
  }

  // Message operations
  getMessages(roomName: string): LocalMessage[] {
    const allMessages = this.getItem<Record<string, LocalMessage[]>>('moodweave-chat-messages', {});
    return allMessages[roomName] || [];
  }

  addMessage(roomName: string, message: LocalMessage): void {
    const allMessages = this.getItem<Record<string, LocalMessage[]>>('moodweave-chat-messages', {});
    
    if (!allMessages[roomName]) {
      allMessages[roomName] = [];
    }
    
    allMessages[roomName].push(message);
    
    // Keep only last 100 messages per room to prevent storage bloat
    if (allMessages[roomName].length > 100) {
      allMessages[roomName] = allMessages[roomName].slice(-100);
    }
    
    this.setItem('moodweave-chat-messages', allMessages);
  }

  // Room stats operations
  getRoomStats(): Record<string, LocalRoomStats> {
    const defaultStats: Record<string, LocalRoomStats> = {};
    
    // Default stats for emotion rooms
    ['happy', 'sad', 'angry', 'fear', 'surprise', 'love', 'calm', 'excited', 'grateful', 'confused'].forEach(emotion => {
      defaultStats[emotion] = {
        userCount: Math.floor(Math.random() * 15) + 3,
        lastActivity: new Date(Date.now() - Math.random() * 3600000).toISOString()
      };
    });

    const savedStats = this.getItem<Record<string, LocalRoomStats>>('moodweave-room-stats', {});
    
    return { ...defaultStats, ...savedStats };
  }

  updateRoomStats(roomName: string, stats: Partial<LocalRoomStats>): void {
    const allStats = this.getRoomStats();
    allStats[roomName] = { ...allStats[roomName], ...stats };
    this.setItem('moodweave-room-stats', allStats);
  }

  // Mood tracking operations
  addMoodEntry(entry: LocalMoodEntry): void {
    const entries = this.getItem<LocalMoodEntry[]>('moodweave-mood-entries', []);
    entries.push(entry);
    
    // Keep only last 1000 entries to prevent storage bloat
    if (entries.length > 1000) {
      entries.splice(0, entries.length - 1000);
    }
    
    this.setItem('moodweave-mood-entries', entries);
  }

  getMoodEntries(userName: string, days: number = 7): LocalMoodEntry[] {
    const entries = this.getItem<LocalMoodEntry[]>('moodweave-mood-entries', []);
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    
    return entries.filter(entry => 
      entry.userName === userName && 
      new Date(entry.createdAt) > cutoffDate
    );
  }

  // Initialize with sample data if empty
  initializeSampleData(): void {
    const messages = this.getItem<Record<string, LocalMessage[]>>('moodweave-chat-messages', {});
    
    if (Object.keys(messages).length === 0) {
      const sampleMessages: Record<string, LocalMessage[]> = {
        happy: [
          {
            id: '1',
            user: 'SunnyDay',
            text: 'Just got promoted at work! Feeling amazing! 🎉',
            at: new Date(Date.now() - 1800000).toISOString(),
            emotion: 'happy'
          }
        ],
        love: [
          {
            id: '2',
            user: 'HeartFull',
            text: 'I love how supportive this community is ❤️',
            at: new Date(Date.now() - 2400000).toISOString(),
            emotion: 'love'
          }
        ]
      };
      
      this.setItem('moodweave-chat-messages', sampleMessages);
    }
  }
}

export const localStorageService = new LocalStorageService();