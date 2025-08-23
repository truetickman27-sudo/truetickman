import { ref, set, push, get } from 'firebase/database';
import { database } from '../config/firebase';

export class FirebaseDebug {
  
  static async runComprehensiveTest(): Promise<void> {
    console.log('🔍 Starting comprehensive Firebase debug test...');
    
    // Test 1: Check Firebase configuration
    console.log('\n📋 Firebase Configuration:');
    console.log('API Key:', import.meta.env.VITE_FIREBASE_API_KEY?.substring(0, 20) + '...');
    console.log('Auth Domain:', import.meta.env.VITE_FIREBASE_AUTH_DOMAIN);
    console.log('Database URL:', import.meta.env.VITE_FIREBASE_DATABASE_URL);
    console.log('Project ID:', import.meta.env.VITE_FIREBASE_PROJECT_ID);
    
    // Test 2: Check database instance
    console.log('\n🔥 Database Instance:');
    console.log('Database app name:', database.app.name);
    console.log('Database app options:', database.app.options);
    
    // Test 3: Basic connectivity test
    console.log('\n🔍 Test 1: Basic connectivity...');
    try {
      const testRef = ref(database, 'debug-test/connectivity');
      await set(testRef, {
        message: 'Browser connectivity test',
        timestamp: Date.now(),
        userAgent: navigator.userAgent
      });
      console.log('✅ Basic connectivity: SUCCESS');
    } catch (error: any) {
      console.log('❌ Basic connectivity: FAILED');
      console.log('Error code:', error?.code);
      console.log('Error message:', error?.message);
      console.log('Full error:', error);
      return;
    }
    
    // Test 4: Room creation test
    console.log('\n🔍 Test 2: Room creation...');
    try {
      const roomsRef = ref(database, 'debug-test/rooms');
      const newRoomRef = push(roomsRef);
      await set(newRoomRef, {
        id: newRoomRef.key,
        name: 'browser-debug-room',
        description: 'Room created from browser debug',
        createdBy: 'BrowserDebugger',
        isCustom: true,
        createdAt: Date.now()
      });
      console.log('✅ Room creation: SUCCESS');
      console.log('Room ID:', newRoomRef.key);
    } catch (error: any) {
      console.log('❌ Room creation: FAILED');
      console.log('Error code:', error?.code);
      console.log('Error message:', error?.message);
      return;
    }
    
    // Test 5: Message sending test
    console.log('\n🔍 Test 3: Message sending...');
    try {
      const messagesRef = ref(database, 'debug-test/messages/test-room');
      const newMessageRef = push(messagesRef);
      await set(newMessageRef, {
        id: newMessageRef.key,
        user: 'BrowserDebugger',
        text: 'Debug message from browser',
        timestamp: Date.now(),
        isBot: false,
        sessionId: 'browser-debug-session'
      });
      console.log('✅ Message sending: SUCCESS');
      console.log('Message ID:', newMessageRef.key);
    } catch (error: any) {
      console.log('❌ Message sending: FAILED');
      console.log('Error code:', error?.code);
      console.log('Error message:', error?.message);
      return;
    }
    
    // Test 6: Read test
    console.log('\n🔍 Test 4: Read access...');
    try {
      const testRef = ref(database, 'debug-test/connectivity');
      const snapshot = await get(testRef);
      console.log('✅ Read access: SUCCESS');
      console.log('Data:', snapshot.val());
    } catch (error: any) {
      console.log('❌ Read access: FAILED');
      console.log('Error code:', error?.code);
      console.log('Error message:', error?.message);
    }
    
    console.log('\n🎉 Firebase debug test completed!');
    console.log('\nIf all tests passed, Firebase should be working correctly.');
    console.log('If any tests failed, check the error messages above.');
  }
  
  static async testRealTimeChatService(): Promise<void> {
    console.log('\n🔍 Testing RealTimeChatService directly...');
    
    try {
      // Import the service
      const { realTimeChatService } = await import('../services/realTimeChatService');
      
      // Test initialization
      console.log('Initializing service...');
      const initialized = await realTimeChatService.initialize();
      console.log('Service initialized:', initialized);
      
      if (!initialized) {
        console.log('❌ Service initialization failed');
        return;
      }
      
      // Test room creation
      console.log('Creating test room...');
      const room = await realTimeChatService.createRoom('debug-room', 'Debug room', 'DebugUser');
      console.log('Room created:', room);
      
      // Test message sending
      console.log('Sending test message...');
      const message = await realTimeChatService.sendMessage(room.id, 'DebugUser', 'Hello from debug!');
      console.log('Message sent:', message);
      
      console.log('✅ RealTimeChatService test completed successfully!');
      
    } catch (error: any) {
      console.log('❌ RealTimeChatService test failed:', error);
      console.log('Error details:', {
        code: error?.code,
        message: error?.message,
        stack: error?.stack
      });
    }
  }
}

// Make it available globally for easy testing
if (typeof window !== 'undefined') {
  (window as any).FirebaseDebug = FirebaseDebug;
  console.log('🔍 FirebaseDebug available globally. Use:');
  console.log('  FirebaseDebug.runComprehensiveTest()');
  console.log('  FirebaseDebug.testRealTimeChatService()');
}