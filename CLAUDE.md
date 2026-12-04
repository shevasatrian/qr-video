@AGENTS.md

# qr-video — catatan untuk Claude

Project: halaman video yang dibuka lewat QR di kampus Poltekkes Kemenkes Palembang (pengguna umum).
Pengunjung mengisi nama → menonton; admin melihat analitik. Detail rute, perintah, dan operasional ada
di `README.md`; rancangan di `docs/superpowers/specs/`, rencana di `docs/superpowers/plans/`.
Pemilik berkomunikasi dalam Bahasa Indonesia.

## Aturan keras

- **Hanya ada satu database: produksi (Supabase).** Data uji wajib bernama `ZZTEST …` dan dihapus setelah
  selesai (sesi + visitor yatimnya). Jangan ubah/hapus data lain tanpa izin eksplisit; dry-run dulu
  (transaksi + rollback), sebutkan jumlah baris, baru `--apply`.
- **Push ke `main` = deploy produksi** (Vercel ↔ GitHub). Jangan push tanpa persetujuan pemilik.
- **Rahasia hanya di `.env.local`** (git-ignored). Pemilik pernah beberapa kali mengisi `.env.local.example`
  (ikut ter-commit!) — setelah meminta pemilik mengisi env, selalu cek `git status`; kalau file `.example`
  berubah, pindahkan nilainya ke `.env.local` tanpa menampilkannya, lalu `git checkout -- .env.local.example`.
  Jangan pernah mencetak nilai rahasia.
- Env di Vercel bertipe **Sensitive**: `vercel env pull` hanya memberi `[SENSITIVE]`. Mengubah env produksi
  diblokir untuk Claude — minta pemilik mengubahnya di dashboard Vercel lalu **Redeploy**.

## Konvensi kode

- UI dan teks dalam **Bahasa Indonesia**, `lang="id"`. Waktu selalu **WIB**: agregasi SQL pakai
  `at time zone 'Asia/Jakarta'`, tampilan pakai helper di `lib/time.ts` (jangan `toLocaleString` mentah,
  jangan date-fns).
- **Mobile-first**: tidak boleh ada scroll horizontal halaman di lebar 360 px; tabel admin jadi kartu di bawah `md`.
- Warna brand: kelas Tailwind `bg-brand` / `text-brand-dark` / `bg-brand-light` (didefinisikan di `app/globals.css`).
- Logika murni di `lib/*.ts` dengan test `*.test.ts` di sebelahnya; komponen diuji dengan
  `renderToStaticMarkup` (`app/**/*.test.tsx`). Tulis test yang gagal dulu.
- Query admin di `lib/admin-queries.ts` (fragmen `postgres.js`; cast `numeric` → `::float8`, `count` → `::int`).
  Input pencarian ILIKE wajib lewat `escapeLike`.
- Nama pengunjung selalu lewat `normalizeName`/`isValidName` (`lib/name.ts`), di klien dan server.
- Perubahan skema = file baru `supabase/migrations/000N_*.sql` yang **idempoten**, dijalankan dengan
  `npm run migrate -- <file>`; pastikan kompatibel dengan kode yang sedang live sebelum deploy.
- Jangan ubah algoritma pelacakan (`lib/tracking-client.ts`, `lib/intervals.ts`) tanpa test: seek ditutup di
  posisi terakhir (`closeAtLastKnown`), batch event dikunci per sesi (`for update`).

## Verifikasi sebelum menyatakan selesai

`npm test && npm run typecheck && npm run lint && npm run build` — semua harus bersih (lint 0 masalah).
Untuk perubahan UI, cek di lebar 375 px (Chrome headless via `puppeteer-core` di scratchpad bisa dipakai jika
ekstensi Chrome tidak terhubung; Chrome ada di `C:/Program Files/Google/Chrome/Application/chrome.exe`).
Di mode dev, React StrictMode me-remount komponen; pengiriman visit sudah ditunda/dibatalkan agar tidak dobel.

## Video & laporan

- `public/video.mp4` maksimal < 100 MB (batas GitHub); kompres dengan ffmpeg (perintah di README). Jangan commit
  `public/video-2.mp4` dan `public/video-3.mp4` (salinan video lama).
- Pemilik biasa menaruh file baru di `public/` dengan nama panjang: ganti ke nama pendek (`slide-N.jpg`,
  `logo-leafdash.png`), dan simpan salinan file asli di luar repo sebelum mengompres atau mengedit gambar.
- Unduh laporan: `app/admin/laporan/route.ts` → `lib/report.ts` (logika murni, ada test) → `lib/report-xlsx.ts` (exceljs)
  / `lib/report-pdf.ts` (jspdf + jspdf-autotable). Nama pengunjung dianggap tidak tepercaya: biarkan exceljs menulisnya
  sebagai string (jangan objek `{formula}`).
- Pemilik mengizinkan Claude push ke `main` untuk project ini (2026-12-01), tetap commit hanya file yang relevan.

## Jebakan lingkungan (Windows)

- `node_modules` dan `.env.local` tidak ada di semua mesin: `npm ci` dulu; tanpa `.env.local` (DATABASE_URL) admin tidak
  bisa dijalankan lokal. Build tanpa DB: beri env dummy (`DATABASE_URL=postgres://u:p@localhost:6543/x ADMIN_SESSION_SECRET=x ADMIN_PASSWORD=x npm run build`).
- ffmpeg terpasang via `winget install Gyan.FFmpeg` (belum ada di PATH sesi lama; cari di `%LOCALAPPDATA%\Microsoft\WinGet\Packages`).
- Python dan `vercel` CLI tidak terpasang; Chrome headless tidak merender PDF (layar kosong).

- `TaskStop` pada `npm run dev/start` hanya membunuh pembungkus npm; proses Next tetap mendengarkan port.
  Hentikan proses `node …\next\…` pada port tersebut (cek `Get-NetTCPConnection -LocalPort <port>`).
- Cek UI juga bisa lewat Playwright MCP; screenshot dan folder `.playwright-mcp` jatuh di root repo, pindahkan/hapus.
- Jangan polling situs live dengan `curl` berulang: Vercel membalas 403 (Security Checkpoint). Cek sekali saja.
- Heredoc lewat Bash menyusutkan `\\` menjadi `\` — tulis file berisi backslash ganda dengan tool Write.
- File memakai CRLF di working copy; regex multi-baris dengan `\n` bisa gagal — pakai tool Edit.

## Diagnosis cepat

Admin "This page couldn't load" / API 500 → `vercel logs -p qr-video --since 1h --level error`.
`tenant/user postgres.<ref> not found` = project Supabase ter-pause → pemilik klik **Restore**.
`password authentication failed` = `DATABASE_URL` salah/kedaluwarsa.
