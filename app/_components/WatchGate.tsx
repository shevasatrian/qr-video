"use client";

import Image from "next/image";
import { useState } from "react";
import NameForm from "./NameForm";
import PrivacyBanner from "./PrivacyBanner";
import Slides from "./Slides";
import VideoPlayer from "./VideoPlayer";

type Props = {
  src: string;
};

export default function WatchGate({ src }: Props) {
  const [name, setName] = useState<string | null>(null);

  const [ended, setEnded] = useState(false);

  if (name === null) {
    return <NameForm onSubmit={setName} />;
  }

  return (
    <main className="flex min-h-dvh flex-col items-center bg-brand px-4 pb-40 pt-6 text-white sm:pt-10">
      <div className="flex w-full max-w-3xl flex-col items-center gap-5">
        <div className="rounded-2xl bg-white px-4 py-2 shadow-md shadow-black/10">
          <Image
            src="/logo-leafdash.png"
            alt="Ayo mulai Diet DASH dengan LeafDash"
            width={298}
            height={106}
            className="h-auto w-44 sm:w-52"
          />
        </div>
        <p className="text-center text-base">
          Halo, <span className="font-semibold break-words">{name}</span>. Selamat menonton!
        </p>
        <VideoPlayer src={src} viewerName={name} onEnded={() => setEnded(true)} />
        {ended ? <Slides /> : null}
      </div>
      <PrivacyBanner />
    </main>
  );
}
