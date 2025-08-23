import React, { useState } from 'react';
import { GroqVoiceRecorder } from '../components/GroqVoiceRecorder';
import { type GroqVoiceAnalysisResult } from '../services/groqVoiceService';

export const VoiceTest: React.FC = () => {
  const [results, setResults] = useState<GroqVoiceAnalysisResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleAnalysisComplete = (result: GroqVoiceAnalysisResult) => {
    setResults(prev => [result, ...prev]);
    setError(null);
  };

  const handleError = (errorMsg: string) => {
    setError(errorMsg);
  };

  const clearResults = () => {
    setResults([]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            🎤 Groq Voice Analysis Test
          </h1>
          <p className="text-gray-600">
            Test voice emotion analysis using Groq's Whisper Large v3 model
          </p>
        </div>

        {/* Voice Recorder */}
        <div className="mb-8">
          <GroqVoiceRecorder
            onAnalysisComplete={handleAnalysisComplete}
            onError={handleError}
          />
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <h3 className="font-semibold text-red-800 mb-2">Error:</h3>
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Results History */}
        {results.length > 0 && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-800">
                Analysis History ({results.length})
              </h2>
              <button
                onClick={clearResults}
                className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Clear History
              </button>
            </div>

            <div className="grid gap-4">
              {results.map((result, index) => (
                <div key={index} className="bg-white p-6 rounded-lg shadow-md border">
                  
                  {/* Transcript */}
                  <div className="mb-4">
                    <h3 className="font-semibold text-gray-800 mb-2">Transcript:</h3>
                    <p className="text-gray-700 italic bg-gray-50 p-3 rounded">
                      "{result.transcript}"
                    </p>
                  </div>

                  {/* Emotion & Confidence */}
                  <div className="grid md:grid-cols-2 gap-4 mb-4">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h4 className="font-semibold text-blue-800 mb-2">Emotion Analysis</h4>
                      <div className="space-y-1">
                        <p><span className="font-medium">Emotion:</span> 
                          <span className="ml-2 px-2 py-1 bg-blue-200 text-blue-800 rounded-full text-sm">
                            {result.emotion}
                          </span>
                        </p>
                        <p><span className="font-medium">Confidence:</span> {Math.round(result.confidence * 100)}%</p>
                        <p><span className="font-medium">Transcription:</span> {Math.round(result.transcriptionConfidence * 100)}%</p>
                      </div>
                    </div>

                    <div className="bg-green-50 p-4 rounded-lg">
                      <h4 className="font-semibold text-green-800 mb-2">Audio Features</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <p><span className="font-medium">Duration:</span> {result.audioFeatures.duration.toFixed(1)}s</p>
                        <p><span className="font-medium">Volume:</span> {Math.round(result.audioFeatures.volume * 100)}%</p>
                        <p><span className="font-medium">Pitch:</span> {result.audioFeatures.pitch}</p>
                        <p><span className="font-medium">Clarity:</span> {Math.round(result.audioFeatures.clarity * 100)}%</p>
                      </div>
                    </div>
                  </div>

                  {/* Voice Indicators */}
                  {result.voiceEmotionIndicators.length > 0 && (
                    <div className="mb-4">
                      <h4 className="font-semibold text-purple-800 mb-2">Voice Emotion Indicators:</h4>
                      <div className="flex flex-wrap gap-2">
                        {result.voiceEmotionIndicators.map((indicator, idx) => (
                          <span 
                            key={idx}
                            className="px-3 py-1 bg-purple-100 text-purple-800 text-sm rounded-full border border-purple-200"
                          >
                            {indicator.replace(/-/g, ' ')}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Description */}
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <h4 className="font-semibold text-gray-800 mb-1">Analysis Description:</h4>
                    <p className="text-gray-700 text-sm">{result.description}</p>
                  </div>

                </div>
              ))}
            </div>
          </div>
        )}

        {/* Instructions */}
        {results.length === 0 && !error && (
          <div className="text-center bg-white p-8 rounded-lg shadow-sm">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">
              How to Test Voice Analysis
            </h3>
            <div className="text-left max-w-2xl mx-auto space-y-3 text-gray-600">
              <p>1. Click the "Start Recording" button above</p>
              <p>2. Speak clearly into your microphone (try different emotions!)</p>
              <p>3. Click "Stop Recording" when finished</p>
              <p>4. Wait for Groq's Whisper Large v3 to analyze your voice</p>
              <p>5. View the detailed emotion analysis results</p>
            </div>
            
            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <h4 className="font-semibold text-blue-800 mb-2">Try saying:</h4>
              <div className="text-sm text-blue-700 space-y-1">
                <p>"I'm so excited about this new project!"</p>
                <p>"I'm feeling a bit worried about tomorrow."</p>
                <p>"This is absolutely amazing!"</p>
                <p>"I'm not sure how I feel about this."</p>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};