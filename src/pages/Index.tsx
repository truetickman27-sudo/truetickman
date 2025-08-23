import { SignedIn, SignedOut } from '@clerk/clerk-react';
import { Button } from "@/components/ui/button";
import Layout from "@/components/Layout";
import EmotionDetector from "@/components/EmotionDetector";
import EmotionChat from "@/components/EmotionChat";
import EmotionJournal from "@/components/EmotionJournal";

const Index = () => {

  return (
    <Layout showMovingEmojis={true}>
      <div className="container mx-auto px-4 py-8 sm:py-12 lg:py-16">
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-gray-800 mb-4 sm:mb-6 leading-tight">
            Understand Your Emotions, Connect with Others
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 mb-6 sm:mb-8 max-w-2xl mx-auto px-4">
            MoodWeave helps you recognize and process your emotions through AI-powered detection, 
            private journaling, and supportive community spaces.
          </p>
          
          <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4 justify-center mb-8 sm:mb-12 px-4">
            <a href="/ai-voice" className="w-full sm:w-auto">
              <Button size="lg" className="bg-purple-600 hover:bg-purple-700 w-full sm:w-auto">
                🤖 Talk to AI Companion
              </Button>
            </a>
            <a href="/detect" className="w-full sm:w-auto">
              <Button variant="outline" size="lg" className="w-full sm:w-auto">
                🧠 Check Your Mood
              </Button>
            </a>
            <a href="/chat" className="w-full sm:w-auto">
              <Button variant="outline" size="lg" className="w-full sm:w-auto">
                💬 Find Community
              </Button>
            </a>
            <a href="/journal" className="w-full sm:w-auto">
              <Button variant="outline" size="lg" className="w-full sm:w-auto">
                📝 Start Journaling
              </Button>
            </a>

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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mt-12 sm:mt-16 px-4">
              <a href="/ai-voice" className="bg-white/60 backdrop-blur-sm rounded-lg p-4 sm:p-6 border hover:shadow-lg transition-all duration-200 cursor-pointer hover:scale-105">
                <div className="text-3xl sm:text-4xl mb-3 sm:mb-4">🤖</div>
                <h3 className="text-base sm:text-lg font-semibold mb-2 text-purple-600">AI Voice Companion</h3>
                <p className="text-gray-600 text-xs sm:text-sm">Talk to your empathetic AI with lip-synced video responses.</p>
              </a>
              <a href="/detect" className="bg-white/60 backdrop-blur-sm rounded-lg p-4 sm:p-6 border hover:shadow-lg transition-all duration-200 cursor-pointer hover:scale-105">
                <div className="text-3xl sm:text-4xl mb-3 sm:mb-4">🧠</div>
                <h3 className="text-base sm:text-lg font-semibold mb-2 text-blue-600">Emotion Detection</h3>
                <p className="text-gray-600 text-xs sm:text-sm">AI-powered analysis of your emotions from text and voice.</p>
              </a>
              <a href="/chat" className="bg-white/60 backdrop-blur-sm rounded-lg p-4 sm:p-6 border hover:shadow-lg transition-all duration-200 cursor-pointer hover:scale-105">
                <div className="text-3xl sm:text-4xl mb-3 sm:mb-4">💬</div>
                <h3 className="text-base sm:text-lg font-semibold mb-2 text-green-600">Community Chat</h3>
                <p className="text-gray-600 text-xs sm:text-sm">Connect with others in emotion-based supportive chat rooms.</p>
              </a>
              <a href="/journal" className="bg-white/60 backdrop-blur-sm rounded-lg p-4 sm:p-6 border hover:shadow-lg transition-all duration-200 cursor-pointer hover:scale-105">
                <div className="text-3xl sm:text-4xl mb-3 sm:mb-4">📝</div>
                <h3 className="text-base sm:text-lg font-semibold mb-2 text-orange-600">Personal Journal</h3>
                <p className="text-gray-600 text-xs sm:text-sm">Track your emotional journey with private journaling tools.</p>
              </a>
            </div>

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

        {/* Footer */}
        <footer className="bg-white/80 backdrop-blur-sm border-t mt-16">
          <div className="container mx-auto px-4 py-8 text-center text-gray-600">
            <p>© {new Date().getFullYear()} MoodWeave - Your Emotional Wellness Companion</p>
            <div className="mt-4 text-sm text-green-600">
              ✅ TrueEmotion App with Profile System is loading successfully!
            </div>
          </div>
        </footer>
      </div>
    </Layout>
  );
};

export default Index;
