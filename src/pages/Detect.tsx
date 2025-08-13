import { SignedIn, UserButton } from '@clerk/clerk-react';
import EmotionDetector from '@/components/EmotionDetector';
import { MovingEmojis } from '@/components/MovingEmojis';

const Detect = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 relative">
      <MovingEmojis />
      
      <header className="bg-white/80 backdrop-blur-sm border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <a href="/" className="text-2xl font-bold text-purple-600">MoodWeave</a>
          <nav className="flex gap-6">
            <a href="/" className="text-gray-600 hover:text-purple-600 transition-colors">Home</a>
            <a href="/chat" className="text-gray-600 hover:text-purple-600 transition-colors">Chat</a>
            <a href="/journal" className="text-gray-600 hover:text-purple-600 transition-colors">Journal</a>
            <a href="/stories" className="text-gray-600 hover:text-purple-600 transition-colors">Stories</a>
          </nav>
          <div className="flex items-center gap-4">
            <SignedIn>
              <UserButton afterSignOutUrl="/" />
            </SignedIn>
          </div>
        </div>
      </header>
      
      <main className="container mx-auto px-4 py-16 relative z-10">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-blue-600 mb-4">Emotion Detection</h1>
          <p className="text-xl text-gray-600">
            AI-powered emotion analysis from your text input
          </p>
        </div>
        
        <EmotionDetector />
      </main>
    </div>
  );
};

export default Detect;
