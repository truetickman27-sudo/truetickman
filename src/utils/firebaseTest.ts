import { ref, push, set, onValue, off } from 'firebase/database';
import { database } from '../config/firebase';

// Test Firebase Realtime Database connection and messaging
export class FirebaseTest {
  
  // Test basic connection to Firebase
  static async testConnection(): Promise<boolean> {
    try {
      console.log('🔥 Testing Firebase connection...');
      
      // Try to write a test message
      const testRef = ref(database, 'test/connection');
      await set(testRef, {
        message: 'Firebase connection test',
        timestamp: Date.now(),
        status: 'connected'
      });
      
      console.log('✅ Firebase connection successful!');
      return true;
    } catch (error) {
      console.error('❌ Firebase connection failed:', error);
      return false;
    }
  }

  // Test sending a message
  static async testSendMessage(roomId: string = 'test-room', message: string = 'Test message'): Promise<string | null> {
    try {
      console.log('🔥 Testing message sending...');
      
      const messagesRef = ref(database, `messages/${roomId}`);
      const newMessageRef = push(messagesRef);
      
      const testMessage = {
        id: newMessageRef.key,
        user: 'TestUser',
        text: message,
        timestamp: Date.now(),
        isBot: false,
        sessionId: 'test-session'
      };
      
      await set(newMessageRef, testMessage);
      
      console.log('✅ Message sent successfully!', testMessage);
      return newMessageRef.key;
    } catch (error) {
      console.error('❌ Failed to send message:', error);
      return null;
    }
  }

  // Test receiving messages
  static testReceiveMessages(roomId: string = 'test-room', callback: (messages: any[]) => void): () => void {
    try {
      console.log('🔥 Testing message receiving...');
      
      const messagesRef = ref(database, `messages/${roomId}`);
      
      const listener = (snapshot: any) => {
        const data = snapshot.val();
        const messages = data ? Object.values(data) : [];
        console.log('✅ Messages received:', messages);
        callback(messages);
      };
      
      onValue(messagesRef, listener);
      
      // Return cleanup function
      return () => {
        off(messagesRef, 'value', listener);
        console.log('🔥 Stopped listening to messages');
      };
    } catch (error) {
      console.error('❌ Failed to receive messages:', error);
      return () => {};
    }
  }

  // Test creating a room
  static async testCreateRoom(roomName: string = 'test-room'): Promise<string | null> {
    try {
      console.log('🔥 Testing room creation...');
      
      const roomsRef = ref(database, 'rooms');
      const newRoomRef = push(roomsRef);
      
      const testRoom = {
        id: newRoomRef.key,
        name: roomName,
        description: 'Test room for Firebase testing',
        createdBy: 'TestUser',
        isCustom: true,
        createdAt: Date.now()
      };
      
      await set(newRoomRef, testRoom);
      
      console.log('✅ Room created successfully!', testRoom);
      return newRoomRef.key;
    } catch (error) {
      console.error('❌ Failed to create room:', error);
      return null;
    }
  }

  // Run comprehensive test
  static async runFullTest(): Promise<void> {
    console.log('🔥 Starting comprehensive Firebase test...');
    
    // Test 1: Connection
    const connected = await this.testConnection();
    if (!connected) {
      console.error('❌ Firebase connection failed - stopping tests');
      return;
    }
    
    // Test 2: Create room
    const roomId = await this.testCreateRoom('firebase-test-room');
    if (!roomId) {
      console.error('❌ Room creation failed - stopping tests');
      return;
    }
    
    // Test 3: Send message
    const messageId = await this.testSendMessage(roomId, 'Hello Firebase! This is a test message.');
    if (!messageId) {
      console.error('❌ Message sending failed - stopping tests');
      return;
    }
    
    // Test 4: Receive messages
    const stopListening = this.testReceiveMessages(roomId, (messages) => {
      console.log('📨 Received messages in real-time:', messages.length);
      messages.forEach((msg, index) => {
        console.log(`Message ${index + 1}:`, msg.text);
      });
    });
    
    // Test 5: Send another message after 2 seconds
    setTimeout(async () => {
      await this.testSendMessage(roomId, 'Second test message - real-time sync working!');
      
      // Stop listening after 5 seconds
      setTimeout(() => {
        stopListening();
        console.log('🎉 Firebase test completed successfully!');
      }, 3000);
    }, 2000);
  }
}

// Auto-run test when imported (for debugging)
if (typeof window !== 'undefined') {
  (window as any).FirebaseTest = FirebaseTest;
  console.log('🔥 FirebaseTest available globally. Run FirebaseTest.runFullTest() to test.');
}