import { useEffect, useState } from 'react';

interface Emoji {
  id: number;
  emoji: string;
  x: number;
  y: number;
  size: number;
  speed: number;
  direction: number;
}

const EMOJIS = ['😊', '😢', '😡', '😴', '😍', '🤔', '😎', '🥳', '😌', '🤗', '😅', '😭', '🙃', '😇', '🤩', '😋', '🥰', '😘', '🤪', '😜'];

export const MovingEmojis = () => {
  const [emojis, setEmojis] = useState<Emoji[]>([]);

  useEffect(() => {
    // Initialize emojis
    const initialEmojis: Emoji[] = Array.from({ length: 15 }, (_, i) => ({
      id: i,
      emoji: EMOJIS[Math.floor(Math.random() * EMOJIS.length)],
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      size: Math.random() * 30 + 20, // 20-50px
      speed: Math.random() * 2 + 0.5, // 0.5-2.5px per frame
      direction: Math.random() * Math.PI * 2, // Random direction in radians
    }));

    setEmojis(initialEmojis);

    const animateEmojis = () => {
      setEmojis(prevEmojis =>
        prevEmojis.map(emoji => {
          let newX = emoji.x + Math.cos(emoji.direction) * emoji.speed;
          let newY = emoji.y + Math.sin(emoji.direction) * emoji.speed;
          let newDirection = emoji.direction;

          // Bounce off edges
          if (newX <= 0 || newX >= window.innerWidth - emoji.size) {
            newDirection = Math.PI - emoji.direction;
            newX = Math.max(0, Math.min(window.innerWidth - emoji.size, newX));
          }
          if (newY <= 0 || newY >= window.innerHeight - emoji.size) {
            newDirection = -emoji.direction;
            newY = Math.max(0, Math.min(window.innerHeight - emoji.size, newY));
          }

          return {
            ...emoji,
            x: newX,
            y: newY,
            direction: newDirection,
          };
        })
      );
    };

    const interval = setInterval(animateEmojis, 50); // 20 FPS

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {emojis.map(emoji => (
        <div
          key={emoji.id}
          className="absolute transition-opacity duration-1000 opacity-30 hover:opacity-60"
          style={{
            left: `${emoji.x}px`,
            top: `${emoji.y}px`,
            fontSize: `${emoji.size}px`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          {emoji.emoji}
        </div>
      ))}
    </div>
  );
};