import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { FirebaseTest } from '../utils/firebaseTest';
import { FirebaseDebug } from '../utils/firebaseDebug';
import ServerlessCleanupStatus from './ServerlessCleanupStatus';
import { Wifi, WifiOff, Send, MessageCircle, Database } from 'lucide-react';

const FirebaseTestComponent: React.FC = () => {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [testMessages, setTestMessages] = useState<any[]>([]);
  const [testMessage, setTestMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [testResults, setTestResults] = useState<string[]>([]);
  const [currentRoomId, setCurrentRoomId] = useState<string | null>(null);

  const addTestResult = (result: string) => {
    setTestResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${result}`]);
  };

  // Test Firebase connection
  const testConnection = async () => {
    setIsLoading(true);
    addTestResult('Testing Firebase connection...');
    
    try {
      const connected = await FirebaseTest.testConnection();
      setIsConnected(connected);
      
      if (connected) {
        addTestResult('✅ Firebase connection successful!');
      } else {
        addTestResult('❌ Firebase connection failed!');
      }
    } catch (error) {
      addTestResult(`❌ Connection error: ${error}`);
      setIsConnected(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Test creating a room
  const testCreateRoom = async () => {
    setIsLoading(true);
    addTestResult('Creating test room...');
    
    try {
      const roomId = await FirebaseTest.testCreateRoom(`test-room-${Date.now()}`);
      if (roomId) {
        setCurrentRoomId(roomId);
        addTestResult(`✅ Room created with ID: ${roomId}`);
        
        // Start listening to messages in this room
        const stopListening = FirebaseTest.testReceiveMessages(roomId, (messages) => {
          setTestMessages(messages);
          addTestResult(`📨 Received ${messages.length} messages in real-time`);
        });
        
        // Store cleanup function
        (window as any).stopFirebaseListening = stopListening;
      } else {
        addTestResult('❌ Failed to create room');
      }
    } catch (error) {
      addTestResult(`❌ Room creation error: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Test sending a message
  const testSendMessage = async () => {
    if (!currentRoomId || !testMessage.trim()) return;
    
    setIsLoading(true);
    addTestResult(`Sending message: "${testMessage}"`);
    
    try {
      const messageId = await FirebaseTest.testSendMessage(currentRoomId, testMessage);
      if (messageId) {
        addTestResult(`✅ Message sent with ID: ${messageId}`);
        setTestMessage('');
      } else {
        addTestResult('❌ Failed to send message');
      }
    } catch (error) {
      addTestResult(`❌ Send message error: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Run full test suite
  const runFullTest = async () => {
    setTestResults([]);
    setTestMessages([]);
    addTestResult('🔥 Starting comprehensive Firebase test...');
    
    try {
      await FirebaseTest.runFullTest();
    } catch (error) {
      addTestResult(`❌ Full test error: ${error}`);
    }
  };

  // Run debug test
  const runDebugTest = async () => {
    setTestResults([]);
    addTestResult('🔍 Starting Firebase debug test...');
    
    try {
      await FirebaseDebug.runComprehensiveTest();
      addTestResult('✅ Debug test completed - check browser console for details');
    } catch (error) {
      addTestResult(`❌ Debug test error: ${error}`);
    }
  };

  // Test RealTimeChatService
  const testChatService = async () => {
    setTestResults([]);
    addTestResult('🔍 Testing RealTimeChatService...');
    
    try {
      await FirebaseDebug.testRealTimeChatService();
      addTestResult('✅ RealTimeChatService test completed - check browser console for details');
    } catch (error) {
      addTestResult(`❌ RealTimeChatService test error: ${error}`);
    }
  };

  // Test connection on component mount
  useEffect(() => {
    testConnection();
    
    // Add debug info to console
    console.log('🔥 Firebase Config Debug:', {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.substring(0, 20) + '...',
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID
    });
    
    // Cleanup on unmount
    return () => {
      if ((window as any).stopFirebaseListening) {
        (window as any).stopFirebaseListening();
      }
    };
  }, []);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            🔥 Firebase Realtime Database Test
            {isConnected === true && (
              <Badge variant="secondary" className="bg-green-100 text-green-700">
                <Wifi className="w-3 h-3 mr-1" />
                Connected
              </Badge>
            )}
            {isConnected === false && (
              <Badge variant="secondary" className="bg-red-100 text-red-700">
                <WifiOff className="w-3 h-3 mr-1" />
                Disconnected
              </Badge>
            )}
            {isConnected === null && (
              <Badge variant="secondary" className="bg-yellow-100 text-yellow-700">
                Testing...
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          
          {/* Test Controls */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            <Button 
              onClick={testConnection} 
              disabled={isLoading}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Database className="w-4 h-4" />
              Test Connection
            </Button>
            
            <Button 
              onClick={testCreateRoom} 
              disabled={isLoading || !isConnected}
              variant="outline"
              className="flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              Create Room
            </Button>
            
            <Button 
              onClick={runFullTest} 
              disabled={isLoading}
              className="flex items-center gap-2"
            >
              🔥 Full Test
            </Button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            <Button 
              onClick={runDebugTest} 
              disabled={isLoading}
              variant="outline"
              className="flex items-center gap-2"
            >
              🔍 Debug Test
            </Button>
            
            <Button 
              onClick={testChatService} 
              disabled={isLoading}
              variant="outline"
              className="flex items-center gap-2"
            >
              💬 Test Chat Service
            </Button>
            
            <Button 
              onClick={() => {
                setTestResults([]);
                setTestMessages([]);
              }} 
              variant="ghost"
            >
              Clear Results
            </Button>
          </div>

          {/* Message Sending */}
          {currentRoomId && (
            <div className="space-y-2">
              <h3 className="font-semibold">Send Test Message</h3>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter test message..."
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && testSendMessage()}
                  disabled={isLoading}
                />
                <Button 
                  onClick={testSendMessage}
                  disabled={isLoading || !testMessage.trim()}
                  className="flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  Send
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                Room ID: {currentRoomId}
              </p>
            </div>
          )}

          {/* Real-time Messages */}
          {testMessages.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-semibold">Real-time Messages ({testMessages.length})</h3>
              <div className="bg-muted/50 rounded-lg p-3 max-h-40 overflow-y-auto space-y-2">
                {testMessages.map((msg, index) => (
                  <div key={index} className="bg-background rounded p-2 text-sm">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                      <span className="font-medium">{msg.user}</span>
                      <span>•</span>
                      <span>{new Date(msg.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <div>{msg.text}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Test Results Log */}
          <div className="space-y-2">
            <h3 className="font-semibold">Test Results Log</h3>
            <div className="bg-black text-green-400 rounded-lg p-3 max-h-60 overflow-y-auto font-mono text-sm">
              {testResults.length === 0 ? (
                <div className="text-muted-foreground">No test results yet...</div>
              ) : (
                testResults.map((result, index) => (
                  <div key={index} className="mb-1">
                    {result}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Instructions */}
          <div className="bg-blue-50 p-4 rounded-lg text-sm">
            <h4 className="font-semibold text-blue-800 mb-2">How to Test:</h4>
            <ol className="list-decimal list-inside space-y-1 text-blue-700">
              <li>Click "Test Connection" to verify Firebase connectivity</li>
              <li>Click "Create Room" to create a test chat room</li>
              <li>Type a message and click "Send" to test message sending</li>
              <li>Open this page in another browser tab/window to test real-time sync</li>
              <li>Click "Full Test" to run all tests automatically</li>
            </ol>
          </div>

        </CardContent>
      </Card>

      {/* Serverless Cleanup Status */}
      <ServerlessCleanupStatus />
    </div>
  );
};

export default FirebaseTestComponent;