# Form Nama & Analitik Penonton — Design

Tanggal: 2026-11-30 · Status: menunggu persetujuan

## Tujuan & alasan

QR ditempel di lingkungan kampus Poltekkes Palembang dan dipindai oleh **umum** (bukan hanya mahasiswa).
Pemilik ingin tahu **siapa** yang menonton (berdasarkan nama yang diketik sendiri), **berapa lama**,
dan **kapan** (hari/tanggal/jam WIB), serta pola ramai per hari dan per jam. Sebagian besar pengguna
membuka dari HP, jadi semua halaman — terutama form awal — harus nyaman di layar mobile.

## Sasaran

1. **Form nama sebelum video.** Setelah scan, pengunjung wajib mengisi nama (tanpa auth/password),
   *setiap kali* QR dibuka. Gaya visual mengikuti `Downloads/contoh UI saja.jpeg`: latar teal, logo
   Kemenkes/Poltekkes Palembang di atas, teks sambutan, input bulat semi-transparan dengan ikon orang,
   tombol di bawahnya.
2. **Lama tonton** per akses + **sebaran** lama tonton (berapa orang menonton <1 mnt, 1–2 mnt, …).
3. **Jumlah akses per hari dan per jam** (WIB).
4. **Daftar pengakses** dengan nama, hari, tanggal, jam (WIB).
5. **Responsif**, mobile-first, untuk halaman publik dan admin.

## Bukan sasaran

- Autentikasi pengunjung, verifikasi nama, NIM, atau mencegah nama palsu.
- Menyembunyikan file video dari akses langsung (`/video.mp4` tetap publik; nama bukan pengaman).
- Mengatasi auto-pause Supabase free tier (ditangani pemilik terpisah).
- Mengganti video (pemilik akan mengganti `public/video.mp4` sendiri nanti).

## Anti-sasaran (gagal walau "jalan")

- Pengunjung tidak bisa menonton karena database sedang bermasalah.
- Jam/tanggal tampil dalam UTC atau hitungan per hari/jam memakai batas hari UTC.
- Tabel admin harus digeser horizontal di HP.
- Sebaran lama tonton menjadi tidak masuk akal setelah video diganti dengan durasi lain.

## Kendala

- Next.js **16.2.4** (lihat `AGENTS.md`): baca panduan di `node_modules/next/dist/docs/` sebelum
  menulis kode; `proxy.ts` menggantikan middleware; `params`/`searchParams` berupa Promise.
- Postgres Supabase via library `postgres` (pooler mode transaksi, `prepare: false`). Deploy di Vercel (iad1).
- Video saat ini 30 detik; akan diganti dengan durasi yang belum diketahui.
- Tidak ada library grafik baru (keputusan pemilik).

## Pendekatan

| | Pendekatan | Trade-off |
|---|---|---|
| **A (dipilih)** | Grafik SVG/CSS buatan sendiri, server component | Ringan di HP, tanpa dependensi; interaksi sederhana |
| B | Recharts | Tooltip/animasi lebih halus; +~100 KB JS, admin jadi client component |
| ✗ | Form `/` dan video `/tonton` di halaman terpisah | Dibuang: link video bisa dibuka tanpa nama, tidak ada untungnya |

Pemilik memilih **A** karena cukup untuk grafik batang dan lebih cepat di HP.

## Desain

### Data — migrasi `supabase/migrations/0002_viewer_name.sql`

Tambah ke `sessions`:
- `viewer_name text` — nama apa adanya (sudah di-trim & spasi dirapikan), nullable untuk baris lama.
- `viewer_name_norm text generated always as (lower(viewer_name)) stored` + index — kunci pengelompokan
  "per pengunjung" (tidak peka huruf besar/kecil; spasi sudah dirapikan saat simpan).
- `unique_watch_seconds numeric(10,2) not null default 0` — panjang gabungan interval (tonton ulang tidak dihitung dua kali).
- `max_position_sec numeric(8,2) not null default 0` — titik terjauh video yang pernah diputar.
- `video_duration_sec numeric(8,2)` — durasi video dilaporkan klien (`video.duration`).

Juga: `alter table ... enable row level security` untuk keempat tabel (tanpa policy). App terhubung
sebagai role `postgres` yang melewati RLS, sedangkan REST API publik Supabase jadi tertutup. *Panggilan
saya:* sekarang tabel berisi nama orang, jadi celah ini tidak boleh dibiarkan.

`total_watch_seconds` lama tetap ada (dihitung seperti sekarang) tapi admin memakai `unique_watch_seconds`.

### Halaman publik `/`

- `app/page.tsx` merender client component `WatchGate` dengan dua state: **form** → **video**.
- **Form** (mobile-first, full-height, latar teal): logo, "Selamat Datang", "Silakan isi nama Anda
  untuk menonton video", input nama (ikon orang, `autoComplete="name"`, `enterKeyHint="go"`, wajib,
  2–80 karakter setelah trim), tombol "Tonton Video". Input tidak pernah diisi otomatis.
- Submit → `POST /api/track/visit` (kini menyertakan `viewer_name`) → state **video**: `VideoPlayer`
  dengan `autoPlay` diusahakan (boleh gagal karena kebijakan browser) dan tracking dimulai.
- **Jika simpan gagal** (jaringan/DB): video tetap ditampilkan, tracking best-effort seperti sekarang.
  *Panggilan saya* — memenuhi anti-sasaran pertama.
- Tracking (`initTracking`) **hanya dimulai setelah nama dikirim**; yang tidak mengisi nama tidak tercatat.
- Banner privasi diterjemahkan ke Bahasa Indonesia dan menyebut nama sebagai data yang disimpan.
- Seluruh UI publik dan admin berbahasa Indonesia; `<html lang="id">`. *Panggilan saya.*

### Perubahan tracking

- Payload `/api/track/event` menambah `duration` (opsional, angka) dari `video.duration` bila valid.
- Server, setelah insert interval: ambil semua interval sesi, **gabungkan** (fungsi murni
  `mergeIntervals` di `lib/intervals.ts`), simpan `unique_watch_seconds`, `max_position_sec`,
  `video_duration_sec` (ambil yang terbesar yang valid).
- **Perbaiki bug pindah tab**: saat `visibilitychange` kembali `visible` dan video masih berputar,
  buka interval lagi; juga di tick 10 detik, buka interval bila video berputar tapi recorder tidak aktif.
  *Panggilan saya* — tanpa ini lama tonton (sasaran 2) kurang hitung.
- Semua penghitungan WIB memakai `at time zone 'Asia/Jakarta'` di SQL; format tampilan memakai
  `Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta' })` di `lib/time.ts`
  (contoh: "Senin, 30 Nov 2026 · 19.42 WIB").

### Admin (tetap di balik login yang sudah ada)

Header dengan navigasi tab: **Ringkasan · Akses · Pengunjung** (bisa digeser di HP) + Keluar.
Filter rentang di Ringkasan & Akses lewat query `?range=7d|30d|all` (default 30d).

1. **`/admin` — Ringkasan**
   - Kartu: Total akses, Pengunjung unik (per `viewer_name_norm`), Total waktu tonton, Ditonton sampai habis.
     Grid 2 kolom di HP, 4 di layar lebar.
   - **Akses per hari**: batang per tanggal WIB, hari tanpa akses tetap tampil 0 (`generate_series`).
     Untuk `all`, mulai dari akses pertama. Jika > 31 hari, label tanggal dijarangkan.
   - **Akses per jam**: 24 batang (00–23 WIB) untuk rentang terpilih.
   - **Sebaran lama tonton**: histogram `unique_watch_seconds`. Ukuran kelompok dipilih otomatis dari
     durasi video (nilai `video_duration_sec` terbaru) di antara 5/10/15/30 dtk, 1/2/5 mnt sehingga
     jumlah kelompok ≈ 6–12; tanpa durasi → 1 mnt. Label "0–10 dtk", "1–2 mnt", dst.
   - Grafik: SVG `viewBox` + `width:100%` agar menyusut di HP; angka di atas batang bila muat;
     `<title>` per batang sebagai tooltip.
2. **`/admin/akses` — Daftar akses**
   - Satu baris per akses (sesi bernama): Nama, Hari & tanggal, Jam (WIB), Lama tonton, Progres
     (`max_position/durasi` sebagai bar kecil + "Selesai" bila `completed`), Perangkat.
   - Pencarian `?q=` (ILIKE pada nama), filter persis `?nama=<norm>` (dari halaman Pengunjung),
     paginasi 50 per halaman.
   - Layar ≥ `md`: tabel. Layar kecil: kartu bertumpuk. Klik → detail.
3. **`/admin/akses/[id]` — Detail akses**: info nama, waktu WIB, perangkat (dari `visitors`), lama
   tonton, timeline SVG interval (memakai durasi video sebagai skala), daftar rentang. Id bukan UUID → 404.
4. **`/admin/pengunjung` — Per pengunjung**: dikelompokkan per `viewer_name_norm`: Nama (ejaan
   terbaru), Jumlah akses, Total lama tonton, Akses terakhir (WIB). Klik → `/admin/akses?nama=…`.
   Pencarian `?q=`. Tabel/kartu seperti di atas. Tanpa filter rentang (selalu semua waktu).

"Akses" = satu baris `sessions`. Semua hitungan memakai semua sesi; sesi lama tanpa nama ikut dihitung
di total, tapi tidak masuk "Pengunjung unik".

Halaman lama `/admin/visitors/[id]` (berbasis perangkat) dihapus; timeline-nya dipindah ke detail akses.
Sesi lama tanpa nama ditampilkan sebagai "(tanpa nama)". Halaman login admin diterjemahkan dan
diberi gaya teal yang sama. *Panggilan saya.*

### Logo

Cari logo resmi Kemenkes / Poltekkes Kemenkes Palembang (PNG transparan atau SVG) dan simpan di
`public/logo-poltekkes.png`. Bila tidak ada versi layak, potong dari gambar contoh. Ditampilkan di
dalam "pil" putih seperti contoh.

### Pengujian

Tambah **Vitest** (devDependency) untuk fungsi murni: `mergeIntervals`, pemilihan ukuran kelompok
sebaran, normalisasi nama, format waktu WIB, validasi nama. Ditulis test-first. Verifikasi akhir:
`npm run typecheck`, `npm run lint`, `npm run build`, lalu cek manual di viewport HP. *Panggilan saya.*

## Diserahkan ke builder

- Detail styling (warna teal persis, ukuran font, jarak), selama mengikuti contoh dan mobile-first.
- Struktur komponen dan query SQL persisnya.
- Apakah `date-fns` dibuang bila tak terpakai lagi.
- Urutan langkah implementasi (ditentukan di rencana).
