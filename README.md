# Minuman Rempah Pelaut

Aplikasi pencatatan usaha minuman rempah dengan **dua buku kas** (Seduh Hangat & Varian Ice): catat penjualan harian (kartu atau spreadsheet), biaya operasional, preview & closing, kalender jualan & libur, belanja bahan & alat (nota PDF), pesanan acara dengan invoice & kwitansi PDF, aset, rekap kas, laba-rugi, **tutup buku bulanan** (MOU bagi hasil, petty cash), **Dana Aset** dengan persetujuan 2 owner, analitik, dan laporan Excel/PDF.

*MENCARI REZEKI DENGAN HIDUP SEHAT — Berlayar Menjelajah Rasa Hangatnya Rempah Nusantara*

- **Frontend**: HTML/CSS/JS murni (PWA), dihosting di Vercel. Repository ini.
- **Backend**: Google Apps Script sebagai REST API (Google Sheets + Drive). Kodenya **tidak** disimpan di sini.

Versi: **2.1.0** (wajib bersama backend 2.1.0)

## Peran
Superadmin (akses penuh), Admin (halaman & aturan diatur Superadmin), Staff (hanya catat penjualan, biaya, preview & closing).

## Satu-satunya konfigurasi
`js/config.js` → `GAS_URL` = URL Web App Apps Script (berakhiran `/exec`). Bukan rahasia.

## Panduan
Lihat [PANDUAN-INSTALASI.md](PANDUAN-INSTALASI.md) (update ke v2.1, langkah wajib setelah update, login Google, instalasi baru) dan [CHANGELOG.md](CHANGELOG.md).

## Update
```bash
git add -A
git commit -m "Deskripsi perubahan"
git push
```
