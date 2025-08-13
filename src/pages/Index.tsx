import AmbientBackground from "@/components/AmbientBackground";
import Header from "@/components/Header";
import EmotionDetector from "@/components/EmotionDetector";
import EmotionChat from "@/components/EmotionChat";
import SocialFeed from "@/components/SocialFeed";
import EmotionJournal from "@/components/EmotionJournal";
import { Button } from "@/components/ui/button";

const Index = () => {
  return (
    <>
      <AmbientBackground />
      <Header />
      <main>
        <section className="bg-gradient-primary section-y-lg">
          <div className="container mx-auto animate-enter">
            <div className="max-w-3xl flow">
              <h1 className="font-display text-4xl sm:text-6xl font-extrabold leading-tight">
                Understand Your Emotions, Connect with Others
              </h1>
              <p className="text-lg text-white/90 content-max font-medium leading-relaxed mt-6">
                MoodWeave helps you recognize and process your emotions through AI-powered detection, private journaling, and supportive community spaces. Your emotional journey matters, and you're not alone in it.
              </p>
              <div className="flex flex-wrap gap-3 mt-8">
                <a href="#detect"><Button variant="hero" size="lg">Check Your Mood</Button></a>
                <a href="#chat"><Button variant="glass" size="lg">Find Your Community</Button></a>
                <a href="#journal"><Button variant="glass" size="lg">Start Journaling</Button></a>
              </div>
            </div>
          </div>
        </section>

        {/* Emotion Detection */}
        <section id="detect">
          <EmotionDetector />
        </section>

        {/* Emotion Chatrooms */}
        <section id="chat">
          <EmotionChat />
        </section>

        {/* Social Feed */}
        <section id="stories">
          <SocialFeed />
        </section>

        {/* Emotion Journal */}
        <section id="journal">
          <EmotionJournal />
        </section>
      </main>
      <footer className="border-t">
        <div className="container mx-auto py-8 text-sm text-muted-foreground flex items-center justify-between">
          <div>© {new Date().getFullYear()} MoodWeave</div>
          <nav className="flex gap-4">
            <a href="#chat" className="hover:underline underline-offset-4">Chatrooms</a>
            <a href="#stories" className="hover:underline underline-offset-4">Stories</a>
            <a href="#journal" className="hover:underline underline-offset-4">Journal</a>
          </nav>
        </div>
      </footer>
    </>
  );
};

export default Index;
