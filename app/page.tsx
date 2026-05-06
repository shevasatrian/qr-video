import VideoPlayer from "./_components/VideoPlayer";
import PrivacyBanner from "./_components/PrivacyBanner";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <VideoPlayer src="/video.mp4" />
      <PrivacyBanner />
    </main>
  );
}
