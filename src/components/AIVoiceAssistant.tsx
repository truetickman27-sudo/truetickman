import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Bot, 
  Loader2,
  RotateCcw,
  Settings
} from 'lucide-react';
import { aiVoiceService, type ConversationState } from '../services/aiVoiceService';

const AIVoiceAssistant: React.FC = () => {
  const [state, setState] = useState<ConversationState>(aiVoiceService.getState());
  const [isInitialized, setIsInitialized] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    // Subscribe to voice service state changes
    const unsubscribe = aiVoiceService.subscribe((newState) => {
      setState(newState);
      
      // Handle video lip-sync
      handleVideoSync(newState);
    });

    return () => {
      unsubscribe();
      aiVoiceService.cleanup();
    };
  }, []);

  // Handle video synchronization with AI speech - ONLY show video when AI speaks
  const handleVideoSync = (voiceState: ConversationState) => {
    const video = videoRef.current;
    if (!video) return;

    if (voiceState.isSpeaking && voiceState.audioUrl) {
      // AI is speaking - show and play the video
      video.src = '/videos/character-talking.mp4';
      video.style.display = 'block';
      video.style.opacity = '1';
      video.loop = true;
      video.play().catch(console.error);
    } else {
      // AI not speaking - hide the video completely
      video.pause();
      video.style.display = 'none';
      video.style.opacity = '0';
    }
  };

  // Initialize the voice assistant
  const initializeAssistant = async () => {
    try {
      const success = await aiVoiceService.initializeAudio();
      if (success) {
        setIsInitialized(true);
        toast({
          title: "Emma is Ready! 👋",
          description: "Just start talking! Emma will appear when she responds."
        });
        
        // Auto-start first conversation
        setTimeout(() => {
          aiVoiceService.startListening();
        }, 1000);
      } else {
        toast({
          title: "Microphone Access Required",
          description: "Please allow microphone access to chat with Emma",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Initialization Failed",
        description: "Could not initialize voice assistant",
        variant: "destructive"
      });
    }
  };

  // Start listening manually
  const startListening = () => {
    aiVoiceService.startListening();
  };

  // Stop listening
  const stopListening = () => {
    aiVoiceService.stopListening();
  };

  // Stop current audio
  const stopAudio = () => {
    aiVoiceService.stopAudio();
  };

  // Clear conversation and restart
  const restartConversation = () => {
    aiVoiceService.clearConversation();
    aiVoiceService.stopAudio();
    toast({
      title: "New Conversation Started",
      description: "Emma is ready for a fresh chat!"
    });
    
    // Auto-start listening after restart
    setTimeout(() => {
      if (isInitialized) {
        aiVoiceService.startListening();
      }
    }, 1000);
  };

  // Toggle auto-listen feature
  const toggleAutoListen = () => {
    aiVoiceService.toggleAutoListen();
    toast({
      title: state.autoListenEnabled ? "Auto-Listen Disabled" : "Auto-Listen Enabled",
      description: state.autoListenEnabled 
        ? "You'll need to click 'Talk' after Emma speaks"
        : "Emma will automatically listen after she finishes speaking"
    });
  };

  // Get status message
  const getStatusMessage = () => {
    if (state.error) return state.error;
    if (state.isListening) return "I'm listening... speak naturally 👂";
    if (state.isProcessing) return "Processing your message... 🤔";
    if (state.isSpeaking) return "Emma is speaking... 💬";
    return "Ready for conversation! 😊";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50 flex flex-col overflow-hidden">
      
      {/* Header - Compact on Mobile */}
      <div className="text-center py-3 sm:py-6 px-4">
        <h1 className="text-xl sm:text-3xl md:text-4xl font-bold flex items-center justify-center gap-2 sm:gap-3 mb-1 sm:mb-2">
          <Bot className="w-5 h-5 sm:w-8 sm:h-8 md:w-10 md:h-10 text-purple-500" />
          Emma
          <Badge variant="secondary" className="bg-purple-100 text-purple-700 text-xs">
            Voice-Only
          </Badge>
        </h1>
        <p className="text-gray-600 text-xs sm:text-lg">
          AI companion appears when speaking
        </p>
      </div>

      {/* Main Character Video - Properly Sized for Mobile Viewport */}
      <div className="flex-1 flex items-center justify-center px-3 sm:px-4 pb-2">
        <div className="w-full max-w-4xl">
          <Card className="relative overflow-hidden shadow-2xl">
            <CardContent className="p-0">
              <div 
                className="relative bg-gradient-to-br from-purple-100 to-blue-100 flex items-center justify-center"
                style={{ 
                  aspectRatio: '16/9',
                  width: '100%',
                  maxHeight: 'calc(100vh - 250px)', // Leave space for header and controls
                  minHeight: '180px' // Minimum for mobile
                }}
              >
                
                {/* Video - Only visible when AI is speaking */}
                <video
                  ref={videoRef}
                  className="w-full h-full object-cover rounded-lg absolute inset-0"
                  muted
                  playsInline
                  style={{ display: 'none', opacity: 0 }}
                >
                  <source src="/videos/character-talking.mp4" type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
                
                {/* Default state when no video is playing */}
                {!state.isSpeaking && (
                  <div className="text-center text-gray-500 px-4">
                    <Bot className="w-10 h-10 sm:w-16 sm:h-16 mx-auto mb-2 sm:mb-4 opacity-50" />
                    <p className="text-sm sm:text-lg font-medium">Emma will appear when she speaks</p>
                    <p className="text-xs text-gray-400 mt-1 sm:mt-2">Mobile optimized video</p>
                  </div>
                )}
                
                {/* Status Overlay */}
                <div className="absolute top-2 sm:top-4 left-2 sm:left-4 right-2 sm:right-4 z-10">
                  <div className="bg-black/70 text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-center">
                    <p className="font-medium text-white text-xs sm:text-base">
                      {getStatusMessage()}
                    </p>
                    {state.isProcessing && (
                      <Loader2 className="w-3 h-3 sm:w-5 sm:h-5 animate-spin mx-auto mt-1 sm:mt-2" />
                    )}
                  </div>
                </div>

                {/* Voice Activity Indicator */}
                <div className="absolute bottom-2 sm:bottom-4 left-2 sm:left-4 right-2 sm:right-4 z-10">
                  <div className="flex items-center justify-center gap-2">
                    {state.isSpeaking && (
                      <div className="flex items-center gap-1.5 sm:gap-2 bg-purple-500/90 text-white px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full animate-pulse">
                        <Volume2 className="w-3 h-3 sm:w-4 sm:h-4" />
                        <span className="text-xs sm:text-sm font-medium">Speaking...</span>
                      </div>
                    )}
                    
                    {state.isListening && (
                      <div className="flex items-center gap-1.5 sm:gap-2 bg-green-500/90 text-white px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full animate-pulse">
                        <Mic className="w-3 h-3 sm:w-4 sm:h-4" />
                        <span className="text-xs sm:text-sm font-medium">Listening...</span>
                      </div>
                    )}
                    
                    {state.isProcessing && (
                      <div className="flex items-center gap-1.5 sm:gap-2 bg-blue-500/90 text-white px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full">
                        <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" />
                        <span className="text-xs sm:text-sm font-medium">Processing...</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Voice Controls - Compact Bottom Fixed */}
      <div className="bg-white/80 backdrop-blur-sm border-t border-gray-200 p-3 sm:p-6">
        <div className="max-w-4xl mx-auto">
          
          {/* Main Controls - Mobile Optimized */}
          <div className="flex gap-2 sm:gap-3 justify-center items-center mb-2 sm:mb-4 flex-wrap">
            {!isInitialized ? (
              <Button 
                onClick={initializeAssistant}
                size="lg"
                className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 sm:px-8 py-2 sm:py-3 text-sm sm:text-lg"
              >
                <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
                Start Voice Chat
              </Button>
            ) : (
              <>
                {/* Emergency Interrupt Button */}
                {(state.isListening || state.isSpeaking) && (
                  <Button
                    onClick={state.isSpeaking ? stopAudio : stopListening}
                    variant="destructive"
                    size="lg"
                    className="flex items-center gap-2 px-3 sm:px-6 py-2 sm:py-3 text-sm sm:text-base"
                  >
                    {state.isSpeaking ? (
                      <>
                        <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" />
                        <span className="hidden sm:inline">Stop Emma</span>
                        <span className="sm:hidden">Stop</span>
                      </>
                    ) : (
                      <>
                        <MicOff className="w-4 h-4 sm:w-5 sm:h-5" />
                        <span className="hidden sm:inline">Stop Listening</span>
                        <span className="sm:hidden">Stop</span>
                      </>
                    )}
                  </Button>
                )}

                {/* Manual Talk Button (only when idle) */}
                {!state.isListening && !state.isSpeaking && !state.isProcessing && (
                  <Button
                    onClick={startListening}
                    size="lg"
                    className="flex items-center gap-2 px-3 sm:px-6 py-2 sm:py-3 bg-green-600 hover:bg-green-700 text-sm sm:text-base"
                  >
                    <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span className="hidden sm:inline">Start Talking</span>
                    <span className="sm:hidden">Talk</span>
                  </Button>
                )}

                {/* Restart Conversation */}
                <Button
                  onClick={restartConversation}
                  variant="outline"
                  disabled={state.isProcessing}
                  className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 text-xs sm:text-sm"
                >
                  <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">New Chat</span>
                  <span className="sm:hidden">New</span>
                </Button>

                {/* Settings Toggle */}
                <Button
                  onClick={() => setShowSettings(!showSettings)}
                  variant="ghost"
                  size="sm"
                  className="flex items-center gap-1 px-2 sm:px-3 py-2"
                >
                  <Settings className="w-3 h-3 sm:w-4 sm:h-4" />
                </Button>
              </>
            )}
          </div>

          {/* Settings Panel - Compact */}
          {showSettings && isInitialized && (
            <div className="bg-white/90 rounded-lg p-3 border border-gray-200 mb-2 sm:mb-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="font-medium text-gray-900 text-sm">Auto-Listen</h3>
                  <p className="text-xs text-gray-600">Auto-listen after Emma speaks</p>
                </div>
                <Button
                  onClick={toggleAutoListen}
                  variant={state.autoListenEnabled ? "default" : "outline"}
                  size="sm"
                  className="text-xs px-3 py-1"
                >
                  {state.autoListenEnabled ? "ON" : "OFF"}
                </Button>
              </div>
              <div className="text-xs text-gray-500 space-y-0.5">
                <p>• Video fits mobile screen perfectly</p>
                <p>• Voice-Only: Video appears when Emma speaks</p>
                <p>• Auto-stops listening after 2 seconds of silence</p>
              </div>
            </div>
          )}

          {/* Instructions - Compact */}
          <div className="text-center text-xs sm:text-sm text-gray-600 space-y-0.5 sm:space-y-1">
            {!isInitialized ? (
              <p>Click "Start Voice Chat" to begin</p>
            ) : (
              <>
                <p>🎤 <strong>Speak naturally</strong> - Auto-detects when you stop</p>
                <p>🎬 <strong>Video appears when Emma speaks</strong></p>
                <p className="hidden sm:block">🔄 <strong>Automatic flow</strong> - Emma listens after responding</p>
                {state.error && (
                  <div className="mt-1 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-xs">
                    <strong>Error:</strong> {state.error}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIVoiceAssistant;