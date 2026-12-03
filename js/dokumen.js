/* =====================================================================
   Dokumen PDF buatan browser (jsPDF, tanpa server) — v2.1 "editorial modern"
   Invoice pesanan acara (A4 tegak) · Kwitansi pembayaran (A4 mendatar) · Nota belanja (A5) · Laporan tabel.
   Satu keluarga huruf (Helvetica); hierarki lewat ukuran, ketebalan, warna & jarak huruf.
   Warna merek: navy maritim #0F1E2E · emas rempah #B87D3B · garis #E6D5B8 · ivory #FBF6EB.
   Kertas putih / ivory sangat lembut, banyak ruang kosong, hemat tinta.
   ===================================================================== */
'use strict';
/* ---------- Terbilang (Rupiah) ---------- */
function terbilang(n) {
  n = Math.floor(Math.abs(num(n)));
  const s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  const t = (x) => {
    if (x < 12) return s[x];
    if (x < 20) return t(x - 10) + ' belas';
    if (x < 100) return t(Math.floor(x / 10)) + ' puluh' + (x % 10 ? ' ' + t(x % 10) : '');
    if (x < 200) return 'seratus' + (x > 100 ? ' ' + t(x - 100) : '');
    if (x < 1000) return t(Math.floor(x / 100)) + ' ratus' + (x % 100 ? ' ' + t(x % 100) : '');
    if (x < 2000) return 'seribu' + (x > 1000 ? ' ' + t(x - 1000) : '');
    if (x < 1e6) return t(Math.floor(x / 1000)) + ' ribu' + (x % 1000 ? ' ' + t(x % 1000) : '');
    if (x < 1e9) return t(Math.floor(x / 1e6)) + ' juta' + (x % 1e6 ? ' ' + t(x % 1e6) : '');
    if (x < 1e12) return t(Math.floor(x / 1e9)) + ' miliar' + (x % 1e9 ? ' ' + t(x % 1e9) : '');
    return t(Math.floor(x / 1e12)) + ' triliun' + (x % 1e12 ? ' ' + t(x % 1e12) : '');
  };
  return n === 0 ? 'nol rupiah' : (t(n) + ' rupiah').replace(/\s+/g, ' ').trim();
}

const Dok = {
  /* palet dokumen (RGB) */
  W: {
    navy: [15, 30, 46], emas: [184, 125, 59], emasT: [230, 213, 184], ivory: [251, 246, 235], kertas: [255, 255, 255], kertasIvory: [255, 253, 249],
    tinta: [15, 30, 46], abu: [107, 91, 69], abu2: [150, 136, 115], garis: [230, 213, 184], hijau: [45, 90, 55], merah: [185, 28, 28], putih: [255, 255, 255]
  },
  F: 'helvetica',
  c(doc, jenis, w) { const x = Array.isArray(w) ? w : this.W[w]; if (jenis === 'f') doc.setFillColor(x[0], x[1], x[2]); else if (jenis === 'd') doc.setDrawColor(x[0], x[1], x[2]); else doc.setTextColor(x[0], x[1], x[2]); },
  f(doc, gaya = 'normal', ukuran = 10) { doc.setFont(this.F, gaya); doc.setFontSize(ukuran); },
  async baru(opsi) { await Lib.pdf(); return new window.jspdf.jsPDF(Object.assign({ unit: 'mm', compress: true }, opsi)); },
  cfg(c) {
    const a = Store.app || {}; c = c || {};
    return Object.assign({ appNama: a.nama || 'Minuman Rempah Pelaut', tagline: a.tagline || 'MENCARI REZEKI DENGAN HIDUP SEHAT', subtagline: a.subtagline || '', kota: a.kota || 'Berau', alamat: a.lokasi || '', motto: '', wa: '', tiktok: '', bank: {}, ketentuan: [], ttdNama: '', ttdJabatan: '' }, c);
  },
  nama(a, b) { return String(a || '').replace(/[^\w.-]+/g, '_') + (b ? '_' + String(b).replace(/[^\w.-]+/g, '_') : '') + '.pdf'; },

  /* ---------- logo resmi (PNG transparan) → JPEG di atas warna kertas ---------- */
  _logo: {},
  logo(bg = [255, 255, 255]) {
    const k = bg.join(',');
    if (this._logo[k]) return this._logo[k];
    this._logo[k] = new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
          const x = c.getContext('2d'); x.fillStyle = 'rgb(' + k + ')'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0);
          res(c.toDataURL('image/jpeg', 0.9));
        } catch (e) { res(null); }
      };
      img.onerror = () => { delete this._logo[k]; res(null); };
      img.src = 'assets/logo-doc.png';
    });
    return this._logo[k];
  },
  kertas(doc, W, H, warna) { if (!warna || warna === 'kertas') return; this.c(doc, 'f', warna); doc.rect(0, 0, W, H, 'F'); },

  /* ---------- komponen ---------- */
  /* label kecil berjarak (huruf kapital, emas) */
  label(doc, t, x, y, opt = {}) { this.c(doc, 't', opt.warna || 'emas'); this.f(doc, 'bold', opt.ukuran || 6.8); doc.text(String(t).toUpperCase(), x, y, { charSpace: opt.spasi === undefined ? 0.45 : opt.spasi, align: opt.align || 'left' }); },
  /* pil status modern */
  pil(doc, teks, xKanan, y, opt = {}) {
    const st = String(teks || '').toUpperCase();
    const warna = /LUNAS/.test(st) && !/BELUM/.test(st) ? 'hijau' : /BELUM|BATAL/.test(st) ? 'merah' : 'emas';
    this.f(doc, 'bold', opt.ukuran || 7.4);
    const w = doc.getTextWidth(st) + st.length * 0.35 + 7, h = opt.h || 6;
    const x = opt.kiri ? xKanan : xKanan - w;
    this.c(doc, 'f', warna); doc.roundedRect(x, y, w, h, h / 2, h / 2, 'F');
    this.c(doc, 't', 'putih'); doc.text(st, x + w / 2, y + h / 2 + 1.25, { align: 'center', charSpace: 0.35 });
    return w;
  },
  garis(doc, x1, y, x2, warna = 'garis', tebal = 0.25) { this.c(doc, 'd', warna); doc.setLineWidth(tebal); doc.line(x1, y, x2, y); },
  kotak(doc, x, y, w, h, opt = {}) { if (opt.isi) this.c(doc, 'f', opt.isi); this.c(doc, 'd', opt.garis || 'garis'); doc.setLineWidth(opt.tebal || 0.3); doc.roundedRect(x, y, w, h, opt.r === undefined ? 2.2 : opt.r, opt.r === undefined ? 2.2 : opt.r, opt.isi ? 'FD' : 'S'); },
  /* teks dengan batas lebar → kembalikan tinggi yang dipakai */
  tulis(doc, t, x, y, w, opt = {}) { this.c(doc, 't', opt.warna || 'tinta'); this.f(doc, opt.gaya || 'normal', opt.ukuran || 9); const L = doc.splitTextToSize(String(t === undefined || t === null || t === '' ? '-' : t), w); const L2 = opt.maks ? L.slice(0, opt.maks) : L; doc.text(L2, x, y, { align: opt.align || 'left' }); return L2.length * (opt.lh || (opt.ukuran || 9) * 0.42); },

  /* ---------- kop: kiri logo + merek; kanan label dokumen besar ---------- */
  async kop(doc, cfg, { W, X = 16, kanan, y = 12, judul = '', no = '', meta = [], status = '', logo = 24, kertas = 'kertas' } = {}) {
    const data = await this.logo(this.W[kertas] || this.W.kertas);
    if (data) doc.addImage(data, 'JPEG', X, y - 1, logo, logo, 'logo', 'FAST');
    const bx = X + (data ? logo + 4 : 0);
    this.c(doc, 't', 'navy'); this.f(doc, 'bold', logo >= 22 ? 13.5 : 11.5); doc.text(cfg.appNama, bx, y + 5.2);
    this.label(doc, cfg.tagline || '', bx, y + 9.6, { ukuran: logo >= 22 ? 6.6 : 5.8, spasi: 0.5 });
    const kontak = [cfg.alamat, [cfg.wa ? 'WA ' + cfg.wa : '', cfg.tiktok ? 'TikTok ' + cfg.tiktok : ''].filter(Boolean).join('  ·  ')].filter(Boolean);
    this.c(doc, 't', 'abu'); this.f(doc, 'normal', logo >= 22 ? 7.4 : 6.6);
    const xr = W - (kanan === undefined ? X : kanan);
    const lebarKontak = Math.max(40, xr - bx - 78);
    let yk = y + 13.8; kontak.forEach((k) => { const L = doc.splitTextToSize(k, lebarKontak).slice(0, 2); doc.text(L, bx, yk); yk += L.length * 3.1; });
    /* kanan */
    /* ukuran judul menyesuaikan ruang kosong di kanan nama usaha (A4 lega, A5 sempit) */
    this.f(doc, 'bold', logo >= 22 ? 13.5 : 11.5); const wNama = doc.getTextWidth(cfg.appNama);
    this.f(doc, 'bold', logo >= 22 ? 6.6 : 5.8); const wTag = cfg.tagline ? doc.getTextWidth(cfg.tagline) + cfg.tagline.length * 0.5 : 0;
    const ruang = xr - bx - Math.max(wNama, wTag) - 6;
    let uk = judul.length > 12 ? 15 : 21, cs = judul.length > 12 ? 0.5 : 1.1;
    const lebarJudul = () => { this.f(doc, 'bold', uk); return doc.getTextWidth(judul) + judul.length * cs; };
    while (lebarJudul() > ruang && uk > 9) { uk -= 0.5; cs = Math.max(0.15, cs * 0.9); }
    this.c(doc, 't', 'navy'); this.f(doc, 'bold', uk); doc.text(judul, xr, y + 6.5, { align: 'right', charSpace: cs });
    const jw = Math.min(70, lebarJudul());
    this.garis(doc, xr - jw, y + 9, xr, 'emas', 0.55);
    let yr = y + 13.6;
    if (no) { this.c(doc, 't', 'tinta'); this.f(doc, 'bold', 8.6); doc.text(no, xr, yr, { align: 'right' }); yr += 4.2; }
    meta.forEach((m) => { this.c(doc, 't', 'abu'); this.f(doc, 'normal', 7.6); doc.text(m, xr, yr, { align: 'right' }); yr += 3.7; });
    if (status) { this.pil(doc, status, xr, yr - 0.6); yr += 7; }
    const yAkhir = Math.max(y + logo + 1, yk + 1, yr + 1);
    this.garis(doc, X, yAkhir, xr, 'garis', 0.3);
    return yAkhir + 6;
  },
  kaki(doc, cfg, W, H, X = 16, kanan) {
    const n = doc.internal.getNumberOfPages(), xr = W - (kanan === undefined ? X : kanan);
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      this.garis(doc, X, H - 12, xr, 'emas', 0.35);
      this.c(doc, 't', 'abu'); this.f(doc, 'normal', 6.8);
      doc.text(cfg.appNama + (cfg.subtagline ? '  ·  ' + cfg.subtagline : ''), X, H - 7.6);
      doc.text(n > 1 ? 'Halaman ' + i + ' / ' + n : (cfg.kota || ''), xr, H - 7.6, { align: 'right' });
    }
  },
  ttd(doc, cfg, xc, y, { judul = 'Hormat kami,', tanggal = '', lebar = 52 } = {}) {
    this.c(doc, 't', 'abu'); this.f(doc, 'normal', 8);
    if (tanggal) doc.text((cfg.kota ? cfg.kota + ', ' : '') + tanggal, xc, y, { align: 'center' });
    doc.text(judul, xc, y + (tanggal ? 4.4 : 0), { align: 'center' });
    const yg = y + (tanggal ? 4.4 : 0) + 19;
    this.garis(doc, xc - lebar / 2, yg, xc + lebar / 2, 'emas', 0.4);
    this.c(doc, 't', 'navy'); this.f(doc, 'bold', 9.2); doc.text(cfg.ttdNama || '(..............................)', xc, yg + 4.6, { align: 'center' });
    if (cfg.ttdJabatan) { this.c(doc, 't', 'abu'); this.f(doc, 'normal', 7.4); doc.text(cfg.ttdJabatan, xc, yg + 8.4, { align: 'center' }); }
    return yg + 10;
  },
  watermark(doc, teks, W, H) {
    try { doc.saveGraphicsState(); doc.setGState(new doc.GState({ opacity: 0.12 })); } catch (e) { }
    this.c(doc, 't', 'merah'); this.f(doc, 'bold', 64); doc.text(teks, W / 2, H / 2 + 12, { align: 'center', angle: 22 });
    try { doc.restoreGraphicsState(); } catch (e) { }
  },
  /* gaya tabel bersama: kepala navy teks putih, zebra ivory sangat tipis, tanpa garis vertikal */
  gayaTabel(extra = {}) {
    return Object.assign({
      theme: 'plain',
      styles: { font: this.F, fontSize: 8.8, cellPadding: { top: 2.3, bottom: 2.3, left: 3, right: 3 }, textColor: this.W.tinta, lineWidth: 0, valign: 'middle', overflow: 'linebreak' },
      headStyles: { fillColor: this.W.navy, textColor: this.W.putih, fontStyle: 'bold', fontSize: 8.2, cellPadding: { top: 2.6, bottom: 2.6, left: 3, right: 3 } },
      alternateRowStyles: { fillColor: this.W.ivory },
      didDrawCell: (d) => { if (d.section === 'body' && d.column.index + ((d.cell.colSpan || 1) - 1) === d.table.columns.length - 1) { const doc = d.doc; doc.setDrawColor(240, 230, 212); doc.setLineWidth(0.15); doc.line(d.table.settings.margin.left, d.cell.y + d.cell.height, d.doc.internal.pageSize.getWidth() - d.table.settings.margin.right, d.cell.y + d.cell.height); } }
    }, extra);
  },
  baris2(doc, label, nilai, x, y, w, opt = {}) {
    this.c(doc, 't', opt.warnaLabel || 'abu'); this.f(doc, opt.gayaLabel || 'normal', opt.ukuran || 8.6); doc.text(label, x, y);
    this.c(doc, 't', opt.warna || 'tinta'); this.f(doc, opt.gaya || 'bold', opt.ukuranNilai || opt.ukuran || 8.6); doc.text(nilai, x + w, y, { align: 'right' });
    return y + (opt.lh || 5.2);
  },

  /* ======================= INVOICE (A4 tegak, 1 halaman) ======================= */
  async invoice(a, cfgIn, paketList = []) {
    const cfg = this.cfg(cfgIn), doc = await this.baru({ format: 'a4', orientation: 'portrait' }), W = 210, H = 297, X = 16, LW = W - 2 * X;
    doc.setProperties({ title: 'Invoice ' + a.noInvoice, subject: a.namaAcara + ' — ' + a.customer, author: cfg.appNama });
    const status = a.batal ? 'DIBATALKAN' : a.status === 'LUNAS' ? 'LUNAS' : a.status === 'DP' ? 'DP' : 'BELUM LUNAS';
    let y = await this.kop(doc, cfg, { W, X, judul: 'INVOICE', no: 'No. ' + a.noInvoice, meta: ['Tanggal ' + tgl(a.tanggalInvoice, 'd MMMM yyyy'), a.jatuhTempo ? 'Jatuh tempo ' + tgl(a.jatuhTempo, 'd MMMM yyyy') : ''].filter(Boolean), status });
    /* dua kotak info sejajar */
    const gap = 6, bw = (LW - gap) / 2;
    const kiri = [['Nama', a.customer], a.noHp ? ['No. HP / WA', a.noHp] : null].filter(Boolean);
    const kanan = [['Acara', a.namaAcara], ['Tanggal acara', tgl(a.tanggalAcara, 'EEEE, d MMMM yyyy')], ['Lokasi', a.lokasi || '-']];
    this.f(doc, 'normal', 8.6);
    const tinggiIsi = (L) => L.reduce((t, r) => t + Math.min(2, doc.splitTextToSize(String(r[1]), bw - 36).length) * 3.8 + 1.6, 0);
    const bh = Math.max(24, 12 + Math.max(tinggiIsi(kiri) + 3, tinggiIsi(kanan)));
    this.kotak(doc, X, y, bw, bh); this.kotak(doc, X + bw + gap, y, bw, bh);
    this.label(doc, 'Ditagihkan kepada', X + 5, y + 6.4); this.label(doc, 'Detail acara', X + bw + gap + 5, y + 6.4);
    this.c(doc, 't', 'navy'); this.f(doc, 'bold', 12); doc.text(doc.splitTextToSize(a.customer, bw - 10)[0], X + 5, y + 13);
    let yk = y + 18.4;
    kiri.slice(1).forEach((r) => { this.c(doc, 't', 'abu'); this.f(doc, 'normal', 8); doc.text(r[0], X + 5, yk); this.c(doc, 't', 'tinta'); this.f(doc, 'bold', 8.6); doc.text(String(r[1]), X + 30, yk); yk += 5; });
    let yn = y + 12.6;
    kanan.forEach((r) => { this.c(doc, 't', 'abu'); this.f(doc, 'normal', 8); doc.text(r[0], X + bw + gap + 5, yn); const h = this.tulis(doc, r[1], X + bw + gap + 31, yn, bw - 36, { gaya: 'bold', ukuran: 8.6, maks: 2, lh: 3.8 }); yn += h + 1.6; });
    y += bh + 7;
    /* tabel item */
    const pk = {}; paketList.forEach((p) => { pk[p.id] = p; });
    const body = [];
    (a.items || []).forEach((i) => {
      body.push([{ content: i.nama, styles: { fontStyle: 'bold' } }, i.idPaket ? i.qty + ' paket' : fmtNum(i.qty), rp(i.harga), { content: rp(i.total), styles: { fontStyle: 'bold' } }]);
      const p = pk[i.idPaket]; if (p && p.isi && p.isi.length) body.push([{ content: 'Termasuk: ' + p.isi.join('  ·  '), colSpan: 4, styles: { fontSize: 7.4, fontStyle: 'italic', textColor: this.W.abu, cellPadding: { top: 0, bottom: 2.4, left: 3, right: 3 } } }]);
    });
    doc.autoTable(this.gayaTabel({
      startY: y, margin: { left: X, right: X }, head: [['Deskripsi', 'Jumlah', 'Harga', 'Total']], body,
      columnStyles: { 0: { cellWidth: 'auto' }, 1: { halign: 'center', cellWidth: 26 }, 2: { halign: 'right', cellWidth: 34 }, 3: { halign: 'right', cellWidth: 36 } },
      didParseCell: (d) => { if (d.section === 'head' && d.column.index > 0) d.cell.styles.halign = d.column.index === 1 ? 'center' : 'right'; }
    }));
    y = doc.lastAutoTable.finalY + 2;
    this.garis(doc, X, y, X + LW, 'garis', 0.4);
    y += 6;
    /* blok bawah: kiri pembayaran & ketentuan, kanan ringkasan */
    const kw = 98, kx = X + LW - 76, rw = 76;
    const yAwal = y;
    /* kanan — ringkasan */
    let yr = y + 2;
    yr = this.baris2(doc, 'Subtotal', rp(a.subtotal), kx, yr, rw);
    if (a.biayaTambahan) {
      yr = this.baris2(doc, 'Biaya tambahan', rp(a.biayaTambahan), kx, yr, rw);
      if (a.ketBiayaTambahan) { this.c(doc, 't', 'abu2'); this.f(doc, 'italic', 7); doc.text(doc.splitTextToSize(a.ketBiayaTambahan, rw - 4)[0], kx, yr - 2.2); yr += 2.4; }
    }
    yr += 1;
    this.c(doc, 'f', 'emas'); doc.roundedRect(kx - 3, yr - 4.6, rw + 3, 10, 2, 2, 'F');
    this.c(doc, 't', 'navy'); this.f(doc, 'bold', 8.4); doc.text('TOTAL TAGIHAN', kx, yr + 1.6, { charSpace: 0.4 }); this.f(doc, 'bold', 12); doc.text(rp(a.total), kx + rw - 3, yr + 1.9, { align: 'right' });
    yr += 10.4;
    const dibayar = num(a.dibayar), sisa = Math.max(0, num(a.total) - dibayar);
    yr = this.baris2(doc, 'Sudah dibayar', rp(dibayar), kx, yr, rw, { warna: dibayar ? 'hijau' : 'tinta' });
    yr = this.baris2(doc, 'Sisa tagihan', rp(sisa), kx, yr, rw, { warna: sisa ? 'merah' : 'hijau', ukuranNilai: 10 });
    if (a.dpPersen) { this.c(doc, 't', 'abu'); this.f(doc, 'italic', 7.4); doc.text('DP ' + fmtNum(a.dpPersen) + '% = ' + rp(a.dpNominal) + ' · pelunasan ' + rp(num(a.total) - num(a.dpNominal)), kx + rw, yr, { align: 'right' }); yr += 4; }
    /* kiri — pembayaran & ketentuan */
    const bk = cfg.bank || {};
    let yl = y;
    const bankH = 25;
    this.kotak(doc, X, yl, kw, bankH, { isi: 'ivory', garis: 'garis' });
    this.label(doc, 'Pembayaran transfer', X + 5, yl + 6.2);
    [['Bank', bk.bank], ['Atas nama', bk.atasNama], ['No. rekening', bk.noRek]].forEach((r, i) => { this.c(doc, 't', 'abu'); this.f(doc, 'normal', 8); doc.text(r[0], X + 5, yl + 11.4 + i * 4.6); this.c(doc, 't', 'navy'); this.f(doc, 'bold', i === 2 ? 9.6 : 8.8); doc.text(String(r[1] || '-'), X + 28, yl + 11.4 + i * 4.6); });
    yl += bankH + 5;
    const ket = (cfg.ketentuan || []).map((k) => String(k).replace(/\{DP\}/g, fmtNum(a.dpPersen))).slice(0, 5);
    if (ket.length) {
      this.label(doc, 'Ketentuan', X, yl); yl += 4.2;
      ket.forEach((k, i) => { this.c(doc, 't', 'emas'); this.f(doc, 'bold', 7.6); doc.text(String(i + 1) + '.', X, yl); const h = this.tulis(doc, k, X + 4.5, yl, kw - 5, { ukuran: 7.6, warna: 'abu', lh: 3.3 }); yl += h + 1; });
    }
    if (a.varian && a.varian.length) { yl += 2; this.label(doc, 'Request varian', X, yl); yl += 4.2; yl += this.tulis(doc, a.varian.map((v) => v.nama + ' ' + v.qty + ' cup').join(', '), X, yl, kw, { ukuran: 7.8, warna: 'tinta', lh: 3.4 }); }
    y = Math.max(yl, yr) + 6;
    if (cfg.terimaKasihInv) { this.c(doc, 't', 'navy'); this.f(doc, 'italic', 8.8); doc.text(doc.splitTextToSize(cfg.terimaKasihInv, LW - 70), X, y + 3); }
    /* tanda tangan kanan bawah */
    const yT = Math.max(y, H - 70);
    this.ttd(doc, cfg, X + LW - 32, yT, { judul: 'Hormat kami,', tanggal: tgl(a.tanggalInvoice, 'd MMMM yyyy') });
    if (a.batal) this.watermark(doc, 'DIBATALKAN', W, H);
    this.kaki(doc, cfg, W, H, X);
    return doc;
  },

  /* ======================= KWITANSI (A4 mendatar, "modern luxury receipt") ======================= */
  async kwitansi(b, a, cfgIn) {
    const cfg = this.cfg(cfgIn), doc = await this.baru({ format: 'a4', orientation: 'landscape' }), W = 297, H = 210;
    doc.setProperties({ title: 'Kwitansi ' + b.noKwitansi, subject: (b.jenis || '') + ' — ' + a.customer, author: cfg.appNama });
    this.kertas(doc, W, H, 'kertasIvory');
    /* bar aksen vertikal kiri */
    this.c(doc, 'f', 'navy'); doc.rect(12, 14, 3.2, H - 28, 'F');
    this.c(doc, 'f', 'emas'); doc.rect(16.6, 14, 1.1, H - 28, 'F');
    const X = 26, XR = W - 16;
    const aktif = (a.bayar || []).filter((x) => !x.batal), idx = aktif.findIndex((x) => x.id === b.id);
    const sebelum = aktif.slice(0, Math.max(0, idx)).reduce((s, x) => s + x.nominal, 0), sisa = Math.max(0, num(a.total) - sebelum - num(b.nominal));
    const status = b.batal ? 'DIBATALKAN' : sisa <= 0 ? 'LUNAS' : b.jenis === 'DP' ? 'DP' : 'BELUM LUNAS';
    let y = await this.kop(doc, cfg, { W, X, kanan: 16, judul: 'KWITANSI PEMBAYARAN', no: 'No. ' + b.noKwitansi, meta: ['Tanggal ' + tgl(b.tanggal, 'd MMMM yyyy')], status, logo: 26, kertas: 'kertasIvory' });
    /* kolom kiri */
    const LW = 160, RX = X + LW + 12, RW = XR - RX;
    this.label(doc, 'Sudah terima dari', X, y + 2);
    this.c(doc, 't', 'navy'); this.f(doc, 'bold', 18); doc.text(doc.splitTextToSize(a.customer, LW)[0], X, y + 10.5);
    this.garis(doc, X, y + 13.5, X + LW, 'garis', 0.3);
    y += 21;
    this.label(doc, 'Untuk pembayaran', X, y);
    y += 5;
    y += this.tulis(doc, b.untuk || '-', X, y, LW, { gaya: 'bold', ukuran: 10.4, warna: 'tinta', maks: 3, lh: 4.6 }) + 4;
    /* terbilang */
    this.f(doc, 'bolditalic', 10.2);
    const tb = doc.splitTextToSize(terbilang(b.nominal).replace(/^\w/, (c) => c.toUpperCase()), LW - 14);
    const th = tb.length * 4.6 + 12;
    this.kotak(doc, X, y, LW, th, { isi: 'ivory', garis: 'garis', r: 2.6 });
    this.label(doc, 'Terbilang', X + 6, y + 6);
    this.c(doc, 't', 'navy'); this.f(doc, 'bolditalic', 10.2); doc.text(tb, X + 6, y + 11.6);
    y += th + 7;
    /* grid rincian 2×2 */
    const cw = (LW - 6) / 2, chh = 15;
    const sel = [['Metode', b.metode || '-'], ['Tanggal bayar', tgl(b.tanggal, 'd MMMM yyyy')], ['Acara', a.namaAcara + ' · ' + tgl(a.tanggalAcara, 'd MMM yyyy')], ['Sisa tagihan', rp(sisa)]];
    sel.forEach((s, i) => {
      const cx = X + (i % 2) * (cw + 6), cy = y + Math.floor(i / 2) * (chh + 4);
      this.kotak(doc, cx, cy, cw, chh, { garis: 'garis', r: 2 });
      this.label(doc, s[0], cx + 4.5, cy + 5.4, { ukuran: 6.2 });
      this.c(doc, 't', i === 3 ? (sisa ? 'merah' : 'hijau') : 'navy'); this.f(doc, 'bold', 9.6); doc.text(doc.splitTextToSize(String(s[1]), cw - 9)[0], cx + 4.5, cy + 11.2);
    });
    /* kolom kanan: nominal utama */
    let yr = 50;
    this.c(doc, 'f', 'navy'); doc.roundedRect(RX, yr, RW, 30, 3, 3, 'F');
    this.c(doc, 'f', 'emas'); doc.rect(RX, yr + 26.5, RW, 3.5, 'F'); this.c(doc, 'f', 'navy'); doc.rect(RX, yr + 24, RW, 3, 'F');
    this.label(doc, 'Jumlah diterima', RX + 7, yr + 8.4, { warna: 'emasT' });
    this.c(doc, 't', 'putih'); this.f(doc, 'bold', 22); doc.text(rp(b.nominal), RX + 7, yr + 19.6);
    this.c(doc, 't', 'emasT'); this.f(doc, 'bold', 7.4); doc.text(String(b.jenis || 'Pembayaran').toUpperCase(), RX + RW - 7, yr + 8.4, { align: 'right', charSpace: 0.4 });
    yr += 38;
    yr = this.baris2(doc, 'Total tagihan', rp(a.total), RX, yr, RW);
    if (sebelum) yr = this.baris2(doc, 'Dibayar sebelumnya', rp(sebelum), RX, yr, RW);
    yr = this.baris2(doc, 'Pembayaran ini', rp(b.nominal), RX, yr, RW, { warna: 'hijau' });
    this.garis(doc, RX, yr - 2.6, RX + RW, 'garis', 0.3);
    yr = this.baris2(doc, 'Sisa tagihan', rp(sisa), RX, yr + 1.4, RW, { warna: sisa ? 'merah' : 'hijau', ukuranNilai: 10.4 });
    /* tanda tangan penerima */
    this.ttd(doc, cfg, RX + RW / 2, Math.max(yr + 8, H - 66), { judul: 'Penerima pembayaran,', tanggal: tgl(b.tanggal, 'd MMMM yyyy'), lebar: 56 });
    /* penutup */
    if (cfg.terimaKasihKw) { this.c(doc, 't', 'navy'); this.f(doc, 'italic', 9); doc.text(doc.splitTextToSize(cfg.terimaKasihKw, LW)[0], X, H - 22); }
    if (b.batal) this.watermark(doc, 'DIBATALKAN', W, H);
    this.kaki(doc, cfg, W, H, X, 16);
    return doc;
  },

  /* ======================= NOTA BELANJA (A5 tegak) ======================= */
  async notaBelanja(n) {
    const cfg = this.cfg(), doc = await this.baru({ format: 'a5', orientation: 'portrait' }), W = 148, H = 210, X = 11, LW = W - 2 * X;
    doc.setProperties({ title: 'Nota belanja ' + n.id, author: cfg.appNama });
    let y = await this.kop(doc, cfg, { W, X, y: 10, judul: 'NOTA BELANJA', no: n.id, meta: [tgl(n.tanggal, 'EEEE, d MMM yyyy')], status: n.batal ? 'DIBATALKAN' : '', logo: 17 });
    /* meta */
    const cw = (LW - 4) / 2;
    [['Tempat belanja', n.sumber || '-'], ['Dibayar dengan', n.metode || '-']].forEach((m, i) => {
      const cx = X + i * (cw + 4); this.kotak(doc, cx, y, cw, 12, { r: 1.8 });
      this.label(doc, m[0], cx + 3.5, y + 4.6, { ukuran: 5.8 }); this.c(doc, 't', 'navy'); this.f(doc, 'bold', 8.4); doc.text(doc.splitTextToSize(String(m[1]), cw - 7)[0], cx + 3.5, y + 9.4);
    });
    y += 17;
    const jenis = (j) => (j === 'Alat' ? 'Alat' : j === 'Bahan Ice' ? 'Ice' : 'Seduh');
    doc.autoTable(this.gayaTabel({
      startY: y, margin: { left: X, right: X }, head: [['Barang', 'Jenis', 'Qty', 'Harga', 'Total']],
      body: n.items.map((i) => [{ content: i.nama + (i.jenis === 'Alat' && i.sumberKas ? '\n' + 'dari ' + i.sumberKas : ''), styles: { fontStyle: 'bold' } }, jenis(i.jenis), fmtDec(i.qty) + ' ' + i.satuan, rp(i.harga), { content: rp(i.total), styles: { fontStyle: 'bold' } }]),
      styles: { font: this.F, fontSize: 7.6, cellPadding: { top: 1.8, bottom: 1.8, left: 2, right: 2 }, textColor: this.W.tinta, lineWidth: 0, valign: 'middle' },
      headStyles: { fillColor: this.W.navy, textColor: this.W.putih, fontStyle: 'bold', fontSize: 7.2 },
      columnStyles: { 1: { cellWidth: 13 }, 2: { halign: 'right', cellWidth: 19 }, 3: { halign: 'right', cellWidth: 21 }, 4: { halign: 'right', cellWidth: 23 } },
      didParseCell: (d) => { if (d.section === 'head' && d.column.index > 1) d.cell.styles.halign = 'right'; },
      didDrawPage: (d) => { if (d.pageNumber > 1) { this.c(doc, 't', 'abu'); this.f(doc, 'normal', 7); doc.text(n.id + ' · lanjutan', X, 8); } }
    }));
    y = doc.lastAutoTable.finalY + 2;
    this.garis(doc, X, y, X + LW, 'garis', 0.35);
    y += 5;
    if (y > H - 52) { doc.addPage(); this.c(doc, 't', 'abu'); this.f(doc, 'normal', 7); doc.text(n.id + ' · lanjutan', X, 8); y = 16; }
    const rx = X + LW - 70, rw = 70;
    [['Bahan Seduh · Kas Seduh', n.bahanS], ['Bahan Ice · Kas Ice', n.bahanI], ['Alat (aset)' + (n.items.some((i) => i.jenis === 'Alat' && i.sumberKas === 'Dana Aset') ? ' · Dana Aset' : ''), n.alat]].filter((s) => s[1]).forEach((s) => { y = this.baris2(doc, s[0], rp(s[1]), rx, y, rw, { ukuran: 7.6, lh: 4.6 }); });
    this.c(doc, 'f', 'emas'); doc.roundedRect(rx - 2.5, y - 3.6, rw + 2.5, 8.6, 1.8, 1.8, 'F');
    this.c(doc, 't', 'navy'); this.f(doc, 'bold', 7.6); doc.text('TOTAL NOTA', rx, y + 1.6, { charSpace: 0.4 }); this.f(doc, 'bold', 10.4); doc.text(rp(n.total), rx + rw - 2.5, y + 1.8, { align: 'right' });
    y += 11;
    if (n.catatan) { this.label(doc, 'Catatan', X, y, { ukuran: 6 }); y += 4; y += this.tulis(doc, n.catatan, X, y, LW, { ukuran: 8, warna: 'tinta', lh: 3.5 }) + 2; }
    this.c(doc, 't', 'abu'); this.f(doc, 'normal', 7); doc.text(doc.splitTextToSize('Dicatat oleh ' + (n.oleh || '-') + (n.dibuat ? ' · ' + tgl(n.dibuat, 'd MMM yyyy HH:mm') : '') + (n.diubah ? ' · diubah ' + (n.diubahOleh || '') : ''), LW), X, y + 2);
    if (n.batal) { this.watermark(doc, 'DIBATALKAN', W, H); this.c(doc, 't', 'merah'); this.f(doc, 'normal', 8); doc.text('Alasan: ' + (n.alasanBatal || '-'), W / 2, H - 22, { align: 'center', maxWidth: LW }); }
    this.kaki(doc, cfg, W, H, X);
    return doc;
  },

  /* ======================= LAPORAN TABEL (semua unduhan PDF laporan) =======================
     bagian: [{ judul, sub, warna: 'emas'|'ice'|'navy', kolom, baris, ringkasan }] → disusun vertikal (atas → bawah) */
  async laporan(judul, bagian, ringkasanAkhir, opsi = {}) {
    const lebar = Math.max(...bagian.map((b) => b.kolom.length));
    const cfg = this.cfg(), doc = await this.baru({ format: 'a4', orientation: opsi.landscape || lebar > 6 ? 'landscape' : 'portrait' });
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), X = 14;
    doc.setProperties({ title: judul, author: cfg.appNama });
    let y = await this.kop(doc, cfg, { W, X, y: 10, judul: 'LAPORAN', no: judul, meta: ['Dibuat ' + tgl(hariIni(), 'd MMMM yyyy') + ' ' + jamKini() + ' ' + ((Store.app || {}).zona || 'WITA') + (Store.me ? ' · ' + Store.me.nama : '')], logo: 18 });
    const ICE = [47, 110, 143];
    bagian.forEach((b, bi) => {
      if (bagian.length > 1 || b.judul) {
        if (y > H - 40) { doc.addPage(); y = 16; }
        const w = b.warna === 'ice' ? ICE : b.warna === 'navy' ? this.W.navy : this.W.emas;
        doc.setFillColor(w[0], w[1], w[2]); doc.rect(X, y - 4.2, 1.6, 6.4, 'F');
        this.c(doc, 't', 'navy'); this.f(doc, 'bold', 11); doc.text(b.judul || '', X + 4, y + 0.6);
        const wJ = doc.getTextWidth(b.judul || '');
        if (b.sub) { this.c(doc, 't', 'abu'); this.f(doc, 'normal', 7.6); doc.text(b.sub, X + 4 + wJ + 3.5, y + 0.4); }
        y += 4;
      }
      const kolom = b.kolom;
      doc.autoTable(this.gayaTabel({
        startY: y, margin: { left: X, right: X, top: 14, bottom: 18 },
        head: [kolom.map((k) => k.l)], body: b.baris.length ? b.baris.map((r) => kolom.map((k) => (r._judul ? (k === kolom[0] ? { content: r._judul, colSpan: kolom.length, styles: { fontStyle: 'bold', fillColor: this.W.ivory, textColor: this.W.navy } } : null) : teksSel(k, r))).filter((c) => c !== null)) : [[{ content: 'Tidak ada data pada rentang ini.', colSpan: kolom.length, styles: { textColor: this.W.abu, fontStyle: 'italic' } }]],
        styles: { font: this.F, fontSize: kolom.length > 9 ? 7 : 7.8, cellPadding: { top: 1.8, bottom: 1.8, left: 2.2, right: 2.2 }, textColor: this.W.tinta, lineWidth: 0, valign: 'middle' },
        headStyles: { fillColor: b.warna === 'ice' ? ICE : this.W.navy, textColor: this.W.putih, fontStyle: 'bold', fontSize: kolom.length > 9 ? 6.8 : 7.4 },
        columnStyles: Object.fromEntries(kolom.map((k, i) => [i, k.t === 'rp' || k.t === 'num' ? { halign: 'right' } : {}])),
        didParseCell: (d) => { if (d.section === 'head' && (kolom[d.column.index] || {}).t && /rp|num/.test(kolom[d.column.index].t)) d.cell.styles.halign = 'right'; }
      }));
      y = doc.lastAutoTable.finalY + 4;
      if (b.ringkasan && b.ringkasan.length) {
        const rw = Math.min(110, W - 2 * X), rx = W - X - rw;
        b.ringkasan.forEach((r) => { if (y > H - 22) { doc.addPage(); y = 16; } y = this.baris2(doc, String(r[0]), String(r[1]), rx, y + 1, rw, { ukuran: 8, lh: 4.6 }) - 1; });
        y += 2;
      }
      y += bi < bagian.length - 1 ? 6 : 2;
    });
    if (ringkasanAkhir && ringkasanAkhir.length) {
      if (y > H - 20 - ringkasanAkhir.length * 6) { doc.addPage(); y = 16; }
      const rw = Math.min(120, W - 2 * X), rx = W - X - rw;
      this.kotak(doc, rx - 4, y - 1, rw + 8, ringkasanAkhir.length * 5.4 + 6, { isi: 'ivory', garis: 'garis' });
      y += 4.4;
      ringkasanAkhir.forEach((r, i) => { y = this.baris2(doc, String(r[0]), String(r[1]), rx, y, rw, { ukuran: 8.4, lh: 5.4, warna: i === ringkasanAkhir.length - 1 ? 'navy' : 'tinta' }); });
    }
    this.kaki(doc, cfg, W, H, X);
    return doc;
  }
};
