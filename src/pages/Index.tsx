import { useState } from "react";
import { SignedIn, SignedOut, UserButton } from '@clerk/clerk-react';
import { Button } from "@/components/ui/button";
import { MovingEmojis } from "@/components/MovingEmojis";
import EmotionDetector from "@/components/EmotionDetector";
import EmotionChat from "@/components/EmotionChat";
import EmotionJournal from "@/components/EmotionJournal";

const Index = () => {
  const [showFeatures, setShowFeatures] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 relative">
      <MovingEmojis />
      
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-purple-600">MoodWeave</h1>
          <nav className="hidden md:flex gap-6">
            <a href="/detect" className="text-gray-600 hover:text-purple-600 transition-colors">Detect</a>
            <a href="/chat" className="text-gray-600 hover:text-purple-600 transition-colors">Chat</a>
            <a href="/journal" className="text-gray-600 hover:text-purple-600 transition-colors">Journal</a>
            <a href="/stories" className="text-gray-600 hover:text-purple-600 transition-colors">Stories</a>
          </nav>
          <div className="flex items-center gap-4">
            <SignedIn>
              <UserButton afterSignOutUrl="/" />
            </SignedIn>
            <SignedOut>
              <div className="text-sm text-gray-600">Welcome, Guest</div>
            </SignedOut>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 py-16 relative z-10">
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-800 mb-6">
            Understand Your Emotions, Connect with Others
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            MoodWeave helps you recognize and process your emotions through AI-powered detection, 
            private journaling, and supportive community spaces.
          </p>
          
          <div className="flex flex-wrap gap-4 justify-center mb-12">
            <a href="/detect">
              <Button size="lg" className="bg-purple-600 hover:bg-purple-700">
                Check Your Mood
              </Button>
            </a>
            <a href="/chat">
              <Button variant="outline" size="lg">
                Find Community
              </Button>
            </a>
            <a href="/journal">
              <Button variant="outline" size="lg">
                Start Journaling
              </Button>
            </a>
            <Button 
              variant="outline" 
              size="lg"
              onClick={() => setShowFeatures(!showFeatures)}
            >
              {showFeatures ? 'Hide' : 'Show'} Features
            </Button>
          </div>

          {/* Authentication Status */}
          <SignedIn>
            <div className="mb-8 p-4 bg-green-50 rounded-lg border border-green-200">
              <p className="text-green-700 font-medium">✅ You're signed in and ready to explore MoodWeave!</p>
            </div>
          </SignedIn>

          <SignedOut>
            <div className="mb-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-blue-700 font-medium">👋 Sign in to unlock all features and track your emotional journey!</p>
            </div>
          </SignedOut>

          {/* Feature Cards */}
          {showFeatures && (
            <div className="grid md:grid-cols-4 gap-6 mt-16 animate-in fade-in duration-500">
              <a href="/detect" className="bg-white/60 backdrop-blur-sm rounded-lg p-6 border hover:shadow-lg transition-shadow cursor-pointer">
                <div className="text-4xl mb-4">🧠</div>
                <h3 className="text-lg font-semibold mb-2 text-purple-600">Emotion Detection</h3>
                <p className="text-gray-600 text-sm">AI-powered analysis of your emotions from text and voice.</p>
              </a>
              <a href="/chat" className="bg-white/60 backdrop-blur-sm rounded-lg p-6 border hover:shadow-lg transition-shadow cursor-pointer">
                <div className="text-4xl mb-4">💬</div>
                <h3 className="text-lg font-semibold mb-2 text-green-600">Community Chat</h3>
                <p className="text-gray-600 text-sm">Connect with others in emotion-based supportive chat rooms.</p>
              </a>
              <a href="/journal" className="bg-white/60 backdrop-blur-sm rounded-lg p-6 border hover:shadow-lg transition-shadow cursor-pointer">
                <div className="text-4xl mb-4">📝</div>
                <h3 className="text-lg font-semibold mb-2 text-orange-600">Personal Journal</h3>
                <p className="text-gray-600 text-sm">Track your emotional journey with private journaling tools.</p>
              </a>
              <a href="/stories" className="bg-white/60 backdrop-blur-sm rounded-lg p-6 border hover:shadow-lg transition-shadow cursor-pointer">
                <div className="text-4xl mb-4">📖</div>
                <h3 className="text-lg font-semibold mb-2 text-blue-600">Social Stories</h3>
                <p className="text-gray-600 text-sm">Share and discover inspiring emotional wellness stories.</p>
              </a>
            </div>
          )}

          {/* Quick Preview Sections */}
          <SignedIn>
            <div className="mt-20 space-y-16">
              {/* Emotion Detection Preview */}
              <section id="detect-preview" className="relative z-10">
                <h2 className="text-2xl font-bold text-center mb-8">🧠 Try Emotion Detection</h2>
                <div className="max-w-2xl mx-auto">
                  <EmotionDetector />
                </div>
              </section>

              {/* Chat Preview */}
              <section id="chat-preview" className="relative z-10">
                <h2 className="text-2xl font-bold text-center mb-8">💬 Join the Community</h2>
                <div className="max-w-4xl mx-auto">
                  <EmotionChat />
                </div>
              </section>

              {/* Journal Preview */}
              <section id="journal-preview" className="relative z-10">
                <h2 className="text-2xl font-bold text-center mb-8">📝 Start Journaling</h2>
                <div className="max-w-4xl mx-auto">
                  <EmotionJournal />
                </div>
              </section>
            </div>
          </SignedIn>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white/80 backdrop-blur-sm border-t mt-16 relative z-10">
        <div className="container mx-auto px-4 py-8 text-center text-gray-600">
          <p>© {new Date().getFullYear()} MoodWeave - Your Emotional Wellness Companion</p>
          <div className="mt-4 text-sm text-green-600">
            ✅ TrueEmotion App with Clerk Authentication is loading successfully!
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
