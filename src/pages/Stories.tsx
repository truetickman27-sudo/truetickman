import { useEffect } from "react";
import AmbientBackground from "@/components/AmbientBackground";
import Header from "@/components/Header";
import SocialFeed from "@/components/SocialFeed";

const Stories = () => {
  useEffect(() => {
    document.title = "Emotion Stories | EmotiVerse";
    const desc = "Explore and share emotion-based stories with the community.";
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
    link.href = `${window.location.origin}/stories`;
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("EMOTI_STORIES");
      const arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr) || arr.length === 0) {
        const seeds = [
          { emotion: "happy", text: "Got a promotion today! Feeling on top of the world." },
          { emotion: "sad", text: "Miss my friends back home, but staying hopeful." },
          { emotion: "angry", text: "Traffic jam made me late. Taking deep breaths." },
          { emotion: "love", text: "Cooked dinner with my partner—simple joys." },
          { emotion: "calm", text: "Sunset walk by the river. Quiet mind." },
          { emotion: "surprise", text: "Old friend reached out out of the blue!" },
        ];
        // Ensure SocialFeed has registered its event listener
        setTimeout(() => {
          seeds.forEach((s) => {
            window.dispatchEvent(new CustomEvent("emoti:add-story", { detail: s }));
          });
        }, 0);
      }
    } catch {}
  }, []);

  return (
    <>
      <AmbientBackground />
      <Header />
      <main>
        <section className="section-y">
          <div className="container mx-auto animate-enter">
            <header className="mb-6">
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold">Emotion Stories</h1>
              <p className="text-muted-foreground content-max">Read community stories by mood, or post your own.</p>
            </header>
            <SocialFeed />
          </div>
        </section>
      </main>
    </>
  );
};

export default Stories;
