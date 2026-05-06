"use client";

import { useEffect, useRef } from "react";
import { initTracking } from "@/lib/tracking-client";

type Props = {
  src: string;
  poster?: string;
};

export default function VideoPlayer({ src, poster }: Props) {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const cleanup = initTracking(ref.current);
    return cleanup;
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      controls
      playsInline
      preload="metadata"
      className="w-full max-w-3xl rounded-lg shadow-lg bg-black"
    />
  );
}
