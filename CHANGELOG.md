# Catatan perubahan

## 2.1.0 — Desember 2026

Backend **dan** frontend berubah. Wajib diganti bersamaan (backend dulu, lalu frontend). Data lama tidak dihapus; `perbaruiSkema()` menambahkan kolom & sheet baru.

### Identitas brand
- Logo resmi dipasang di halaman masuk, sidebar, layar pembuka, ikon aplikasi (PWA/favicon), dan kop semua PDF (invoice, kwitansi, nota belanja, laporan).
- Palet brand: emas `#B87D3B` (hover `#9A6429`), navy `#0F1E2E`, latar krem `#FBF6EB`, kartu `#FFFDF8`, teks `#0F1E2E`, teks redup `#6B5B45`, garis `#E6D5B8`, sukses `#2D5A37`, bahaya `#B91C1C`, peringatan `#C97A16`. Teks di atas tombol emas memakai navy agar kontras.
- Tagline **MENCARI REZEKI DENGAN HIDUP SEHAT** dan sub-tagline *Berlayar Menjelajah Rasa Hangatnya Rempah Nusantara* (bisa diubah di Pengaturan → Identitas).
- **Tanpa kedip warna (FOUC)**: tema tersimpan dipasang oleh skrip kecil di `<head>` sebelum CSS & JS aplikasi jalan. Menyimpan tema langsung memperbarui perangkat ini dan memaksa perangkat lain memuat ulang pengaturan.

### Menu & aset resmi
- Master menu punya kolom **Lini**: Seduh Hangat / Varian Ice.
- 14 menu resmi Seduh Hangat + **Rempah Request / Custom**. Menu lama (Rempah Asam Urat, Lemon Grass, Datang Bulan, Reluxest / Wellnest) dihapus dari daftar; riwayat penjualannya tetap terbaca di laporan.
- 62 aset inventaris riil, total **Rp 15.199.929**.
- Tombol **Pengaturan → Data & sistem → Sinkron data resmi** (pratinjau dulu, lalu pasang dengan PIN). Aman diulang, tidak dobel. Aset yang berasal dari nota belanja tidak disentuh.

### Dua buku kas: Seduh Hangat & Varian Ice
- Satu form input, dua buku kas, satu laporan. Penjualan dicatat per tab lini (cup Seduh, botol Ice). Biaya operasional, belanja bahan, dan pesanan acara memilih lini/kas.
- Tips masuk Seduh Hangat. Pesanan acara memilih lini per pesanan.
- Belanja: jenis **Bahan Seduh**, **Bahan Ice**, **Alat**. Alat memilih sumber dana: Kas Seduh, Kas Ice, atau **Dana Aset** (otomatis diajukan sebagai Pengeluaran Dana Aset).
- Rekap kas, laba-rugi, dashboard, closing, dan laporan PDF/Excel tersusun vertikal: **Seduh Hangat di atas, Varian Ice di bawahnya, gabungan paling bawah**.

### Tutup buku bulanan (baru)
- Setelah bulan selesai dan semua tanggal aktif sudah di-closing, Superadmin menutup buku per bulan (wajib PIN).
- Per lini: laba bersih = pemasukan − belanja bahan − biaya operasional − biaya tetap yang belum dicatat harian.
- **Biaya tetap bulanan** (bawaan: Sewa Tempat Rp 500.000, Sewa Gerobak Rp 150.000 — Seduh Hangat) dengan centang *"Sudah dicatat di Biaya Operasional harian bulan ini?"* agar tidak terpotong dua kali.
- **MOU per lini**: Dana Aset = % × laba bersih; sisanya dibagi Owner 1 (Mas Nizar, bawaan 60%) dan Owner 2 (Mas Pramudita Hegar, bawaan 40%).
- **Petty cash** = sisa kas setelah biaya tetap, Dana Aset, dan gaji owner. Dihitung otomatis (tidak bisa diubah) dan menjadi **saldo awal bulan berikutnya**.
- Saldo awal bulan manual hanya untuk bulan yang bulan sebelumnya tidak dibukukan di aplikasi (mis. awal pemakaian).
- Pembatalan tutup buku: Superadmin + PIN + alasan, hanya bila bulan berikutnya belum ditutup.

### Dana Aset (baru)
- Saldo Dana Aset = pemasukan yang disetujui − pengeluaran & talangan yang disetujui.
- Pemasukan otomatis dari tutup buku langsung sah. Pemasukan manual, Pengeluaran, dan **Talangan kas** wajib disetujui **2 owner berbeda**, masing-masing dengan PIN.
- Talangan kas menambah Kas Seduh / Kas Ice pada tanggal disetujui penuh (bukan omset, bukan laba).
- Pengeluaran tidak boleh melebihi saldo. Approver ditandai di Pengguna & PIN (maks. 2, bukan Staff).
- Notifikasi lonceng untuk pengajuan yang menunggu persetujuan Anda.

### Kunci ketat
- Tanggal yang sudah di-closing dan bulan yang sudah tutup buku **tidak bisa diubah** (penjualan, biaya, belanja, pembayaran acara, pembatalan). Server menolak dengan kode `TERKUNCI`.
- Membuka kunci tanggal: hanya Superadmin, wajib PIN + alasan, tercatat di Riwayat aktivitas. Fitur "Koreksi" v2.0 diganti alur ini.

### Dokumen PDF baru
- Satu huruf (Helvetica), kop rapi: logo kiri, label dokumen kanan dengan garis emas, pil status **LUNAS** (hijau) / **DP** (emas) / **BELUM LUNAS** (merah).
- **Invoice A4**: kotak info, kepala tabel navy, zebra krem, ringkasan dua kolom, rekening, ketentuan, tanda tangan.
- **Kwitansi**: kertas krem, bilah vertikal navy + emas, kotak terbilang, grid detail, kotak nominal navy.
- **Nota belanja A5** dan **laporan** bergaya sama; laporan dua lini tersusun vertikal.

### Teknis
- Sheet baru: `Tutup_Buku_Bulanan`, `Saldo_Awal_Bulan`, `Mutasi_Dana_Aset`. Kolom baru per lini di penjualan, detail, biaya, belanja, acara, rekap, menu, dan pengguna (`Approver_Dana_Aset`). Skema hanya ditambah.
- Cache server berversi menambah cakupan `dana`; setiap tulis membersihkan cache terkait.
- Uji otomatis: 3 rangkaian uji backend + uji ujung-ke-ujung di Chrome (desktop & HP 360 px) — semua lulus.

## 2.0.0 — Desember 2026

Aplikasi diubah dari "kasir POS real-time" menjadi **aplikasi pencatatan**: belanja bahan, biaya operasional, dan hasil penjualan harian (dicatat dari buku, biasanya keesokan harinya) sampai ketemu **laba-rugi bulanan**. Backend dan frontend sama-sama berubah.

### Masuk & peran
- Dua cara masuk yang diatur Superadmin: **username + PIN** dan/atau **akun Google (OAuth 2.0)**. Boleh aktif keduanya, minimal satu.
- Masuk dengan Google hanya untuk email yang didaftarkan di Pengguna & PIN. Token Google diperiksa di server; Client ID disimpan di Script Properties.
- Superadmin mengatur PIN semua pengguna, termasuk PIN-nya sendiri.
- Peran baru: **Superadmin**, **Admin**, **Staff**. Sebutan "kasir" dan "owner" dihapus. Owner lama → Superadmin, Kasir lama → Staff. Username dibuat otomatis dari nama.
- Hak Admin diatur Superadmin: halaman yang boleh dibuka + aturan (lihat data keuangan rahasia, koreksi tanggal terkunci, bebas batas pencatatan, ubah data orang lain, dll.).
- Staff murni input: Catat penjualan, Biaya operasional, Preview & closing. Tidak melihat saldo kas, rekap, grafik, atau data keuangan lain (dijaga di server).
- Fungsi darurat `daruratAktifkanLoginPin()` bila Superadmin terkunci karena login Google bermasalah.

### Pencatatan harian
- **Catat penjualan** = satu rekap per tanggal: jumlah cup per menu × jenis pesanan, tips, rincian pembayaran (metode pertama = sisa otomatis), catatan.
- Dua tampilan: **Kartu** (ketuk +/−) dan **Spreadsheet** opsional (ketik angka, Enter turun, Tab/panah pindah kolom). Draf tersimpan otomatis di perangkat.
- Tanggal bebas dipilih (Hari ini / Kemarin / tanggal lain). **Batas pencatatan** diatur Superadmin: saklar + jumlah hari ke belakang.
- Alur: catat penjualan & biaya → **Preview & closing** → **Closing & Kunci Penjualan**. Closing tetap berurutan tanggal.
- Transaksi POS versi lama pada satu tanggal otomatis digabung menjadi satu rekap saat disimpan ulang.
- **Kalender jualan**: tandai hari libur (wajib keterangan), ringkasan hari jualan / libur / belum dicatat per bulan, unduh PDF.
- Superadmin mengatur kategori biaya operasional dan tombol cepat, serta menampilkan/menyembunyikan isian & pilihan Metode Bayar dan Jenis Pesanan.

### Belanja, aset, pesanan acara
- **Belanja bahan & alat** tanpa tanda tangan: isi nota → preview (ubah/tambah/kurangi) → simpan → PDF nota (A5). Daftar belanja per hari.
- Belanja **alat** otomatis masuk **Aset inventaris** dan tidak mengurangi laba. Pilihan "belanja alat mengurangi saldo kas" (bawaan: ya).
- **Pesanan acara** (wedding/event): paket harga (Package 1 Rp1.500.000, Package 2 Rp2.500.000 dari price list), item lain, biaya tambahan, DP %, request varian opsional.
- **Invoice** (A4) dan **kwitansi** (A4 mendatar) bergaya navy–emas–krem seperti contoh, nomor otomatis `INV/MRP/001/2026` dan `KWT/MRP/001/2026` (urut per tahun), terbilang otomatis. Satu kwitansi per pembayaran (DP / cicilan / pelunasan).
- Pemasukan acara masuk buku kas pada **tanggal uang diterima**.

### Keuangan
- Rekap kas harian + **laba-rugi bulanan per tahun** (unduh PDF/Excel).
- Laba = (penjualan + tips + pembayaran acara) − biaya operasional − belanja bahan. Belanja alat = aset.
- Rantai saldo kini ikut menghitung tanggal tanpa closing (mis. hari yang hanya ada belanja).
- Analitik: **jam ramai dihapus**; ditambah hari jualan vs libur.

### Dihapus
- Stok bahan & stok opname, dokumen resmi ber-QR (Doc Engine), halaman verifikasi, PIN tanda tangan.
- Data lama di sheet `Master_Stok`, `Log_Stok_Opname`, dan sheet dokumen tidak dihapus; tidak dipakai lagi.

### Teknis
- Kolom spreadsheet `Kasir` diganti nama menjadi `Dicatat_Oleh` (isi tidak berubah) oleh `perbaruiSkema()`.
- Sheet baru: `Hari_Libur`, `Paket_Acara`, `Pesanan_Acara`, `Pembayaran_Acara`. Kolom baru di penjualan, belanja, aset, rekap, pengguna.
- PDF dibuat di browser (jsPDF lokal, dimuat saat perangkat menganggur): invoice ±20 ms.
- Penyegaran data di latar tidak lagi mengganggu isian yang sedang diketik.

## 1.2.0 — 24 November 2026

**Hanya frontend.** Backend tetap 1.1.0 (tidak perlu mengganti berkas `.gs`, menjalankan `perbaruiSkema`, atau deploy ulang). Logika bisnis, rumus kas, struktur data, variabel state, dan sinkronisasi ke Apps Script tidak diubah.

**Tampilan (Clean SaaS dashboard)**
- Token baru: latar `#F8FAFC`, kartu `#FFFFFF` bergaris `#E2E8F0`, sudut 16 px, bayangan `0 1px 3px rgba(0,0,0,.04)`, aksen `#059669` / `#047857`, teks `#0F172A` / `#64748B`, huruf Plus Jakarta Sans.
- Sidebar: logo baru (jangkar + daun rempah), menu aktif berupa kapsul hijau muda dengan garis penanda, penghitung merah untuk stok menipis & dokumen menunggu.
- Header: pencarian global dengan pintasan **Ctrl K** / ⌘ K, lonceng dengan titik merah, chip profil dengan avatar inisial.
- HP: navigasi bawah berupa kapsul mengambang; sidebar menjadi laci; dialog membuka dari bawah.
- Kartu metrik: angka besar menghitung naik, status persen, dan sparkline hijau dengan area gradien (dasbor, beranda kasir, rekap kas, analitik). Deret diambil dari data yang sudah dimuat, tanpa panggilan server tambahan.
- Tab & filter berupa kapsul dengan penanda yang bergeser, tanpa kedip.
- Palet grafik baru yang lolos uji buta warna; grafik laba-rugi memakai hijau (laba) dan merah (rugi).
- Ikon aplikasi (PWA) dan warna bilah browser diperbarui.

**Animasi (CSS `transform` + `opacity`, tanpa pustaka luar)**
- `pageEnter`: halaman masuk dengan pudar + geser 8 px, 0,25 detik, kurva `cubic-bezier(.16,1,.3,1)`. Memakai `backwards` agar elemen tetap (bar keranjang POS) tidak ikut tergeser setelah animasi.
- Kartu terangkat 2 px saat diarahkan kursor (0,2 detik).
- Dialog: latar `rgba(15,23,42,.4)` + blur 4 px, kotak membesar dari 96%.
- Utilitas baru `animateValue(el, awal, akhir, durasi = 800)` di `js/gerak.js` (requestAnimationFrame, ease-out cubic, format `id-ID`, awalan "Rp" dipertahankan).

**Kompatibilitas**
- Bekerja dengan backend 1.1.x. Pita "versi server berbeda" hanya muncul bila backend lebih lama dari 1.1.
- Tema bawaan lama (v1.0 dan v1.1) otomatis tampil dengan warna baru tanpa mengubah spreadsheet. Tema yang sudah diatur sendiri tetap dipakai. Preset baru **Hijau rempah (bawaan)** di Pengaturan → Warna & font; slider sudut kini 6–20 px.
- Nama menu: Penjualan (POS) → Kasir (POS), Pengeluaran lapak → Biaya lapak, Stok & opname → Stok bahan, Aset & inventaris → Aset inventaris. Alamat halaman tetap.

**Perbaikan**
- Garis pembanding "periode sebelumnya" di Analitik kini benar-benar putus-putus (sebelumnya tertimpa animasi gambar garis).

## 1.1.0 — 23 November 2026

**Tampilan**
- Gaya baru "kedai hangat & rapi": datar, tanpa gradasi dan efek kaca, satu keluarga huruf (Plus Jakarta Sans), label kalimat biasa.
- Angka Total masuk di beranda/POS tidak lagi terpotong.
- Sistem gerak baru (`js/gerak.js`): kartu masuk bertahap, baris tabel menyusul, angka KPI menghitung naik, garis tergambar, kolom tumbuh, donat menyapu melingkar.
- Morph: saat rentang/data berubah, garis, kolom, donat, batang, dan angka bergerak mulus dari nilai lama ke nilai baru (tidak digambar ulang dari nol).
- Anti-kedip: animasi terikat ke linimasa, bukan elemen. Bila data segar datang di tengah animasi, animasi dilanjutkan dari titik yang sama.
- Sentuhan kecil: kartu terangkat saat diarahkan kursor, tombol mengecil saat ditekan, jumlah di POS berdenyut, baris pesanan baru meluncur masuk.
- Menghormati setelan "kurangi gerakan" di perangkat. Loader hanya muncul bila proses lebih dari 0,65 detik.
- Gambar `assets/img/ilustrasi-cangkir.svg` (404) dihapus; ikon digambar langsung oleh aplikasi.

**POS**
- Pilihan tampilan kartu (grid) atau daftar (list), tersimpan per perangkat.
- Ringkasan pesanan menampilkan nama, jumlah, dan harga setiap menu.
- POS terkunci setelah Daily closing: tombol + mati, bar keranjang disembunyikan, catatan "Kasir hari ini sudah ditutup".

**Pembatalan & koreksi**
- Kotak centang + aksi massal di transaksi, biaya, nota belanja, opname, menu, bahan, aset, pengguna, dan draf dokumen.
- Pembatalan (void) dengan alasan; data tidak dihapus dan tidak dihitung di laporan.
- Owner mengoreksi hari yang sudah closing langsung (alasan wajib), saldo berantai dihitung ulang, dokumen terbit ditandai "dikoreksi".

**Keamanan**
- Pengaturan aturan PIN: panjang 4–8, batas salah & lama kunci, lama sesi, kunci layar otomatis, tolak PIN lemah, wajib ganti berkala, aksi yang meminta PIN ulang, PIN tanda tangan terpisah.
- Slot tanda tangan dokumen terikat ke akun yang login; tidak ada pilihan nama.
- Angka dokumen dihitung server dan dicek ulang saat tanda tangan dan saat verifikasi publik.

**Kecepatan & sinkron**
- PDF dokumen dibuat di latar setelah tanda tangan terakhir.
- Status antrean Pending / Berhasil / Gagal, Tes koneksi server, pita peringatan bila versi server berbeda.
- Service worker mengambil HTML/CSS/JS dari jaringan dulu sehingga update langsung terpakai.

**Validasi**
- Angka minus ditolak di belanja, aset, biaya, dan opname; nama bahan baru wajib diisi.

**Pratinjau**
- Semua unduhan laporan dan PDF dokumen dipratinjau di dalam aplikasi; foto dipratinjau sebelum diunggah; impor data punya pratinjau.

## 1.0.0
- Rilis pertama.
