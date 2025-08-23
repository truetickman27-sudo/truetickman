const fs = require('fs');

// Create a client-side cleanup approach

console.log('🧹 Firebase Room Cleanup Script\n');

console.log('❌ This script requires Firebase Admin SDK credentials.');
console.log('📋 Alternative approaches to clean duplicate rooms:\n');

console.log('🔧 Method 1: Manual Cleanup via Firebase Console');
console.log('1. Go to: https://console.firebase.google.com/project/truetickman/database');
console.log('2. Navigate to Realtime Database');
console.log('3. Find the "rooms" node');
console.log('4. Delete duplicate emotion rooms manually');
console.log('5. Keep only one instance of each emotion (happy, sad, angry, etc.)\n');

console.log('🔧 Method 2: Client-side Cleanup (Recommended)');
console.log('Let me create a web-based cleanup tool...\n');

// Create a web-based cleanup tool
const cleanupHTML = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>TrueEmotion - Room Cleanup Tool</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
        .room { padding: 10px; margin: 5px 0; border: 1px solid #ddd; border-radius: 5px; }
        .duplicate { background-color: #ffe6e6; }
        .keep { background-color: #e6ffe6; }
        button { padding: 5px 10px; margin: 5px; cursor: pointer; }
        .delete-btn { background-color: #ff4444; color: white; border: none; border-radius: 3px; }
        .keep-btn { background-color: #44ff44; color: white; border: none; border-radius: 3px; }
        .status { padding: 10px; margin: 10px 0; border-radius: 5px; }
        .success { background-color: #d4edda; color: #155724; }
        .error { background-color: #f8d7da; color: #721c24; }
    </style>
</head>
<body>
    <h1>🧹 TrueEmotion Room Cleanup Tool</h1>
    <p>This tool helps you remove duplicate chat rooms from Firebase.</p>
    
    <div id="status"></div>
    <div id="rooms"></div>
    
    <script type="module">
        import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
        import { getDatabase, ref, get, remove } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js';

        // Firebase configuration
        const firebaseConfig = {
            apiKey: "AIzaSyD7c4HNATY9S6he669a_t8JvK91cPIWiP8",
            authDomain: "truetickman.firebaseapp.com",
            databaseURL: "https://truetickman-default-rtdb.asia-southeast1.firebasedatabase.app",
            projectId: "truetickman",
            storageBucket: "truetickman.firebasestorage.app",
            messagingSenderId: "252053223346",
            appId: "1:252053223346:web:ba143c98cef41b9b5896ab"
        };

        // Initialize Firebase
        const app = initializeApp(firebaseConfig);
        const database = getDatabase(app);

        const statusDiv = document.getElementById('status');
        const roomsDiv = document.getElementById('rooms');

        function showStatus(message, type = 'success') {
            statusDiv.innerHTML = \`<div class="status \${type}">\${message}</div>\`;
        }

        async function loadRooms() {
            try {
                showStatus('Loading rooms...', 'info');
                
                const roomsRef = ref(database, 'rooms');
                const snapshot = await get(roomsRef);
                const roomsData = snapshot.val() || {};

                // Group rooms by name to find duplicates
                const roomsByName = {};
                Object.entries(roomsData).forEach(([id, room]) => {
                    if (!room || !room.name) return;
                    
                    const name = room.name.toLowerCase();
                    if (!roomsByName[name]) {
                        roomsByName[name] = [];
                    }
                    roomsByName[name].push({ id, ...room });
                });

                // Display rooms
                roomsDiv.innerHTML = '';
                let duplicateCount = 0;

                Object.entries(roomsByName).forEach(([name, rooms]) => {
                    if (rooms.length > 1) {
                        duplicateCount += rooms.length - 1;
                        
                        const groupDiv = document.createElement('div');
                        groupDiv.innerHTML = \`<h3>📁 \${name} (\${rooms.length} duplicates)</h3>\`;
                        
                        rooms.forEach((room, index) => {
                            const roomDiv = document.createElement('div');
                            roomDiv.className = \`room \${index === 0 ? 'keep' : 'duplicate'}\`;
                            roomDiv.innerHTML = \`
                                <strong>\${room.name}</strong> (ID: \${room.id})
                                <br>Created: \${new Date(room.createdAt).toLocaleString()}
                                <br>By: \${room.createdBy}
                                <br>
                                \${index === 0 
                                    ? '<button class="keep-btn">✅ Keep This One</button>' 
                                    : \`<button class="delete-btn" onclick="deleteRoom('\${room.id}', '\${room.name}')">🗑️ Delete Duplicate</button>\`
                                }
                            \`;
                            groupDiv.appendChild(roomDiv);
                        });
                        
                        roomsDiv.appendChild(groupDiv);
                    }
                });

                if (duplicateCount === 0) {
                    showStatus('✅ No duplicate rooms found! Your chat is clean.', 'success');
                    roomsDiv.innerHTML = '<p>🎉 All rooms are unique. No cleanup needed!</p>';
                } else {
                    showStatus(\`Found \${duplicateCount} duplicate rooms that can be cleaned up.\`, 'info');
                }

            } catch (error) {
                showStatus(\`Error loading rooms: \${error.message}\`, 'error');
                console.error('Error:', error);
            }
        }

        window.deleteRoom = async function(roomId, roomName) {
            if (!confirm(\`Are you sure you want to delete the duplicate "\${roomName}" room?\`)) {
                return;
            }

            try {
                showStatus(\`Deleting duplicate \${roomName} room...\`, 'info');
                
                const roomRef = ref(database, \`rooms/\${roomId}\`);
                await remove(roomRef);
                
                // Also remove messages for this room
                const messagesRef = ref(database, \`messages/\${roomId}\`);
                await remove(messagesRef);
                
                showStatus(\`✅ Successfully deleted duplicate \${roomName} room!\`, 'success');
                
                // Reload rooms
                setTimeout(loadRooms, 1000);
                
            } catch (error) {
                showStatus(\`❌ Error deleting room: \${error.message}\`, 'error');
                console.error('Delete error:', error);
            }
        };

        // Load rooms on page load
        loadRooms();
    </script>
</body>
</html>`;

console.log('✅ Created web-based cleanup tool!');
console.log('📁 Saving as: room-cleanup-tool.html\n');

fs.writeFileSync('room-cleanup-tool.html', cleanupHTML);

console.log('🚀 How to use the cleanup tool:');
console.log('1. Open room-cleanup-tool.html in your browser');
console.log('2. The tool will automatically detect duplicate rooms');
console.log('3. Click "Delete Duplicate" buttons to remove unwanted rooms');
console.log('4. Keep the first instance of each emotion room');
console.log('5. Refresh your TrueEmotion app to see clean room list\n');

console.log('🔧 Alternative: Clear all rooms and let app recreate them');
console.log('1. Go to Firebase Console → Realtime Database');
console.log('2. Delete the entire "rooms" node');
console.log('3. Refresh your TrueEmotion app');
console.log('4. The app will recreate the 10 standard emotion rooms\n');

console.log('✨ After cleanup, you should have exactly:');
console.log('   • happy, sad, angry, fear, surprise');
console.log('   • love, calm, excited, grateful, confused');
console.log('   • Plus any custom rooms users created');