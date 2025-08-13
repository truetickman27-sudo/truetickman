import { useEffect } from "react";
import AmbientBackground from "@/components/AmbientBackground";
import Header from "@/components/Header";
import EmotionDetector from "@/components/EmotionDetector";

const Detect = () => {
  useEffect(() => {
    document.title = "Emotion Detection | EmotiVerse";
    const desc = "Detect emotions from text and voice with expressive GIFs.";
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
    link.href = `${window.location.origin}/detect`;
  }, []);

  return (
    <>
      <AmbientBackground />
      <Header />
      <main>
        <section className="section-y">
          <div className="container mx-auto animate-enter">
            <header className="mb-6">
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold">Emotion Detection</h1>
              <p className="text-muted-foreground content-max">Analyze text or voice to reveal emotions and view expressive GIFs.</p>
            </header>
            <EmotionDetector />
          </div>
        </section>
      </main>
    </>
  );
};

export default Detect;
