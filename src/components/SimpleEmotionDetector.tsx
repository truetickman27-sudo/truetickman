import { useState } from 'react';
import { SignedIn, SignedOut } from '@clerk/clerk-react';

const SimpleEmotionDetector = () => {
  const [text, setText] = useState('');
  const [emotion, setEmotion] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Simple emotion detection based on keywords
  const detectEmotion = (inputText: string) => {
    const lowerText = inputText.toLowerCase();
    
    if (lowerText.includes('happy') || lowerText.includes('joy') || lowerText.includes('excited') || lowerText.includes('great')) {
      return 'happy';
    } else if (lowerText.includes('sad') || lowerText.includes('down') || lowerText.includes('depressed') || lowerText.includes('upset')) {
      return 'sad';
    } else if (lowerText.includes('angry') || lowerText.includes('mad') || lowerText.includes('furious') || lowerText.includes('annoyed')) {
      return 'angry';
    } else if (lowerText.includes('love') || lowerText.includes('adore') || lowerText.includes('romantic') || lowerText.includes('heart')) {
      return 'love';
    } else if (lowerText.includes('fear') || lowerText.includes('scared') || lowerText.includes('afraid') || lowerText.includes('worried')) {
      return 'fear';
    } else if (lowerText.includes('calm') || lowerText.includes('peaceful') || lowerText.includes('relaxed') || lowerText.includes('serene')) {
      return 'calm';
    } else {
      return 'neutral';
    }
  };

  const handleAnalyze = async () => {
    if (!text.trim()) return;
    
    setIsAnalyzing(true);
    
    // Simulate API call delay
    setTimeout(() => {
      const detectedEmotion = detectEmotion(text);
      setEmotion(detectedEmotion);
      setIsAnalyzing(false);
    }, 1000);
  };

  const getEmotionEmoji = (emotion: string) => {
    switch (emotion) {
      case 'happy': return '😊';
      case 'sad': return '😢';
      case 'angry': return '😠';
      case 'love': return '❤️';
      case 'fear': return '😨';
      case 'calm': return '😌';
      default: return '😐';
    }
  };

  const getEmotionColor = (emotion: string) => {
    switch (emotion) {
      case 'happy': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'sad': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'angry': return 'text-red-600 bg-red-50 border-red-200';
      case 'love': return 'text-pink-600 bg-pink-50 border-pink-200';
      case 'fear': return 'text-purple-600 bg-purple-50 border-purple-200';
      case 'calm': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <SignedIn>
        <div className="bg-white/80 backdrop-blur-sm rounded-lg p-6 border shadow-lg">
          <h2 className="text-2xl font-bold mb-4 text-center">🧠 Emotion Detection</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Share your thoughts or feelings:
              </label>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type how you're feeling today..."
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                rows={4}
              />
            </div>
            
            <button
              onClick={handleAnalyze}
              disabled={!text.trim() || isAnalyzing}
              className="w-full py-3 px-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {isAnalyzing ? 'Analyzing...' : 'Analyze Emotion'}
            </button>
            
            {emotion && (
              <div className={`p-4 rounded-lg border ${getEmotionColor(emotion)} text-center`}>
                <div className="text-4xl mb-2">{getEmotionEmoji(emotion)}</div>
                <h3 className="text-lg font-semibold capitalize">{emotion}</h3>
                <p className="text-sm mt-1">
                  Detected emotion based on your text
                </p>
              </div>
            )}
          </div>
        </div>
      </SignedIn>
      
      <SignedOut>
        <div className="bg-white/80 backdrop-blur-sm rounded-lg p-6 border shadow-lg text-center">
          <div className="text-4xl mb-4">🔒</div>
          <h2 className="text-xl font-semibold mb-2">Sign In Required</h2>
          <p className="text-gray-600">Please sign in to use the emotion detection feature</p>
        </div>
      </SignedOut>
    </div>
  );
};

export default SimpleEmotionDetector;