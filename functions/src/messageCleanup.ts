import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onRequest } from 'firebase-functions/v2/https';
import { getDatabase } from 'firebase-admin/database';
import { initializeApp } from 'firebase-admin/app';
import { logger } from 'firebase-functions';

// Initialize Firebase Admin
initializeApp();

// Scheduled function that runs every hour
export const cleanupOldMessages = onSchedule('0 * * * *', async (event) => {
  logger.info('🧹 Starting scheduled message cleanup...');
  
  try {
    const result = await performMessageCleanup();
    logger.info(`✅ Scheduled cleanup completed: ${result.totalDeleted} messages deleted from ${result.roomsProcessed} rooms`);
  } catch (error) {
    logger.error('❌ Scheduled cleanup failed:', error);
  }
});

// HTTP function for manual cleanup (for testing)
export const manualCleanupMessages = onRequest(async (req, res) => {
  logger.info('🧹 Manual cleanup triggered via HTTP...');
  
  try {
    const result = await performMessageCleanup();
    
    res.status(200).json({
      success: true,
      message: `Cleanup completed: ${result.totalDeleted} messages deleted from ${result.roomsProcessed} rooms`,
      details: result
    });
    
    logger.info(`✅ Manual cleanup completed: ${result.totalDeleted} messages deleted`);
  } catch (error) {
    logger.error('❌ Manual cleanup failed:', error);
    
    res.status(500).json({
      success: false,
      message: 'Cleanup failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// HTTP function for test cleanup (deletes messages older than 5 minutes)
export const testCleanupMessages = onRequest(async (req, res) => {
  logger.info('🧹 Test cleanup triggered via HTTP (5 minutes)...');
  
  try {
    const result = await performMessageCleanup(5); // 5 minutes instead of 60
    
    res.status(200).json({
      success: true,
      message: `Test cleanup completed: ${result.totalDeleted} messages deleted from ${result.roomsProcessed} rooms`,
      details: result
    });
    
    logger.info(`✅ Test cleanup completed: ${result.totalDeleted} messages deleted`);
  } catch (error) {
    logger.error('❌ Test cleanup failed:', error);
    
    res.status(500).json({
      success: false,
      message: 'Test cleanup failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Core cleanup function
async function performMessageCleanup(ageInMinutes: number = 60): Promise<{
  totalDeleted: number;
  roomsProcessed: number;
  roomDetails: Record<string, number>;
}> {
  const db = getDatabase();
  
  // Calculate cutoff time
  const cutoffTime = Date.now() - (ageInMinutes * 60 * 1000);
  logger.info(`🧹 Cutoff time: ${new Date(cutoffTime).toISOString()} (${ageInMinutes} minutes ago)`);
  
  // Get all message rooms
  const messagesRef = db.ref('messages');
  const snapshot = await messagesRef.once('value');
  
  if (!snapshot.exists()) {
    logger.info('🧹 No messages found to cleanup');
    return {
      totalDeleted: 0,
      roomsProcessed: 0,
      roomDetails: {}
    };
  }
  
  const rooms = snapshot.val();
  const roomIds = Object.keys(rooms);
  logger.info(`🧹 Found ${roomIds.length} rooms to process`);
  
  let totalDeleted = 0;
  const roomDetails: Record<string, number> = {};
  
  // Process each room
  for (const roomId of roomIds) {
    try {
      const deletedCount = await cleanupRoom(db, roomId, cutoffTime);
      roomDetails[roomId] = deletedCount;
      totalDeleted += deletedCount;
      
      if (deletedCount > 0) {
        logger.info(`🧹 Room ${roomId}: deleted ${deletedCount} old messages`);
      }
    } catch (error) {
      logger.error(`❌ Failed to cleanup room ${roomId}:`, error);
      roomDetails[roomId] = 0;
    }
  }
  
  return {
    totalDeleted,
    roomsProcessed: roomIds.length,
    roomDetails
  };
}

// Clean up messages in a specific room
async function cleanupRoom(db: any, roomId: string, cutoffTime: number): Promise<number> {
  const roomMessagesRef = db.ref(`messages/${roomId}`);
  const snapshot = await roomMessagesRef.once('value');
  
  if (!snapshot.exists()) {
    return 0;
  }
  
  const allMessages = snapshot.val();
  const messagesToDelete: string[] = [];
  
  // Find old messages
  for (const [messageId, messageData] of Object.entries(allMessages)) {
    const message = messageData as any;
    if (message.timestamp && message.timestamp < cutoffTime) {
      messagesToDelete.push(messageId);
    }
  }
  
  if (messagesToDelete.length === 0) {
    return 0;
  }
  
  // Delete old messages in batches
  const batchSize = 50; // Firebase has limits on concurrent operations
  for (let i = 0; i < messagesToDelete.length; i += batchSize) {
    const batch = messagesToDelete.slice(i, i + batchSize);
    const deletePromises = batch.map(messageId => {
      return roomMessagesRef.child(messageId).remove();
    });
    
    await Promise.all(deletePromises);
  }
  
  return messagesToDelete.length;
}

// HTTP function to get cleanup statistics
export const getCleanupStats = onRequest(async (req, res) => {
  try {
    const db = getDatabase();
    const messagesRef = db.ref('messages');
    const snapshot = await messagesRef.once('value');
    
    if (!snapshot.exists()) {
      res.status(200).json({
        totalMessages: 0,
        totalRooms: 0,
        roomStats: {}
      });
      return;
    }
    
    const rooms = snapshot.val();
    let totalMessages = 0;
    const roomStats: Record<string, {
      messageCount: number;
      oldestMessage?: { timestamp: number; age: string };
      newestMessage?: { timestamp: number; age: string };
    }> = {};
    
    const now = Date.now();
    
    for (const [roomId, messages] of Object.entries(rooms)) {
      const roomMessages = messages as Record<string, any>;
      const messageCount = Object.keys(roomMessages).length;
      totalMessages += messageCount;
      
      let oldestTimestamp = Infinity;
      let newestTimestamp = 0;
      
      for (const message of Object.values(roomMessages)) {
        if (message.timestamp) {
          if (message.timestamp < oldestTimestamp) {
            oldestTimestamp = message.timestamp;
          }
          if (message.timestamp > newestTimestamp) {
            newestTimestamp = message.timestamp;
          }
        }
      }
      
      const formatAge = (timestamp: number) => {
        const ageMs = now - timestamp;
        const ageHours = Math.floor(ageMs / (60 * 60 * 1000));
        const ageMinutes = Math.floor((ageMs % (60 * 60 * 1000)) / (60 * 1000));
        return `${ageHours}h ${ageMinutes}m ago`;
      };
      
      roomStats[roomId] = {
        messageCount,
        oldestMessage: oldestTimestamp !== Infinity ? {
          timestamp: oldestTimestamp,
          age: formatAge(oldestTimestamp)
        } : undefined,
        newestMessage: newestTimestamp !== 0 ? {
          timestamp: newestTimestamp,
          age: formatAge(newestTimestamp)
        } : undefined
      };
    }
    
    res.status(200).json({
      totalMessages,
      totalRooms: Object.keys(rooms).length,
      roomStats,
      generatedAt: new Date().toISOString()
    });
    
  } catch (error) {
    logger.error('❌ Failed to get cleanup stats:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});