import { ref, get, remove } from 'firebase/database';
import { database } from '../config/firebase';

export class MessageCleanupService {
    private cleanupInterval: NodeJS.Timeout | null = null;
    private isRunning = false;

    // Start automatic cleanup service
    start(): void {
        if (this.isRunning) return;

        console.log('🧹 Starting message cleanup service - messages will be deleted after 1 hour');

        // Run cleanup immediately
        this.performCleanup();

        // Run cleanup every 10 minutes
        this.cleanupInterval = setInterval(() => {
            this.performCleanup();
        }, 10 * 60 * 1000); // 10 minutes

        this.isRunning = true;
    }

    // Stop cleanup service
    stop(): void {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
            this.cleanupInterval = null;
        }
        this.isRunning = false;
        console.log('🧹 Message cleanup service stopped');
    }

    // Perform cleanup of old messages
    private async performCleanup(): Promise<void> {
        try {
            console.log('🧹 Running message cleanup...');

            // Calculate cutoff time (1 hour ago)
            const oneHourAgo = Date.now() - (60 * 60 * 1000); // 1 hour in milliseconds

            // Get all message rooms
            const messagesRef = ref(database, 'messages');
            const snapshot = await get(messagesRef);

            if (!snapshot.exists()) {
                console.log('🧹 No messages to clean up');
                return;
            }

            const rooms = snapshot.val();
            let totalDeleted = 0;

            // Clean up each room
            for (const roomId of Object.keys(rooms)) {
                const deletedCount = await this.cleanupRoom(roomId, oneHourAgo);
                totalDeleted += deletedCount;
            }

            if (totalDeleted > 0) {
                console.log(`🧹 Cleanup completed: ${totalDeleted} old messages deleted`);
            } else {
                console.log('🧹 Cleanup completed: No old messages found');
            }

        } catch (error) {
            console.error('❌ Message cleanup failed:', error);
        }
    }

    // Clean up messages in a specific room
    private async cleanupRoom(roomId: string, cutoffTime: number): Promise<number> {
        try {
            console.log(`🧹 Checking room ${roomId} for old messages...`);
            const roomMessagesRef = ref(database, `messages/${roomId}`);

            // Get all messages in the room
            const snapshot = await get(roomMessagesRef);

            if (!snapshot.exists()) {
                console.log(`🧹 Room ${roomId} has no messages`);
                return 0; // No messages in this room
            }

            const allMessages = snapshot.val();
            const messagesToDelete: string[] = [];

            // Check each message timestamp
            for (const [messageId, messageData] of Object.entries(allMessages)) {
                const message = messageData as any;
                if (message.timestamp && message.timestamp < cutoffTime) {
                    messagesToDelete.push(messageId);
                    console.log(`🧹 Message ${messageId} is old (${new Date(message.timestamp).toLocaleString()}), marking for deletion`);
                }
            }

            if (messagesToDelete.length === 0) {
                console.log(`🧹 Room ${roomId} has no old messages to delete`);
                return 0;
            }

            console.log(`🧹 Deleting ${messagesToDelete.length} old messages from room ${roomId}`);

            // Delete each old message
            const deletePromises = messagesToDelete.map(messageId => {
                const messageRef = ref(database, `messages/${roomId}/${messageId}`);
                return remove(messageRef);
            });

            await Promise.all(deletePromises);
            console.log(`✅ Successfully deleted ${messagesToDelete.length} messages from room ${roomId}`);

            return messagesToDelete.length;

        } catch (error: any) {
            console.error(`❌ Failed to cleanup room ${roomId}:`, error);
            console.error('Error details:', {
                code: error?.code,
                message: error?.message
            });
            return 0;
        }
    }

    // Manual cleanup trigger (for testing)
    async manualCleanup(): Promise<void> {
        console.log('🧹 Manual cleanup triggered');
        await this.performCleanup();
    }

    // Test cleanup with shorter time (for testing - deletes messages older than 5 minutes)
    async testCleanup(): Promise<void> {
        console.log('🧹 TEST CLEANUP: Deleting messages older than 5 minutes');
        try {
            const fiveMinutesAgo = Date.now() - (5 * 60 * 1000); // 5 minutes ago
            console.log('🧹 Test cutoff time:', new Date(fiveMinutesAgo).toLocaleString());

            const messagesRef = ref(database, 'messages');
            const snapshot = await get(messagesRef);

            if (!snapshot.exists()) {
                console.log('🧹 No messages to test cleanup');
                return;
            }

            const rooms = snapshot.val();
            let totalDeleted = 0;

            for (const roomId of Object.keys(rooms)) {
                const deletedCount = await this.cleanupRoom(roomId, fiveMinutesAgo);
                totalDeleted += deletedCount;
            }

            console.log(`🧹 TEST CLEANUP completed: ${totalDeleted} messages deleted`);
        } catch (error) {
            console.error('❌ Test cleanup failed:', error);
        }
    }

    // Get cleanup status
    getStatus(): { isRunning: boolean; nextCleanup?: string } {
        return {
            isRunning: this.isRunning,
            nextCleanup: this.isRunning ? 'Every 10 minutes' : undefined
        };
    }

    // Clean up messages older than specified hours (for custom cleanup)
    async cleanupOlderThan(hours: number): Promise<void> {
        try {
            console.log(`🧹 Custom cleanup: Deleting messages older than ${hours} hours`);

            const cutoffTime = Date.now() - (hours * 60 * 60 * 1000);

            const messagesRef = ref(database, 'messages');
            const snapshot = await get(messagesRef);

            if (!snapshot.exists()) {
                console.log('🧹 No messages to clean up');
                return;
            }

            const rooms = snapshot.val();
            let totalDeleted = 0;

            for (const roomId of Object.keys(rooms)) {
                const deletedCount = await this.cleanupRoom(roomId, cutoffTime);
                totalDeleted += deletedCount;
            }

            console.log(`🧹 Custom cleanup completed: ${totalDeleted} messages deleted`);

        } catch (error) {
            console.error('❌ Custom cleanup failed:', error);
        }
    }

    // Get message statistics
    async getMessageStats(): Promise<{
        totalMessages: number;
        messagesByRoom: Record<string, number>;
        oldestMessage?: { timestamp: number; age: string };
        newestMessage?: { timestamp: number; age: string };
    }> {
        try {
            const messagesRef = ref(database, 'messages');
            const snapshot = await get(messagesRef);

            if (!snapshot.exists()) {
                return {
                    totalMessages: 0,
                    messagesByRoom: {}
                };
            }

            const rooms = snapshot.val();
            let totalMessages = 0;
            const messagesByRoom: Record<string, number> = {};
            let oldestTimestamp = Infinity;
            let newestTimestamp = 0;

            for (const [roomId, messages] of Object.entries(rooms)) {
                const roomMessages = messages as Record<string, any>;
                const count = Object.keys(roomMessages).length;
                messagesByRoom[roomId] = count;
                totalMessages += count;

                // Find oldest and newest messages
                for (const message of Object.values(roomMessages)) {
                    if (message.timestamp < oldestTimestamp) {
                        oldestTimestamp = message.timestamp;
                    }
                    if (message.timestamp > newestTimestamp) {
                        newestTimestamp = message.timestamp;
                    }
                }
            }

            const now = Date.now();
            const formatAge = (timestamp: number) => {
                const ageMs = now - timestamp;
                const ageHours = Math.floor(ageMs / (60 * 60 * 1000));
                const ageMinutes = Math.floor((ageMs % (60 * 60 * 1000)) / (60 * 1000));
                return `${ageHours}h ${ageMinutes}m ago`;
            };

            return {
                totalMessages,
                messagesByRoom,
                oldestMessage: oldestTimestamp !== Infinity ? {
                    timestamp: oldestTimestamp,
                    age: formatAge(oldestTimestamp)
                } : undefined,
                newestMessage: newestTimestamp !== 0 ? {
                    timestamp: newestTimestamp,
                    age: formatAge(newestTimestamp)
                } : undefined
            };

        } catch (error) {
            console.error('❌ Failed to get message stats:', error);
            return {
                totalMessages: 0,
                messagesByRoom: {}
            };
        }
    }
}

// Create singleton instance
export const messageCleanupService = new MessageCleanupService();

// Make it available globally for debugging
if (typeof window !== 'undefined') {
    (window as any).messageCleanupService = messageCleanupService;
    console.log('🧹 MessageCleanupService available globally');
    console.log('Available methods:');
    console.log('  messageCleanupService.manualCleanup() - Delete messages older than 1 hour');
    console.log('  messageCleanupService.testCleanup() - Delete messages older than 5 minutes');
    console.log('  messageCleanupService.getMessageStats() - Get message statistics');
}