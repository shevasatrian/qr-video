# QR Video — Poltekkes Kemenkes Palembang

Pengunjung memindai kode QR, **mengisi nama** (tanpa login), lalu menonton video. Aplikasi mencatat
siapa yang menonton, kapan (WIB), dan bagian video mana yang diputar. Admin melihat ringkasan,
grafik, daftar akses, dan rekap per pengunjung. Semua halaman dirancang untuk layar HP terlebih dahulu.

- Produksi: https://leafdashipertensi.vercel.app (admin: `/admin`)
- Rancangan: [`docs/superpowers/specs/2026-11-30-form-nama-dan-analitik-design.md`](docs/superpowers/specs/2026-11-30-form-nama-dan-analitik-design.md)
- Rencana kerja: [`docs/superpowers/plans/2026-11-30-form-nama-dan-analitik.md`](docs/superpowers/plans/2026-11-30-form-nama-dan-analitik.md)

## Rute

| URL | Isi | Login |
|---|---|---|
| `/` | Form nama → video → slide panduan menu (langsung di bawah video) + banner privasi | – |
| `/admin/login` | Masuk admin (kata sandi `ADMIN_PASSWORD`) | – |
| `/admin` | Ringkasan: total akses, pengunjung unik, total waktu tonton, ditonton sampai habis; grafik akses per hari, per jam (WIB), sebaran lama tonton. Filter `?range=1d\|7d\|30d\|all` atau kalender `?dari=YYYY-MM-DD&sampai=YYYY-MM-DD` (WIB, ujung ikut; tanpa `sampai` = 1 hari; mengalahkan `range`) | ✓ |
| `/admin/akses` | Daftar akses: nama, hari & tanggal, jam (WIB), lama tonton, progres, perangkat. Cari `?q=`, filter `?nama=`, filter `range` / `dari`+`sampai`, 50 per halaman | ✓ |
| `/admin/akses/[id]` | Detail satu akses + timeline bagian video yang ditonton; **Edit nama** untuk akses itu saja | ✓ |
| `/admin/pengunjung` | Akses digabung per nama (huruf besar/kecil diabaikan); **Edit nama** untuk semua akses dengan nama itu | ✓ |
| `GET /admin/laporan?format=xlsx\|pdf` | Unduh laporan resmi (ringkasan, daftar akses, rekap per pengunjung) mengikuti filter `range`, `dari`, `sampai`, `q`, `nama`. Maks. 10.000 akses terbaru. Tombolnya ada di `/admin` dan `/admin/akses` | ✓ |
| `POST /api/track/visit` | Mencatat kunjungan (wajib `viewer_name`, 2–80 karakter) | – |
| `POST /api/track/event` | Mencatat rentang tonton, event, durasi video | – |
| `POST /api/admin/login`, `/logout` | Sesi admin (cookie HMAC, 7 hari) | – |
| `POST /api/admin/nama` | Ubah nama: `{id, nama}` (satu akses) atau `{norm, nama, gabung?}` (semua akses dengan nama itu). Cookie diperiksa di rute ini, bukan di `proxy.ts` | ✓ |

Perlindungan admin ada di `proxy.ts` (Next 16 menggantikan `middleware.ts`).

## Teknologi

Next.js 16.2 (App Router) · React 19 · Tailwind CSS 4 · PostgreSQL Supabase via `postgres` (pooler mode
transaksi, `prepare: false`) · zod 4 · ua-parser-js · Vitest · Vercel.

> Next.js 16 punya perubahan besar — baca `node_modules/next/dist/docs/` sebelum menulis kode (lihat `AGENTS.md`).

## Menjalankan di lokal

```bash
npm ci
# isi .env.local (lihat di bawah)
npm run dev        # http://localhost:3000
```

**`.env.local`** (git-ignored). Isi di file **`.env.local`**, *bukan* `.env.local.example`
(file `.example` ikut ter-commit — jangan pernah menaruh rahasia di sana).

| Variabel | Keterangan |
|---|---|
| `DATABASE_URL` | Supabase → Connect → **Transaction pooler** (port 6543) |
| `ADMIN_PASSWORD` | Kata sandi admin |
| `ADMIN_SESSION_SECRET` | `openssl rand -hex 32`; juga salt hash IP |
| `SITE_URL`, `NEXT_PUBLIC_SITE_URL` | URL publik (untuk `npm run qr`) |

Di Vercel semua variabel disimpan sebagai **Sensitive**, sehingga `vercel env pull` hanya menghasilkan
`[SENSITIVE]`. Nilai asli harus diisi manual.

⚠️ Hanya ada **satu database (produksi)**. Data uji wajib memakai nama berawalan `ZZTEST` dan dihapus setelahnya.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm test` | Unit test (Vitest) |
| `npm run typecheck` / `lint` | TypeScript / ESLint |
| `npm run migrate -- <file.sql>` | Jalankan file migrasi ke `DATABASE_URL` dari `.env.local` |
| `npx tsx --env-file=.env.local scripts/backfill-watch.ts` | Hitung ulang `unique_watch_seconds` & `max_position_sec` dari `watch_intervals` (aman diulang) |
| `SITE_URL=https://... npm run qr` | Buat `public/qr.png` & `public/qr.svg` |

## Database

- `supabase/migrations/0001_init.sql` — tabel `visitors`, `sessions`, `watch_intervals`, `events`.
- `supabase/migrations/0002_viewer_name.sql` — kolom `viewer_name`, `viewer_name_norm` (generated,
  lowercase), `unique_watch_seconds`, `max_position_sec`, `video_duration_sec`; **RLS aktif** di keempat
  tabel (menutup REST API publik Supabase; aplikasi terhubung sebagai pemilik tabel sehingga tidak terpengaruh).
  Idempoten.

## Cara kerja pelacakan

- Pelacakan dimulai **setelah** nama dikirim. Di bawah form ada pemberitahuan data yang dicatat.
- Klien merekam rentang putar (`play` → `pause`/`seeking`/`ended`), dikirim tiap 10 detik dan via
  `sendBeacon` saat tab ditutup/disembunyikan. Batch yang gagal (5xx/jaringan) dikirim ulang; 4xx dibuang.
- **Seek** ditutup di posisi terakhir yang benar-benar diputar (bukan posisi tujuan seek).
- Tab disembunyikan tapi video tetap berputar → tetap dihitung.
- Server menggabungkan rentang (tonton ulang tidak dihitung dua kali) → `unique_watch_seconds`;
  `max_position_sec` = titik terjauh; baris sesi dikunci (`for update`) agar batch bersamaan tidak saling timpa.
- Semua tanggal/jam di admin dihitung dan ditampilkan dalam **WIB** (`Asia/Jakarta`).
- Kelompok sebaran lama tonton menyesuaikan durasi video otomatis; lama tonton yang melebihi durasi
  masuk kelompok "> X".

## Deploy & operasional

- **Push ke `main` = deploy produksi** (Vercel terhubung ke GitHub).
- **Mengganti video:** ganti `public/video.mp4`, commit, push. Durasi terdeteksi otomatis. **Batas GitHub 100 MB per
  file** — kompres dulu, mis. `ffmpeg -i asli.mp4 -c:v libx264 -preset slow -crf 18 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart video.mp4`.
  Browser yang pernah membuka halaman bisa menampilkan video lama dari cache (Ctrl+F5).
- **Mengubah env di Vercel:** Settings → Environment Variables → simpan → **Redeploy** (wajib).
- **Mengganti kata sandi admin:** ubah `ADMIN_PASSWORD` di Vercel lalu Redeploy. Sesi admin yang sudah login tetap
  berlaku sampai 7 hari; untuk mengeluarkan semuanya, ganti juga `ADMIN_SESSION_SECRET` (sekaligus mengubah salt hash IP).
- **Mengganti slide:** ganti `public/slide-1.jpg` … `slide-4.jpg`; jika ukuran piksel atau jumlah slide berubah,
  sesuaikan daftar `SLIDES` di `app/_components/Slides.tsx`.
- **Supabase gratis di-pause** setelah ±7 hari tanpa aktivitas. Gejala: admin "This page couldn't load",
  log Vercel `tenant/user postgres.<ref> not found`. Solusi: Supabase dashboard → **Restore project**.
- Jika password database di-reset, perbarui `DATABASE_URL` di `.env.local` **dan** di Vercel, lalu redeploy.
- Log error produksi: `vercel logs -p qr-video --since 1h --level error`.

## Catatan perubahan

### 2026-12-26

- Admin bisa **mengedit nama** pengunjung yang salah ketik, di Detail akses (satu akses) dan Per pengunjung (semua akses
  dengan nama itu). Nama lama ditimpa dan tidak disimpan; data lain tidak berubah, tanpa migrasi database.
  Daftar akses, rekap, dan laporan XLSX/PDF ikut berubah.
- Di Per pengunjung, nama baru yang sudah dipakai akses lain memunculkan konfirmasi "Gabungkan", karena penggabungan
  tidak bisa dipisahkan lagi.
- Tombol "Edit nama" (teal muda, warna brand) ada di kolom **Aksi** (tabel Pengunjung), di kartu HP, dan di Detail akses; form terbuka
  sebagai dialog.
- Unit test: 141 lulus; typecheck, lint, build bersih. Alur diuji di Chrome (360, 768, dan 1280 px) dengan database sementara.
- **Belum dicek:** situs live setelah deploy.

### 2026-12-07

- Admin: filter tanggal lewat kalender (`dari`/`sampai`, input `type=date`) di Ringkasan, Daftar akses, dan unduhan laporan.
  Logika di `lib/range.ts` (`parseCustom`, `periodWindow`; batas akhir eksklusif); query menerima `end` opsional.
  Komponen `DateFilter.tsx`; tab rentang tidak menyala saat filter tanggal aktif. Commit `23c6eac`, sudah di-push (deploy Vercel).
- Unit test: 119 lulus; typecheck, lint, build bersih.
- **Belum dicek:** tampilan di lebar 360 px dan filter dengan data sungguhan (tanpa `.env.local`/DB lokal); situs live setelah deploy.

### 2026-12-07

- Slide panduan menu kini tampil langsung di bawah video begitu nama diisi, tanpa menunggu video selesai
  (`app/_components/WatchGate.tsx`; scroll otomatis ke slide di `Slides.tsx` dihapus; prop `onEnded` di `VideoPlayer`
  tetap ada tapi tidak dipakai). Commit `6d97a61`, sudah di-push ke `main`.
- Test, typecheck, lint, build bersih. Tampilan di browser (375 px) dan situs live belum dicek.

### 2026-12-04

- `public/video.mp4` diganti revisi baru (244 dtk, 1080p; 135,6 MB dikompres menjadi 27,8 MB, SSIM 0,9989).
  Video sebelumnya dikeluarkan dari repo (salinan lokal `public/video-3.mp4`, tidak di-commit; masih ada di riwayat git).
  File asli revisi disimpan di folder `qr-video-asli` di luar repo.
- Setelah video selesai muncul 4 slide panduan menu (`public/slide-1.jpg` … `slide-4.jpg`, `app/_components/Slides.tsx`);
  ketuk gambar untuk membuka ukuran penuh.
- Logo Kemenkes Poltekkes diganti `public/logo-leafdash.png` (form, halaman video, login admin). Tepi kosong dan bayangan
  abu-abu dibuang; ukurannya 298×106, ekspor ulang beresolusi lebih besar jika terlihat buram.
- Placeholder form nama menjadi "Nama".
- Admin: filter rentang "1 hari" (hari ini, WIB) di Ringkasan, Daftar akses, dan unduhan laporan.
- Login admin: tombol mata untuk melihat kata sandi (`app/admin/login/PasswordInput.tsx`).
- QR dan README memakai domain `leafdashipertensi.vercel.app` (commit `b7a78b1`).
- Unit test: 113 lulus; typecheck, lint, build bersih. Form, slide, dan login dicek di lebar 360 px (database dummy).
- **Belum selesai / belum dicek:** penggantian `ADMIN_PASSWORD` di Vercel (oleh pemilik, lalu Redeploy); tampilan live
  setelah deploy (pengecekan otomatis tertahan Vercel Security Checkpoint); filter "1 hari" dengan data sungguhan.
- Belum diubah: kop laporan XLSX/PDF masih "Poltekkes Kemenkes Palembang"; `public/logo-poltekkes.png` tidak terpakai lagi.

### 2026-12-01

- **Unduh laporan** XLSX (3 sheet: Ringkasan, Daftar Akses, Per Pengunjung) dan PDF (A4 landscape) dari halaman admin.
  Library: `exceljs`, `jspdf` + `jspdf-autotable`. Logika data di `lib/report.ts`; file dibuat di `lib/report-xlsx.ts` & `lib/report-pdf.ts`.
- `public/video.mp4` diganti video baru (durasi 244 dtk, 1080p). Aslinya 135,8 MB (melebihi batas 100 MB file GitHub),
  dikompres dengan ffmpeg menjadi **26,6 MB** (H.264 High, CRF 18, `+faststart`, AAC 128k; SSIM 0,9989 / PSNR 53 dB
  terhadap aslinya, resolusi dan durasi tetap). Commit `f940940`. File asli disimpan pemilik di luar repo.
- Laporan diunduh lewat `GET /admin/laporan` (commit `5327fd9`); PDF belum diperiksa secara visual di browser.
- Catatan: `public/video-2.mp4` hanya salinan video lama (tidak dipakai, tidak di-commit).

### 2026-11-30

**Insiden: admin tidak bisa dibuka.** Login benar, tapi `/admin` menampilkan "This page couldn't load".
Penyebab: project Supabase ter-pause (deploy terakhir 2026-05-06). Akibat sampingan: sejak itu tidak ada
kunjungan yang tercatat. Diperbaiki dengan Restore di Supabase. Kemudian password database di-reset;
`DATABASE_URL` di Vercel diperbarui dan di-redeploy oleh pemilik.

**Fitur baru**
- Form nama wajib sebelum video (gaya teal + logo Kemenkes Poltekkes Palembang dari situs resmi kampus),
  pemberitahuan privasi di form, banner privasi berbahasa Indonesia, autoplay setelah submit.
- Admin baru: Ringkasan (kartu + 3 grafik), Daftar akses + detail, Per pengunjung, login bergaya baru,
  navigasi tab. Halaman lama `/admin/visitors/[id]` dihapus.
- Seluruh UI berbahasa Indonesia, waktu dalam WIB, responsif (diuji 360/375/1280 px tanpa scroll horizontal).
- Migrasi `0002` + RLS diterapkan ke produksi; 8 sesi lama di-backfill metrik tontonnya.
- Unit test (Vitest): 95 test.

**Perbaikan dari tinjauan kode akhir**
- Seek maju tidak lagi dihitung sebagai ditonton (contoh: putar 2 dtk, lompat ke 25 → 7 dtk, bukan 30).
- Batch tracking bersamaan tidak lagi saling menimpa (uji race: sebelum 1/15 salah, sesudah 0/30).
- Pemberitahuan privasi tampil sebelum nama diisi.
- Kiriman gagal dikirim ulang; fallback beacon tidak lagi membuang data.
- Bug lama: waktu tonton hilang setelah pindah tab.
- Nama: panjang dihitung per karakter; karakter tak terlihat/kontrol dibuang (NUL tidak lagi error 500).
- Sebaran lama tonton punya kelompok "> X"; teks paginasi di luar halaman terakhir; daftar pengunjung
  memberi tahu jika dibatasi 500; event `play` tidak lagi dobel; mode dev tidak lagi membuat sesi kosong ganda.

**Keputusan teknis**
- Grafik memakai batang CSS (bukan SVG) agar teks tetap terbaca di HP; grafik per hari dibuka dari tanggal terbaru.
- `@types/node` dinaikkan ke ^22 (syarat Vitest).
- `date-fns` dihapus (tidak terpakai).

**Data produksi**
- Semua data uji `ZZTEST` dihapus.
- 2 sesi bot tanpa nama (Chrome Headless, Linux, San Jose, 30 Nov 20.49 WIB — saat redeploy) dihapus.
- Kondisi akhir: 22 sesi, 13 visitor (sama dengan sebelum pekerjaan dimulai).
