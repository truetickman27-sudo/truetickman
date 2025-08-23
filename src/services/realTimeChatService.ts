import { 
  ref, 
  push, 
  onValue, 
  off, 
  set, 
  get, 
  serverTimestamp,
  query,
  orderByChild,
  limitToLast,
  remove
} from 'firebase/database';
import { database } from '../config/firebase';
import { detectEmotion } from './emotionService';
import { serverlessCleanupService } from './serverlessCleanupService';

export interface RealTimeChatMessage {
  id: string;
  user: string;
  text: string;
  timestamp: number;
  emotion?: string;
  isBot?: boolean;
  sessionId: string;
}

export interface RealTimeChatRoom {
  id: string;
  name: string;
  description?: string;
  createdBy: string;
  isCustom: boolean;
  createdAt: number;
}

export interface RealTimeRoomStats {
  userCount: number;
  lastActivity: number;
  activeUsers: Record<string, number>; // sessionId -> lastSeen timestamp
}

// Real-time chat service using Firebase Realtime Database
class RealTimeChatService {
  private sessionId: string;
  private initialized = false;
  private messageListeners: Record<string, (messages: RealTimeChatMessage[]) => void> = {};
  private heartbeatInterval: NodeJS.Timeout | null = null;

  constructor() {
    // Generate unique session ID for this browser session
    this.sessionId = `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  // Initialize real-time chat system
  async initialize(): Promise<boolean> {
    if (this.initialized) return true;

    try {
      console.log('🔥 Initializing Firebase Real-time Chat Service...');
      console.log('Database URL:', database.app.options.databaseURL);

      // Test basic connectivity first
      const testRef = ref(database, 'test/connectivity');
      await set(testRef, {
        message: 'Connectivity test',
        timestamp: Date.now()
      });
      console.log('✅ Firebase connectivity test passed');

      // Create default emotion rooms if they don't exist
      await this.createDefaultRooms();

      // Start heartbeat to track active users
      this.startHeartbeat();

      // Setup cleanup on page unload
      window.addEventListener('beforeunload', () => {
        this.cleanup();
      });

      // Start serverless cleanup service (distributed cleanup without Cloud Functions)
      await serverlessCleanupService.start();
      console.log('🧹 Serverless cleanup service started - messages will be deleted after 1 hour');

      this.initialized = true;
      console.log('✅ Real-time chat service initialized with Firebase');
      return true;
    } catch (error: any) {
      console.error('❌ Failed to initialize real-time chat:', error);
      console.error('Error details:', {
        code: error?.code,
        message: error?.message,
        databaseURL: database.app.options.databaseURL
      });
      return false;
    }
  }

  // Create default emotion rooms
  private async createDefaultRooms(): Promise<void> {
    const emotionRooms = [
      'happy', 'sad', 'angry', 'fear', 'surprise', 
      'love', 'calm', 'excited', 'grateful', 'confused'
    ];

    const roomsRef = ref(database, 'rooms');
    const snapshot = await get(roomsRef);
    const existingRooms = snapshot.val() || {};

    // Get existing room names to avoid duplicates
    const existingRoomNames = new Set(
      Object.values(existingRooms)
        .filter((room: any) => room && room.name && !room.isCustom)
        .map((room: any) => room.name.toLowerCase())
    );

    for (const emotion of emotionRooms) {
      if (!existingRoomNames.has(emotion.toLowerCase())) {
        const newRoomRef = push(roomsRef);
        await set(newRoomRef, {
          id: newRoomRef.key,
          name: emotion,
          description: `Share your ${emotion} feelings with people worldwide`,
          createdBy: 'system',
          isCustom: false,
          createdAt: serverTimestamp()
        });
        
        // Add to existing names to prevent duplicates in this session
        existingRoomNames.add(emotion.toLowerCase());
        console.log(`✅ Created emotion room: ${emotion}`);
      }
    }
  }

  // Start heartbeat to track active users
  private startHeartbeat(): void {
    if (this.heartbeatInterval) return;

    // Send heartbeat every 10 seconds
    this.heartbeatInterval = setInterval(() => {
      this.sendHeartbeat();
    }, 10000);

    // Send initial heartbeat
    this.sendHeartbeat();
  }

  // Send heartbeat to Firebase
  private async sendHeartbeat(): Promise<void> {
    try {
      const heartbeatRef = ref(database, `heartbeats/${this.sessionId}`);
      await set(heartbeatRef, {
        timestamp: serverTimestamp(),
        sessionId: this.sessionId
      });
    } catch (error) {
      console.error('Failed to send heartbeat:', error);
    }
  }

  // Get all rooms
  async getRooms(): Promise<{ emotionRooms: RealTimeChatRoom[], customRooms: RealTimeChatRoom[] }> {
    await this.initialize();

    try {
      const roomsRef = ref(database, 'rooms');
      const snapshot = await get(roomsRef);
      const roomsData = snapshot.val() || {};

      const allRooms: RealTimeChatRoom[] = Object.values(roomsData).map((room: any) => ({
        id: room.id,
        name: room.name,
        description: room.description,
        createdBy: room.createdBy,
        isCustom: room.isCustom,
        createdAt: room.createdAt
      }));

      const emotionRooms = allRooms.filter(room => !room.isCustom);
      const customRooms = allRooms.filter(room => room.isCustom);

      return { emotionRooms, customRooms };
    } catch (error) {
      console.error('Failed to get rooms:', error);
      return { emotionRooms: [], customRooms: [] };
    }
  }

  // Create custom room
  async createRoom(name: string, description: string, createdBy: string): Promise<RealTimeChatRoom> {
    await this.initialize();

    const roomsRef = ref(database, 'rooms');
    const newRoomRef = push(roomsRef);
    
    const room: RealTimeChatRoom = {
      id: newRoomRef.key!,
      name: name.trim(),
      description: description.trim() || `A global room for ${name}`,
      createdBy,
      isCustom: true,
      createdAt: Date.now()
    };

    await set(newRoomRef, {
      ...room,
      createdAt: serverTimestamp()
    });

    return room;
  }

  // Delete custom room
  async deleteRoom(roomId: string): Promise<void> {
    try {
      // Delete room
      const roomRef = ref(database, `rooms/${roomId}`);
      await remove(roomRef);

      // Delete all messages in the room
      const messagesRef = ref(database, `messages/${roomId}`);
      await remove(messagesRef);
    } catch (error) {
      console.error('Failed to delete room:', error);
      throw error;
    }
  }

  // Send message to real-time chat
  async sendMessage(roomId: string, userName: string, messageText: string): Promise<RealTimeChatMessage> {
    console.log('🔥 RealTimeChatService: sendMessage called', { roomId, userName, messageText });
    
    await this.initialize();

    try {
      console.log('🔥 RealTimeChatService: Starting emotion detection...');

      // Detect emotion with error handling
      let emotion: string | undefined;
      try {
        const emotionResult = await detectEmotion(messageText);
        emotion = emotionResult.confidence > 0.6 ? emotionResult.emotion : undefined;
        console.log('✅ Emotion detection completed:', { emotion, confidence: emotionResult.confidence });
      } catch (emotionError) {
        console.warn('⚠️ Emotion detection failed, continuing without emotion:', emotionError);
        emotion = undefined;
      }

      console.log('🔥 RealTimeChatService: Creating Firebase references...');
      const messagesRef = ref(database, `messages/${roomId}`);
      const newMessageRef = push(messagesRef);

      const message: RealTimeChatMessage = {
        id: newMessageRef.key!,
        user: userName,
        text: messageText,
        timestamp: Date.now(),
        emotion,
        isBot: false,
        sessionId: this.sessionId
      };

      console.log('🔥 RealTimeChatService: Writing message to Firebase...', message);

      // Create Firebase-safe object (remove undefined values)
      const firebaseMessage: any = {
        id: message.id,
        user: message.user,
        text: message.text,
        timestamp: serverTimestamp(),
        isBot: message.isBot,
        sessionId: message.sessionId
      };

      // Only add emotion if it's not undefined
      if (emotion !== undefined) {
        firebaseMessage.emotion = emotion;
      }

      console.log('🔥 RealTimeChatService: Firebase-safe message:', firebaseMessage);

      await set(newMessageRef, firebaseMessage);

      console.log('✅ RealTimeChatService: Message written to Firebase successfully');

      // Update room stats (non-blocking)
      try {
        await this.updateRoomStats(roomId);
        console.log('✅ Room stats updated');
      } catch (statsError) {
        console.warn('⚠️ Failed to update room stats:', statsError);
      }

      // Track user stats if profile system is available (non-blocking)
      try {
        const { userProfileService } = await import('./userProfileService');
        if (userProfileService.getCurrentProfile()) {
          await userProfileService.trackMessage(emotion);
          console.log('✅ User stats tracked');
        }
      } catch (profileError) {
        console.warn('⚠️ Failed to track user stats:', profileError);
      }

      console.log('🎉 RealTimeChatService: Message send completed successfully');
      return message;
    } catch (error: any) {
      console.error('❌ RealTimeChatService: Failed to send message:', error);
      console.error('Error details:', {
        code: error?.code,
        message: error?.message,
        stack: error?.stack,
        roomId,
        userName,
        messageText
      });
      throw new Error(`Firebase message send failed: ${error?.message || 'Unknown error'}`);
    }
  }

  // Send bot message
  async sendBotMessage(roomId: string): Promise<RealTimeChatMessage> {
    await this.initialize();

    try {
      // Get recent messages for context
      const recentMessages = await this.getMessages(roomId, 5);
      const recentTexts = recentMessages
        .filter(msg => !msg.isBot)
        .slice(-3)
        .map(msg => `${msg.user}: ${msg.text}`);

      // Import bot service dynamically
      const { botService } = await import('./botService');
      
      // Generate intelligent response
      const botResponse = await botService.generateBotResponse('global-chat', recentTexts);

      const messagesRef = ref(database, `messages/${roomId}`);
      const newMessageRef = push(messagesRef);

      const message: RealTimeChatMessage = {
        id: newMessageRef.key!,
        user: "MoodBot 🤖",
        text: botResponse.message,
        timestamp: Date.now(),
        emotion: botResponse.emotion,
        isBot: true,
        sessionId: 'bot-session'
      };

      // Create Firebase-safe object (remove undefined values)
      const firebaseMessage: any = {
        id: message.id,
        user: message.user,
        text: message.text,
        timestamp: serverTimestamp(),
        isBot: message.isBot,
        sessionId: message.sessionId
      };

      // Only add emotion if it's not undefined
      if (botResponse.emotion !== undefined) {
        firebaseMessage.emotion = botResponse.emotion;
      }

      await set(newMessageRef, firebaseMessage);

      return message;
    } catch (error) {
      console.error('Error generating bot message:', error);
      
      // Fallback to simple messages
      const fallbackMessages = [
        "Hope everyone around the world is doing well today! 🌍💙",
        "Remember, we're all connected in this global conversation",
        "Sending positive vibes to everyone worldwide ✨",
        "You're part of a global community that cares",
        "Every emotion shared here connects us all",
        "Take a deep breath, the world is listening 🌎",
        "Your feelings matter to people everywhere 💫"
      ];

      const messagesRef = ref(database, `messages/${roomId}`);
      const newMessageRef = push(messagesRef);

      const message: RealTimeChatMessage = {
        id: newMessageRef.key!,
        user: "MoodBot 🤖",
        text: fallbackMessages[Math.floor(Math.random() * fallbackMessages.length)],
        timestamp: Date.now(),
        emotion: "supportive",
        isBot: true,
        sessionId: 'bot-session'
      };

      // Create Firebase-safe object
      const firebaseMessage = {
        id: message.id,
        user: message.user,
        text: message.text,
        timestamp: serverTimestamp(),
        emotion: message.emotion,
        isBot: message.isBot,
        sessionId: message.sessionId
      };

      await set(newMessageRef, firebaseMessage);

      return message;
    }
  }

  // Get messages for a room
  async getMessages(roomId: string, limit: number = 50): Promise<RealTimeChatMessage[]> {
    await this.initialize();

    try {
      const messagesRef = ref(database, `messages/${roomId}`);
      const messagesQuery = query(messagesRef, orderByChild('timestamp'), limitToLast(limit));
      
      const snapshot = await get(messagesQuery);
      const messagesData = snapshot.val() || {};

      return Object.values(messagesData).map((msg: any) => ({
        id: msg.id,
        user: msg.user,
        text: msg.text,
        timestamp: msg.timestamp,
        emotion: msg.emotion,
        isBot: msg.isBot,
        sessionId: msg.sessionId
      }));
    } catch (error) {
      console.error('Failed to get messages:', error);
      return [];
    }
  }

  // Listen to real-time messages for a room
  listenToMessages(roomId: string, callback: (messages: RealTimeChatMessage[]) => void): void {
    const messagesRef = ref(database, `messages/${roomId}`);
    const messagesQuery = query(messagesRef, orderByChild('timestamp'), limitToLast(100));

    const listener = (snapshot: any) => {
      const messagesData = snapshot.val() || {};
      const messages: RealTimeChatMessage[] = Object.values(messagesData).map((msg: any) => ({
        id: msg.id,
        user: msg.user,
        text: msg.text,
        timestamp: msg.timestamp,
        emotion: msg.emotion,
        isBot: msg.isBot,
        sessionId: msg.sessionId
      }));

      callback(messages);
    };

    onValue(messagesQuery, listener);
    this.messageListeners[roomId] = callback;
  }

  // Stop listening to messages for a room
  stopListeningToMessages(roomId: string): void {
    const messagesRef = ref(database, `messages/${roomId}`);
    off(messagesRef);
    delete this.messageListeners[roomId];
  }

  // Update room stats
  private async updateRoomStats(roomId: string): Promise<void> {
    try {
      const statsRef = ref(database, `roomStats/${roomId}`);
      await set(statsRef, {
        lastActivity: serverTimestamp(),
        [`activeUsers/${this.sessionId}`]: serverTimestamp()
      });
    } catch (error) {
      console.error('Failed to update room stats:', error);
    }
  }

  // Get room stats
  async getRoomStats(): Promise<Record<string, RealTimeRoomStats>> {
    try {
      const statsRef = ref(database, 'roomStats');
      const heartbeatsRef = ref(database, 'heartbeats');
      
      const [statsSnapshot, heartbeatsSnapshot] = await Promise.all([
        get(statsRef),
        get(heartbeatsRef)
      ]);

      const statsData = statsSnapshot.val() || {};
      const heartbeatsData = heartbeatsSnapshot.val() || {};

      // Count active users (heartbeat within last 30 seconds)
      const now = Date.now();
      const activeSessionIds = Object.keys(heartbeatsData).filter(sessionId => {
        const heartbeat = heartbeatsData[sessionId];
        return heartbeat && (now - heartbeat.timestamp) < 30000;
      });

      const roomStats: Record<string, RealTimeRoomStats> = {};

      // Get all rooms to initialize stats
      const { emotionRooms, customRooms } = await this.getRooms();
      const allRooms = [...emotionRooms, ...customRooms];

      allRooms.forEach(room => {
        const roomStat = statsData[room.id] || {};
        roomStats[room.id] = {
          userCount: activeSessionIds.length,
          lastActivity: roomStat.lastActivity || room.createdAt,
          activeUsers: roomStat.activeUsers || {}
        };
      });

      return roomStats;
    } catch (error) {
      console.error('Failed to get room stats:', error);
      return {};
    }
  }

  // Check if room exists
  async checkRoomExists(roomName: string): Promise<boolean> {
    const { emotionRooms, customRooms } = await this.getRooms();
    const allRooms = [...emotionRooms, ...customRooms];
    return allRooms.some(room => room.name.toLowerCase() === roomName.toLowerCase());
  }

  // Join room (update stats)
  async joinRoom(roomId: string): Promise<void> {
    await this.updateRoomStats(roomId);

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

  // Get session info
  getSessionInfo(): { sessionId: string } {
    return { sessionId: this.sessionId };
  }

  // Cleanup on exit
  async cleanup(): Promise<void> {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    // Stop serverless cleanup service
    await serverlessCleanupService.stop();

    // Remove heartbeat
    try {
      const heartbeatRef = ref(database, `heartbeats/${this.sessionId}`);
      remove(heartbeatRef);
    } catch (error) {
      console.error('Failed to cleanup heartbeat:', error);
    }

    // Stop all message listeners
    Object.keys(this.messageListeners).forEach(roomId => {
      this.stopListeningToMessages(roomId);
    });
  }

  // Check if service is available
  isDatabaseAvailable(): boolean {
    return true;
  }
}

export const realTimeChatService = new RealTimeChatService();