import { useEffect } from "react";
import AmbientBackground from "@/components/AmbientBackground";
import Header from "@/components/Header";
import EmotionJournal from "@/components/EmotionJournal";

const Journal = () => {
  useEffect(() => {
    document.title = "Emotion Journal | EmotiVerse";
    const desc = "Track moods and reflections privately, or share highlights.";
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
    link.href = `${window.location.origin}/journal`;
  }, []);

  return (
    <>
      <AmbientBackground />
      <Header />
      <main>
        <section className="section-y">
          <div className="container mx-auto animate-enter">
            <header className="mb-6">
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold">Emotion Journal</h1>
              <p className="text-muted-foreground content-max">Log your emotions and thoughts to build mindful habits.</p>
            </header>
            <EmotionJournal />
          </div>
        </section>
      </main>
    </>
  );
};

export default Journal;
