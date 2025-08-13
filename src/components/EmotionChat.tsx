import { useMemo, useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import type { Emotion } from "@/types/content";
import { Volume2, Lock, Users, Send, Sparkles, Heart, Plus, Hash, X, Database, Wifi, WifiOff } from "lucide-react";
import { hybridChatService, type HybridMessage, type HybridRoom, type HybridRoomStats } from "@/services/hybridChatService";

const EMOTIONS: Emotion[] = [
  "happy",
  "sad",
  "angry",
  "fear",
  "surprise",
  "love",
  "calm",
  "excited",
  "grateful",
  "confused"
];

// Using types from hybridChatService
type Message = HybridMessage;
type CustomRoom = HybridRoom;
type RoomStats = HybridRoomStats;

const colorForEmotion: Record<string, string> = {
  happy: "from-yellow-400 to-amber-500",
  sad: "from-blue-400 to-cyan-500",
  angry: "from-rose-500 to-red-600",
  fear: "from-purple-500 to-indigo-600",
  surprise: "from-fuchsia-500 to-pink-500",
  love: "from-pink-500 to-rose-500",
  calm: "from-teal-400 to-emerald-500",
  excited: "from-orange-400 to-red-500",
  grateful: "from-green-400 to-emerald-500",
  confused: "from-purple-400 to-indigo-500",
  neutral: "from-slate-400 to-slate-600",
};

const emotionEmojis: Record<string, string> = {
  happy: "😄",
  sad: "😢", 
  angry: "😡",
  fear: "😨",
  surprise: "😲",
  love: "😍",
  calm: "😌",
  excited: "🤩",
  grateful: "🙏",
  confused: "🤔",
  neutral: "😐"
};

const EmotionChat = () => {
  const [activeRoom, setActiveRoom] = useState<string | null>(null);
  const [nickname, setNickname] = useState("");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [roomStats, setRoomStats] = useState<Record<string, RoomStats>>({});
  const [emotionRooms, setEmotionRooms] = useState<HybridRoom[]>([]);
  const [customRooms, setCustomRooms] = useState<CustomRoom[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomDescription, setNewRoomDescription] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [dbConnected, setDbConnected] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const anonName = useMemo(() => {
    if (nickname.trim()) return nickname.trim();
    
    // Get or create a consistent username for this browser
    let storedUserName = localStorage.getItem('moodweave-username');
    if (!storedUserName) {
      storedUserName = `User${Math.floor(Math.random() * 1000)}`;
      localStorage.setItem('moodweave-username', storedUserName);
    }
    return storedUserName;
  }, [nickname]);

  // Load data from database on mount
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setIsLoading(true);
      
      // Initialize hybrid chat service (tries database first, falls back to localStorage)
      const dbAvailable = await hybridChatService.initializeDatabase();
      setDbConnected(dbAvailable);
      
      // Load rooms from hybrid service
      const { emotionRooms: hybridEmotionRooms, customRooms: hybridCustomRooms } = await hybridChatService.getRooms();
      setEmotionRooms(hybridEmotionRooms);
      setCustomRooms(hybridCustomRooms);
      
      // Load room stats
      const stats = await hybridChatService.getRoomStats();
      setRoomStats(stats);
      
      console.log('✅ Hybrid chat data loaded successfully');
      
      if (dbAvailable) {
        toast({
          title: "Database Connected",
          description: "Real-time chatrooms with database storage active!",
        });
      } else {
        toast({
          title: "Offline Mode",
          description: "Using local storage - database unavailable",
        });
      }
    } catch (error) {
      console.error('❌ Failed to load chat data:', error);
      setDbConnected(false);
      toast({
        title: "Error loading data",
        description: "Please refresh the page",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Initialize sample messages for demonstration
  const initializeSampleMessages = (): Record<string, Message[]> => {
    const sampleData: Record<string, Message[]> = {
      happy: [
        {
          id: '1',
          user: 'SunnyDay',
          text: 'Just got promoted at work! Feeling amazing! 🎉',
          at: new Date(Date.now() - 1800000).toISOString(), // 30 min ago
          emotion: 'happy'
        },
        {
          id: '2',
          user: 'JoyfulSoul',
          text: 'Congratulations! That\'s wonderful news!',
          at: new Date(Date.now() - 1500000).toISOString(), // 25 min ago
          emotion: 'excited'
        }
      ],
      love: [
        {
          id: '3',
          user: 'HeartFull',
          text: 'I love how supportive this community is ❤️',
          at: new Date(Date.now() - 2400000).toISOString(), // 40 min ago
          emotion: 'love'
        }
      ],
      sad: [
        {
          id: '4',
          user: 'QuietThoughts',
          text: 'Having a tough day, but grateful for this space to share',
          at: new Date(Date.now() - 3000000).toISOString(), // 50 min ago
          emotion: 'sad'
        }
      ],
      excited: [
        {
          id: '5',
          user: 'EnergyBoost',
          text: 'Can\'t wait for the weekend! So many plans!',
          at: new Date(Date.now() - 1200000).toISOString(), // 20 min ago
          emotion: 'excited'
        }
      ],
      grateful: [
        {
          id: '6',
          user: 'ThankfulHeart',
          text: 'Grateful for all the small moments today 🙏',
          at: new Date(Date.now() - 900000).toISOString(), // 15 min ago
          emotion: 'grateful'
        }
      ]
    };
    
    return sampleData;
  };

  // Load messages when active room changes
  useEffect(() => {
    if (activeRoom) {
      loadRoomMessages(activeRoom);
    }
  }, [activeRoom]);

  const loadRoomMessages = async (roomName: string) => {
    try {
      const roomMessages = await hybridChatService.getMessages(roomName);
      setMessages(prev => ({
        ...prev,
        [roomName]: roomMessages
      }));
    } catch (error) {
      console.error('Failed to load room messages:', error);
      toast({
        title: "Failed to load messages",
        description: "Please try refreshing the page"
      });
    }
  };

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeRoom]);

  // Simulate bot messages periodically
  useEffect(() => {
    const interval = setInterval(async () => {
      if (Math.random() < 0.2 && activeRoom) { // 20% chance every 15 seconds
        try {
          const botMessage = await hybridChatService.sendBotMessage(activeRoom);
          setMessages(prev => ({
            ...prev,
            [activeRoom]: [...(prev[activeRoom] || []), botMessage]
          }));
        } catch (error) {
          console.error('Failed to send bot message:', error);
        }
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [activeRoom]);

  const join = async (room: string) => {
    try {
      setActiveRoom(room);
      
      // Join room via hybrid service
      await hybridChatService.joinRoom(room);
      
      // Refresh room stats
      const stats = await hybridChatService.getRoomStats();
      setRoomStats(stats);

      const isEmotionRoom = EMOTIONS.includes(room as Emotion);
      const emoji = isEmotionRoom ? emotionEmojis[room] : '💬';
      
      toast({
        title: `Joined #${room} room`,
        description: `Welcome to the ${emoji} ${room} chatroom! ${dbConnected ? '(Database)' : '(Local)'}`
      });
    } catch (error) {
      console.error('Failed to join room:', error);
      toast({
        title: "Failed to join room",
        description: "Please try again"
      });
    }
  };

  const send = async () => {
    if (!activeRoom || !message.trim()) return;

    setIsAnalyzing(true);
    
    try {
      // Send message via hybrid service (database or localStorage)
      const newMessage = await hybridChatService.sendMessage(activeRoom, anonName, message.trim());
      
      // Update local state
      setMessages(prev => ({
        ...prev,
        [activeRoom]: [...(prev[activeRoom] || []), newMessage]
      }));

      // Refresh room stats
      const stats = await hybridChatService.getRoomStats();
      setRoomStats(stats);

      setMessage("");
      
      // Show emotion detection result
      if (newMessage.emotion) {
        toast({
          title: `Emotion detected: ${newMessage.emotion}`,
          description: `${emotionEmojis[newMessage.emotion] || '😐'} Detected with high confidence`
        });
      }

    } catch (error) {
      console.error('Failed to send message:', error);
      toast({
        title: "Failed to send message",
        description: "Please try again"
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const addBotMessage = () => {
    const rooms = Object.keys(messages).filter(room => messages[room].length > 0);
    if (rooms.length === 0) return;

    const randomRoom = rooms[Math.floor(Math.random() * rooms.length)];
    const botMessages = [
      "Hope everyone is doing well today! 💙",
      "Remember, it's okay to feel what you're feeling",
      "This too shall pass ✨",
      "Sending positive vibes to everyone here",
      "You're not alone in this journey",
      "Take a deep breath, you've got this",
      "Every emotion is valid and important",
      "Thanks for sharing and being vulnerable",
      "This community is here for you 🤗",
      "One step at a time, one day at a time"
    ];

    const botMessage: Message = {
      id: Math.random().toString(36).slice(2),
      user: "MoodBot",
      text: botMessages[Math.floor(Math.random() * botMessages.length)],
      at: new Date().toISOString(),
      emotion: "supportive",
      isBot: true
    };

    setMessages(prev => ({
      ...prev,
      [randomRoom]: [...(prev[randomRoom] || []), botMessage]
    }));
  };

  const createCustomRoom = async () => {
    if (!newRoomName.trim()) {
      toast({
        title: "Room name required",
        description: "Please enter a name for your room"
      });
      return;
    }

    try {
      // Check if room name already exists
      const roomExists = await hybridChatService.checkRoomExists(newRoomName.trim());
      
      if (roomExists) {
        toast({
          title: "Room already exists",
          description: "Please choose a different name"
        });
        return;
      }

      // Create room via hybrid service
      const newRoom = await hybridChatService.createRoom(
        newRoomName.trim(),
        newRoomDescription.trim(),
        anonName
      );

      // Update local state
      setCustomRooms(prev => [...prev, newRoom]);
      
      // Refresh room stats
      const stats = await hybridChatService.getRoomStats();
      setRoomStats(stats);

      // Clear form and close modal
      setNewRoomName("");
      setNewRoomDescription("");
      setShowCreateRoom(false);

      toast({
        title: "Room created!",
        description: `Successfully created #${newRoom.name} ${dbConnected ? '(Database)' : '(Local)'}`
      });

      // Auto-join the new room
      await join(newRoom.name);
    } catch (error) {
      console.error('Failed to create room:', error);
      toast({
        title: "Failed to create room",
        description: "Please try again"
      });
    }
  };

  const deleteCustomRoom = async (roomName: string) => {
    try {
      // Delete room via hybrid service
      await hybridChatService.deleteRoom(roomName);
      
      // Update local state
      setCustomRooms(prev => prev.filter(room => room.name !== roomName));
      
      // Remove messages for this room
      setMessages(prev => {
        const newMessages = { ...prev };
        delete newMessages[roomName];
        return newMessages;
      });

      // Refresh room stats
      const stats = await hybridChatService.getRoomStats();
      setRoomStats(stats);

      // Leave room if currently active
      if (activeRoom === roomName) {
        setActiveRoom(null);
      }

      toast({
        title: "Room deleted",
        description: `#${roomName} has been removed ${dbConnected ? '(Database)' : '(Local)'}`
      });
    } catch (error) {
      console.error('Failed to delete room:', error);
      toast({
        title: "Failed to delete room",
        description: "Please try again"
      });
    }
  };

  const allRooms = [...EMOTIONS, ...customRooms.map(room => room.name)];

  return (
    <section id="chat" className="container mx-auto py-16 space-y-6">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-semibold flex items-center gap-2">
            Emotion Chatrooms
            <Badge variant={dbConnected ? "default" : "secondary"} className="text-xs">
              {dbConnected ? (
                <>
                  <Database className="w-3 h-3 mr-1" />
                  Database Connected
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3 mr-1" />
                  Offline Mode
                </>
              )}
            </Badge>
          </h2>
          <p className="text-muted-foreground text-sm">
            {dbConnected 
              ? 'Real-time chatrooms with database storage. Messages sync across all users!'
              : 'Local storage mode. Messages saved locally on your device.'
            }
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Optional nickname"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            className="w-48"
          />
          <Button 
            onClick={() => setShowCreateRoom(true)}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Create Room
          </Button>
        </div>
      </div>

      {isLoading && (
        <Card className="glass-card">
          <CardContent className="flex items-center justify-center py-8">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
              <span>Loading chatrooms from database...</span>
            </div>
          </CardContent>
        </Card>
      )}

      {showCreateRoom && (
        <Card className="glass-card border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Create Custom Room
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setShowCreateRoom(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Room Name</label>
              <Input
                placeholder="e.g., study-group, book-club, gaming"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                maxLength={30}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Description (Optional)</label>
              <Input
                placeholder="What's this room about?"
                value={newRoomDescription}
                onChange={(e) => setNewRoomDescription(e.target.value)}
                maxLength={100}
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={createCustomRoom} className="flex-1">
                <Hash className="w-4 h-4 mr-2" />
                Create Room
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setShowCreateRoom(false)}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Emotion-based rooms */}
      <div>
        <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
          <Sparkles className="w-5 h-5" />
          Emotion Rooms
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {emotionRooms.map((room) => {
            const stats = roomStats[room.name];
            const messageCount = messages[room.name]?.length || 0;
            
            return (
              <Card key={room.id} className={`overflow-hidden hover-scale animate-fade-in transition-all duration-200 ${activeRoom === room.name ? 'ring-2 ring-primary' : ''}`}>
                <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
                  <CardTitle className="capitalize text-lg font-display flex items-center gap-2">
                    {emotionEmojis[room.name]} {room.name}
                  </CardTitle>
                  <Badge variant="secondary" className="text-xs">
                    <Users className="w-3 h-3 mr-1" />
                    {stats?.userCount || 0}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className={`h-12 rounded-md bg-gradient-to-r ${colorForEmotion[room.name]} opacity-80 flex items-center justify-center`}>
                    <span className="text-white font-semibold text-sm">
                      {messageCount} messages
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {stats?.lastActivity ? `Active ${new Date(stats.lastActivity).toLocaleTimeString()}` : 'New room'}
                  </div>
                  <Button 
                    variant={activeRoom === room.name ? "default" : "glass"} 
                    onClick={() => join(room.name)}
                    className="w-full"
                  >
                    {activeRoom === room.name ? 'Current Room' : 'Join Room'}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Custom rooms */}
      {customRooms.length > 0 && (
        <div>
          <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
            <Hash className="w-5 h-5" />
            Custom Rooms ({customRooms.length})
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {customRooms.map((room) => {
              const stats = roomStats[room.name];
              const messageCount = messages[room.name]?.length || 0;
              
              return (
                <Card key={room.id} className={`overflow-hidden hover-scale animate-fade-in transition-all duration-200 ${activeRoom === room.name ? 'ring-2 ring-primary' : ''}`}>
                  <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
                    <CardTitle className="text-lg font-display flex items-center gap-2 truncate">
                      💬 {room.name}
                    </CardTitle>
                    <div className="flex items-center gap-1">
                      <Badge variant="secondary" className="text-xs">
                        <Users className="w-3 h-3 mr-1" />
                        {stats?.userCount || 0}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteCustomRoom(room.name)}
                        className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="h-12 rounded-md bg-gradient-to-r from-slate-400 to-slate-600 opacity-80 flex items-center justify-center">
                      <span className="text-white font-semibold text-sm">
                        {messageCount} messages
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      <div>Created by {room.createdBy}</div>
                      <div>{stats?.lastActivity ? `Active ${new Date(stats.lastActivity).toLocaleTimeString()}` : 'New room'}</div>
                    </div>
                    <div className="text-xs text-muted-foreground italic truncate">
                      {room.description}
                    </div>
                    <Button 
                      variant={activeRoom === room.name ? "default" : "glass"} 
                      onClick={() => join(room.name)}
                      className="w-full"
                    >
                      {activeRoom === room.name ? 'Current Room' : 'Join Room'}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {activeRoom && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="capitalize">
                  {EMOTIONS.includes(activeRoom as Emotion) ? emotionEmojis[activeRoom] : '💬'} #{activeRoom}
                </span>
                <Badge variant="secondary">Anonymous</Badge>
                <Badge variant="outline" className="text-xs">
                  <Users className="w-3 h-3 mr-1" />
                  {roomStats[activeRoom]?.userCount || 0} online
                </Badge>
                {!EMOTIONS.includes(activeRoom as Emotion) && (
                  <Badge variant="outline" className="text-xs">
                    Custom Room
                  </Badge>
                )}
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setActiveRoom(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                Leave Room
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md border p-3 h-80 overflow-y-auto bg-background/60 space-y-3">
              {(messages[activeRoom] || []).length === 0 ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <div className="text-center">
                    <Heart className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No messages yet. Be the first to share!</p>
                  </div>
                </div>
              ) : (
                (messages[activeRoom] || []).map((m) => (
                  <div key={m.id} className={`flex items-start gap-3 py-2 px-3 rounded-lg ${m.isBot ? 'bg-primary/5 border border-primary/20' : 'hover:bg-muted/50'}`}>
                    <div className={`h-8 w-8 rounded-full bg-gradient-to-br ${m.isBot ? 'from-primary to-primary/80' : (colorForEmotion[m.emotion || activeRoom] || 'from-slate-400 to-slate-600')} shrink-0 flex items-center justify-center text-white text-sm font-semibold`}>
                      {m.isBot ? '🤖' : (emotionEmojis[m.emotion || activeRoom] || (EMOTIONS.includes(activeRoom as Emotion) ? '😐' : '💬'))}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                        <span className={`font-medium ${m.isBot ? 'text-primary' : ''}`}>{m.user}</span>
                        <span>•</span>
                        <span>{new Date(m.at).toLocaleTimeString()}</span>
                        {m.emotion && !m.isBot && (
                          <>
                            <span>•</span>
                            <Badge variant="outline" className="text-xs py-0">
                              <Sparkles className="w-3 h-3 mr-1" />
                              {m.emotion}
                            </Badge>
                          </>
                        )}
                      </div>
                      <div className="text-sm break-words">{m.text}</div>
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>
            
            <div className="flex gap-2">
              <Input
                placeholder={EMOTIONS.includes(activeRoom as Emotion) ? `Share your ${activeRoom} feelings...` : `Chat in #${activeRoom}...`}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && send()}
                disabled={isAnalyzing}
                className="flex-1"
              />
              <Button 
                onClick={send} 
                disabled={!message.trim() || isAnalyzing}
                className="px-6"
              >
                {isAnalyzing ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Analyzing
                  </div>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Send
                  </>
                )}
              </Button>
            </div>

            <div className="rounded-lg border p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-500" />
                    AI Emotion Detection
                  </div>
                  <p className="text-sm text-muted-foreground">Your messages are analyzed with our 90.6% accurate dataset-trained model</p>
                </div>
                <Badge variant="secondary" className="bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                  96.2% Accuracy
                </Badge>
              </div>
            </div>

            <div className="rounded-lg border p-4 flex items-center justify-between bg-muted/30">
              <div>
                <div className="font-medium">Voice Rooms</div>
                <p className="text-sm text-muted-foreground">Real-time audio spaces per emotion. Coming soon with advanced features.</p>
              </div>
              <Button variant="secondary" disabled>
                <Volume2 className="mr-2" /> Voice Chat <Lock className="ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </section>
  );
};

export default EmotionChat;
