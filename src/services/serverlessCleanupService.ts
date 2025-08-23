import { ref, get, remove, set, onValue, off } from 'firebase/database';
import { database } from '../config/firebase';

/**
 * Serverless Message Cleanup Service
 * 
 * This service uses Firebase Realtime Database triggers and distributed cleanup
 * to automatically delete old messages without requiring Cloud Functions.
 * 
 * How it works:
 * 1. Each client registers as a "cleanup worker" when they connect
 * 2. One client becomes the "leader" and coordinates cleanup
 * 3. Cleanup runs every hour using distributed scheduling
 * 4. If the leader disconnects, another client takes over
 */
export class ServerlessCleanupService {
  private sessionId: string;
  private isLeader = false;
  private leadershipInterval: NodeJS.Timeout | null = null;
  private cleanupInterval: NodeJS.Timeout | null = null;
  private leaderListener: ((snapshot: any) => void) | null = null;

  constructor() {
    this.sessionId = `cleanup-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  // Start the serverless cleanup service
  async start(): Promise<void> {
    console.log('🧹 Starting serverless cleanup service...');
    
    // Register this session as a potential cleanup worker
    await this.registerWorker();
    
    // Start leadership election
    this.startLeadershipElection();
    
    // Cleanup on disconnect
    window.addEventListener('beforeunload', () => {
      this.stop();
    });
  }

  // Stop the cleanup service
  async stop(): Promise<void> {
    console.log('🧹 Stopping serverless cleanup service...');
    
    if (this.leadershipInterval) {
      clearInterval(this.leadershipInterval);
      this.leadershipInterval = null;
    }
    
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    
    if (this.leaderListener) {
      const leaderRef = ref(database, 'cleanup/leader');
      off(leaderRef, 'value', this.leaderListener);
      this.leaderListener = null;
    }
    
    // Unregister worker
    await this.unregisterWorker();
    
    // If we're the leader, step down
    if (this.isLeader) {
      await this.stepDownAsLeader();
    }
  }

  // Register this session as a cleanup worker
  private async registerWorker(): Promise<void> {
    try {
      const workerRef = ref(database, `cleanup/workers/${this.sessionId}`);
      await set(workerRef, {
        sessionId: this.sessionId,
        registeredAt: Date.now(),
        lastSeen: Date.now()
      });
      
      console.log('✅ Registered as cleanup worker:', this.sessionId);
    } catch (error) {
      console.error('❌ Failed to register worker:', error);
    }
  }

  // Unregister this session as a cleanup worker
  private async unregisterWorker(): Promise<void> {
    try {
      const workerRef = ref(database, `cleanup/workers/${this.sessionId}`);
      await remove(workerRef);
      console.log('✅ Unregistered cleanup worker:', this.sessionId);
    } catch (error) {
      console.error('❌ Failed to unregister worker:', error);
    }
  }

  // Start leadership election process
  private startLeadershipElection(): void {
    const leaderRef = ref(database, 'cleanup/leader');
    
    this.leaderListener = (snapshot) => {
      const leaderData = snapshot.val();
      
      if (!leaderData || this.isLeaderExpired(leaderData)) {
        // No leader or leader expired, try to become leader
        this.tryBecomeLeader();
      } else if (leaderData.sessionId === this.sessionId) {
        // We are the leader
        if (!this.isLeader) {
          this.becomeLeader();
        }
      } else {
        // Someone else is leader
        if (this.isLeader) {
          this.stepDownAsLeader();
        }
      }
    };
    
    onValue(leaderRef, this.leaderListener);
  }

  // Check if current leader has expired (no heartbeat for 2 minutes)
  private isLeaderExpired(leaderData: any): boolean {
    const now = Date.now();
    const lastHeartbeat = leaderData.lastHeartbeat || 0;
    return (now - lastHeartbeat) > 2 * 60 * 1000; // 2 minutes
  }

  // Try to become the cleanup leader
  private async tryBecomeLeader(): Promise<void> {
    try {
      const leaderRef = ref(database, 'cleanup/leader');
      await set(leaderRef, {
        sessionId: this.sessionId,
        becameLeaderAt: Date.now(),
        lastHeartbeat: Date.now()
      });
      
      console.log('🏆 Attempting to become cleanup leader...');
    } catch (error) {
      console.error('❌ Failed to become leader:', error);
    }
  }

  // Become the cleanup leader
  private becomeLeader(): void {
    if (this.isLeader) return;
    
    console.log('🏆 Became cleanup leader!');
    this.isLeader = true;
    
    // Start sending heartbeats
    this.leadershipInterval = setInterval(() => {
      this.sendLeaderHeartbeat();
    }, 30000); // Every 30 seconds
    
    // Start cleanup schedule
    this.startCleanupSchedule();
  }

  // Step down as leader
  private async stepDownAsLeader(): Promise<void> {
    if (!this.isLeader) return;
    
    console.log('👋 Stepping down as cleanup leader');
    this.isLeader = false;
    
    if (this.leadershipInterval) {
      clearInterval(this.leadershipInterval);
      this.leadershipInterval = null;
    }
    
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    
    try {
      const leaderRef = ref(database, 'cleanup/leader');
      await remove(leaderRef);
    } catch (error) {
      console.error('❌ Failed to remove leader status:', error);
    }
  }

  // Send leader heartbeat
  private async sendLeaderHeartbeat(): Promise<void> {
    if (!this.isLeader) return;
    
    try {
      const leaderRef = ref(database, 'cleanup/leader');
      await set(leaderRef, {
        sessionId: this.sessionId,
        becameLeaderAt: Date.now(),
        lastHeartbeat: Date.now()
      });
    } catch (error) {
      console.error('❌ Failed to send leader heartbeat:', error);
    }
  }

  // Start the cleanup schedule
  private startCleanupSchedule(): void {
    if (!this.isLeader) return;
    
    console.log('⏰ Starting cleanup schedule (every hour)');
    
    // Run cleanup immediately
    this.performCleanup();
    
    // Schedule cleanup every hour
    this.cleanupInterval = setInterval(() => {
      if (this.isLeader) {
        this.performCleanup();
      }
    }, 60 * 60 * 1000); // 1 hour
  }

  // Perform the actual cleanup
  private async performCleanup(): Promise<void> {
    if (!this.isLeader) return;
    
    console.log('🧹 Leader performing scheduled cleanup...');
    
    try {
      const oneHourAgo = Date.now() - (60 * 60 * 1000);
      
      // Record cleanup attempt
      const cleanupLogRef = ref(database, 'cleanup/lastRun');
      await set(cleanupLogRef, {
        startedAt: Date.now(),
        leaderSessionId: this.sessionId,
        cutoffTime: oneHourAgo
      });
      
      const messagesRef = ref(database, 'messages');
      const snapshot = await get(messagesRef);
      
      if (!snapshot.exists()) {
        console.log('🧹 No messages to cleanup');
        return;
      }
      
      const rooms = snapshot.val();
      let totalDeleted = 0;
      
      for (const roomId of Object.keys(rooms)) {
        const deletedCount = await this.cleanupRoom(roomId, oneHourAgo);
        totalDeleted += deletedCount;
      }
      
      // Record cleanup completion
      await set(cleanupLogRef, {
        startedAt: Date.now(),
        completedAt: Date.now(),
        leaderSessionId: this.sessionId,
        cutoffTime: oneHourAgo,
        totalDeleted,
        roomsProcessed: Object.keys(rooms).length
      });
      
      console.log(`✅ Cleanup completed: ${totalDeleted} messages deleted`);
      
    } catch (error) {
      console.error('❌ Cleanup failed:', error);
    }
  }

  // Clean up messages in a specific room
  private async cleanupRoom(roomId: string, cutoffTime: number): Promise<number> {
    try {
      const roomMessagesRef = ref(database, `messages/${roomId}`);
      const snapshot = await get(roomMessagesRef);
      
      if (!snapshot.exists()) {
        return 0;
      }
      
      const allMessages = snapshot.val();
      const messagesToDelete: string[] = [];
      
      for (const [messageId, messageData] of Object.entries(allMessages)) {
        const message = messageData as any;
        if (message.timestamp && message.timestamp < cutoffTime) {
          messagesToDelete.push(messageId);
        }
      }
      
      if (messagesToDelete.length === 0) {
        return 0;
      }
      
      // Delete messages in batches to avoid overwhelming Firebase
      const batchSize = 10;
      for (let i = 0; i < messagesToDelete.length; i += batchSize) {
        const batch = messagesToDelete.slice(i, i + batchSize);
        const deletePromises = batch.map(messageId => {
          const messageRef = ref(database, `messages/${roomId}/${messageId}`);
          return remove(messageRef);
        });
        
        await Promise.all(deletePromises);
        
        // Small delay between batches
        if (i + batchSize < messagesToDelete.length) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
      
      return messagesToDelete.length;
      
    } catch (error) {
      console.error(`❌ Failed to cleanup room ${roomId}:`, error);
      return 0;
    }
  }

  // Get cleanup status
  async getStatus(): Promise<{
    isActive: boolean;
    isLeader: boolean;
    sessionId: string;
    lastCleanup?: any;
    activeWorkers: number;
  }> {
    try {
      const [lastRunSnapshot, workersSnapshot] = await Promise.all([
        get(ref(database, 'cleanup/lastRun')),
        get(ref(database, 'cleanup/workers'))
      ]);
      
      const lastCleanup = lastRunSnapshot.exists() ? lastRunSnapshot.val() : null;
      const workers = workersSnapshot.exists() ? workersSnapshot.val() : {};
      
      return {
        isActive: true,
        isLeader: this.isLeader,
        sessionId: this.sessionId,
        lastCleanup,
        activeWorkers: Object.keys(workers).length
      };
    } catch (error) {
      console.error('❌ Failed to get cleanup status:', error);
      return {
        isActive: false,
        isLeader: false,
        sessionId: this.sessionId,
        activeWorkers: 0
      };
    }
  }

  // Manual cleanup trigger (for testing)
  async manualCleanup(): Promise<void> {
    if (!this.isLeader) {
      console.log('⚠️ Only the leader can trigger manual cleanup');
      return;
    }
    
    console.log('🧹 Manual cleanup triggered by leader');
    await this.performCleanup();
  }
}

// Create singleton instance
export const serverlessCleanupService = new ServerlessCleanupService();

// Make it available globally for debugging
if (typeof window !== 'undefined') {
  (window as any).serverlessCleanupService = serverlessCleanupService;
  console.log('🧹 ServerlessCleanupService available globally');
}