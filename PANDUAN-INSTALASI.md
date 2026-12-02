# Panduan Instalasi & Update — Minuman Rempah Pelaut v2.0

Panduan ini untuk pemilik usaha, tanpa perlu paham pemrograman. Kerjakan berurutan.

## Daftar isi
1. Update dari v1.x ke v2.0 (aplikasi yang sekarang berjalan)
2. Setelah update: pengaturan awal sebagai Superadmin
3. Login dengan akun Google (opsional)
4. Cara pakai singkat per peran
5. Instalasi baru dari nol
6. Fungsi yang bisa dijalankan dari editor Apps Script
7. Kendala umum & solusinya
8. Hal yang perlu diketahui

---

## 1. Update dari v1.x ke v2.0

> Waktu yang dibutuhkan: ±15 menit. Lakukan saat lapak tidak sedang ramai. Data lama **tidak dihapus**.

### 1a. Cadangkan spreadsheet (disarankan)
1. Buka spreadsheet database (**Database — Minuman Rempah Pelaut**) di Google Drive.
2. **File → Buat salinan**. Simpan dengan nama "Cadangan sebelum v2.0".

### 1b. Ganti kode backend (Apps Script)
1. Buka **https://script.google.com**, lalu buka proyek **Minuman Rempah Pelaut API**.
2. Buka berkas **`Kode.gs`**, tekan **Ctrl+A**, hapus, lalu tempel seluruh isi **`Kode.gs`** dari paket ini.
3. Lakukan hal yang sama untuk **`Setup.gs`**.
4. **Hapus berkas `DocEngine.gs`**: klik ⋮ di samping nama berkas → **Delete** → konfirmasi. Fitur dokumen ber-QR lama sudah diganti PDF langsung dari aplikasi.
5. `appsscript.json` tidak berubah. Biarkan.
6. Tekan **Ctrl+S**. Pastikan tidak ada tanda titik merah di nama berkas.

### 1c. Jalankan `perbaruiSkema`
1. Di toolbar atas pilih fungsi **`perbaruiSkema`**, lalu klik **▶ Run**.
2. Bila muncul jendela izin baru, klik **Review permissions** → pilih akun → **Advanced** → **Go to … (unsafe)** → **Allow**. Izin baru diperlukan untuk memeriksa login Google.
3. Tunggu sampai log selesai. Yang terjadi:
   - Sheet baru dibuat: `Hari_Libur`, `Paket_Acara`, `Pesanan_Acara`, `Pembayaran_Acara`.
   - Kolom `Kasir` di sheet penjualan & biaya diganti nama menjadi `Dicatat_Oleh` (isinya tetap).
   - Peran **Owner → Superadmin**, **Kasir → Staff**.
   - **Username dibuat otomatis** dari nama depan (mis. "Haji Ridwan" → `ridwan`, "Budi Pratama" → `budi`).
   - Paket acara bawaan dibuat: **Package 1** Rp1.500.000 dan **Package 2** Rp2.500.000 (sesuai price list).
4. Baris terakhir log berisi daftar username, contoh:
   ```
   ℹ️ Username semua pengguna: Haji Ridwan = ridwan (SUPERADMIN) • Budi Pratama = budi (STAFF) • …
   ```
   **Catat username Anda.** PIN tidak berubah.

> Bila log menulis ⚠️ tentang **DocEngine**, berkas itu belum terhapus. Ulangi langkah 1b nomor 4.

### 1d. Terbitkan versi baru (URL tetap sama)
1. Klik **Deploy → Manage deployments**.
2. Klik ikon **✏️ Edit** pada deployment yang aktif.
3. Di **Version**, pilih **New version**. Description: `v2.0.0`.
4. Klik **Deploy**.

> Pakai **Edit → New version**, bukan *New deployment*. Dengan begitu alamat `/exec` tetap sama dan `js/config.js` tidak perlu diubah.

### 1e. Ganti frontend di Vercel
`js/config.js` di paket ini sudah berisi alamat server Anda yang sekarang, jadi semua berkas boleh ditimpa.

**Bila Vercel terhubung ke repository GitHub** (paling umum):
1. Buka folder repository di komputer Anda (yang berisi `index.html`).
2. Hapus semua isi folder itu **kecuali folder tersembunyi `.git`** (dan `.vercel` bila ada). Berkas lama seperti `pages-kasir.js`, `qr.js`, `verify.html` memang tidak dipakai lagi.
3. Salin seluruh isi folder **`rempah-pelaut-frontend`** dari paket ini ke folder repository.
4. Jalankan di terminal (di dalam folder repository):
   ```bash
   git add -A
   git commit -m "Update ke v2.0"
   git push
   ```
5. Vercel otomatis membangun ulang dalam 1–2 menit. Pantau di dashboard Vercel → Deployments sampai statusnya **Ready**.

**Bila dulu diunggah lewat Vercel CLI**: buka terminal di folder `rempah-pelaut-frontend` lalu jalankan `vercel --prod`.

### 1f. Buka aplikasi
1. Buka **https://minuman-rempah.vercel.app/**, lalu tekan **Ctrl+Shift+R** (di HP: tutup aplikasi/tab lalu buka lagi). Versi baru dimuat otomatis.
2. Halaman masuk kini meminta **Username** lalu **PIN**.
3. Di bawah halaman, versi tertulis **2.0.0**.

### ✅ Berhasil bila…
- Anda bisa masuk dengan username + PIN lama.
- Menu samping berisi: Beranda, Dashboard keuangan, Analitik, **Catat penjualan**, Biaya operasional, **Preview & closing**, **Kalender jualan**, **Belanja bahan & alat**, **Pesanan acara**, Aset, Rekap kas & laba-rugi, Laporan, Master menu, Pengguna & PIN, Pengaturan.
- Tidak ada pita merah "versi server berbeda". Bila ada, ulangi langkah 1d.

---

## 2. Setelah update: pengaturan awal sebagai Superadmin

Buka **Pengaturan**. Semua tab di bawah ini bisa diubah kapan saja.

| Tab | Yang perlu dicek |
| --- | --- |
| **Login & keamanan** | Cara masuk (username + PIN, akun Google), aturan PIN, aksi yang meminta PIN ulang |
| **Peran & hak akses** | Halaman yang boleh dibuka **Admin** dan aturannya. Bawaan: Admin **tidak** melihat data keuangan rahasia. Aktifkan "lihat data keuangan" bila Admin boleh melihat saldo, rekap, dashboard, analitik |
| **Operasional & batas catat** | **Batas pencatatan** (saklar + jumlah hari ke belakang), target cup, plafon biaya, saldo awal, dan pilihan "belanja alat mengurangi saldo kas" |
| **Metode bayar & jenis pesanan** | Tampilkan / sembunyikan isian Metode Bayar & Jenis Pesanan, dan tiap pilihannya |
| **Kategori biaya & daftar** | Kategori biaya operasional, tombol cepat, kategori aset, satuan |
| **Pesanan acara & dokumen** | Kode nomor invoice, DP bawaan (60%), jatuh tempo, rekening bank, ketentuan, tanda tangan, kontak. Tekan **Contoh invoice** / **Contoh kwitansi** untuk melihat hasilnya |

> **Periksa rekening bank di tab Pesanan acara.** Isinya diambil dari contoh invoice Anda (Bank KaltimTara a.n. Muhammad Nizar Helmi, 1202072948). Ubah bila berbeda.

Lalu buka **Pengguna & PIN**:
- Periksa username tiap orang. Ubah bila perlu (huruf kecil, angka, titik, strip).
- Atur peran: Superadmin / Admin / Staff.
- **Atur PIN** siapa pun, termasuk PIN Anda sendiri.
- Isi **email Google** bila orang itu akan masuk dengan Google.

---

## 3. Login dengan akun Google (opsional)

Dengan ini pengguna bisa menekan tombol **"Masuk dengan Google"**. Hanya email yang terdaftar di Pengguna & PIN yang diterima.

### 3a. Buat Google Client ID (sekali, ±5 menit)
1. Buka **https://console.cloud.google.com** dengan akun Google pemilik usaha.
2. Buat project baru, mis. **Rempah Pelaut**.
3. Menu **APIs & Services → OAuth consent screen**:
   - User type **External** → Create.
   - Isi nama aplikasi (Minuman Rempah Pelaut), email dukungan, email developer → Save.
   - Di **Audience / Test users**, tambahkan email semua pengguna. Atau tekan **Publish app** agar tidak perlu menambahkan satu per satu.
4. Menu **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**.
   - **Authorized JavaScript origins** → **Add URI** → `https://minuman-rempah.vercel.app`
     (tanpa garis miring di akhir; bila memakai domain lain, tambahkan juga).
   - Authorized redirect URIs: **kosongkan**.
   - Klik **Create**, lalu salin **Client ID** (berakhiran `.apps.googleusercontent.com`).

### 3b. Aktifkan di aplikasi
1. **Pengaturan → Login & keamanan**.
2. Tempel Client ID di kolom **Google Client ID**.
3. Nyalakan **Akun Google (Gmail, OAuth 2.0)**. Biarkan **Username + PIN** tetap menyala sampai login Google teruji.
4. Klik **Simpan cara masuk**, lalu masukkan PIN Anda.
5. Buka **Pengguna & PIN**, isi **email Google** untuk tiap pengguna.
6. Keluar, lalu uji tombol **Masuk dengan Google**.

> Client ID bukan rahasia (memang dipakai di browser), tetapi tetap disimpan di **Script Properties** dan tidak pernah ditulis ke spreadsheet atau kode.

### 3c. Bila hanya ingin login Google
Matikan **Username + PIN** di tab yang sama. Syaratnya minimal satu Superadmin aktif sudah punya email Google. PIN tetap dipakai untuk konfirmasi aksi penting (batal, buka kunci, ubah pengaturan).

> Terkunci di luar karena login Google bermasalah? Jalankan **`daruratAktifkanLoginPin`** dari editor Apps Script (bagian 6). Login username + PIN langsung aktif lagi.

---

## 4. Cara pakai singkat per peran

### Staff — murni input
1. **Catat penjualan**: pilih tanggal (Hari ini / Kemarin / tanggal lain), lalu isi jumlah cup per menu dari buku harian.
   - Tampilan **Kartu**: ketuk + / −, pilih "Mencatat untuk" Dine In / Bungkus.
   - Tampilan **Spreadsheet**: ketik angka, **Enter** turun ke menu berikutnya, **Tab** / panah pindah kolom.
   - Isi tips, rincian QRIS/Transfer (Tunai dihitung otomatis sebagai sisa), catatan.
   - Tekan **Simpan & lihat preview**.
2. **Biaya operasional**: catat listrik, galon, konsumsi, dll. untuk tanggal yang sama.
3. **Preview & closing**: periksa hasil penjualan & biaya, lalu tekan **Closing & Kunci Penjualan**. Setelah dikunci, tanggal itu tidak bisa diubah Staff.

Staff tidak pernah melihat saldo kas, rekap, laba, atau grafik.

### Admin
Sama seperti Staff, ditambah halaman yang diizinkan Superadmin: Beranda, Kalender jualan (tandai libur), Belanja bahan & alat, Pesanan acara, Aset, Laporan, Master menu.

### Superadmin
Semua halaman, termasuk Dashboard keuangan, Analitik, Rekap kas & laba-rugi, Pengguna & PIN, Pengaturan.

### Alur yang sering dipakai
- **Belanja**: Belanja bahan & alat → isi tempat & barang (pilih Bahan / Alat) → **Lihat preview** → ubah bila perlu → **Simpan nota** → **Lihat & unduh PDF**. Tab **Daftar per hari** berisi semua nota per tanggal.
- **Hari libur**: Kalender jualan → ketuk tanggal → isi keterangan (mis. "Hujan deras") → **Tandai libur**.
- **Pesanan wedding**: Pesanan acara → **Pesanan baru** → isi customer, tanggal, lokasi, pilih paket, request varian (opsional) → **Pratinjau invoice** → **Simpan pesanan** → **Invoice PDF**. Saat DP diterima: **Catat pembayaran** → kwitansi otomatis tampil untuk diunduh. Ulangi untuk pelunasan.
- **Laba-rugi**: Rekap kas & laba-rugi → tabel per bulan untuk tahun berjalan → unduh PDF / Excel.

---

## 5. Instalasi baru dari nol

### 5a. Backend
1. Buka **https://script.google.com** → **New project**, beri nama **Minuman Rempah Pelaut API**.
2. **⚙️ Project Settings** → centang **Show "appsscript.json" manifest file in editor**. Buka `appsscript.json`, ganti isinya dengan berkas dari paket.
3. Ganti isi `Code.gs` dengan **`Kode.gs`** (rename menjadi `Kode`). Tambah berkas Script **`Setup`** dan tempel **`Setup.gs`**. Tekan **Ctrl+S**.
4. Pilih fungsi **`setupAplikasi`** → **▶ Run** → izinkan akses. Tunggu 1–3 menit.
   - Bawaan: memasang **data demo** (akun `ridwan` / 123456 Superadmin, `nurul` / 333333 Admin, `budi` / 111111 dan `dimas` / 222222 Staff).
   - Tanpa demo: sebelum Run, ubah `const SETUP_DENGAN_DEMO = true;` menjadi `false` di `Setup.gs`. Username `superadmin` dan PIN acak tampil **sekali** di log.
5. **Deploy → New deployment** → ⚙️ **Web app** → Execute as **Me**, Who has access **Anyone** → **Deploy**. Salin **Web app URL** (`https://script.google.com/macros/s/…/exec`).

### 5b. Frontend
1. Buka `rempah-pelaut-frontend/js/config.js`, ganti isi `GAS_URL` dengan URL `/exec` Anda.
2. Unggah folder `rempah-pelaut-frontend` ke Vercel (lewat repository GitHub atau `vercel --prod`), atau ke GitHub Pages. Pastikan `index.html` berada di akar situs.
3. Buka situsnya. Masuk dengan akun demo, coba semua alur, lalu **Pengaturan → Data & sistem → Mulai data riil** untuk mengosongkan data contoh dan mengisi saldo kas riil.

---

## 6. Fungsi yang bisa dijalankan dari editor

Pilih nama fungsi di dropdown editor Apps Script, lalu klik **▶ Run**.

| Fungsi | Kegunaan |
| --- | --- |
| `perbaruiSkema` | Setelah update kode. Menambah sheet/kolom baru, migrasi peran & username. Aman diulang |
| `setupAplikasi` | Pemasangan awal. Aman diulang (tidak menimpa data) |
| `resetPinPengguna` | Lupa PIN. Ubah `USERNAME` di dalam fungsi (bawaan `superadmin`) menjadi username yang lupa. PIN baru tampil **sekali** di log dan wajib diganti setelah masuk |
| `daruratAktifkanLoginPin` | Menyalakan lagi login username + PIN (bila terkunci karena login Google) |
| `rotasiSecretSesi` | Mengeluarkan semua orang dari aplikasi (mis. HP hilang) |
| `cekPerforma` | Status cache, trigger, ukuran Script Properties |
| `matikanKeepWarm` / `nyalakanKeepWarm` | Mematikan / menyalakan pemanasan server |
| `installTriggers` | Memasang ulang trigger bila terhapus |
| `hapusDataDemo` | Versi editor dari **Mulai data riil** |

---

## 7. Kendala umum & solusinya

| Yang terlihat | Penyebab | Solusi |
| --- | --- | --- |
| Pita merah "versi server berbeda" | Backend belum diterbitkan versi baru | Ulangi 1d (**Edit → New version**) |
| "Username atau PIN salah" padahal PIN benar | Username belum diketahui | Lihat log `perbaruiSkema` atau tanyakan Superadmin (Pengguna & PIN) |
| Error di server setelah update | `DocEngine.gs` lama masih ada | Hapus berkas itu (1b nomor 4), lalu **Edit → New version** |
| Tombol Google tidak muncul | Client ID belum diisi atau login Google belum dinyalakan | Bagian 3b |
| "Email … belum terdaftar" saat masuk Google | Email pengguna belum diisi | Pengguna & PIN → Ubah → isi email Google |
| Google menolak: "origin not allowed" / error 400 | Alamat situs belum masuk Authorized JavaScript origins | Bagian 3a nomor 4, tunggu ±5 menit setelah menyimpan |
| "Di luar batas pencatatan" | Superadmin membatasi pencatatan mundur | Superadmin mencatat sendiri, atau ubah di Pengaturan → Operasional & batas catat |
| Tombol Closing abu-abu | Ada tanggal sebelumnya belum di-closing, atau data belum terkirim | Closing tanggal paling lama dulu; kirim data Pending di menu akun → Status sinkron |
| Halaman masih versi lama | Cache browser | **Ctrl+Shift+R**; tutup semua tab aplikasi lalu buka lagi |
| Admin tidak melihat Dashboard / Rekap | Bawaan Admin tanpa data keuangan | Pengaturan → Peran & hak akses → aktifkan "lihat data keuangan" dan centang halamannya |

---

## 8. Hal yang perlu diketahui

- **Laba bulanan** = (penjualan + tips + pembayaran acara) − biaya operasional − belanja bahan. **Belanja alat** tidak mengurangi laba (masuk Aset). Secara bawaan belanja alat tetap mengurangi **saldo kas** karena uangnya keluar dari kas; matikan di Pengaturan → Operasional bila alat dibeli dari dana lain.
- **Pembayaran acara** dihitung pada **tanggal uang diterima** (tanggal DP / pelunasan), bukan tanggal acara.
- **Satu rekap penjualan per tanggal.** Tanggal yang dulu dicatat sebagai banyak transaksi POS tetap terbaca; saat disimpan ulang, semuanya digabung menjadi satu rekap (transaksi lama ditandai "Digabung").
- **Closing berurutan tanggal.** Hari libur tanpa biaya tidak perlu di-closing.
- **Data tidak dihapus**, hanya ditandai *Dibatalkan* beserta alasannya.
- Sheet lama `Master_Stok`, `Log_Stok_Opname`, dan sheet dokumen dari v1.x tidak dipakai lagi. Boleh dibiarkan sebagai arsip atau dihapus manual dari spreadsheet.
- PDF (invoice, kwitansi, nota, laporan) dibuat langsung di browser, tanpa menunggu server.
