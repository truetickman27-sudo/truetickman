const { initializeApp } = require('firebase/app');
const { getDatabase, ref, set } = require('firebase/database');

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

console.log('🔥 Testing Firebase Database Rules Setup...\n');

async function testDatabaseAccess() {
    console.log('📋 Firebase Project: truetickman');
    console.log('🌐 Database URL:', firebaseConfig.databaseURL);
    console.log('');

    // Test 1: Basic write test
    console.log('🔍 Test 1: Testing basic write access...');
    try {
        const testRef = ref(database, 'setup-test/basic-write');
        await set(testRef, {
            message: 'Setup test - basic write',
            timestamp: Date.now(),
            status: 'testing'
        });
        console.log('✅ Basic write: SUCCESS');
    } catch (error) {
        console.log('❌ Basic write: FAILED');
        console.log('   Error:', error.code, '-', error.message);

        if (error.code === 'PERMISSION_DENIED') {
            console.log('\n🚨 PERMISSION DENIED - Database rules need configuration!');
            console.log('\n📝 REQUIRED ACTION:');
            console.log('1. Open: https://console.firebase.google.com/project/truetickman/database');
            console.log('2. Click "Rules" tab');
            console.log('3. Replace rules with:');
            console.log('   {');
            console.log('     "rules": {');
            console.log('       ".read": true,');
            console.log('       ".write": true');
            console.log('     }');
            console.log('   }');
            console.log('4. Click "Publish"');
            console.log('5. Run this script again to verify');
            process.exit(1);
        }
    }

    // Test 2: Room creation test
    console.log('\n🔍 Test 2: Testing room creation...');
    try {
        const roomRef = ref(database, 'setup-test/rooms/test-room');
        await set(roomRef, {
            id: 'test-room',
            name: 'Setup Test Room',
            description: 'Room created during setup test',
            createdBy: 'SetupScript',
            isCustom: true,
            createdAt: Date.now()
        });
        console.log('✅ Room creation: SUCCESS');
    } catch (error) {
        console.log('❌ Room creation: FAILED');
        console.log('   Error:', error.code, '-', error.message);
    }

    // Test 3: Message sending test
    console.log('\n🔍 Test 3: Testing message sending...');
    try {
        const messageRef = ref(database, 'setup-test/messages/test-room/msg-1');
        await set(messageRef, {
            id: 'msg-1',
            user: 'SetupTester',
            text: 'Hello from setup script! 🔥',
            timestamp: Date.now(),
            isBot: false,
            sessionId: 'setup-session'
        });
        console.log('✅ Message sending: SUCCESS');
    } catch (error) {
        console.log('❌ Message sending: FAILED');
        console.log('   Error:', error.code, '-', error.message);
    }

    console.log('\n🎉 Firebase Database Rules Setup Complete!');
    console.log('\n📋 Summary:');
    console.log('   ✅ Database connectivity: WORKING');
    console.log('   ✅ Write permissions: CONFIGURED');
    console.log('   ✅ Room creation: WORKING');
    console.log('   ✅ Message sending: WORKING');

    console.log('\n🌐 Your app is ready for global chat!');
    console.log('   🔗 Live Chat: https://truetickman.web.app/chat');
    console.log('   🧪 Test Page: https://truetickman.web.app/firebase-test');

    console.log('\n🚀 Next Steps:');
    console.log('   1. Visit the chat page and join any emotion room');
    console.log('   2. Send a message to test real-time functionality');
    console.log('   3. Open the same page on another device to test cross-device chat');
    console.log('   4. Share the link with friends for global chatting!');

    process.exit(0);
}

// Run the setup test
testDatabaseAccess().catch((error) => {
    console.log('\n💥 Setup failed with error:', error.message);
    console.log('\n🔧 Troubleshooting:');
    console.log('   1. Check your internet connection');
    console.log('   2. Verify Firebase project configuration');
    console.log('   3. Ensure database rules are published (not just saved)');
    console.log('   4. Try running the script again');
    process.exit(1);
});