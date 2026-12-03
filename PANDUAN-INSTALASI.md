# Panduan Instalasi & Update — Minuman Rempah Pelaut v2.1

Panduan ini untuk pemilik usaha, tanpa perlu paham pemrograman. Kerjakan berurutan.

## Daftar isi
1. Update ke v2.1 (dari v2.0 atau v1.x)
2. Langkah wajib setelah update v2.1
3. Pengaturan umum sebagai Superadmin
4. Login dengan akun Google (opsional)
5. Cara pakai per peran
6. Instalasi baru dari nol
7. Fungsi yang bisa dijalankan dari editor Apps Script
8. Kendala umum & solusinya
9. Hal yang perlu diketahui

---

## 1. Update ke v2.1

> Waktu: ±15 menit. Lakukan saat lapak tidak ramai. Data lama **tidak dihapus**. Backend dulu, baru frontend.

### 1a. Cadangkan spreadsheet (disarankan)
1. Buka spreadsheet **Database — Minuman Rempah Pelaut** di Google Drive.
2. **File → Buat salinan**, beri nama "Cadangan sebelum v2.1".

### 1b. Ganti kode backend (Apps Script)
1. Buka **https://script.google.com** → proyek **Minuman Rempah Pelaut API**.
2. Buka **`Kode.gs`** → **Ctrl+A** → hapus → tempel seluruh isi **`Kode.gs`** dari paket ini.
3. Lakukan hal yang sama untuk **`Setup.gs`**.
4. **Bila masih ada berkas `DocEngine.gs`** (update langsung dari v1.x): klik ⋮ di samping nama berkas → **Delete**.
5. `appsscript.json` tidak berubah. Biarkan.
6. Tekan **Ctrl+S**. Pastikan tidak ada titik merah di nama berkas.

### 1c. Jalankan `perbaruiSkema`
1. Pilih fungsi **`perbaruiSkema`** di toolbar → **▶ Run**. Bila diminta izin: **Review permissions → Advanced → Go to … → Allow**.
2. Yang terjadi (aman diulang):
   - Sheet baru: `Tutup_Buku_Bulanan`, `Saldo_Awal_Bulan`, `Mutasi_Dana_Aset`.
   - Kolom lini ditambahkan. Semua data lama otomatis masuk **buku Seduh Hangat** (penjualan, biaya, pesanan acara, belanja bahan → "Bahan Seduh").
   - Belanja alat lama diberi sumber dana sesuai pengaturan lama "belanja alat mengurangi saldo kas" (ya → Kas Seduh, tidak → Dana Aset).
   - Tema bawaan lama diganti **tema brand** (emas `#B87D3B` + navy). Tema buatan sendiri tidak disentuh.
   - Rekap kas dihitung ulang per lini.
3. Log terakhir berisi daftar **username** semua pengguna.

### 1d. Terbitkan versi baru (URL tetap sama)
1. **Deploy → Manage deployments** → ikon **✏️ Edit** pada deployment aktif.
2. **Version → New version**, Description: `v2.1.0` → **Deploy**.

> Pakai **Edit → New version**, bukan *New deployment*, supaya alamat `/exec` dan `js/config.js` tetap sama.

### 1e. Ganti frontend di Vercel
`js/config.js` di paket ini sudah berisi alamat server Anda yang sekarang. Semua berkas boleh ditimpa.

**Bila Vercel terhubung ke repository GitHub** (paling umum):
1. Buka folder repository di komputer (yang berisi `index.html`).
2. Hapus semua isinya **kecuali folder tersembunyi `.git`** (dan `.vercel` bila ada).
3. Salin seluruh isi folder **`rempah-pelaut-frontend`** dari paket ini ke folder repository.
4. Di terminal (di dalam folder repository):
   ```bash
   git add -A
   git commit -m "Update ke v2.1"
   git push
   ```
5. Tunggu 1–2 menit sampai Vercel → Deployments berstatus **Ready**.

**Bila dulu diunggah lewat Vercel CLI**: buka terminal di folder `rempah-pelaut-frontend` → `vercel --prod`.

### 1f. Buka aplikasi
1. Buka **https://minuman-rempah.vercel.app/** lalu tekan **Ctrl+Shift+R** (di HP: tutup tab/aplikasi lalu buka lagi).
2. Halaman masuk menampilkan **logo**, tagline **MENCARI REZEKI DENGAN HIDUP SEHAT**, dan sub-tagline.
3. Di kaki halaman tertulis **versi 2.1.0**.

### ✅ Berhasil bila…
- Menu samping memiliki **Tutup buku bulanan** dan **Dana Aset** (bagian Keuangan).
- Catat penjualan punya tab **Seduh Hangat** dan **Varian Ice**.
- Tidak ada pita merah "versi server berbeda". Bila ada, ulangi 1d.

---

## 2. Langkah wajib setelah update v2.1

Kerjakan sekali sebagai Superadmin, berurutan.

### 2a. Sinkron data resmi (menu & aset)
1. **Pengaturan → Data & sistem → Sinkron data resmi → Pratinjau.** Periksa daftar yang akan berubah.
2. Tekan **Pasang data resmi**, masukkan PIN.
3. Hasilnya:
   - 14 menu resmi **Seduh Hangat** + **Rempah Request / Custom** terpasang.
   - Menu lama **Rempah Asam Urat, Lemon Grass, Datang Bulan, Reluxest / Wellnest** dihapus dari daftar menu. Riwayat penjualannya tetap ada & terbaca di laporan.
   - Aset contoh diganti **62 aset riil** (total **Rp 15.199.929**). Aset dari nota belanja tidak disentuh. Aset lama ditandai "dihapus" dan bisa dipulihkan dari halaman Aset.
4. Aman diulang: menjalankan lagi tidak membuat data dobel.

### 2b. Tandai 2 approver Dana Aset
1. **Pengguna & PIN** → **Ubah** pada akun owner pertama → centang **Approver Dana Aset (owner)** → simpan.
2. Ulangi untuk owner kedua. Maksimal 2 orang, keduanya bukan Staff.
3. Bila **Mas Pramudita Hegar** belum punya akun, buat dulu (**Pengguna baru**, peran Superadmin atau Admin), atur PIN-nya, lalu centang approver.

> Selama approver belum lengkap 2 orang, lonceng menampilkan peringatan dan pengajuan Dana Aset tidak bisa disetujui penuh.

### 2c. Keuangan & MOU
**Pengaturan → Keuangan & MOU**:
- **Nama Owner 1 / Owner 2** (bawaan: Mas Nizar / Mas Pramudita Hegar).
- **MOU per lini**: Dana Aset (% dari laba bersih), Owner 1 & Owner 2 (% dari sisa laba, jumlah keduanya harus 100%). Bawaan 10% / 60% / 40% untuk kedua lini.
- **Biaya tetap bulanan**: bawaan Sewa Tempat Rp 500.000 dan Sewa Gerobak Rp 150.000 (lini Seduh Hangat). Ubah, tambah, atau hapus sesuai kenyataan.
- Tekan **Simpan MOU & biaya tetap** (PIN).

### 2d. Menu Varian Ice
Data riil Anda belum punya menu Ice. **Master menu → Menu baru** → pilih lini **Varian Ice**, isi nama, kategori (mis. Botolan), dan harga per botol. Menu Ice di data demo hanya contoh.

### 2e. Saldo awal Kas Varian Ice
Pilih salah satu:
- **Pengaturan → Operasional & batas catat → Saldo awal Kas Varian Ice**: modal awal kas Ice sejak awal pembukuan, atau
- **Tutup buku bulanan → Saldo awal bulan (manual) → Isi saldo awal**: hasil hitung fisik kas Seduh & Ice di awal bulan tertentu (lihat 2f).

### 2f. Menentukan bulan pertama tutup buku
Tutup buku berurutan dari bulan pertama yang ada datanya. Bila bulan-bulan lama tidak perlu dibukukan (mis. data belum lengkap), **isi Saldo awal bulan (manual)** untuk bulan mulai Anda (contoh: Desember 2026) dari hitung fisik kas. Tutup buku dimulai dari bulan itu.

### 2g. Tema
Bila Anda dulu memakai warna buatan sendiri, buka **Pengaturan → Warna & font**, pilih **Merek resmi (bawaan)**, lalu **Simpan tampilan**. Perubahan tampil langsung tanpa kedip dan ikut ke perangkat lain.

---

## 3. Pengaturan umum sebagai Superadmin

| Tab Pengaturan | Isi |
| --- | --- |
| **Identitas & logo** | Nama usaha, tagline & sub-tagline (juga dipakai di dokumen), alamat, kota |
| **Warna & font** | Preset tema (bawaan brand), font judul & isi |
| **Login & keamanan** | Cara masuk (username + PIN, akun Google), aturan PIN |
| **Peran & hak akses** | Halaman & aturan untuk Admin |
| **Operasional & batas catat** | Batas pencatatan, target cup, plafon biaya, saldo awal Kas Seduh & Kas Ice |
| **Keuangan & MOU** | Nama owner, MOU per lini, biaya tetap bulanan |
| **Metode bayar & jenis pesanan** | Tampilkan/sembunyikan isian & pilihan |
| **Kategori biaya & daftar** | Kategori biaya, tombol cepat, kategori aset & menu, satuan |
| **Pesanan acara & dokumen** | Nomor invoice, DP (60%), rekening bank, ketentuan, tanda tangan. Tombol **Contoh invoice / kwitansi** |
| **Data & sistem** | Status server, **Sinkron data resmi**, impor, riwayat aktivitas, mulai data riil |

> Periksa rekening bank di tab **Pesanan acara & dokumen** (bawaan: Bank KaltimTara a.n. Muhammad Nizar Helmi, 1202072948).

---

## 4. Login dengan akun Google (opsional)

Tidak berubah dari v2.0.

### 4a. Buat Google Client ID (sekali)
1. **https://console.cloud.google.com** → buat project, mis. **Rempah Pelaut**.
2. **APIs & Services → OAuth consent screen**: External → isi nama aplikasi & email → Save. Tambahkan email pengguna di **Test users**, atau **Publish app**.
3. **Credentials → Create credentials → OAuth client ID** → **Web application**:
   - **Authorized JavaScript origins**: `https://minuman-rempah.vercel.app` (tanpa garis miring di akhir).
   - Authorized redirect URIs: kosongkan.
   - **Create**, salin **Client ID** (berakhiran `.apps.googleusercontent.com`).

### 4b. Aktifkan di aplikasi
1. **Pengaturan → Login & keamanan** → tempel Client ID → nyalakan **Akun Google** (biarkan Username + PIN tetap menyala sampai teruji) → **Simpan cara masuk** (PIN).
2. **Pengguna & PIN** → isi **email Google** tiap pengguna.
3. Keluar, uji **Masuk dengan Google**.

> Client ID disimpan di **Script Properties**, tidak di spreadsheet atau kode. Terkunci karena login Google bermasalah? Jalankan `daruratAktifkanLoginPin` (bagian 7).

---

## 5. Cara pakai per peran

### Staff — murni input
1. **Catat penjualan**: pilih tanggal. Tab **Seduh Hangat** untuk cup, tab **Varian Ice** untuk botol. Kartu (+/−) atau Spreadsheet (ketik angka, Enter turun). Isi tips (masuk Seduh Hangat) dan rincian pembayaran → **Simpan & lihat preview**.
2. **Biaya operasional**: pilih **Masuk pembukuan** Seduh Hangat atau Varian Ice (es batu, stiker/segel botol → Varian Ice).
3. **Preview & closing** → **Closing & Kunci Hari Ini (1x Klik)**. Kedua buku dikunci sekaligus.

Staff tidak melihat saldo kas, Dana Aset, rekap, laba, atau grafik.

### Admin
Seperti Staff, ditambah halaman yang diizinkan Superadmin.

### Superadmin
Semua halaman. Hanya Superadmin yang bisa **Buka kunci (PIN)** tanggal yang sudah di-closing, menyimpan & membatalkan tutup buku, dan mengatur MOU.

### Alur penting v2.1
- **Belanja**: pilih jenis per barang — **Bahan Seduh**, **Bahan Ice**, atau **Alat**. Bila ada alat, pilih **Alat dibayar dari**: Kas Seduh, Kas Ice, atau **Dana Aset** (otomatis diajukan ke Dana Aset, sah setelah 2 owner setuju).
- **Pesanan acara**: pilih lini per pesanan (Seduh Hangat / Varian Ice). Pembayaran masuk kas lini itu pada tanggal uang diterima.
- **Tutup buku bulanan** (awal bulan berikutnya):
  1. Pastikan semua tanggal aktif bulan itu sudah di-closing.
  2. Buka **Tutup buku bulanan**, pilih bulan. Untuk tiap biaya tetap, centang **"Sudah dicatat di Biaya Operasional harian bulan ini?"** bila memang sudah dicatat harian.
  3. Periksa per lini: laba bersih, Dana Aset, gaji Owner 1 & 2, petty cash.
  4. **Tutup buku [bulan]** → konfirmasi → PIN. Petty cash otomatis menjadi saldo awal bulan berikutnya, Dana Aset otomatis masuk saldo.
- **Dana Aset**: **Ajukan mutasi** (Pemasukan manual / Pengeluaran / Talangan kas) → owner pertama **Setujui** (PIN) → owner kedua **Setujui** (PIN). Owner yang sama tidak bisa menyetujui dua kali.
- **Mengubah tanggal yang sudah dikunci**: Superadmin → Preview & closing tanggal itu → **Buka kunci (PIN)** + alasan → perbaiki → closing lagi. Bulan yang sudah tutup buku harus dibatalkan tutup bukunya dulu.

---

## 6. Instalasi baru dari nol

### 6a. Backend
1. **https://script.google.com → New project**, nama **Minuman Rempah Pelaut API**.
2. **⚙️ Project Settings** → centang **Show "appsscript.json"**. Ganti isi `appsscript.json` dengan berkas paket.
3. Ganti `Code.gs` dengan **`Kode.gs`** (rename `Kode`). Tambah berkas **`Setup`**, tempel **`Setup.gs`**. **Ctrl+S**.
4. Pilih **`setupAplikasi`** → **▶ Run** → izinkan. Tunggu 1–3 menit.
   - Bawaan memasang **data demo**: `ridwan` / 123456 (Superadmin, approver), `pramudita` / 444444 (Superadmin, approver), `nurul` / 333333 (Admin), `budi` / 111111 dan `dimas` / 222222 (Staff).
   - Tanpa demo: ubah `const SETUP_DENGAN_DEMO = true;` menjadi `false` sebelum Run. Username `superadmin` dan PIN acak tampil **sekali** di log.
5. **Deploy → New deployment → Web app**: Execute as **Me**, Who has access **Anyone** → **Deploy**. Salin URL `/exec`.

### 6b. Frontend
1. Ganti `GAS_URL` di `rempah-pelaut-frontend/js/config.js` dengan URL `/exec` Anda.
2. Unggah folder `rempah-pelaut-frontend` ke Vercel (GitHub atau `vercel --prod`). `index.html` harus di akar situs.
3. Coba semua alur dengan akun demo, lalu **Pengaturan → Data & sistem → Mulai data riil**. Setelah itu kerjakan bagian 2 (sinkron data resmi, approver, MOU, menu Ice, saldo awal).

---

## 7. Fungsi yang bisa dijalankan dari editor

Pilih nama fungsi di dropdown editor Apps Script → **▶ Run**.

| Fungsi | Kegunaan |
| --- | --- |
| `perbaruiSkema` | **Wajib** setelah mengganti kode. Menambah sheet/kolom, migrasi lini & tema. Aman diulang |
| `sinkronDataResmi` | Sama dengan tombol **Sinkron data resmi** (tanpa pratinjau). Aman diulang |
| `setupAplikasi` | Pemasangan awal. Aman diulang |
| `resetPinPengguna` | Lupa PIN. Ubah `USERNAME` di dalam fungsi. PIN baru tampil **sekali** di log |
| `daruratAktifkanLoginPin` | Menyalakan lagi login username + PIN |
| `rotasiSecretSesi` | Mengeluarkan semua orang (mis. HP hilang) |
| `cekPerforma` | Status cache, trigger, ukuran Script Properties |
| `matikanKeepWarm` / `nyalakanKeepWarm` | Pemanasan server |
| `installTriggers` | Memasang ulang trigger |
| `hapusDataDemo` | Versi editor dari **Mulai data riil** |

---

## 8. Kendala umum & solusinya

| Yang terlihat | Penyebab | Solusi |
| --- | --- | --- |
| Pita merah "versi server berbeda" | Backend belum diterbitkan versi baru | Ulangi 1d (**Edit → New version**) |
| Menu Tutup buku / Dana Aset tidak muncul | `perbaruiSkema` belum dijalankan atau versi belum diterbitkan | Ulangi 1c lalu 1d, muat ulang aplikasi |
| "Tanggal … sudah dikunci" (TERKUNCI) | Tanggal sudah di-closing atau bulannya sudah tutup buku | Superadmin: **Buka kunci (PIN)** di Preview & closing. Untuk bulan yang sudah tutup buku, batalkan tutup buku dulu |
| Belanja / pembayaran acara ditolak pada tanggal yang sudah di-closing | Kunci ketat v2.1 berlaku untuk semua data tanggal itu | Catat sebelum closing, atau buka kunci (Superadmin + PIN) |
| Tombol Tutup buku abu-abu | Bulan belum selesai, ada tanggal belum di-closing, bulan sebelumnya belum ditutup, atau MOU owner tidak 100% | Baca daftar masalah di layar Tutup buku. Untuk bulan awal, isi Saldo awal bulan (manual) |
| "Kas … kurang Rp …" saat tutup buku | Kas akhir lini lebih kecil dari biaya tetap + Dana Aset + gaji owner | Centang "Sudah dicatat" untuk biaya tetap yang memang sudah dicatat harian; periksa saldo awal dan belanja alat yang dibayar dari kas bulan itu |
| Tombol **Setujui** tidak muncul | Akun belum ditandai approver, atau Anda sudah menyetujui | Pengguna & PIN → centang **Approver Dana Aset**; persetujuan kedua harus dari owner lain |
| Pengeluaran Dana Aset ditolak | Nominal melebihi saldo Dana Aset | Kurangi nominal atau tunggu pemasukan Dana Aset |
| Warna masih lama | Tema buatan sendiri tidak diganti otomatis | Bagian 2g |
| Halaman masih versi lama | Cache browser | **Ctrl+Shift+R**; tutup semua tab aplikasi lalu buka lagi |

---

## 9. Hal yang perlu diketahui

- **Dua buku kas, satu laporan.** Seduh Hangat dan Varian Ice punya saldo sendiri. Laporan menampilkan Seduh di atas, Ice di bawah, gabungan paling bawah.
- **Saldo kas harian per lini** = saldo kemarin + pemasukan − biaya operasional − belanja bahan − belanja alat dari kas itu + talangan Dana Aset.
- **Laba bersih bulanan per lini** = pemasukan − belanja bahan − biaya operasional − biaya tetap yang belum dicatat harian. Belanja alat tidak mengurangi laba (masuk Aset).
- **Bagi hasil**: Dana Aset = % MOU × laba bersih. Sisanya dibagi Owner 1 & Owner 2. Bila laba ≤ 0, tidak ada Dana Aset & gaji.
- **Petty cash** = kas akhir bulan − biaya tetap − Dana Aset − gaji owner. Otomatis menjadi saldo awal bulan berikutnya dan tidak bisa diubah.
- **Tips** selalu masuk Seduh Hangat. **Pembayaran acara** masuk lini yang dipilih pada pesanan, pada tanggal uang diterima.
- **Talangan kas** dari Dana Aset menambah saldo kas lini, bukan omset & bukan laba.
- **Data tidak dihapus**, hanya ditandai *Dibatalkan* beserta alasan. Semua aksi penting tercatat di Riwayat aktivitas (tanpa PIN).
- PDF (invoice, kwitansi, nota, laporan) dibuat langsung di browser dengan kop logo.
- Tidak ada kata sandi, token, atau rahasia di paket ini. Rahasia dibuat otomatis dan disimpan di Script Properties.
