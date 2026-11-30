"use client";

import Image from "next/image";
import { useState } from "react";
import NameForm from "./NameForm";
import PrivacyBanner from "./PrivacyBanner";
import VideoPlayer from "./VideoPlayer";

type Props = {
  src: string;
};

export default function WatchGate({ src }: Props) {
  const [name, setName] = useState<string | null>(null);

  if (name === null) {
    return <NameForm onSubmit={setName} />;
  }

  return (
    <main className="flex min-h-dvh flex-col items-center bg-brand px-4 pb-40 pt-6 text-white sm:pt-10">
      <div className="flex w-full max-w-3xl flex-col items-center gap-5">
        <div className="rounded-full bg-white/90 px-4 py-2 shadow-md shadow-black/10">
          <Image
            src="/logo-poltekkes.png"
            alt="Kemenkes Poltekkes Palembang"
            width={640}
            height={158}
            className="h-auto w-36 sm:w-44"
          />
        </div>
        <p className="text-center text-base">
          Halo, <span className="font-semibold break-words">{name}</span>. Selamat menonton!
        </p>
        <VideoPlayer src={src} viewerName={name} />
      </div>
      <PrivacyBanner />
    </main>
  );
}
