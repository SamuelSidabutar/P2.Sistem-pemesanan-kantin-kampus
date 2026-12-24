# feat: KantinKu React/Vite/TypeScript Frontend

## Ringkasan
Menambahkan frontend terpisah `kantinku-frontend` untuk berinteraksi dengan API Laravel (`kantinku-backend`) tanpa mengubah kode backend.

## Kontrak & Fitur Utama
- **Role Guards (`src/auth/guards.ts`)**:
  - `POST /api/pesanans` -> `pembeli`, `admin`
  - `PATCH /api/pesanans/{pesanan}/status` -> `penjual`, `kasir`, `admin`
- **API Client (`src/api/pesanans.ts`)**: Mendukung `VITE_API_BASE_URL` dan mode auth `bearer` / `cookie`.
- **Domain Models (`src/types/models.ts`)**: Sinkron dengan skema `users`, `mejas`, `kios`, `menus`, `pesanans`, `detail_pesanans`, `pembayarans`, `ulasans`.
- **UI**: Katalog kios, keranjang/checkout, panel kontrol status pesanan, dan viewer respons API.

## Checklist Verifikasi
- [ ] `node_modules/`, `.env`, dan `dist/` tidak ikut ter-commit
- [ ] `npx tsc --noEmit` lulus
- [ ] `npm run build` lulus
- [ ] Uji integrasi lokal ke API Laravel (`POST /api/pesanans` & `PATCH /api/pesanans/{pesanan}/status`)
