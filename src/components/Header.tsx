import { Link } from "react-router-dom";
import { AuthButton } from "@/components/AuthWrapper";

const Header = () => {
  return (
    <header className="sticky top-0 z-20 backdrop-blur supports-[backdrop-filter]:bg-background/70 border-b border-border/60" role="banner">
      <div className="container mx-auto flex items-center justify-between py-3">
        <Link
          to="/"
          className="font-display font-extrabold tracking-tight text-xl hover-scale"
          aria-label="MoodWeave - Home"
        >
          MoodWeave
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-sm" role="navigation" aria-label="Main navigation">
          <Link to="/detect" className="story-link" aria-label="Emotion Detection">Emotion AI</Link>
          <Link to="/chat" className="story-link" aria-label="Join Emotion-based Chat Rooms">Chat Rooms</Link>
          <Link to="/stories" className="story-link" aria-label="Browse Community Stories">Community</Link>
          <Link to="/journal" className="story-link" aria-label="Personal Mood Journal">My Journal</Link>
        </nav>
        <div className="flex items-center gap-2">
          <AuthButton />
        </div>
      </div>
    </header>
  );
};

export default Header;
