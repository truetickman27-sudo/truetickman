import { SignedIn, UserButton } from '@clerk/clerk-react';
import EmotionChat from '@/components/EmotionChat';
import { MovingEmojis } from '@/components/MovingEmojis';

const Chat = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 relative">
      <MovingEmojis />
      
      <header className="bg-white/80 backdrop-blur-sm border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <a href="/" className="text-2xl font-bold text-purple-600">MoodWeave</a>
          <nav className="flex gap-6">
            <a href="/" className="text-gray-600 hover:text-purple-600 transition-colors">Home</a>
            <a href="/detect" className="text-gray-600 hover:text-purple-600 transition-colors">Detect</a>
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
          <h1 className="text-4xl font-bold text-green-600 mb-4">Emotion Chatrooms</h1>
          <p className="text-xl text-gray-600">
            Connect with others based on shared emotions
          </p>
        </div>
        
        <EmotionChat />
      </main>
    </div>
  );
};

export default Chat;
