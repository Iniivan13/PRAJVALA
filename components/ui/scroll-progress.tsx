"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Thin reading-progress rail pinned to the viewport's top edge.
 *
 * The bar stays at 0% and invisible until the first scroll measurement lands,
 * so a server-rendered page never flashes a false "you are at the top" bar. It
 * is purely decorative: `aria-hidden` keeps it out of the accessibility tree,
 * and reduced-motion users get a static rail because the width transition is
 * removed in globals.css.
 */
export function ScrollProgress() {
  const [ratio, setRatio] = useState(0);
  const [visible, setVisible] = useState(false);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    const update = () => {
      frame.current = null;
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      const next = scrollable > 0 ? window.scrollY / scrollable : 0;
      setRatio(Math.min(Math.max(next, 0), 1));
      setVisible(true);
    };

    const schedule = () => {
      if (frame.current !== null) return;
      frame.current = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame.current !== null) window.cancelAnimationFrame(frame.current);
    };
  }, []);

  return (
    <div aria-hidden="true" className="scroll-progress">
      <div
        className="scroll-progress-fill"
        style={{
          width: `${ratio * 100}%`,
          opacity: visible && ratio > 0 ? 1 : 0,
        }}
      />
    </div>
  );
}
