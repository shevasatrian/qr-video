"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const SLIDES = [
  { src: "/slide-1.jpg", width: 1140, height: 1406 },
  { src: "/slide-2.jpg", width: 1094, height: 1434 },
  { src: "/slide-3.jpg", width: 1112, height: 1516 },
  { src: "/slide-4.jpg", width: 1160, height: 480 },
];

const BUTTON = "h-11 rounded-xl bg-white px-4 text-sm font-semibold text-brand-dark shadow-md";

const AUTO_MS = 5000;

// Module-level so React calls it only on mount, not on every auto-advance.
const scrollIn = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: "smooth", block: "nearest" });

export default function Slides() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const slide = SLIDES[index];
  const go = (step: number) => setIndex((i) => (i + step + SLIDES.length) % SLIDES.length);

  // Depends on index, so a manual tap restarts the countdown.
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setIndex((index + 1) % SLIDES.length), AUTO_MS);
    return () => clearTimeout(timer);
  }, [index, playing]);

  return (
    <section
      aria-label="Panduan menu"
      // Mounts when the video ends: bring it into view.
      ref={scrollIn}
      className="flex w-full flex-col gap-3"
    >
      {/* Tap opens the full image so small text can be zoomed on a phone. */}
      <a href={slide.src} target="_blank" rel="noreferrer" className="block aspect-[1112/1516] overflow-hidden rounded-xl bg-white">
        <Image
          key={slide.src}
          src={slide.src}
          alt={`Panduan menu diet DASH, slide ${index + 1}`}
          width={slide.width}
          height={slide.height}
          sizes="(min-width: 768px) 768px, 100vw"
          // Fixed frame (tallest slide) keeps the buttons from jumping between slides.
          className="h-full w-full object-contain"
        />
      </a>
      <p className="text-center text-xs text-white/80">Ketuk gambar untuk memperbesar</p>
      <div className="flex items-center justify-between gap-3">
        <button type="button" className={BUTTON} onClick={() => go(-1)}>
          ← Sebelumnya
        </button>
        <span aria-live={playing ? "off" : "polite"} className="text-sm tabular-nums">
          {index + 1} / {SLIDES.length}
        </span>
        <button type="button" className={BUTTON} onClick={() => go(1)}>
          Berikutnya →
        </button>
      </div>
      <button type="button" className={`${BUTTON} self-center`} onClick={() => setPlaying(!playing)}>
        {playing ? "❚❚ Jeda geser otomatis" : "▶ Putar geser otomatis"}
      </button>
    </section>
  );
}
