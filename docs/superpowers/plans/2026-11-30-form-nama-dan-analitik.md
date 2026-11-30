# Form Nama & Analitik Penonton — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pengunjung wajib mengisi nama sebelum menonton; admin melihat siapa, kapan (WIB), berapa lama, serta grafik per hari/per jam/sebaran lama tonton — semua mobile-first.

**Architecture:** Next.js 16 App Router. Halaman `/` = client component `WatchGate` (form → video). Fungsi hitung murni di `lib/*` (diuji Vitest); route handler menyimpan nama + metrik gabungan interval ke Postgres; halaman admin = server component yang meng-query SQL dengan `at time zone 'Asia/Jakarta'` dan menggambar grafik SVG sendiri.

**Tech Stack:** Next 16.2.4, React 19.2, Tailwind v4, `postgres` 3, zod 4, Vitest (baru), Vercel + Supabase.

**Spec:** `docs/superpowers/specs/2026-11-30-form-nama-dan-analitik-design.md`

## Global Constraints

- Baca panduan terkait di `node_modules/next/dist/docs/` sebelum menulis kode Next (AGENTS.md). `params`/`searchParams` = Promise; tetap `export const dynamic = "force-dynamic"` di halaman/route yang meng-query DB.
- Zona waktu tampilan & agregasi: **`Asia/Jakarta`**, label "WIB", locale **`id-ID`**.
- Seluruh teks UI Bahasa Indonesia; `<html lang="id">`.
- Nama: dirapikan (trim + spasi ganda → satu), panjang **2–80** karakter; tidak pernah diisi otomatis.
- Ukuran kelompok sebaran: kandidat **5, 10, 15, 30, 60, 120, 300** detik; tanpa durasi → **60**.
- Rentang admin: `?range=7d|30d|all`, default **30d**. Paginasi daftar akses **50**/halaman.
- Tanpa library grafik. Tanpa auth untuk pengunjung.
- Database = **produksi** (pilihan pemilik). Semua data uji ditandai nama berawalan `ZZTEST` dan dihapus di Task 9.
- Mobile-first: tidak ada scroll horizontal halaman di lebar 360px.
- Bekerja di branch `feat/form-nama-analitik`; commit per task. Tidak push/deploy tanpa persetujuan pemilik.

## Review Focus

1. Nama aneh: hanya spasi, emoji, 200 karakter, `<script>` — ditolak/ditampilkan aman (React escape), tidak crash.
2. `video.duration` = `NaN`/`Infinity` (metadata belum termuat) — tidak dikirim, server tidak menyimpan nilai rusak.
3. Akses pukul 23.30–00.30 WIB — masuk ke tanggal & jam WIB yang benar di grafik per hari/per jam.
4. Database kosong / rentang tanpa data — semua grafik tampil batang nol, tanpa pembagian dengan nol atau error.
5. Pencarian nama berisi `%` atau `_` — diperlakukan sebagai huruf biasa, bukan wildcard.

---

### Task 0: Persiapan branch, env lokal, Vitest

**Files:** Create `vitest.config.mts`; Modify `package.json`; (lokal, tidak di-commit) `.env.local`, `.vercel/`

- [ ] **Step 1:** `git checkout -b feat/form-nama-analitik`
- [ ] **Step 2:** `vercel link --project qr-video --yes` lalu `vercel env pull .env.local --environment=production`. Expected: `.env.local` berisi `DATABASE_URL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET` (cek nama variabelnya saja, jangan tampilkan nilainya). Pastikan `git status` tidak menampilkan `.env.local`/`.vercel`.
- [ ] **Step 3:** `npm install -D vitest vite-tsconfig-paths @vitejs/plugin-react`; `vitest.config.mts` dengan plugin `tsconfigPaths()` + `react()`, `test.environment: "node"`, `test.include: ["lib/**/*.test.ts", "app/**/*.test.tsx"]`; script `"test": "vitest run"`.
- [ ] **Step 4:** `npm test` → Expected: "No test files found" (exit non-zero boleh) — konfigurasi termuat tanpa error.
- [ ] **Step 5:** Commit `chore: add vitest`.

### Task 1: Fungsi murni sisi tracking (interval & nama)

**Files:** Modify `lib/intervals.ts`; Create `lib/name.ts`, `lib/intervals.test.ts`, `lib/name.test.ts`

**Interfaces — Produces:**
- `mergeIntervals(list: Interval[]): Interval[]` — urut naik, yang tumpang tindih/bersentuhan digabung.
- `coveredSeconds(list: Interval[]): number` — jumlah panjang hasil merge, dibulatkan 2 desimal.
- `maxPosition(list: Interval[]): number` — `end` terbesar, 0 bila kosong.
- `normalizeName(raw: string): string`; `isValidName(raw: string): boolean`; `NAME_MIN = 2`, `NAME_MAX = 80`.

- [ ] **Step 1: Tulis test yang gagal**
```ts
// intervals.test.ts
expect(mergeIntervals([{start:10,end:20},{start:0,end:5},{start:15,end:25}])).toEqual([{start:0,end:5},{start:10,end:25}]);
expect(mergeIntervals([{start:0,end:5},{start:5,end:8}])).toEqual([{start:0,end:8}]);
expect(mergeIntervals([])).toEqual([]);
expect(coveredSeconds([{start:0,end:10},{start:0,end:10},{start:5,end:12}])).toBe(12); // tonton ulang tidak dobel
expect(coveredSeconds([{start:0.1,end:0.2},{start:1,end:1.33}])).toBe(0.43);
expect(maxPosition([{start:0,end:7},{start:3,end:29.5}])).toBe(29.5);
expect(maxPosition([])).toBe(0);
// name.test.ts
expect(normalizeName("  Budi   Santoso ")).toBe("Budi Santoso");
expect(normalizeName("Siti\t\nAminah")).toBe("Siti Aminah");
expect(isValidName("   ")).toBe(false);
expect(isValidName("A")).toBe(false);
expect(isValidName("Al")).toBe(true);
expect(isValidName("x".repeat(80))).toBe(true);
expect(isValidName("x".repeat(81))).toBe(false);
expect(isValidName("Dewi 😊")).toBe(true);
```
- [ ] **Step 2:** `npm test` → FAIL (fungsi belum ada).
- [ ] **Step 3:** Implementasi. `normalizeName` = `raw.trim().replace(/\s+/g, " ")`; `isValidName` menguji panjang hasil normalisasi.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: interval merge and name normalization helpers`.

### Task 2: Fungsi murni sisi admin (waktu WIB, rentang, sebaran)

**Files:** Create `lib/time.ts`, `lib/range.ts`, `lib/buckets.ts` + `*.test.ts` masing-masing

**Interfaces — Produces:**
- `formatDayDateWIB(d: Date): string`, `formatTimeWIB(d: Date): string`, `formatDateTimeWIB(d: Date): string`, `formatDuration(sec: number): string`, `wibDateKey(d: Date): string` (`"YYYY-MM-DD"` di WIB).
- `type Range = "7d" | "30d" | "all"`; `parseRange(v: string | string[] | undefined): Range`; `rangeStart(range: Range, now: Date): Date | null` (tengah malam WIB hari pertama rentang).
- `BUCKET_SIZES = [5,10,15,30,60,120,300]`; `pickBucketSize(durationSec: number | null): number`; `bucketLabel(start: number, size: number): string`; `histogram(values: number[], size: number, durationSec: number | null): { label: string; count: number }[]`.

- [ ] **Step 1: Tulis test yang gagal**
```ts
const d = new Date("2026-11-30T12:42:00Z");
expect(formatDayDateWIB(d)).toBe("Senin, 30 Nov 2026");
expect(formatTimeWIB(d)).toBe("19.42 WIB");
expect(formatDateTimeWIB(d)).toBe("Senin, 30 Nov 2026 · 19.42 WIB");
const late = new Date("2026-11-30T17:30:00Z");           // 00.30 WIB besoknya
expect(formatDayDateWIB(late)).toBe("Selasa, 1 Des 2026");
expect(wibDateKey(late)).toBe("2026-12-01");
expect(formatDuration(0)).toBe("0 dtk");
expect(formatDuration(45.4)).toBe("45 dtk");
expect(formatDuration(65)).toBe("1 mnt 5 dtk");
expect(formatDuration(3720)).toBe("1 j 2 mnt");

expect(parseRange(undefined)).toBe("30d");
expect(parseRange("7d")).toBe("7d");
expect(parseRange(["all"])).toBe("all");
expect(parseRange("xyz")).toBe("30d");
const now = new Date("2026-11-30T12:00:00Z");
expect(rangeStart("7d", now)?.toISOString()).toBe("2026-11-23T17:00:00.000Z");
expect(rangeStart("30d", now)?.toISOString()).toBe("2026-10-31T17:00:00.000Z");
expect(rangeStart("all", now)).toBeNull();

expect(pickBucketSize(30)).toBe(5);
expect(pickBucketSize(120)).toBe(10);
expect(pickBucketSize(600)).toBe(60);
expect(pickBucketSize(3600)).toBe(300);
expect(pickBucketSize(7200)).toBe(300);
expect(pickBucketSize(null)).toBe(60);
expect(pickBucketSize(NaN)).toBe(60);
expect(bucketLabel(0, 10)).toBe("0–10 dtk");
expect(bucketLabel(60, 60)).toBe("1–2 mnt");
expect(histogram([0, 4.9, 5, 30], 5, 30)).toEqual([
  { label: "0–5 dtk", count: 2 }, { label: "5–10 dtk", count: 1 },
  { label: "10–15 dtk", count: 0 }, { label: "15–20 dtk", count: 0 },
  { label: "20–25 dtk", count: 0 }, { label: "25–30 dtk", count: 1 },
]);                                                      // nilai = durasi masuk kelompok terakhir
expect(histogram([], 60, null)).toEqual([{ label: "0–1 mnt", count: 0 }]);
```
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementasi. Waktu: `Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", ... })` lalu rakit dari `formatToParts` (jangan bergantung pada tanda baca bawaan). `pickBucketSize`: ukuran terkecil dengan `ceil(d/size) ≤ 12`, kalau tidak ada → 300. `histogram`: jumlah kelompok = `max(1, ceil(duration/size), ceil(maxValue/size))`; indeks = `min(floor(v/size), n-1)`. Label: `size < 60` → detik, selain itu menit.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: WIB time, range and histogram helpers`.

### Task 3: Migrasi 0002 + runner, diterapkan ke produksi

**Files:** Create `supabase/migrations/0002_viewer_name.sql`, `scripts/migrate.ts`; Modify `package.json` (script `"migrate": "tsx --env-file=.env.local scripts/migrate.ts"`)

- [ ] **Step 1:** Tulis SQL (idempoten):
```sql
alter table sessions add column if not exists viewer_name text;
alter table sessions add column if not exists viewer_name_norm text generated always as (lower(viewer_name)) stored;
alter table sessions add column if not exists unique_watch_seconds numeric(10,2) not null default 0;
alter table sessions add column if not exists max_position_sec numeric(8,2) not null default 0;
alter table sessions add column if not exists video_duration_sec numeric(8,2);
create index if not exists sessions_viewer_name_norm_idx on sessions(viewer_name_norm);
alter table visitors enable row level security;
alter table sessions enable row level security;
alter table watch_intervals enable row level security;
alter table events enable row level security;
```
- [ ] **Step 2:** `scripts/migrate.ts <file>`: koneksi `postgres(process.env.DATABASE_URL, { prepare:false, ssl:"require", max:1 })`, `await sql.file(path)`, cetak "applied <file>", `sql.end()`.
- [ ] **Step 3:** `npm run migrate -- supabase/migrations/0002_viewer_name.sql` → "applied …". Jalankan dua kali → tetap sukses (idempoten).
- [ ] **Step 4:** Verifikasi aplikasi lama tetap jalan: `curl -X POST https://qr-video-dun.vercel.app/api/track/event` dengan body probe session nol → `{"ok":true}`.
- [ ] **Step 5:** Commit `feat(db): viewer name, watch metrics, enable RLS`.

### Task 4: API tracking menerima nama & durasi; klien memperbaiki bug pindah tab

**Files:** Create `lib/schemas.ts`, `lib/schemas.test.ts`; Modify `app/api/track/visit/route.ts`, `app/api/track/event/route.ts`, `lib/tracking-client.ts`

**Interfaces:**
- Consumes: `normalizeName`, `isValidName` (Task 1); `mergeIntervals`, `coveredSeconds`, `maxPosition` (Task 1).
- Produces: `VisitBody`, `EventBody` (zod, dipindah dari route); `initTracking(video: HTMLVideoElement, opts: { viewerName: string }): () => void`.

- [ ] **Step 1: Test yang gagal**
```ts
const base = { anonymous_id: crypto.randomUUID(), session_id: crypto.randomUUID() };
expect(VisitBody.safeParse({ ...base, viewer_name: "  Budi  S " }).data?.viewer_name).toBe("Budi S");
expect(VisitBody.safeParse({ ...base, viewer_name: " " }).success).toBe(false);
expect(VisitBody.safeParse(base).success).toBe(false);                      // nama wajib
const ev = { session_id: crypto.randomUUID(), intervals: [], events: [] };
expect(EventBody.safeParse({ ...ev, duration: 30.02 }).success).toBe(true);
expect(EventBody.safeParse(ev).success).toBe(true);                          // duration opsional
expect(EventBody.safeParse({ ...ev, duration: null }).success).toBe(true);   // NaN → JSON null; batch tidak boleh ditolak
expect(EventBody.safeParse({ ...ev, duration: 0 }).success).toBe(false);
expect(EventBody.safeParse({ ...ev, duration: 40000 }).success).toBe(false); // > 36000
```
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** `lib/schemas.ts`: skema lama + `viewer_name` (`z.string().transform(normalizeName).refine(isValidName)`) dan `duration: z.number().gt(0).max(36000).nullable().optional()`. Route `visit` menyimpan `viewer_name` ke insert `sessions`. Route `event`: setelah insert, `select start_sec, end_sec from watch_intervals where session_id = …`, hitung dengan fungsi Task 1, lalu update `unique_watch_seconds`, `max_position_sec`, `video_duration_sec = greatest(coalesce(video_duration_sec,0), ${duration ?? 0})` (biarkan null bila keduanya kosong), di samping update lama.
- [ ] **Step 4:** Klien: `postVisit` mengirim `viewer_name`; payload flush/beacon menyertakan `duration` hanya bila `Number.isFinite(video.duration) && video.duration > 0`; saat `visibilitychange` → `visible` dan video berputar (`!paused && !ended`) → `recorder.open(currentTime)`; tick 10 dtk juga membuka recorder bila video berputar tapi recorder tidak aktif.
- [ ] **Step 5:** `npm test && npm run typecheck` → PASS.
- [ ] **Step 6:** Commit `feat(tracking): store viewer name, unique watch time, duration; fix tab-switch gap`.

### Task 5: Halaman publik — form nama bergaya contoh, lalu video

**Files:** Create `app/_components/WatchGate.tsx`, `app/_components/NameForm.tsx`, `public/logo-poltekkes.png`; Modify `app/page.tsx`, `app/layout.tsx`, `app/_components/VideoPlayer.tsx`, `app/_components/PrivacyBanner.tsx`

**Interfaces:** Consumes `initTracking(video, { viewerName })` (Task 4), `isValidName`/`normalizeName`, `NAME_MIN`/`NAME_MAX` (Task 1).

- [ ] **Step 1: Logo.** Cari logo resmi Poltekkes Kemenkes Palembang (PNG transparan/SVG) di web; simpan sebagai `public/logo-poltekkes.png` (≤ 150 KB, lebar ~600px). Fallback: potong dari `C:\Users\ASUS-TUF\Downloads\contoh UI saja.jpeg` (area pil logo).
- [ ] **Step 2: `NameForm`** `({ onSubmit }: { onSubmit: (name: string) => void })`: layar penuh `min-h-dvh`, latar teal (≈ `#169C9C`, sesuai contoh), logo di dalam pil putih, judul "Selamat Datang", sub "Silakan isi nama Anda untuk menonton video", input bulat semi-transparan dengan ikon orang (SVG inline), placeholder "Nama lengkap", `autoComplete="name"`, `enterKeyHint="go"`, `maxLength={80}`, tombol "Tonton Video" lebar penuh. Pesan galat inline "Nama minimal 2 karakter" bila `!isValidName`. Tinggi elemen sentuh ≥ 44px.
- [ ] **Step 3: `WatchGate`**: state `name: string | null`. `null` → `NameForm`; terisi → `VideoPlayer` + `PrivacyBanner`. `VideoPlayer` menerima `viewerName` dan memanggil `initTracking(ref.current, { viewerName })`; atribut `autoPlay` diusahakan (boleh gagal). Kegagalan `postVisit` tidak menghalangi video (sudah best-effort).
- [ ] **Step 4: `PrivacyBanner`** diterjemahkan (sebut nama, lokasi kira-kira, perangkat, bagian video yang ditonton), tombol "Mengerti". Baca localStorage lewat `useState(() => …)` (aman karena hanya dirender setelah submit di klien) — menghilangkan error lint `set-state-in-effect`.
- [ ] **Step 5:** `layout.tsx`: `lang="id"`, metadata title "Tonton Video", description Indonesia; `page.tsx` merender `<WatchGate src="/video.mp4" />`.
- [ ] **Step 6: Verifikasi.** `npm run dev`; di browser lebar 375px: form tampil tanpa scroll horizontal; submit "A" → pesan galat; submit "ZZTEST Satu" → video tampil; putar ~8 dtk, pindah tab 5 dtk, kembali, putar lagi ~5 dtk, jeda. Cek DB (`npm run migrate`-style one-off atau admin lama): sesi `ZZTEST Satu` punya `viewer_name`, `video_duration_sec ≈ 30.02`, `unique_watch_seconds` ≈ total waktu putar (termasuk saat tab tersembunyi). Juga submit `"<script>alert(1)</script>"` → tersimpan & nanti tampil sebagai teks.
- [ ] **Step 7:** `npm run lint && npm run typecheck` → bersih. Commit `feat(ui): name gate before video`.

### Task 6: Kerangka admin + komponen grafik + Ringkasan

**Files:** Create `app/admin/(authed)/_components/AdminNav.tsx` (client, `usePathname`), `app/admin/(authed)/_components/BarChart.tsx`, `app/admin/(authed)/_components/RangeTabs.tsx`, `lib/admin-queries.ts`; Modify `app/admin/(authed)/layout.tsx`, `app/admin/(authed)/page.tsx`

**Interfaces:**
- Consumes: `parseRange`, `rangeStart`, `Range` ; `pickBucketSize`, `histogram` ; `formatDuration`, `wibDateKey` (Task 2).
- Produces: `BarChart({ data: { label: string; value: number }[]; ariaLabel: string; labelEvery?: number })` (SVG `viewBox`, `width:100%`, angka di atas batang bila ≤ 31 batang, `<title>` per batang, aman untuk semua nol); `RangeTabs({ current: Range; basePath: string; extra?: Record<string,string> })`; di `lib/admin-queries.ts`: `getSummary(start: Date|null)`, `getDaily(start: Date|null, now: Date)`, `getHourly(start: Date|null)`, `getWatchValues(start: Date|null): Promise<number[]>`, `getLatestDuration(): Promise<number|null>`.

- [ ] **Step 0: Test yang gagal** (`app/admin/(authed)/_components/BarChart.test.tsx`, render dengan `renderToStaticMarkup` dari `react-dom/server`):
```tsx
const zeros = Array.from({ length: 24 }, (_, h) => ({ label: String(h).padStart(2, "0"), value: 0 }));
const html = renderToStaticMarkup(<BarChart data={zeros} ariaLabel="x" />);
expect(html).not.toMatch(/NaN|Infinity/);
expect(html).toContain("<svg");
expect(renderToStaticMarkup(<BarChart data={[]} ariaLabel="x" />)).not.toMatch(/NaN|Infinity/);
const one = renderToStaticMarkup(<BarChart data={[{ label: "a", value: 3 }, { label: "b", value: 0 }]} ariaLabel="x" />);
expect(one).toContain(">3<");                      // angka di atas batang
```
`npm test` → FAIL; implementasikan `BarChart` lebih dulu (skala = `max(1, max(value))`) → PASS.
- [ ] **Step 1:** Layout: header teal dengan judul "Admin Video", tab **Ringkasan · Akses · Pengunjung** (bisa digeser di HP, tab aktif ditandai), tombol "Keluar".
- [ ] **Step 2:** Query (semua memakai `started_at >= ${start}` bila start tidak null):
  - `getSummary`: `count(*)`, `count(distinct viewer_name_norm)`, `coalesce(sum(unique_watch_seconds),0)`, `count(*) filter (where completed)`.
  - `getDaily`: `generate_series` dari tanggal WIB `start` (untuk `all`: tanggal WIB akses pertama, atau hari ini) sampai tanggal WIB `now`, left join pada `(started_at at time zone 'Asia/Jakarta')::date`; hari kosong = 0.
  - `getHourly`: `extract(hour from started_at at time zone 'Asia/Jakarta')::int`; isi 0–23 di JS.
- [ ] **Step 3:** Halaman Ringkasan: `RangeTabs`, 4 kartu (grid 2 kolom HP / 4 lebar), lalu tiga kartu grafik: "Akses per hari" (label `d MMM`, `labelEvery` agar ≤ ~10 label), "Akses per jam (WIB)" (label `00`–`23`), "Sebaran lama tonton" (dari `histogram(getWatchValues, pickBucketSize(latestDuration), latestDuration)`).
- [ ] **Step 4: Verifikasi.** Login di dev, cek `/admin` di 375px dan 1280px untuk `7d`/`30d`/`all`: tidak ada scroll horizontal; data `ZZTEST` muncul di jam & tanggal WIB yang benar (bandingkan dengan jam saat Task 5 diuji). Kasus kosong sudah dijaga test Step 0.
- [ ] **Step 5:** `npm run lint && npm run typecheck`. Commit `feat(admin): summary with daily, hourly and watch-time charts`.

### Task 7: Daftar akses + detail akses

**Files:** Create `app/admin/(authed)/akses/page.tsx`, `app/admin/(authed)/akses/[id]/page.tsx`, `app/admin/(authed)/_components/WatchTimeline.tsx`; Delete `app/admin/(authed)/visitors/[id]/page.tsx`; Modify `lib/admin-queries.ts`

**Interfaces:**
- Consumes: `formatDayDateWIB`, `formatTimeWIB`, `formatDateTimeWIB`, `formatDuration`; `parseRange`, `rangeStart`; `RangeTabs`.
- Produces: `type AccessRow = { id: string; viewer_name: string | null; started_at: Date; unique_watch_seconds: number; max_position_sec: number; video_duration_sec: number | null; completed: boolean; device_type: string | null; os: string | null; browser: string | null }` (kolom numeric di-cast ke `float8` di SQL agar jadi number); `getAccessList({ start, q, nama, page }: { start: Date | null; q?: string; nama?: string; page: number }): Promise<{ rows: AccessRow[]; total: number }>`; `getAccess(id: string): Promise<(AccessRow & { country, city, language, timezone, intervals: Interval[] }) | null>`; `escapeLike(s: string): string` (di `lib/admin-queries.ts`, diuji).

- [ ] **Step 1: Test yang gagal** (`lib/admin-queries.test.ts` hanya untuk fungsi murni; pindahkan `escapeLike` ke `lib/like.ts` bila impor `db` mengganggu test):
```ts
expect(escapeLike("50%_a\\b")).toBe("50\\%\\_a\\\\b");
```
- [ ] **Step 2:** `npm test` → FAIL; implementasi; → PASS.
- [ ] **Step 3:** `getAccessList`: join `visitors` untuk perangkat; filter `viewer_name ilike '%' || ${escapeLike(q)} || '%'` dan/atau `viewer_name_norm = ${nama}`; urut `started_at desc`; `limit 50 offset (page-1)*50`; `total` dari `count(*)` dengan filter sama.
- [ ] **Step 4:** Halaman `/admin/akses`: form cari (GET, `q`), `RangeTabs` (membawa `q`/`nama`), info "Menampilkan x–y dari N", ≥ `md` tabel (Nama · Hari & tanggal · Jam · Lama tonton · Progres · Perangkat), < `md` kartu. Progres = bar kecil `max_position/durasi` + lencana "Selesai" bila `completed`. Nama kosong → "(tanpa nama)". Navigasi "Sebelumnya/Berikutnya".
- [ ] **Step 5:** `/admin/akses/[id]`: id tidak cocok regex UUID → `notFound()`; tampilkan nama, waktu WIB lengkap, perangkat/OS/browser/lokasi, lama tonton, `WatchTimeline` (skala = `video_duration_sec` atau `max(end)`, SVG `viewBox` responsif) dan daftar rentang.
- [ ] **Step 6: Verifikasi.** Cari `zztest` dan `%` di HP & desktop; `/admin/akses/bukan-uuid` → 404; detail `ZZTEST Satu` menampilkan timeline. `npm run lint && npm run typecheck`.
- [ ] **Step 7:** Commit `feat(admin): access list and access detail`.

### Task 8: Per pengunjung + login admin bergaya

**Files:** Create `app/admin/(authed)/pengunjung/page.tsx`; Modify `lib/admin-queries.ts`, `app/admin/login/page.tsx`

**Interfaces:** Consumes `escapeLike`, format waktu/durasi. Produces `getVisitorsByName(q?: string)`.

- [ ] **Step 1:** Query: `where viewer_name_norm is not null` (+ `ilike` bila `q`), `group by viewer_name_norm`, kolom `(array_agg(viewer_name order by started_at desc))[1]`, `count(*)`, `sum(unique_watch_seconds)`, `max(started_at)`; urut akses terakhir desc.
- [ ] **Step 2:** Halaman: cari nama; tabel/kartu (Nama · Jumlah akses · Total lama tonton · Akses terakhir WIB); klik → `/admin/akses?nama=<norm>&range=all`.
- [ ] **Step 3:** Login: teks Indonesia ("Masuk Admin", "Kata sandi", "Kata sandi salah.", "Masuk"), latar teal + logo, mobile-first.
- [ ] **Step 4: Verifikasi.** Buat dua akses `ZZTEST Dua` dan `zztest   dua` → satu baris "Pengunjung" dengan 2 akses. Login salah/benar di HP. `npm run lint && npm run typecheck`.
- [ ] **Step 5:** Commit `feat(admin): per-visitor view and styled login`.

### Task 9: Verifikasi akhir & bersih-bersih data uji

- [ ] **Step 1:** `npm test && npm run typecheck && npm run lint && npm run build` → semua sukses.
- [ ] **Step 2:** Hapus data uji: `delete from sessions where viewer_name ilike 'zztest%'` dan `delete from visitors v where not exists (select 1 from sessions s where s.visitor_id = v.id) and v.first_seen_at > '2026-11-30'`. Laporkan jumlah baris terhapus.
- [ ] **Step 3:** Hapus `date-fns` bila tak lagi diimpor (`npm uninstall date-fns`), ulangi Step 1.
- [ ] **Step 4:** Commit. Serahkan ke pemilik: ringkasan, cara deploy (push branch / merge ke `main` → Vercel auto-deploy), dan pengingat bahwa migrasi 0002 sudah ada di produksi.
