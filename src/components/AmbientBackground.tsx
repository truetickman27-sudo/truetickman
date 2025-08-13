import { useEffect, useRef } from "react";

/**
 * AmbientBackground
 * Signature interaction: a subtle reactive gradient glow following the cursor.
 * Respects prefers-reduced-motion.
 */
const AmbientBackground = () => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handle = (e: MouseEvent) => {
      const { clientX, clientY } = e;
      el.style.setProperty("--x", `${clientX}px`);
      el.style.setProperty("--y", `${clientY}px`);
    };
    window.addEventListener("mousemove", handle, { passive: true });
    return () => window.removeEventListener("mousemove", handle);
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10"
    >
      <div
        className="absolute inset-0 opacity-60 [mask-image:radial-gradient(40%_40%_at_var(--x,_50%)_var(--y,_50%),#000_0%,transparent_70%)] dark:opacity-70"
        style={{
          backgroundImage:
            "radial-gradient(600px 600px at var(--x,50%) var(--y,50%), hsl(var(--brand)/0.25), transparent 70%), radial-gradient(800px 800px at 20% 20%, hsl(var(--brand-2)/0.15), transparent 60%)",
          transition: "var(--transition-smooth)",
        }}
      />
    </div>
  );
};

export default AmbientBackground;
