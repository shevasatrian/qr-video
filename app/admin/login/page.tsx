import Image from "next/image";

type SearchParams = Promise<{ error?: string }>;

export default async function AdminLogin({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { error } = await searchParams;
  return (
    <main className="flex min-h-dvh flex-col items-center bg-brand px-6 pb-10 pt-[12vh] text-white">
      <div className="w-full max-w-sm">
        <div className="mx-auto w-fit rounded-full bg-white/90 px-6 py-3 shadow-lg shadow-black/10">
          <Image
            src="/logo-poltekkes.png"
            alt="Kemenkes Poltekkes Palembang"
            width={640}
            height={158}
            priority
            className="h-auto w-52 sm:w-60"
          />
        </div>

        <h1 className="mt-8 text-center text-2xl font-semibold">Masuk Admin</h1>

        <form action="/api/admin/login" method="post" className="mt-8 flex flex-col gap-4">
          <label htmlFor="password" className="sr-only">
            Kata sandi
          </label>
          <input
            type="password"
            id="password"
            name="password"
            required
            autoFocus
            autoComplete="current-password"
            placeholder="Kata sandi"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "password-error" : undefined}
            className="h-14 w-full rounded-xl bg-white/85 px-4 text-base text-zinc-900 shadow-[0_0_0_3px_rgba(255,255,255,0.35)] placeholder:text-zinc-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-white"
          />
          {error ? (
            <p id="password-error" role="alert" className="-mt-1 text-sm font-medium text-yellow-100">
              Kata sandi salah.
            </p>
          ) : null}
          <button
            type="submit"
            className="h-12 w-full rounded-xl bg-white text-base font-semibold text-brand-dark shadow-md transition hover:bg-white/90"
          >
            Masuk
          </button>
        </form>
      </div>
    </main>
  );
}
