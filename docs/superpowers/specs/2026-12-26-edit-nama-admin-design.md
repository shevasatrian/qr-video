# Edit Nama oleh Admin — Design

Disetujui pemilik: 2026-12-26.

## Tujuan

Pengunjung kadang salah ketik nama. Admin perlu memperbaikinya tanpa menghapus data yang ada.

## Perilaku

- **Detail akses** (`/admin/akses/[id]`): "Edit nama" mengubah nama satu akses itu saja (termasuk akses tanpa nama).
- **Per pengunjung** (`/admin/pengunjung`): "Edit nama" mengubah semua akses dengan nama tersebut
  (pencocokan `viewer_name_norm`, huruf besar/kecil diabaikan).
- Nama baru **menimpa** nama lama; nama lama tidak disimpan (keputusan pemilik).
- Daftar akses, pencarian, rekap, dan laporan XLSX/PDF ikut berubah karena semuanya membaca `sessions.viewer_name`.
- Di Per pengunjung, jika nama baru sudah dipakai akses lain, admin diberi peringatan bahwa keduanya akan
  digabung dan harus mengonfirmasi, karena penggabungan tidak bisa dipisahkan lagi. Perubahan huruf
  besar/kecil saja tidak memicu peringatan.

## Batasan

- Hanya kolom `sessions.viewer_name` yang di-update. Tidak ada `delete`, tidak ada migrasi.
- Nama divalidasi `normalizeName`/`isValidName` di klien dan server.
- Endpoint `POST /api/admin/nama` memeriksa cookie admin sendiri, karena `proxy.ts` hanya menjaga `/admin/:path*`.

## Pendekatan yang dipertimbangkan

1. **Timpa langsung — dipilih pemilik.** Paling sederhana, tanpa perubahan skema; nama asli hilang.
2. Simpan nama asli di kolom baru: bisa dikembalikan, tetapi butuh migrasi produksi. Ditolak pemilik.
3. Tabel riwayat edit: berlebihan untuk memperbaiki typo.

## Di luar cakupan

- Jika pengunjung salah ketik lagi pada kunjungan berikutnya, akses baru itu perlu diedit lagi.
- Mengubah nama di halaman penonton yang sedang terbuka.
