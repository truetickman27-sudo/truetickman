import { useEffect } from "react";
import AmbientBackground from "@/components/AmbientBackground";
import Header from "@/components/Header";
import EmotionChat from "@/components/EmotionChat";

const Chat = () => {
  useEffect(() => {
    document.title = "Emotion Chatrooms | EmotiVerse";
    const desc = "Join mood-based chatrooms and share feelings anonymously.";
    let meta = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.appendChild(meta);
    }
    meta.content = desc;
    let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = `${window.location.origin}/chat`;
  }, []);

  return (
    <>
      <AmbientBackground />
      <Header />
      <main>
        <section className="section-y">
          <div className="container mx-auto animate-enter">
            <header className="mb-6">
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold">Emotion Chatrooms</h1>
              <p className="text-muted-foreground content-max">Pick a mood room and connect through supportive conversations.</p>
            </header>
            <EmotionChat />
          </div>
        </section>
      </main>
    </>
  );
};

export default Chat;
