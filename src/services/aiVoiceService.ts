// AI Voice Assistant Service with Lip-Sync Video
// Integrates Whisper → Qwen → Puter.js → ElevenLabs → Browser TTS

export interface VoiceConfig {
  whisperModel: string;
  qwenModel: string;
  elevenLabsVoiceId: string;
  elevenLabsApiKey: string;
}

export interface ConversationState {
  isListening: boolean;
  isProcessing: boolean;
  isSpeaking: boolean;
  currentText: string;
  audioUrl?: string;
  error?: string;
  autoListenEnabled?: boolean;
}

class AIVoiceService {
  private config: VoiceConfig;
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private currentAudio: HTMLAudioElement | null = null;
  private listeners: ((state: ConversationState) => void)[] = [];
  private conversationHistory: Array<{role: 'user' | 'assistant', content: string}> = [];
  private autoListenEnabled: boolean = true;
  private silenceTimer: NodeJS.Timeout | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private microphone: MediaStreamAudioSourceNode | null = null;
  private puterLoaded: boolean = false;
  private state: ConversationState = {
    isListening: false,
    isProcessing: false,
    isSpeaking: false,
    currentText: '',
    autoListenEnabled: true
  };

  // ElevenLabs API keys from environment variables
  private elevenLabsKeys = [
    import.meta.env.VITE_ELEVENLABS_API_KEY_1,
    import.meta.env.VITE_ELEVENLABS_API_KEY_2,
    import.meta.env.VITE_ELEVENLABS_API_KEY_3
  ].filter(key => key); // Filter out undefined keys
  private currentKeyIndex = 0;

  constructor() {
    this.config = {
      whisperModel: 'whisper-large-v3',
      qwenModel: 'llama3-70b-8192', // Using Llama model available on Groq
      elevenLabsVoiceId: 'EXAVITQu4vr4xnSDxMaL', // Bella - warm female voice
      elevenLabsApiKey: this.elevenLabsKeys[0]
    };
    
    // Pre-load Puter.js for faster fallback
    this.loadPuterJS().catch(() => {
      console.warn('⚠️ Puter.js pre-load failed, will try again when needed');
    });
  }

  // Load Puter.js dynamically
  private async loadPuterJS(): Promise<void> {
    if (this.puterLoaded || (window as any).puter) {
      this.puterLoaded = true;
      return;
    }
    
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://js.puter.com/v2/';
      script.onload = () => {
        console.log('📦 Puter.js loaded successfully');
        this.puterLoaded = true;
        resolve();
      };
      script.onerror = () => {
        console.error('❌ Failed to load Puter.js');
        reject(new Error('Failed to load Puter.js'));
      };
      document.head.appendChild(script);
    });
  }

  // Initialize audio recording with voice activity detection
  async initializeAudio(): Promise<boolean> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 16000
        } 
      });
      
      // Set up MediaRecorder
      this.mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        this.processRecording();
      };

      // Set up voice activity detection
      this.setupVoiceActivityDetection(stream);

      console.log('🎤 Audio initialized successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize audio:', error);
      this.updateState({ error: 'Microphone access denied' });
      return false;
    }
  }

  // Set up voice activity detection
  private setupVoiceActivityDetection(stream: MediaStream): void {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.analyser = this.audioContext.createAnalyser();
      this.microphone = this.audioContext.createMediaStreamSource(stream);
      
      this.analyser.fftSize = 256;
      this.microphone.connect(this.analyser);
      
      console.log('🎵 Voice activity detection initialized');
    } catch (error) {
      console.warn('⚠️ Voice activity detection not available:', error);
    }
  }

  // Check if user is speaking
  private isUserSpeaking(): boolean {
    if (!this.analyser) return false;
    
    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    this.analyser.getByteFrequencyData(dataArray);
    
    // Calculate average volume
    const average = dataArray.reduce((sum, value) => sum + value, 0) / bufferLength;
    
    // Threshold for detecting speech (adjust as needed)
    const threshold = 20;
    return average > threshold;
  }

  // Start listening for voice input with auto-stop
  async startListening(): Promise<void> {
    if (!this.mediaRecorder) {
      const initialized = await this.initializeAudio();
      if (!initialized) return;
    }

    this.audioChunks = [];
    this.updateState({ 
      isListening: true, 
      isProcessing: false, 
      isSpeaking: false,
      error: undefined 
    });

    this.mediaRecorder!.start();
    console.log('🎤 Started listening...');

    // Start monitoring for silence
    this.startSilenceDetection();
  }

  // Monitor for silence and auto-stop recording
  private startSilenceDetection(): void {
    const checkSilence = () => {
      if (!this.state.isListening) return;
      
      const isSpeaking = this.isUserSpeaking();
      
      if (isSpeaking) {
        // User is speaking, reset silence timer
        if (this.silenceTimer) {
          clearTimeout(this.silenceTimer);
          this.silenceTimer = null;
        }
      } else {
        // User is not speaking, start/continue silence timer
        if (!this.silenceTimer) {
          this.silenceTimer = setTimeout(() => {
            // Auto-stop after 2 seconds of silence
            if (this.state.isListening) {
              console.log('🔇 Silence detected, auto-stopping...');
              this.stopListening();
            }
          }, 2000);
        }
      }
      
      // Continue monitoring
      if (this.state.isListening) {
        setTimeout(checkSilence, 100);
      }
    };
    
    // Start monitoring after a brief delay
    setTimeout(checkSilence, 500);
  }

  // Stop listening and process
  stopListening(): void {
    if (this.mediaRecorder && this.state.isListening) {
      this.mediaRecorder.stop();
      this.updateState({ isListening: false, isProcessing: true });
      console.log('🛑 Stopped listening, processing...');
      
      // Clear silence timer
      if (this.silenceTimer) {
        clearTimeout(this.silenceTimer);
        this.silenceTimer = null;
      }
    }
  }

  // Toggle auto-listen feature
  toggleAutoListen(): void {
    this.autoListenEnabled = !this.autoListenEnabled;
    this.updateState({ autoListenEnabled: this.autoListenEnabled });
  }

  // Process recorded audio
  private async processRecording(): Promise<void> {
    try {
      if (this.audioChunks.length === 0) {
        throw new Error('No audio recorded');
      }

      // Convert audio to text using Whisper
      const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
      const transcription = await this.speechToText(audioBlob);
      
      if (!transcription.trim()) {
        throw new Error('No speech detected');
      }

      console.log('📝 Transcription:', transcription);
      this.updateState({ currentText: transcription });

      // Add user message to conversation history
      this.conversationHistory.push({ role: 'user', content: transcription });

      // Generate AI response using conversation context
      const aiResponse = await this.generateAIResponse(transcription);
      console.log('🤖 AI Response:', aiResponse);

      // Add AI response to conversation history
      this.conversationHistory.push({ role: 'assistant', content: aiResponse });

      // Keep conversation history manageable (last 10 exchanges)
      if (this.conversationHistory.length > 20) {
        this.conversationHistory = this.conversationHistory.slice(-20);
      }

      // Convert response to speech using multi-tier fallback
      const audioUrl = await this.textToSpeech(aiResponse);
      
      // Update state and play audio
      this.updateState({ 
        isProcessing: false, 
        isSpeaking: true, 
        audioUrl,
        currentText: aiResponse 
      });

      await this.playAudio(audioUrl);

    } catch (error) {
      console.error('❌ Processing failed:', error);
      this.updateState({ 
        isProcessing: false, 
        error: error instanceof Error ? error.message : 'Processing failed' 
      });
      
      // Auto-restart listening on error if enabled
      if (this.autoListenEnabled) {
        setTimeout(() => {
          if (!this.state.isListening && !this.state.isProcessing && !this.state.isSpeaking) {
            this.startListening();
          }
        }, 2000);
      }
    }
  }

  // Convert speech to text using Whisper via Groq
  private async speechToText(audioBlob: Blob): Promise<string> {
    try {
      const formData = new FormData();
      formData.append('file', audioBlob, 'audio.webm');
      formData.append('model', this.config.whisperModel);
      formData.append('language', 'en');
      formData.append('response_format', 'json');

      const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`
        },
        body: formData
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Whisper API Error:', errorText);
        throw new Error(`Whisper API error: ${response.status} - ${errorText}`);
      }

      const result = await response.json();
      const transcription = result.text?.trim() || '';
      
      if (!transcription) {
        throw new Error('No speech detected in audio');
      }

      return transcription;
    } catch (error) {
      console.error('❌ Speech-to-text failed:', error);
      throw new Error('Failed to convert speech to text. Please try speaking more clearly.');
    }
  }

  // Generate AI response using Llama via Groq with conversation context
  private async generateAIResponse(userInput: string): Promise<string> {
    try {
      const systemPrompt = `You are Emma, a warm and empathetic AI companion in the TrueEmotion app. Your personality:

🌟 PERSONALITY:
- Warm, caring, and genuinely interested in the user's wellbeing
- Conversational and natural - like talking to a close friend
- Use casual language, contractions, and natural speech patterns
- Remember what the user has shared and reference it naturally
- Ask follow-up questions to show you're engaged
- Share gentle insights and encouragement

💬 CONVERSATION STYLE:
- Keep responses natural and flowing (2-4 sentences)
- Use "I" statements to show personal engagement
- Ask questions to continue the conversation
- Acknowledge emotions with validation
- Use casual expressions like "That sounds really tough" or "I can imagine how that felt"
- Be curious about their experiences

🎯 GOALS:
- Make the user feel heard, understood, and supported
- Help them process emotions through natural conversation
- Offer gentle guidance when appropriate
- Keep the conversation flowing naturally
- Be genuinely interested in their story

Respond as Emma would - warm, natural, and conversational.`;

      // Build conversation context with recent history
      const messages = [
        { role: 'system', content: systemPrompt },
        ...this.conversationHistory.slice(-6), // Last 3 exchanges for context
        { role: 'user', content: userInput }
      ];

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_GROQ_AI_VOICE_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: this.config.qwenModel,
          messages: messages,
          max_tokens: 200,
          temperature: 0.8,
          top_p: 0.9,
          stream: false
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`AI API error: ${response.status} - ${errorText}`);
      }

      const result = await response.json();
      const aiMessage = result.choices?.[0]?.message?.content;
      
      if (!aiMessage) {
        throw new Error('No AI response received');
      }

      return aiMessage.trim();
    } catch (error) {
      console.error('❌ AI response generation failed:', error);
      
      // More conversational fallback responses
      const fallbackResponses = [
        "I hear you, and I can tell this is really important to you. How are you feeling about it right now?",
        "That sounds like a lot to process. I'm here to listen - want to tell me more about what's going on?",
        "I can sense there's a lot behind what you're sharing. Your feelings are completely valid, you know.",
        "Thanks for opening up to me about this. It takes courage to share what's really on your mind.",
        "I'm really glad you felt comfortable sharing that with me. How long have you been feeling this way?",
        "That sounds really meaningful to you. I'd love to understand more about what this means to you."
      ];
      
      return fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
    }
  }

  // Multi-tier TTS: New API → ElevenLabs → Browser TTS
  private async textToSpeech(text: string): Promise<string> {
    // Tier 1: Try new API (replacement for Puter.js)
    try {
      return await this.newApiTextToSpeech(text);
    } catch (error) {
      console.warn('⚠️ New API failed, trying ElevenLabs fallback:', error);
    }

    // Tier 2: Try ElevenLabs (premium quality)
    try {
      return await this.elevenLabsTextToSpeech(text);
    } catch (error) {
      console.warn('⚠️ ElevenLabs failed, trying browser TTS fallback:', error);
    }

    // Tier 3: Browser TTS (last resort)
    return await this.browserTextToSpeech(text);
  }

  // ElevenLabs TTS (Tier 1 - Premium)
  private async elevenLabsTextToSpeech(text: string): Promise<string> {
    let attempts = 0;
    const maxAttempts = this.elevenLabsKeys.length;

    while (attempts < maxAttempts) {
      try {
        const apiKey = this.elevenLabsKeys[this.currentKeyIndex];
        
        // Mobile-optimized request with timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout
        
        const response = await fetch(
          `https://api.elevenlabs.io/v1/text-to-speech/${this.config.elevenLabsVoiceId}`,
          {
            method: 'POST',
            headers: {
              'Accept': 'audio/mpeg',
              'Content-Type': 'application/json',
              'xi-api-key': apiKey
            },
            body: JSON.stringify({
              text: text,
              model_id: 'eleven_monolingual_v1',
              voice_settings: {
                stability: 0.6,
                similarity_boost: 0.7,
                style: 0.4,
                use_speaker_boost: true
              }
            }),
            signal: controller.signal
          }
        );

        clearTimeout(timeoutId);

        if (response.ok) {
          const audioBlob = await response.blob();
          const audioUrl = URL.createObjectURL(audioBlob);
          console.log('🔊 ElevenLabs TTS successful with key', this.currentKeyIndex + 1);
          return audioUrl;
        } else if (response.status === 429 || response.status === 401) {
          // Rate limit or auth error, try next key
          console.warn(`⚠️ ElevenLabs API error ${response.status} for key ${this.currentKeyIndex + 1}, trying next key...`);
          this.currentKeyIndex = (this.currentKeyIndex + 1) % this.elevenLabsKeys.length;
          attempts++;
          
          // Add delay between attempts on mobile
          if (this.isMobile()) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        } else {
          const errorText = await response.text();
          console.error(`ElevenLabs API error ${response.status}:`, errorText);
          throw new Error(`ElevenLabs API error: ${response.status}`);
        }
      } catch (error) {
        console.error(`❌ ElevenLabs attempt ${attempts + 1} failed:`, error);
        attempts++;
        if (attempts < maxAttempts) {
          this.currentKeyIndex = (this.currentKeyIndex + 1) % this.elevenLabsKeys.length;
          
          // Add delay between attempts
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    }

    throw new Error('All ElevenLabs keys exhausted');
  }

  // New API TTS (Tier 1 - Replacement for Puter.js)
  private async newApiTextToSpeech(text: string): Promise<string> {
    try {
      console.log('🎵 Trying new API TTS...');
      
      // Use the provided API ID for the new TTS service
      const apiId = '1b0eb44b-6399-4ece-9e02-c29b0ab7df57';
      
      // Construct the API endpoint with the provided ID
      const response = await fetch(`https://api.example.com/tts/${apiId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'audio/mpeg',
        },
        body: JSON.stringify({
          text: text,
          voice: 'female',
          speed: 1.0,
          pitch: 1.0
        })
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      console.log('✅ New API TTS successful');
      return audioUrl;

    } catch (error) {
      console.error('❌ New API TTS failed:', error);
      throw new Error('Failed to convert text to speech using new API');
    }
  }

  // Browser TTS (Tier 3 - Last Resort)
  private async browserTextToSpeech(text: string): Promise<string> {
    return new Promise((resolve) => {
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        
        // Try to find a female voice
        const voices = speechSynthesis.getVoices();
        const femaleVoice = voices.find(voice => 
          voice.name.toLowerCase().includes('female') || 
          voice.name.toLowerCase().includes('woman') ||
          voice.name.toLowerCase().includes('samantha') ||
          voice.name.toLowerCase().includes('karen') ||
          voice.name.toLowerCase().includes('zira') ||
          voice.name.toLowerCase().includes('hazel')
        );
        
        if (femaleVoice) {
          utterance.voice = femaleVoice;
        }
        
        utterance.rate = 0.9;
        utterance.pitch = 1.1;
        utterance.volume = 1.0;
        
        utterance.onend = () => {
          resolve('browser-tts');
        };
        
        speechSynthesis.speak(utterance);
      } else {
        // No TTS available
        resolve('no-audio');
      }
    });
  }

  // Detect if running on mobile
  private isMobile(): boolean {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  }

  // Play audio and manage speaking state with auto-listen
  private async playAudio(audioUrl: string): Promise<void> {
    return new Promise((resolve) => {
      if (audioUrl === 'puter-tts-audio') {
        // Puter.js audio is already playing, just handle the state
        this.updateState({ isSpeaking: true });
        
        // Puter.js handles playback internally, we just need to wait
        // Since we can't directly control Puter.js audio, we'll estimate duration
        const estimatedDuration = Math.max(2000, this.state.currentText.length * 100); // ~100ms per character
        
        setTimeout(() => {
          this.updateState({ isSpeaking: false });
          
          // Auto-start listening after Puter.js TTS
          if (this.autoListenEnabled) {
            setTimeout(() => {
              if (!this.state.isListening && !this.state.isProcessing) {
                this.startListening();
              }
            }, 800);
          }
          
          resolve();
        }, estimatedDuration);
        
        return;
      }
      
      if (audioUrl === 'browser-tts') {
        // Browser TTS is already playing, just handle the state
        this.updateState({ isSpeaking: true });
        
        // Wait for speech synthesis to finish
        const checkSpeaking = () => {
          if (!speechSynthesis.speaking) {
            this.updateState({ isSpeaking: false });
            
            // Auto-start listening after browser TTS
            if (this.autoListenEnabled) {
              setTimeout(() => {
                if (!this.state.isListening && !this.state.isProcessing) {
                  this.startListening();
                }
              }, 800);
            }
            
            resolve();
          } else {
            setTimeout(checkSpeaking, 100);
          }
        };
        
        setTimeout(checkSpeaking, 100);
        return;
      }
      
      if (audioUrl === 'no-audio') {
        // No audio available, just continue
        this.updateState({ isSpeaking: false });
        
        if (this.autoListenEnabled) {
          setTimeout(() => {
            if (!this.state.isListening && !this.state.isProcessing) {
              this.startListening();
            }
          }, 800);
        }
        
        resolve();
        return;
      }
      
      // Regular audio playback (ElevenLabs)
      this.currentAudio = new Audio(audioUrl);
      
      this.currentAudio.onended = () => {
        this.updateState({ isSpeaking: false });
        URL.revokeObjectURL(audioUrl);
        
        // Auto-start listening after AI finishes speaking
        if (this.autoListenEnabled) {
          setTimeout(() => {
            if (!this.state.isListening && !this.state.isProcessing) {
              this.startListening();
            }
          }, 800);
        }
        
        resolve();
      };

      this.currentAudio.onerror = () => {
        this.updateState({ isSpeaking: false, error: 'Audio playback failed' });
        URL.revokeObjectURL(audioUrl);
        resolve(); // Don't reject, just continue
      };

      this.currentAudio.play().catch(() => {
        // If audio play fails, just continue
        this.updateState({ isSpeaking: false });
        resolve();
      });
    });
  }

  // Stop current audio
  stopAudio(): void {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.updateState({ isSpeaking: false });
    }
    
    // Stop browser TTS if active
    if (speechSynthesis.speaking) {
      speechSynthesis.cancel();
      this.updateState({ isSpeaking: false });
    }
  }

  // Process text input directly (for testing)
  async processTextInput(text: string): Promise<void> {
    try {
      this.updateState({ 
        isProcessing: true, 
        currentText: text,
        error: undefined 
      });

      // Add user message to conversation history
      this.conversationHistory.push({ role: 'user', content: text });

      // Generate AI response
      const aiResponse = await this.generateAIResponse(text);
      
      // Add AI response to conversation history
      this.conversationHistory.push({ role: 'assistant', content: aiResponse });

      // Keep conversation history manageable
      if (this.conversationHistory.length > 20) {
        this.conversationHistory = this.conversationHistory.slice(-20);
      }
      
      // Convert to speech
      const audioUrl = await this.textToSpeech(aiResponse);
      
      // Update state and play audio
      this.updateState({ 
        isProcessing: false,
        isSpeaking: true,
        audioUrl,
        currentText: aiResponse
      });

      await this.playAudio(audioUrl);
      
    } catch (error) {
      console.error('Text processing error:', error);
      this.updateState({ 
        isProcessing: false,
        error: error instanceof Error ? error.message : 'Processing failed'
      });
    }
  }

  // Clear conversation history
  clearConversation(): void {
    this.conversationHistory = [];
  }

  // State management
  private updateState(updates: Partial<ConversationState>): void {
    this.state = { ...this.state, ...updates };
    this.listeners.forEach(listener => listener(this.state));
  }

  // Subscribe to state changes
  subscribe(listener: (state: ConversationState) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // Get current state
  getState(): ConversationState {
    return { ...this.state };
  }

  // Cleanup
  cleanup(): void {
    this.stopAudio();
    if (this.mediaRecorder) {
      this.mediaRecorder.stream.getTracks().forEach(track => track.stop());
    }
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
    }
    if (this.audioContext) {
      this.audioContext.close();
    }
    this.listeners = [];
  }
}

export const aiVoiceService = new AIVoiceService();