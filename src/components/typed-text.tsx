"use client";

import { useEffect, useState } from "react";

const CHARACTERS_PER_TICK = 2;
const TICK_MS = 18;

/** Reveals text like a typewriter. Assistive tech gets the full text at once. */
export function TypedText({ text }: { text: string }) {
  const [length, setLength] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLength(text.length);
      return;
    }
    const timer = setInterval(() => {
      setLength((current) => {
        const next = Math.min(text.length, current + CHARACTERS_PER_TICK);
        if (next === text.length) clearInterval(timer);
        return next;
      });
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [text]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{text.slice(0, length)}</span>
    </>
  );
}
