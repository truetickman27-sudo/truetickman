const { initializeApp } = require('firebase/app');
const { getDatabase, ref, push, set, get } = require('firebase/database');

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyD7c4HNATY9S6he669a_t8JvK91cPIWiP8",
  authDomain: "truetickman.firebaseapp.com",
  databaseURL: "https://truetickman-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "truetickman",
  storageBucket: "truetickman.firebasestorage.app",
  messagingSenderId: "252053223346",
  appId: "1:252053223346:web:ba143c98cef41b9b5896ab",
  measurementId: "G-0EDNDNY1XR"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

console.log('🔍 Diagnosing Firebase Database Issues...\n');

async function diagnoseFirebase() {
  console.log('📋 Firebase Configuration:');
  console.log('   Project ID:', firebaseConfig.projectId);
  console.log('   Database URL:', firebaseConfig.databaseURL);
  console.log('   API Key:', firebaseConfig.apiKey.substring(0, 20) + '...');
  console.log('');

  // Test 1: Basic read access
  console.log('🔍 Test 1: Testing read access...');
  try {
    const testRef = ref(database, '.info/connected');
    const snapshot = await get(testRef);
    console.log('✅ Read access: SUCCESS');
    console.log('   Connected:', snapshot.val());
  } catch (error) {
    console.log('❌ Read access: FAILED');
    console.log('   Error:', error.code, '-', error.message);
  }

  // Test 2: Basic write access
  console.log('\n🔍 Test 2: Testing write access...');
  try {
    const testRef = ref(database, 'test/write-test');
    await set(testRef, {
      message: 'Write test',
      timestamp: Date.now()
    });
    console.log('✅ Write access: SUCCESS');
  } catch (error) {
    console.log('❌ Write access: FAILED');
    console.log('   Error Code:', error.code);
    console.log('   Error Message:', error.message);
    
    if (error.code === 'PERMISSION_DENIED') {
      console.log('\n🚨 PERMISSION DENIED - Database rules need to be configured!');
      console.log('\n📝 To fix this:');
      console.log('1. Go to: https://console.firebase.google.com/project/truetickman/database');
      console.log('2. Click on "Rules" tab');
      console.log('3. Replace the rules with:');
      console.log('   {');
      console.log('     "rules": {');
      console.log('       ".read": true,');
      console.log('       ".write": true');
      console.log('     }');
      console.log('   }');
      console.log('4. Click "Publish"');
    }
  }

  // Test 3: Room creation
  console.log('\n🔍 Test 3: Testing room creation...');
  try {
    const roomsRef = ref(database, 'rooms');
    const newRoomRef = push(roomsRef);
    await set(newRoomRef, {
      id: newRoomRef.key,
      name: 'diagnosis-room',
      createdAt: Date.now()
    });
    console.log('✅ Room creation: SUCCESS');
    console.log('   Room ID:', newRoomRef.key);
  } catch (error) {
    console.log('❌ Room creation: FAILED');
    console.log('   Error:', error.code, '-', error.message);
  }

  // Test 4: Message sending
  console.log('\n🔍 Test 4: Testing message sending...');
  try {
    const messagesRef = ref(database, 'messages/test-room');
    const newMessageRef = push(messagesRef);
    await set(newMessageRef, {
      id: newMessageRef.key,
      user: 'DiagnosticTester',
      text: 'Diagnostic test message',
      timestamp: Date.now()
    });
    console.log('✅ Message sending: SUCCESS');
    console.log('   Message ID:', newMessageRef.key);
  } catch (error) {
    console.log('❌ Message sending: FAILED');
    console.log('   Error:', error.code, '-', error.message);
  }

  console.log('\n🏁 Diagnosis complete!');
  process.exit(0);
}

// Run diagnosis
diagnoseFirebase().catch((error) => {
  console.log('\n💥 Diagnosis failed with error:', error.message);
  console.log('Full error:', error);
  process.exit(1);
});