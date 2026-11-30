import AdminNav from "./_components/AdminNav";

export const dynamic = "force-dynamic";

export default function AuthedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-zinc-100 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="bg-brand text-white shadow-sm">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between py-3">
            <span className="text-base font-semibold">Admin Video</span>
            <form action="/api/admin/logout" method="post">
              <button
                type="submit"
                className="h-9 rounded-lg border border-white/40 px-3 text-sm font-medium hover:bg-white/10"
              >
                Keluar
              </button>
            </form>
          </div>
          <AdminNav />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-6">{children}</main>
    </div>
  );
}
