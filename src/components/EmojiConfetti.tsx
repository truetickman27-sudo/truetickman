import React, { useEffect, useMemo, useState } from "react";

type Props = {
  emojis: string[];
  count?: number;
  duration?: number; // ms
  minSize?: number;
  maxSize?: number;
};

const rand = (min: number, max: number) => Math.random() * (max - min) + min;

const EmojiConfetti: React.FC<Props> = ({ emojis, count = 24, duration = 1200, minSize = 18, maxSize = 28 }) => {
  const [show, setShow] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setShow(false), duration + 200);
    return () => clearTimeout(t);
  }, [duration]);

  const particles = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => {
        const emoji = emojis[i % emojis.length] ?? "✨";
        const dx = rand(-240, 240);
        const dy = rand(-280, -160);
        const rot = rand(0, 360);
        const size = `${rand(minSize, maxSize)}px`;
        const g = `${rand(80, 160)}px`;
        const delay = `${rand(0, 180)}ms`;
        const dur = `${rand(duration * 0.85, duration * 1.2)}ms`;
        return { emoji, dx, dy, rot, size, g, delay, dur };
      }),
    [count, emojis, duration, minSize, maxSize]
  );

  if (!show) return null;

  return (
    <div className="confetti-container absolute inset-0 overflow-visible" style={{ zIndex: 50 }}>
      {particles.map((p, idx) => (
        <span
          key={idx}
          className="emoji-pop select-none"
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            fontSize: p.size,
            ["--x" as any]: `${p.dx}px`,
            ["--y" as any]: `${p.dy}px`,
            ["--g" as any]: p.g,
            ["--rot" as any]: `${p.rot}deg`,
            ["--dur" as any]: p.dur,
            ["--delay" as any]: p.delay,
          }}
        >
          {p.emoji}
        </span>
      ))}
    </div>
  );
};

export default EmojiConfetti;
