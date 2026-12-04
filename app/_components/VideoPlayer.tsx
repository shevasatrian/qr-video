"use client";

import { useEffect, useRef } from "react";
import { initTracking } from "@/lib/tracking-client";

type Props = {
  src: string;
  viewerName: string;
  poster?: string;
  onEnded?: () => void;
};

export default function VideoPlayer({ src, viewerName, poster, onEnded }: Props) {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    return initTracking(ref.current, { viewerName });
  }, [viewerName]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      controls
      onEnded={onEnded}
      autoPlay
      playsInline
      preload="metadata"
      className="aspect-video w-full rounded-xl bg-black shadow-xl shadow-black/20"
    />
  );
}
