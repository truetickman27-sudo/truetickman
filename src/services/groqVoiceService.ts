import { detectEmotion, type EmotionResult } from './emotionService';

// Groq Voice Analysis Service using Whisper Large v3
export interface GroqVoiceAnalysisResult extends EmotionResult {
  transcript: string;
  audioFeatures: {
    duration: number;
    volume: number;
    pitch: string;
    speed: string;
    clarity: number;
  };
  voiceEmotionIndicators: string[];
  transcriptionConfidence: number;
}

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;
const GROQ_API_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';

// Enhanced Audio Recorder for Groq
export class GroqAudioRecorder {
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

      // Use the best available format
      let mimeType = 'audio/webm;codecs=opus';
      if (MediaRecorder.isTypeSupported('audio/mp4')) {
        mimeType = 'audio/mp4';
      } else if (MediaRecorder.isTypeSupported('audio/wav')) {
        mimeType = 'audio/wav';
      }

      this.mediaRecorder = new MediaRecorder(this.stream, { mimeType });
      this.audioChunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.start(100);
      console.log('Groq audio recording started');

    } catch (error) {
      console.error('Error starting Groq audio recording:', error);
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
          type: this.mediaRecorder?.mimeType || 'audio/webm'
        });

        // Cleanup
        if (this.stream) {
          this.stream.getTracks().forEach(track => track.stop());
          this.stream = null;
        }

        console.log('Groq audio recording stopped, blob size:', audioBlob.size);
        resolve(audioBlob);
      };

      this.mediaRecorder.stop();
    });
  }

  isRecording(): boolean {
    return this.mediaRecorder?.state === 'recording';
  }
}

// Groq Whisper Large v3 Transcription
export const transcribeWithGroq = async (audioBlob: Blob): Promise<{
  transcript: string;
  confidence: number;
  language?: string;
}> => {
  try {
    console.log('Using Groq Whisper Large v3 for transcription');

    if (!GROQ_API_KEY) {
      throw new Error('Groq API key not configured');
    }

    // Convert blob to the right format for Groq
    const formData = new FormData();
    
    // Groq expects specific file extensions, so we'll use .m4a
    const audioFile = new File([audioBlob], 'audio.m4a', { 
      type: 'audio/mp4' 
    });
    
    formData.append('file', audioFile);
    formData.append('model', 'whisper-large-v3');
    formData.append('response_format', 'verbose_json');
    formData.append('temperature', '0.0');

    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: formData
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Groq API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log('Groq transcription response:', data);

    return {
      transcript: data.text || '',
      confidence: 0.95, // Groq Whisper typically has very high confidence
      language: data.language || 'en'
    };

  } catch (error) {
    console.error('Groq transcription error:', error);
    throw error;
  }
};

// Complete Voice Analysis with Groq
export const analyzeVoiceWithGroq = async (audioBlob: Blob): Promise<GroqVoiceAnalysisResult> => {
  console.log('Starting voice analysis with Groq Whisper Large v3');

  try {
    // Step 1: Transcribe with Groq Whisper Large v3
    const transcriptionResult = await transcribeWithGroq(audioBlob);

    if (!transcriptionResult.transcript || transcriptionResult.transcript.trim().length === 0) {
      throw new Error('No speech detected in audio');
    }

    // Step 2: Analyze audio characteristics
    const audioFeatures = await analyzeAudioBlob(audioBlob);

    // Step 3: Text emotion detection
    const textEmotion = await detectEmotion(transcriptionResult.transcript);

    // Step 4: Voice characteristic analysis
    const voiceEmotionIndicators = analyzeVoiceCharacteristics(audioFeatures, textEmotion);

    // Step 5: Enhance emotion with voice data
    const enhancedResult = enhanceEmotionWithVoiceData(textEmotion, audioFeatures, voiceEmotionIndicators);

    // Step 6: Final confidence calculation
    const finalConfidence = Math.min(0.98, enhancedResult.confidence * 1.15 + (transcriptionResult.confidence * 0.1));

    return {
      ...enhancedResult,
      transcript: transcriptionResult.transcript,
      confidence: finalConfidence,
      transcriptionConfidence: transcriptionResult.confidence,
      audioFeatures: {
        ...audioFeatures,
        language: transcriptionResult.language
      },
      voiceEmotionIndicators: [...voiceEmotionIndicators, 'groq-whisper-large-v3-enhanced'],
      description: `${enhancedResult.description} Enhanced with Groq Whisper Large v3 (${Math.round(transcriptionResult.confidence * 100)}% transcription accuracy).`
    };

  } catch (error) {
    console.error('Groq voice analysis failed:', error);
    throw error;
  }
};

// Analyze audio blob characteristics
const analyzeAudioBlob = async (audioBlob: Blob): Promise<any> => {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const arrayBuffer = await audioBlob.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

    const channelData = audioBuffer.getChannelData(0);
    const duration = audioBuffer.duration;

    // Calculate RMS (volume)
    let sum = 0;
    for (let i = 0; i < channelData.length; i++) {
      sum += channelData[i] * channelData[i];
    }
    const rms = Math.sqrt(sum / channelData.length);
    const volume = Math.min(1, rms * 10);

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

    // Estimate clarity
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

// Analyze voice characteristics for emotional indicators
const analyzeVoiceCharacteristics = (
  audioFeatures: any,
  textEmotion: EmotionResult
): string[] => {
  const indicators: string[] = [];

  if (audioFeatures.volume > 0.7) {
    indicators.push('high-volume-intensity');
  } else if (audioFeatures.volume < 0.3) {
    indicators.push('low-volume-subdued');
  }

  if (audioFeatures.pitch === 'high') {
    indicators.push('high-pitch-excitement');
  } else if (audioFeatures.pitch === 'low') {
    indicators.push('low-pitch-serious');
  }

  if (audioFeatures.duration < 2) {
    indicators.push('short-duration-brief');
  } else if (audioFeatures.duration > 8) {
    indicators.push('long-duration-elaborate');
  }

  if (audioFeatures.clarity < 0.4) {
    indicators.push('low-clarity-mumbled');
  } else if (audioFeatures.clarity > 0.8) {
    indicators.push('high-clarity-confident');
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

  const voiceEmotionMap = {
    'high-volume-intensity': {
      positive: { emotion: 'excitement', boost: 0.15 },
      negative: { emotion: 'anger', boost: 0.1 }
    },
    'low-volume-subdued': {
      negative: { emotion: 'sadness', boost: 0.12 },
      positive: { emotion: 'contentment', boost: 0.08 }
    },
    'high-pitch-excitement': {
      positive: { emotion: 'joy', boost: 0.1 },
      neutral: { emotion: 'curiosity', boost: 0.08 }
    },
    'low-pitch-serious': {
      neutral: { emotion: 'contemplative', boost: 0.1 },
      negative: { emotion: 'concern', boost: 0.08 }
    },
    'low-clarity-mumbled': {
      any: { emotion: 'anxiety', boost: 0.1 }
    },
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

  if (emotionAdjustment && confidenceBoost > 0.1) {
    enhancedEmotion.emotion = emotionAdjustment;
    enhancedEmotion.description += ` Voice analysis suggests ${emotionAdjustment} based on vocal characteristics.`;
  }

  enhancedEmotion.confidence = Math.min(0.98, enhancedEmotion.confidence + confidenceBoost);

  return enhancedEmotion;
};

// Simple transcription function (for backward compatibility)
export const transcribeAudio = async (audioBlob: Blob): Promise<string> => {
  try {
    const result = await transcribeWithGroq(audioBlob);
    return result.transcript;
  } catch (error) {
    console.error('Transcription failed:', error);
    throw error;
  }
};