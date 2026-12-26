# Edit Nama oleh Admin — Rencana

**Goal:** Admin bisa memperbaiki nama pengunjung yang salah ketik tanpa menghapus data.

**Architecture:** Komponen klien `EditName` mengirim JSON ke `POST /api/admin/nama`, yang memeriksa cookie admin,
memvalidasi dengan zod, lalu menjalankan `update sessions set viewer_name`. `router.refresh()` memuat ulang data halaman.

**Spec:** `docs/superpowers/specs/2026-12-26-edit-nama-admin-design.md`

## Global Constraints

- Hanya `update` pada `sessions.viewer_name`; tanpa `delete`, tanpa migrasi.
- UI Bahasa Indonesia; tidak ada scroll horizontal di 360 px.
- Pengujian memakai Postgres lokal sementara, bukan database produksi.

## Review Focus

- Request tanpa login → 401, tidak ada perubahan (test route).
- Nama kosong/satu huruf/karakter tak terlihat → ditolak (test skema dan route).
- Nama baru sudah dipakai → 409 dulu, baru digabung setelah konfirmasi (test route + uji DB lokal).
- Hanya huruf besar/kecil berubah → tersimpan tanpa peringatan (uji DB lokal).
- Akses/nama sudah tidak ada → 404 dengan pesan jelas (test route).

## Task 1: Server

**Files:** `lib/schemas.ts`, `lib/admin-queries.ts`, `app/api/admin/nama/route.ts`, test di sebelahnya; `vitest.config.mts`
(tambah pola `app/**/*.test.ts`).

**Interfaces:**
- `RenameBody`: `{ id: uuid, nama }` atau `{ norm, nama, gabung?: boolean }`
- `renameAccess(id: string, nama: string): Promise<number>` — jumlah baris berubah
- `renameVisitor(norm: string, nama: string, gabung: boolean): Promise<{ updated: number; existing: number }>`
- Respons: 200 `{ ok, updated }` · 400 `invalid_body` · 401 `unauthorized` · 404 `not_found` · 409 `{ error: "name_exists", existing }`

- [x] Test skema dan route gagal → implementasi → lulus

## Task 2: UI

**Files:** `app/admin/(authed)/_components/EditName.tsx` + test, `akses/[id]/page.tsx`, `pengunjung/page.tsx`.

**Interfaces:** `<EditName target={{ id } | { norm }} name={string | null} />`

- [x] Test komponen gagal → implementasi → lulus
- [x] Pasang di detail akses dan per pengunjung (kartu HP: tombol di luar `<Link>`)

## Task 3: Verifikasi dan dokumentasi

- [x] `npm test && npm run typecheck && npm run lint && npm run build` bersih
- [x] Uji alur di browser dengan database lokal sementara, lebar 360 dan 1280 px
- [x] Perbarui `README.md` (tabel rute, catatan perubahan)
