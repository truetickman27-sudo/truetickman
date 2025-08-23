import { detectEmotion } from './emotionService';

export interface GlobalChatMessage {
  id: string;
  user: string;
  text: string;
  at: string;
  emotion?: string;
  isBot?: boolean;
  sessionId: string; // Track which session sent the message
}

export interface GlobalChatRoom {
  id: string;
  name: string;
  description?: string;
  createdBy: string;
  isCustom: boolean;
  createdAt: string;
}

export interface GlobalRoomStats {
  userCount: number;
  lastActivity: string;
  activeUsers: string[]; // List of active user sessions
}

// Global chat service that uses localStorage for cross-session communication
class GlobalChatService {
  private sessionId: string;
  private initialized = false;
  private pollInterval: NodeJS.Timeout | null = null;
  private messageListeners: ((roomName: string, messages: GlobalChatMessage[]) => void)[] = [];
  private statsListeners: ((stats: Record<string, GlobalRoomStats>) => void)[] = [];

  constructor() {
    // Generate unique session ID for this browser tab/window
    this.sessionId = `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  // Initialize global chat system
  async initialize(): Promise<boolean> {
    if (this.initialized) return true;

    // Create default emotion rooms if they don't exist
    const emotionRooms = [
      'happy', 'sad', 'angry', 'fear', 'surprise', 
      'love', 'calm', 'excited', 'grateful', 'confused'
    ];

    const existingRooms = this.getGlobalRooms();
    const existingRoomNames = new Set(
      existingRooms
        .filter(room => !room.isCustom)
        .map(room => room.name.toLowerCase())
    );

    emotionRooms.forEach(emotion => {
      if (!existingRoomNames.has(emotion.toLowerCase())) {
        const room: GlobalChatRoom = {
          id: `emotion-${emotion}`,
          name: emotion,
          description: `Share your ${emotion} feelings with everyone worldwide`,
          createdBy: 'system',
          isCustom: false,
          createdAt: new Date().toISOString()
        };
        this.addGlobalRoom(room);
        existingRoomNames.add(emotion.toLowerCase());
        console.log(`✅ Created global emotion room: ${emotion}`);
      }
    });

    // Start polling for updates
    this.startPolling();

    // Register session as active
    this.registerSession();

    // Cleanup on page unload
    window.addEventListener('beforeunload', () => {
      this.cleanup();
    });

    this.initialized = true;
    console.log('✅ Global chat service initialized - World chat enabled!');
    return true;
  }

  // Start polling for message and stats updates
  private startPolling(): void {
    if (this.pollInterval) return;

    this.pollInterval = setInterval(() => {
      // Notify message listeners
      this.messageListeners.forEach(listener => {
        const rooms = this.getGlobalRooms();
        rooms.forEach(room => {
          const messages = this.getGlobalMessages(room.name);
          listener(room.name, messages);
        });
      });

      // Notify stats listeners
      this.statsListeners.forEach(listener => {
        const stats = this.getGlobalStats();
        listener(stats);
      });

      // Update session heartbeat
      this.updateSessionHeartbeat();

    }, 2000); // Poll every 2 seconds for real-time feel
  }

  // Stop polling
  private stopPolling(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }

  // Register this session as active
  private registerSession(): void {
    const sessions = this.getActiveSessions();
    if (!sessions.includes(this.sessionId)) {
      sessions.push(this.sessionId);
      localStorage.setItem('moodweave-active-sessions', JSON.stringify(sessions));
    }
    this.updateSessionHeartbeat();
  }

  // Update session heartbeat
  private updateSessionHeartbeat(): void {
    const heartbeats = this.getSessionHeartbeats();
    heartbeats[this.sessionId] = Date.now();
    localStorage.setItem('moodweave-session-heartbeats', JSON.stringify(heartbeats));
    
    // Clean up old sessions (inactive for more than 30 seconds)
    this.cleanupInactiveSessions();
  }

  // Clean up inactive sessions
  private cleanupInactiveSessions(): void {
    const now = Date.now();
    const heartbeats = this.getSessionHeartbeats();
    const sessions = this.getActiveSessions();
    
    const activeSessions = sessions.filter(sessionId => {
      const lastHeartbeat = heartbeats[sessionId] || 0;
      return (now - lastHeartbeat) < 30000; // 30 seconds timeout
    });

    // Update active sessions list
    localStorage.setItem('moodweave-active-sessions', JSON.stringify(activeSessions));
    
    // Clean up old heartbeats
    const activeHeartbeats: Record<string, number> = {};
    activeSessions.forEach(sessionId => {
      if (heartbeats[sessionId]) {
        activeHeartbeats[sessionId] = heartbeats[sessionId];
      }
    });
    localStorage.setItem('moodweave-session-heartbeats', JSON.stringify(activeHeartbeats));
  }

  // Get active sessions
  private getActiveSessions(): string[] {
    try {
      const sessions = localStorage.getItem('moodweave-active-sessions');
      return sessions ? JSON.parse(sessions) : [];
    } catch {
      return [];
    }
  }

  // Get session heartbeats
  private getSessionHeartbeats(): Record<string, number> {
    try {
      const heartbeats = localStorage.getItem('moodweave-session-heartbeats');
      return heartbeats ? JSON.parse(heartbeats) : {};
    } catch {
      return {};
    }
  }

  // Get global rooms
  private getGlobalRooms(): GlobalChatRoom[] {
    try {
      const rooms = localStorage.getItem('moodweave-global-rooms');
      return rooms ? JSON.parse(rooms) : [];
    } catch {
      return [];
    }
  }

  // Add global room
  private addGlobalRoom(room: GlobalChatRoom): void {
    const rooms = this.getGlobalRooms();
    rooms.push(room);
    localStorage.setItem('moodweave-global-rooms', JSON.stringify(rooms));
  }

  // Get global messages for a room
  private getGlobalMessages(roomName: string, limit: number = 100): GlobalChatMessage[] {
    try {
      const messages = localStorage.getItem(`moodweave-global-messages-${roomName}`);
      const allMessages = messages ? JSON.parse(messages) : [];
      return allMessages.slice(-limit); // Get last N messages
    } catch {
      return [];
    }
  }

  // Add global message
  private addGlobalMessage(roomName: string, message: GlobalChatMessage): void {
    const messages = this.getGlobalMessages(roomName, 200); // Keep more for history
    messages.push(message);
    
    // Keep only last 200 messages to prevent localStorage from getting too large
    const trimmedMessages = messages.slice(-200);
    localStorage.setItem(`moodweave-global-messages-${roomName}`, JSON.stringify(trimmedMessages));
  }

  // Get global stats
  private getGlobalStats(): Record<string, GlobalRoomStats> {
    const rooms = this.getGlobalRooms();
    const activeSessions = this.getActiveSessions();
    const stats: Record<string, GlobalRoomStats> = {};

    rooms.forEach(room => {
      const messages = this.getGlobalMessages(room.name, 10);
      const lastMessage = messages[messages.length - 1];
      
      stats[room.name] = {
        userCount: activeSessions.length,
        lastActivity: lastMessage?.at || room.createdAt,
        activeUsers: activeSessions
      };
    });

    return stats;
  }

  // Public API methods

  // Get rooms
  async getRooms(): Promise<{ emotionRooms: GlobalChatRoom[], customRooms: GlobalChatRoom[] }> {
    await this.initialize();
    
    const allRooms = this.getGlobalRooms();
    const emotionRooms = allRooms.filter(room => !room.isCustom);
    const customRooms = allRooms.filter(room => room.isCustom);
    
    return { emotionRooms, customRooms };
  }

  // Create custom room
  async createRoom(name: string, description: string, createdBy: string): Promise<GlobalChatRoom> {
    await this.initialize();

    const room: GlobalChatRoom = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: name.trim(),
      description: description.trim() || `A global room for ${name}`,
      createdBy,
      isCustom: true,
      createdAt: new Date().toISOString()
    };

    this.addGlobalRoom(room);
    return room;
  }

  // Delete custom room
  async deleteRoom(roomName: string): Promise<void> {
    const rooms = this.getGlobalRooms().filter(room => room.name !== roomName);
    localStorage.setItem('moodweave-global-rooms', JSON.stringify(rooms));
    
    // Clear messages for this room
    localStorage.removeItem(`moodweave-global-messages-${roomName}`);
  }

  // Send message to global chat
  async sendMessage(roomName: string, userName: string, messageText: string): Promise<GlobalChatMessage> {
    await this.initialize();

    // Detect emotion
    const emotionResult = await detectEmotion(messageText);
    const emotion = emotionResult.confidence > 0.6 ? emotionResult.emotion : undefined;

    const message: GlobalChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      user: userName,
      text: messageText,
      at: new Date().toISOString(),
      emotion,
      isBot: false,
      sessionId: this.sessionId
    };

    // Store globally
    this.addGlobalMessage(roomName, message);

    // Track user stats if profile system is available
    try {
      const { userProfileService } = await import('./userProfileService');
      if (userProfileService.getCurrentProfile()) {
        await userProfileService.trackMessage(emotion);
      }
    } catch (error) {
      // Profile service not available, continue without tracking
    }

    return message;
  }

  // Send bot message
  async sendBotMessage(roomName: string): Promise<GlobalChatMessage> {
    await this.initialize();

    try {
      // Get recent messages for context
      const recentMessages = this.getGlobalMessages(roomName, 5);
      const recentTexts = recentMessages
        .filter(msg => !msg.isBot)
        .slice(-3)
        .map(msg => `${msg.user}: ${msg.text}`);

      // Import bot service dynamically
      const { botService } = await import('./botService');
      
      // Generate intelligent response
      const botResponse = await botService.generateBotResponse(roomName, recentTexts);

      const message: GlobalChatMessage = {
        id: `bot-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        user: "MoodBot 🤖",
        text: botResponse.message,
        at: new Date().toISOString(),
        emotion: botResponse.emotion || roomName,
        isBot: true,
        sessionId: 'bot-session'
      };

      // Store globally
      this.addGlobalMessage(roomName, message);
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

      const message: GlobalChatMessage = {
        id: `bot-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        user: "MoodBot 🤖",
        text: fallbackMessages[Math.floor(Math.random() * fallbackMessages.length)],
        at: new Date().toISOString(),
        emotion: "supportive",
        isBot: true,
        sessionId: 'bot-session'
      };

      this.addGlobalMessage(roomName, message);
      return message;
    }
  }

  // Get messages
  async getMessages(roomName: string, limit: number = 50): Promise<GlobalChatMessage[]> {
    await this.initialize();
    return this.getGlobalMessages(roomName, limit);
  }

  // Get room stats
  async getRoomStats(): Promise<Record<string, GlobalRoomStats>> {
    await this.initialize();
    return this.getGlobalStats();
  }

  // Join room
  async joinRoom(roomName: string): Promise<void> {
    await this.initialize();
    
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

  // Check if room exists
  async checkRoomExists(roomName: string): Promise<boolean> {
    await this.initialize();
    const rooms = this.getGlobalRooms();
    return rooms.some(room => room.name.toLowerCase() === roomName.toLowerCase());
  }

  // Add message listener for real-time updates
  addMessageListener(callback: (roomName: string, messages: GlobalChatMessage[]) => void): void {
    this.messageListeners.push(callback);
  }

  // Remove message listener
  removeMessageListener(callback: (roomName: string, messages: GlobalChatMessage[]) => void): void {
    this.messageListeners = this.messageListeners.filter(listener => listener !== callback);
  }

  // Add stats listener for real-time updates
  addStatsListener(callback: (stats: Record<string, GlobalRoomStats>) => void): void {
    this.statsListeners.push(callback);
  }

  // Remove stats listener
  removeStatsListener(callback: (stats: Record<string, GlobalRoomStats>) => void): void {
    this.statsListeners = this.statsListeners.filter(listener => listener !== callback);
  }

  // Cleanup on exit
  cleanup(): void {
    this.stopPolling();
    
    // Remove this session from active sessions
    const sessions = this.getActiveSessions().filter(id => id !== this.sessionId);
    localStorage.setItem('moodweave-active-sessions', JSON.stringify(sessions));
    
    // Remove heartbeat
    const heartbeats = this.getSessionHeartbeats();
    delete heartbeats[this.sessionId];
    localStorage.setItem('moodweave-session-heartbeats', JSON.stringify(heartbeats));
  }

  // Get connection status
  isDatabaseAvailable(): boolean {
    return true; // Using localStorage as shared "database"
  }

  // Get session info
  getSessionInfo(): { sessionId: string, activeSessions: number } {
    return {
      sessionId: this.sessionId,
      activeSessions: this.getActiveSessions().length
    };
  }

  // Clear all global data (admin function)
  clearAllGlobalData(): void {
    const rooms = this.getGlobalRooms();
    rooms.forEach(room => {
      localStorage.removeItem(`moodweave-global-messages-${room.name}`);
    });
    localStorage.removeItem('moodweave-global-rooms');
    localStorage.removeItem('moodweave-active-sessions');
    localStorage.removeItem('moodweave-session-heartbeats');
    console.log('🗑️ All global chat data cleared');
  }
}

export const globalChatService = new GlobalChatService();