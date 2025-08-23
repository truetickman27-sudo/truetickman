import { detectEmotion, type EmotionResult } from './emotionService';
import { 
  analyzeVoiceWithGroq, 
  transcribeWithGroq, 
  GroqAudioRecorder,
  type GroqVoiceAnalysisResult 
} from './groqVoiceService';

// Advanced Speech-to-Text and Voice Emotion Analysis Service
export interface VoiceAnalysisResult extends EmotionResult {
  transcript: string;
  audioFeatures: {
    duration: number;
    volume: number;
    pitch: string;
    speed: string;
    clarity: number;
  };
  voiceEmotionIndicators: string[];
}

const NVIDIA_API_KEY = import.meta.env.VITE_NVIDIA_API_KEY;
const WHISPER_NIM_ENDPOINT = import.meta.env.VITE_WHISPER_NIM_ENDPOINT || 'http://localhost:9000';

// Enhanced Speech Recognition with multiple fallbacks
export class AdvancedSpeechRecognition {
  private recognition: any = null;
  private isListening = false;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private microphone: MediaStreamAudioSourceNode | null = null;
  private audioData: Float32Array | null = null;

  constructor() {
    try {
      this.initializeSpeechRecognition();
    } catch (error) {
      console.error('Error in AdvancedSpeechRecognition constructor:', error);
    }
  }

  private initializeSpeechRecognition() {
    if (typeof window === 'undefined') {
      console.log('Window is undefined, skipping speech recognition initialization');
      return;
    }

    // Use the best available speech recognition API
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition ||
      (window as any).mozSpeechRecognition ||
      (window as any).msSpeechRecognition;

    console.log('Available SpeechRecognition:', !!SpeechRecognition);

    if (SpeechRecognition) {
      try {
        this.recognition = new SpeechRecognition();
        this.configureSpeechRecognition();
        console.log('Speech recognition initialized successfully');
      } catch (error) {
        console.error('Error creating SpeechRecognition instance:', error);
        this.recognition = null;
      }
    } else {
      console.log('No SpeechRecognition API available');
    }
  }

  private configureSpeechRecognition() {
    if (!this.recognition) {
      console.log('No recognition instance to configure');
      return;
    }

    try {
      // Optimal configuration for emotion detection
      this.recognition.continuous = false; // Changed to false for better reliability
      this.recognition.interimResults = true;
      this.recognition.lang = 'en-US';
      this.recognition.maxAlternatives = 1; // Reduced for better performance

      // Enhanced for better accuracy
      if ('webkitSpeechRecognition' in window) {
        this.recognition.webkitContinuous = false;
        this.recognition.webkitInterimResults = true;
      }

      console.log('Speech recognition configured successfully');
    } catch (error) {
      console.error('Error configuring speech recognition:', error);
    }
  }

  private async initializeAudioAnalysis(): Promise<MediaStream | null> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100
        }
      });

      // Initialize Web Audio API for voice analysis
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.analyser = this.audioContext.createAnalyser();
      this.microphone = this.audioContext.createMediaStreamSource(stream);

      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.8;
      this.microphone.connect(this.analyser);

      this.audioData = new Float32Array(this.analyser.frequencyBinCount);

      return stream;
    } catch (error) {
      console.error('Error initializing audio analysis:', error);
      return null;
    }
  }

  private analyzeAudioFeatures(): {
    volume: number;
    pitch: string;
    speed: string;
    clarity: number;
  } {
    if (!this.analyser || !this.audioData) {
      return { volume: 0, pitch: 'normal', speed: 'normal', clarity: 0.5 };
    }

    this.analyser.getFloatFrequencyData(this.audioData);

    // Calculate volume (RMS)
    let sum = 0;
    for (let i = 0; i < this.audioData.length; i++) {
      sum += this.audioData[i] * this.audioData[i];
    }
    const volume = Math.sqrt(sum / this.audioData.length);

    // Analyze frequency distribution for pitch estimation
    const lowFreq = this.audioData.slice(0, 85).reduce((a, b) => a + b, 0);
    const midFreq = this.audioData.slice(85, 255).reduce((a, b) => a + b, 0);
    const highFreq = this.audioData.slice(255, 512).reduce((a, b) => a + b, 0);

    let pitch = 'normal';
    if (highFreq > midFreq && highFreq > lowFreq) pitch = 'high';
    else if (lowFreq > midFreq && lowFreq > highFreq) pitch = 'low';

    // Estimate clarity based on signal-to-noise ratio
    const clarity = Math.min(1, Math.max(0, (volume + 100) / 100));

    return {
      volume: Math.min(1, Math.max(0, (volume + 100) / 50)),
      pitch,
      speed: 'normal', // Would need more complex analysis for speed
      clarity
    };
  }

  async startListening(): Promise<{
    transcript: string;
    confidence: number;
    audioFeatures: any;
  }> {
    return new Promise(async (resolve, reject) => {
      if (!this.recognition) {
        reject(new Error('Speech recognition not supported'));
        return;
      }

      // Initialize audio analysis
      const stream = await this.initializeAudioAnalysis();

      let finalTranscript = '';
      let interimTranscript = '';
      let startTime = Date.now();
      let speechDetected = false;

      this.recognition.onstart = () => {
        console.log('Speech recognition started');
        this.isListening = true;
        startTime = Date.now();
      };

      this.recognition.onresult = (event: any) => {
        interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;

          if (event.results[i].isFinal) {
            finalTranscript += transcript + ' ';
            speechDetected = true;
          } else {
            interimTranscript += transcript;
          }
        }

        console.log('Interim:', interimTranscript);
        console.log('Final:', finalTranscript);
      };

      this.recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        this.cleanup();
        reject(new Error(`Speech recognition error: ${event.error}`));
      };

      this.recognition.onend = () => {
        console.log('Speech recognition ended');
        this.isListening = false;

        const duration = (Date.now() - startTime) / 1000;
        const audioFeatures = this.analyzeAudioFeatures();

        this.cleanup();

        const transcript = (finalTranscript + interimTranscript).trim();

        if (transcript.length > 0) {
          resolve({
            transcript,
            confidence: speechDetected ? 0.9 : 0.6,
            audioFeatures: {
              ...audioFeatures,
              duration
            }
          });
        } else {
          reject(new Error('No speech detected'));
        }
      };

      // Start recognition
      try {
        this.recognition.start();

        // Auto-stop after 10 seconds if no speech
        setTimeout(() => {
          if (this.isListening && !speechDetected) {
            this.stopListening();
            reject(new Error('No speech detected within time limit'));
          }
        }, 10000);

      } catch (error) {
        this.cleanup();
        reject(error);
      }
    });
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
    }
  }

  private cleanup() {
    if (this.microphone) {
      this.microphone.disconnect();
      this.microphone = null;
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    this.analyser = null;
    this.audioData = null;
  }

  isSupported(): boolean {
    return !!this.recognition;
  }

  getIsListening(): boolean {
    return this.isListening;
  }
}

// Advanced Voice Emotion Analysis with Groq (Primary) and Whisper NIM (Fallback)
export const analyzeVoiceEmotionWithNIM = async (audioBlob: Blob): Promise<VoiceAnalysisResult> => {
  console.log('Starting advanced voice emotion analysis with Groq/Whisper');

  try {
    // Step 1: Try Groq Whisper Large v3 first (faster and more reliable)
    let transcriptionResult;
    try {
      const groqResult = await analyzeVoiceWithGroq(audioBlob);
      console.log('Groq voice analysis successful:', groqResult);
      return groqResult as VoiceAnalysisResult;
    } catch (groqError) {
      console.log('Groq failed, trying Whisper NIM:', groqError);
      
      // Fallback to original NIM approach
      try {
        transcriptionResult = await transcribeWithWhisperNIM(audioBlob);
        console.log('Whisper NIM transcription successful:', transcriptionResult);
      } catch (nimError) {
        console.log('Whisper NIM failed, trying NVIDIA Cloud API');
        const cloudTranscript = await transcribeWithNVIDIACloud(audioBlob);
        transcriptionResult = {
          transcript: cloudTranscript,
          confidence: 0.8,
          language: 'en'
        };
      }
    }

    if (!transcriptionResult.transcript || transcriptionResult.transcript.trim().length === 0) {
      throw new Error('No speech detected in audio');
    }

    // Step 2: Analyze audio characteristics
    const audioFeatures = await analyzeAudioBlob(audioBlob);

    // Step 3: Advanced text emotion detection
    const textEmotion = await detectEmotion(transcriptionResult.transcript);

    // Step 4: Voice characteristic analysis
    const voiceEmotionIndicators = analyzeVoiceCharacteristics(audioFeatures, textEmotion);

    // Step 5: Combine all analyses for enhanced accuracy
    const enhancedResult = enhanceEmotionWithVoiceData(textEmotion, audioFeatures, voiceEmotionIndicators);

    // Step 6: Boost confidence with Whisper's high accuracy
    const finalConfidence = Math.min(0.98, enhancedResult.confidence * 1.1 + (transcriptionResult.confidence * 0.1));

    return {
      ...enhancedResult,
      transcript: transcriptionResult.transcript,
      confidence: finalConfidence,
      audioFeatures: {
        ...audioFeatures,
        transcriptionConfidence: transcriptionResult.confidence,
        language: transcriptionResult.language
      },
      voiceEmotionIndicators: [...voiceEmotionIndicators, 'whisper-large-v3-enhanced'],
      description: `${enhancedResult.description} Enhanced with NVIDIA Whisper Large v3 (${Math.round(transcriptionResult.confidence * 100)}% transcription accuracy).`
    };

  } catch (error) {
    console.error('Advanced voice emotion analysis failed:', error);
    throw error;
  }
};

// Analyze audio blob characteristics
const analyzeAudioBlob = async (audioBlob: Blob): Promise<any> => {
  try {
    // Create audio context for analysis
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const arrayBuffer = await audioBlob.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

    // Extract audio features
    const channelData = audioBuffer.getChannelData(0);
    const duration = audioBuffer.duration;

    // Calculate RMS (volume)
    let sum = 0;
    for (let i = 0; i < channelData.length; i++) {
      sum += channelData[i] * channelData[i];
    }
    const rms = Math.sqrt(sum / channelData.length);
    const volume = Math.min(1, rms * 10); // Normalize

    // Estimate pitch using zero-crossing rate
    let zeroCrossings = 0;
    for (let i = 1; i < channelData.length; i++) {
      if ((channelData[i] >= 0) !== (channelData[i - 1] >= 0)) {
        zeroCrossings++;
      }
    }
    const zcr = zeroCrossings / channelData.length;

    let pitch = 'normal';
    if (zcr > 0.1) pitch = 'high';
    else if (zcr < 0.05) pitch = 'low';

    // Estimate speech rate
    const speechRate = channelData.length / audioBuffer.sampleRate / duration;
    let speed = 'normal';
    if (speechRate > 1.2) speed = 'fast';
    else if (speechRate < 0.8) speed = 'slow';

    // Estimate clarity from signal consistency
    const clarity = Math.min(1, Math.max(0.3, 1 - (Math.abs(rms - 0.1) * 5)));

    await audioContext.close();

    return {
      duration,
      volume,
      pitch,
      speed,
      clarity,
      sampleRate: audioBuffer.sampleRate,
      channels: audioBuffer.numberOfChannels
    };

  } catch (error) {
    console.error('Error analyzing audio blob:', error);
    return {
      duration: 3,
      volume: 0.5,
      pitch: 'normal',
      speed: 'normal',
      clarity: 0.7
    };
  }
};

// Legacy function for backward compatibility
export const analyzeVoiceEmotion = async (
  transcript: string,
  audioFeatures: any
): Promise<VoiceAnalysisResult> => {
  console.log('Using legacy voice emotion analysis');

  // Use our advanced text emotion detection
  const textEmotion = await detectEmotion(transcript);

  // Analyze voice characteristics for additional emotional cues
  const voiceEmotionIndicators = analyzeVoiceCharacteristics(audioFeatures, textEmotion);

  // Combine text and voice analysis for enhanced accuracy
  const enhancedResult = enhanceEmotionWithVoiceData(textEmotion, audioFeatures, voiceEmotionIndicators);

  return {
    ...enhancedResult,
    transcript,
    audioFeatures,
    voiceEmotionIndicators
  };
};

// Analyze voice characteristics for emotional indicators
const analyzeVoiceCharacteristics = (
  audioFeatures: any,
  textEmotion: EmotionResult
): string[] => {
  const indicators: string[] = [];

  // Volume analysis
  if (audioFeatures.volume > 0.7) {
    indicators.push('high-volume-intensity');
    // High volume often indicates excitement, anger, or emphasis
  } else if (audioFeatures.volume < 0.3) {
    indicators.push('low-volume-subdued');
    // Low volume might indicate sadness, shyness, or contemplation
  }

  // Pitch analysis
  if (audioFeatures.pitch === 'high') {
    indicators.push('high-pitch-excitement');
    // Higher pitch often indicates excitement, nervousness, or happiness
  } else if (audioFeatures.pitch === 'low') {
    indicators.push('low-pitch-serious');
    // Lower pitch might indicate seriousness, sadness, or authority
  }

  // Duration analysis
  if (audioFeatures.duration < 2) {
    indicators.push('short-duration-brief');
    // Very short speech might indicate hesitation or uncertainty
  } else if (audioFeatures.duration > 8) {
    indicators.push('long-duration-elaborate');
    // Longer speech might indicate passion or detailed explanation
  }

  // Clarity analysis
  if (audioFeatures.clarity < 0.4) {
    indicators.push('low-clarity-mumbled');
    // Poor clarity might indicate nervousness, sadness, or fatigue
  } else if (audioFeatures.clarity > 0.8) {
    indicators.push('high-clarity-confident');
    // High clarity might indicate confidence or emphasis
  }

  return indicators;
};

// Enhance emotion detection with voice data
const enhanceEmotionWithVoiceData = (
  textEmotion: EmotionResult,
  audioFeatures: any,
  voiceIndicators: string[]
): EmotionResult => {
  let enhancedEmotion = { ...textEmotion };
  let confidenceBoost = 0;
  let emotionAdjustment = '';

  // Voice-text emotion correlation analysis
  const voiceEmotionMap = {
    // High volume + positive text = excitement
    'high-volume-intensity': {
      positive: { emotion: 'excitement', boost: 0.15 },
      negative: { emotion: 'anger', boost: 0.1 }
    },

    // Low volume + negative text = sadness
    'low-volume-subdued': {
      negative: { emotion: 'sadness', boost: 0.12 },
      positive: { emotion: 'contentment', boost: 0.08 }
    },

    // High pitch + positive = joy/excitement
    'high-pitch-excitement': {
      positive: { emotion: 'joy', boost: 0.1 },
      neutral: { emotion: 'curiosity', boost: 0.08 }
    },

    // Low pitch + serious content = contemplation
    'low-pitch-serious': {
      neutral: { emotion: 'contemplative', boost: 0.1 },
      negative: { emotion: 'concern', boost: 0.08 }
    },

    // Poor clarity = nervousness/anxiety
    'low-clarity-mumbled': {
      any: { emotion: 'anxiety', boost: 0.1 }
    },

    // High clarity = confidence
    'high-clarity-confident': {
      positive: { emotion: 'confidence', boost: 0.12 },
      any: { boost: 0.05 }
    }
  };

  // Apply voice-based adjustments
  for (const indicator of voiceIndicators) {
    const mapping = voiceEmotionMap[indicator];
    if (mapping) {
      const textSentiment = enhancedEmotion.confidence > 0.6 ?
        (enhancedEmotion.emotion.includes('joy') || enhancedEmotion.emotion.includes('happy') || enhancedEmotion.emotion.includes('excitement') ? 'positive' :
          enhancedEmotion.emotion.includes('sad') || enhancedEmotion.emotion.includes('anger') || enhancedEmotion.emotion.includes('fear') ? 'negative' : 'neutral') : 'neutral';

      const adjustment = mapping[textSentiment] || mapping['any'];
      if (adjustment) {
        if (adjustment.emotion && adjustment.emotion !== enhancedEmotion.emotion) {
          emotionAdjustment = adjustment.emotion;
        }
        confidenceBoost += adjustment.boost || 0;
      }
    }
  }

  // Apply adjustments
  if (emotionAdjustment && confidenceBoost > 0.1) {
    enhancedEmotion.emotion = emotionAdjustment;
    enhancedEmotion.description += ` Voice analysis suggests ${emotionAdjustment} based on vocal characteristics.`;
  }

  enhancedEmotion.confidence = Math.min(0.98, enhancedEmotion.confidence + confidenceBoost);

  return enhancedEmotion;
};

// NVIDIA Whisper Large v3 NIM Integration
export const transcribeWithWhisperNIM = async (audioBlob: Blob): Promise<{
  transcript: string;
  confidence: number;
  language?: string;
}> => {
  try {
    console.log('Using NVIDIA Whisper Large v3 NIM for transcription');

    // Check if NIM service is ready
    const healthCheck = await fetch(`${WHISPER_NIM_ENDPOINT}/v1/health/ready`);
    if (!healthCheck.ok) {
      throw new Error('Whisper NIM service not ready');
    }

    const formData = new FormData();
    formData.append('file', audioBlob, 'audio.wav');
    formData.append('model', 'whisper-large-v3');
    formData.append('language', 'en'); // Can be auto-detected
    formData.append('response_format', 'json');
    formData.append('temperature', '0.0'); // For consistent results

    const response = await fetch(`${WHISPER_NIM_ENDPOINT}/v1/audio/transcriptions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${NVIDIA_API_KEY}`,
      },
      body: formData
    });

    if (!response.ok) {
      throw new Error(`Whisper NIM API error: ${response.status}`);
    }

    const data = await response.json();
    console.log('Whisper NIM response:', data);

    return {
      transcript: data.text || '',
      confidence: data.confidence || 0.9, // Whisper typically has high confidence
      language: data.language || 'en'
    };

  } catch (error) {
    console.error('Whisper NIM transcription error:', error);
    throw error;
  }
};

// Enhanced Audio Recording for NIM
export class AudioRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private stream: MediaStream | null = null;

  async startRecording(): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 16000, // Optimal for Whisper
          channelCount: 1,   // Mono
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      // Use WAV format for best compatibility with Whisper
      const options = {
        mimeType: 'audio/wav',
        audioBitsPerSecond: 16000
      };

      // Fallback to webm if wav not supported
      if (!MediaRecorder.isTypeSupported('audio/wav')) {
        options.mimeType = 'audio/webm;codecs=opus';
      }

      this.mediaRecorder = new MediaRecorder(this.stream, options);
      this.audioChunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.start(100); // Collect data every 100ms
      console.log('Audio recording started for Whisper NIM');

    } catch (error) {
      console.error('Error starting audio recording:', error);
      throw error;
    }
  }

  async stopRecording(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error('No active recording'));
        return;
      }

      this.mediaRecorder.onstop = () => {
        const audioBlob = new Blob(this.audioChunks, {
          type: this.mediaRecorder?.mimeType || 'audio/wav'
        });

        // Cleanup
        if (this.stream) {
          this.stream.getTracks().forEach(track => track.stop());
          this.stream = null;
        }

        console.log('Audio recording stopped, blob size:', audioBlob.size);
        resolve(audioBlob);
      };

      this.mediaRecorder.stop();
    });
  }

  isRecording(): boolean {
    return this.mediaRecorder?.state === 'recording';
  }
}

// Fallback to NVIDIA Cloud API (if local NIM not available)
export const transcribeWithNVIDIACloud = async (audioBlob: Blob): Promise<string> => {
  try {
    const formData = new FormData();
    formData.append('file', audioBlob, 'audio.wav');
    formData.append('model', 'whisper-1');

    const response = await fetch('https://integrate.api.nvidia.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${NVIDIA_API_KEY}`,
      },
      body: formData
    });

    if (response.ok) {
      const data = await response.json();
      return data.text || '';
    }
  } catch (error) {
    console.error('NVIDIA Cloud transcription error:', error);
  }

  return '';
};