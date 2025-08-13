import { SignedIn, UserButton } from '@clerk/clerk-react';
import EmotionJournal from '@/components/EmotionJournal';
import { MovingEmojis } from '@/components/MovingEmojis';

const Journal = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-pink-50 relative">
      <MovingEmojis />
      
      <header className="bg-white/80 backdrop-blur-sm border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <a href="/" className="text-2xl font-bold text-purple-600">MoodWeave</a>
          <nav className="flex gap-6">
            <a href="/" className="text-gray-600 hover:text-purple-600 transition-colors">Home</a>
            <a href="/detect" className="text-gray-600 hover:text-purple-600 transition-colors">Detect</a>
            <a href="/chat" className="text-gray-600 hover:text-purple-600 transition-colors">Chat</a>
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
        <EmotionJournal />
      </main>
    </div>
  );
};

export default Journal;
