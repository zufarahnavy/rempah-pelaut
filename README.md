# Minuman Rempah Pelaut

Aplikasi pencatatan usaha minuman rempah: catat penjualan harian (kartu atau spreadsheet), biaya operasional, preview & closing, kalender jualan & libur, belanja bahan & alat (nota PDF), pesanan acara dengan invoice & kwitansi PDF, aset, rekap kas, laba-rugi bulanan, analitik, dan laporan Excel/PDF.

- **Frontend**: HTML/CSS/JS murni (PWA), dihosting di Vercel. Repository ini.
- **Backend**: Google Apps Script sebagai REST API (Google Sheets + Drive). Kodenya **tidak** disimpan di sini.

Versi: **2.0.0** (wajib bersama backend 2.0.0)

## Peran
Superadmin (akses penuh), Admin (halaman & aturan diatur Superadmin), Staff (hanya catat penjualan, biaya, preview & closing).

## Satu-satunya konfigurasi
`js/config.js` → `GAS_URL` = URL Web App Apps Script (berakhiran `/exec`). Bukan rahasia.

## Panduan
Lihat [PANDUAN-INSTALASI.md](PANDUAN-INSTALASI.md) (update dari v1.x, login Google, instalasi baru) dan [CHANGELOG.md](CHANGELOG.md).

## Update
```bash
git add -A
git commit -m "Deskripsi perubahan"
git push
```
