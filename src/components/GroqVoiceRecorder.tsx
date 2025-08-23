import React, { useState, useRef } from 'react';
import { 
  GroqAudioRecorder, 
  analyzeVoiceWithGroq, 
  type GroqVoiceAnalysisResult 
} from '../services/groqVoiceService';

interface GroqVoiceRecorderProps {
  onAnalysisComplete?: (result: GroqVoiceAnalysisResult) => void;
  onError?: (error: string) => void;
}

export const GroqVoiceRecorder: React.FC<GroqVoiceRecorderProps> = ({
  onAnalysisComplete,
  onError
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<GroqVoiceAnalysisResult | null>(null);
  const recorderRef = useRef<GroqAudioRecorder | null>(null);

  const startRecording = async () => {
    try {
      recorderRef.current = new GroqAudioRecorder();
      await recorderRef.current.startRecording();
      setIsRecording(true);
      setResult(null);
    } catch (error) {
      const errorMsg = `Failed to start recording: ${error}`;
      console.error(errorMsg);
      onError?.(errorMsg);
    }
  };

  const stopRecording = async () => {
    if (!recorderRef.current) return;

    try {
      setIsRecording(false);
      setIsAnalyzing(true);

      const audioBlob = await recorderRef.current.stopRecording();
      console.log('Audio recorded, analyzing with Groq...');

      const analysisResult = await analyzeVoiceWithGroq(audioBlob);
      
      setResult(analysisResult);
      onAnalysisComplete?.(analysisResult);
      
    } catch (error) {
      const errorMsg = `Analysis failed: ${error}`;
      console.error(errorMsg);
      onError?.(errorMsg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="groq-voice-recorder p-4 border rounded-lg bg-white shadow-sm">
      <div className="flex flex-col items-center space-y-4">
        
        {/* Recording Button */}
        <button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isAnalyzing}
          className={`
            px-6 py-3 rounded-full font-medium transition-all duration-200
            ${isRecording 
              ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse' 
              : 'bg-blue-500 hover:bg-blue-600 text-white'
            }
            ${isAnalyzing ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'}
          `}
        >
          {isAnalyzing ? (
            <span className="flex items-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Analyzing...
            </span>
          ) : isRecording ? (
            '🛑 Stop Recording'
          ) : (
            '🎤 Start Recording'
          )}
        </button>

        {/* Status */}
        <div className="text-center">
          {isRecording && (
            <p className="text-red-600 font-medium">
              🔴 Recording... Click stop when finished
            </p>
          )}
          {isAnalyzing && (
            <p className="text-blue-600 font-medium">
              🧠 Analyzing with Groq Whisper Large v3...
            </p>
          )}
        </div>

        {/* Results */}
        {result && (
          <div className="w-full max-w-md space-y-3">
            <div className="bg-gray-50 p-3 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Transcript:</h3>
              <p className="text-gray-700 italic">"{result.transcript}"</p>
            </div>

            <div className="bg-blue-50 p-3 rounded-lg">
              <h3 className="font-semibold text-blue-800 mb-2">Emotion Analysis:</h3>
              <div className="space-y-1">
                <p><span className="font-medium">Emotion:</span> {result.emotion}</p>
                <p><span className="font-medium">Confidence:</span> {Math.round(result.confidence * 100)}%</p>
                <p><span className="font-medium">Transcription:</span> {Math.round(result.transcriptionConfidence * 100)}%</p>
              </div>
            </div>

            <div className="bg-green-50 p-3 rounded-lg">
              <h3 className="font-semibold text-green-800 mb-2">Voice Features:</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <p><span className="font-medium">Duration:</span> {result.audioFeatures.duration.toFixed(1)}s</p>
                <p><span className="font-medium">Volume:</span> {Math.round(result.audioFeatures.volume * 100)}%</p>
                <p><span className="font-medium">Pitch:</span> {result.audioFeatures.pitch}</p>
                <p><span className="font-medium">Clarity:</span> {Math.round(result.audioFeatures.clarity * 100)}%</p>
              </div>
            </div>

            {result.voiceEmotionIndicators.length > 0 && (
              <div className="bg-purple-50 p-3 rounded-lg">
                <h3 className="font-semibold text-purple-800 mb-2">Voice Indicators:</h3>
                <div className="flex flex-wrap gap-1">
                  {result.voiceEmotionIndicators.map((indicator, index) => (
                    <span 
                      key={index}
                      className="px-2 py-1 bg-purple-200 text-purple-800 text-xs rounded-full"
                    >
                      {indicator}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};