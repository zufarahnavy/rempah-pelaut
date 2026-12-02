/* =====================================================================
   Dokumen PDF buatan browser (jsPDF, tanpa server):
   Invoice pesanan acara (A4 tegak), Kwitansi pembayaran (A4 mendatar), Nota belanja (A5).
   Gaya: navy · emas · krem seperti contoh invoice & kwitansi Minuman Rempah Pelaut,
   digambar ulang rapi (tanpa ilustrasi kapal/peta) agar ringan dan cepat dibuat.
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
  W: { navy: [23, 37, 74], navy2: [36, 55, 104], emas: [214, 160, 46], emasT: [250, 222, 150], krem: [253, 247, 233], krem2: [246, 236, 210], tinta: [33, 30, 26], abu: [110, 104, 94], merah: [190, 38, 38], hijau: [22, 128, 74], putih: [255, 255, 255] },
  c(doc, jenis, w) { const x = this.W[w]; if (jenis === 'f') doc.setFillColor(x[0], x[1], x[2]); else if (jenis === 'd') doc.setDrawColor(x[0], x[1], x[2]); else doc.setTextColor(x[0], x[1], x[2]); },
  f(doc, gaya = 'normal', ukuran = 10, keluarga = 'helvetica') { doc.setFont(keluarga, gaya); doc.setFontSize(ukuran); },
  async baru(opsi) { await Lib.pdf(); return new window.jspdf.jsPDF(Object.assign({ unit: 'mm', compress: true }, opsi)); },
  cfg(c) { const a = Store.app || {}; c = c || {}; return Object.assign({ appNama: a.nama || 'Minuman Rempah Pelaut', tagline: a.tagline || '', kota: a.kota || 'Berau', alamat: a.lokasi || '', motto: '', wa: '', tiktok: '', bank: {}, ketentuan: [], ttdNama: '', ttdJabatan: '' }, c); },
  /* Lambang roda kemudi (vektor) */
  roda(doc, cx, cy, r, warna = 'emas', tebal = 0.9) {
    this.c(doc, 'd', warna); this.c(doc, 'f', warna); doc.setLineWidth(tebal);
    doc.circle(cx, cy, r * 0.62, 'S'); doc.circle(cx, cy, r * 0.5, 'S'); doc.circle(cx, cy, r * 0.13, 'F');
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a);
      doc.line(cx + ca * r * 0.13, cy + sa * r * 0.13, cx + ca * r * 0.98, cy + sa * r * 0.98);
      doc.circle(cx + ca * r * 0.98, cy + sa * r * 0.98, r * 0.075, 'F');
    }
  },
  /* Jangkar kecil (vektor) */
  jangkar(doc, cx, cy, s, warna = 'emas') {
    this.c(doc, 'd', warna); doc.setLineWidth(s * 0.09);
    doc.circle(cx, cy - s * 0.42, s * 0.1, 'S'); doc.line(cx, cy - s * 0.32, cx, cy + s * 0.42); doc.line(cx - s * 0.22, cy - s * 0.18, cx + s * 0.22, cy - s * 0.18);
    const n = 10, rx = s * 0.36; let px = cx - rx, py = cy + s * 0.08;
    for (let i = 1; i <= n; i++) { const a = Math.PI - (i / n) * Math.PI; const x = cx + Math.cos(a) * rx, y = cy + s * 0.08 + Math.sin(a) * s * 0.34; doc.line(px, py, x, y); px = x; py = y; }
  },
  bingkai(doc, W, H) {
    this.c(doc, 'f', 'krem'); doc.rect(0, 0, W, H, 'F');
    this.c(doc, 'd', 'emas'); doc.setLineWidth(1.1); doc.roundedRect(4, 4, W - 8, H - 8, 3, 3, 'S');
    doc.setLineWidth(0.3); doc.roundedRect(5.8, 5.8, W - 11.6, H - 11.6, 2.4, 2.4, 'S');
  },
  /* Kepala merek: pita navy, roda kemudi, nama besar, tagline di pita emas */
  kop(doc, cfg, { x = 9, y = 9, w, h = 34, besar = 25 } = {}) {
    this.c(doc, 'f', 'navy'); doc.roundedRect(x, y, w, h, 3, 3, 'F');
    this.c(doc, 'd', 'emas'); doc.setLineWidth(0.6); doc.roundedRect(x + 1.4, y + 1.4, w - 2.8, h - 2.8, 2.4, 2.4, 'S');
    this.roda(doc, x + 15, y + h / 2, h * 0.36); this.roda(doc, x + w - 15, y + h / 2, h * 0.36);
    const kata = String(cfg.appNama || '').trim().split(/\s+/), akhir = kata.length > 1 ? kata.pop() : kata[0], awal = kata.length && kata[0] !== akhir ? kata.join(' ') : '';
    const cx = x + w / 2;
    if (awal) { this.c(doc, 't', 'emasT'); this.f(doc, 'bold', 11.5, 'times'); doc.text(awal.toUpperCase(), cx, y + 9.2, { align: 'center', charSpace: 0.6 }); }
    this.c(doc, 't', 'emas'); this.f(doc, 'bold', besar, 'times'); doc.text(akhir.toUpperCase(), cx, y + (awal ? 9.2 + besar * 0.36 : h / 2 + besar * 0.14), { align: 'center', charSpace: 1 });
    if (cfg.tagline) {
      const T = cfg.tagline.toUpperCase(), maks = w - 62; let uk = 6.6;
      this.f(doc, 'bold', uk); const lebar = doc.getTextWidth(T); if (lebar > maks) { uk = Math.max(4.2, uk * maks / lebar); doc.setFontSize(uk); }
      const tw = Math.min(maks + 6, doc.getTextWidth(T) + 10), ty = y + h - 8.2;
      this.c(doc, 'f', 'emas'); doc.roundedRect(cx - tw / 2, ty, tw, 5.4, 1.2, 1.2, 'F');
      this.c(doc, 't', 'navy'); doc.text(T, cx, ty + 3.75, { align: 'center' });
    }
    return y + h;
  },
  /* Pita judul dokumen (navy, tepi emas) */
  pita(doc, teks, cx, y, { ukuran = 14, lebar } = {}) {
    this.f(doc, 'bold', ukuran, 'times'); const w = lebar || doc.getTextWidth(teks) + 22, h = ukuran * 0.62;
    this.c(doc, 'f', 'emas'); doc.triangle(cx - w / 2 - 6, y + h / 2, cx - w / 2 + 1, y - 0.6, cx - w / 2 + 1, y + h + 0.6, 'F'); doc.triangle(cx + w / 2 + 6, y + h / 2, cx + w / 2 - 1, y - 0.6, cx + w / 2 - 1, y + h + 0.6, 'F');
    doc.roundedRect(cx - w / 2 - 0.8, y - 0.8, w + 1.6, h + 1.6, 1.6, 1.6, 'F');
    this.c(doc, 'f', 'navy'); doc.roundedRect(cx - w / 2, y, w, h, 1.3, 1.3, 'F');
    this.c(doc, 't', 'krem'); doc.text(teks, cx, y + h * 0.7, { align: 'center', charSpace: 0.5 });
    return y + h;
  },
  /* Judul seksi: pita navy kecil di tengah + garis emas ke kiri-kanan */
  seksi(doc, teks, x, y, w) {
    this.f(doc, 'bold', 9.6, 'times'); const tw = doc.getTextWidth(teks) + 14, cx = x + w / 2;
    this.c(doc, 'd', 'emas'); doc.setLineWidth(0.5); doc.line(x, y + 2.8, cx - tw / 2 - 2, y + 2.8); doc.line(cx + tw / 2 + 2, y + 2.8, x + w, y + 2.8);
    this.c(doc, 'f', 'emas'); doc.roundedRect(cx - tw / 2 - 0.6, y - 0.6, tw + 1.2, 6.8, 1.4, 1.4, 'F');
    this.c(doc, 'f', 'navy'); doc.roundedRect(cx - tw / 2, y, tw, 5.6, 1.1, 1.1, 'F');
    this.c(doc, 't', 'krem'); doc.text(teks, cx, y + 4, { align: 'center', charSpace: 0.3 });
    return y + 8.5;
  },
  kotak(doc, x, y, w, h, isi = 'putih') { this.c(doc, 'f', isi); this.c(doc, 'd', 'emas'); doc.setLineWidth(0.35); doc.roundedRect(x, y, w, h, 2, 2, 'FD'); },
  baris(doc, label, nilai, x, y, { lebarLabel = 30, ukuran = 9, tebalNilai = true, maks = 80 } = {}) {
    this.c(doc, 't', 'tinta'); this.f(doc, 'bold', ukuran); doc.text(label, x, y);
    doc.text(':', x + lebarLabel, y); this.f(doc, tebalNilai ? 'bold' : 'normal', ukuran);
    const L = doc.splitTextToSize(String(nilai || '-'), maks); doc.text(L, x + lebarLabel + 3, y);
    return y + Math.max(1, L.length) * ukuran * 0.42 + 1.6;
  },
  status(doc, teks, x, y) {
    const w = this.W, warna = /LUNAS/.test(teks) && !/BELUM/.test(teks) ? w.hijau : /DP|CICIL/.test(teks) ? w.emas : w.merah;
    this.f(doc, 'bold', 8.6); const tw = doc.getTextWidth(teks) + 8;
    doc.setFillColor(warna[0], warna[1], warna[2]); doc.roundedRect(x, y - 4, tw, 5.8, 2.9, 2.9, 'F');
    this.c(doc, 't', 'putih'); doc.text(teks, x + tw / 2, y + 0.2, { align: 'center' });
    return x + tw;
  },
  kaki(doc, cfg, W, H) {
    const y = H - 15;
    this.c(doc, 'f', 'navy'); doc.rect(4.6, y, W - 9.2, 10.4, 'F');
    this.c(doc, 'd', 'emas'); doc.setLineWidth(0.5); doc.line(4.6, y, W - 4.6, y);
    const isi = [cfg.alamat, cfg.wa ? 'WA ' + cfg.wa : '', cfg.tiktok ? 'TikTok @' + String(cfg.tiktok).replace(/^@/, '') : ''].filter(Boolean);
    this.f(doc, 'bold', 8); this.c(doc, 't', 'krem');
    const lebar = (W - 20) / Math.max(1, isi.length);
    isi.forEach((t, i) => { const cx = 10 + lebar * i + lebar / 2; this.c(doc, 'f', 'emas'); doc.circle(cx - doc.getTextWidth(t) / 2 - 3, y + 5.2, 1.1, 'F'); this.c(doc, 't', 'krem'); doc.text(t, cx, y + 6.4, { align: 'center', maxWidth: lebar - 6 }); });
  },
  ttd(doc, cfg, x, y, { judul = 'Hormat kami,', jabatan } = {}) {
    this.c(doc, 't', 'tinta'); this.f(doc, 'normal', 9); doc.text(judul, x, y, { align: 'center' });
    if (jabatan || cfg.ttdJabatan) { this.f(doc, 'bold', 8.6); doc.text(jabatan || cfg.ttdJabatan, x, y + 4.4, { align: 'center' }); }
    this.f(doc, 'bold', 10.5, 'times'); doc.text('(' + (cfg.ttdNama || '................................') + ')', x, y + 21, { align: 'center' });
    this.c(doc, 'd', 'emas'); doc.setLineWidth(0.3); doc.line(x - 26, y + 22.6, x + 26, y + 22.6);
  },
  motto(doc, cfg, x, y, w) {
    if (!cfg.motto) return;
    this.f(doc, 'bolditalic', 8.4, 'times'); const tw = Math.min(w, doc.getTextWidth(cfg.motto) + 12);
    this.c(doc, 'f', 'emas'); doc.roundedRect(x, y, tw, 6.2, 1.4, 1.4, 'F');
    this.c(doc, 't', 'navy'); doc.text(cfg.motto, x + tw / 2, y + 4.3, { align: 'center', maxWidth: tw - 4 });
  },
  nama(a, b) { return String(a || '').replace(/[^\w.-]+/g, '_') + (b ? '_' + String(b).replace(/[^\w.-]+/g, '_') : '') + '.pdf'; },

  /* ======================= INVOICE (A4 tegak, muat 1 halaman) ======================= */
  async invoice(a, cfgIn, paketList = []) {
    const cfg = this.cfg(cfgIn), doc = await this.baru({ format: 'a4', orientation: 'portrait' }), W = 210, H = 297, X = 12, LW = W - 24;
    doc.setProperties({ title: 'Invoice ' + a.noInvoice, subject: a.namaAcara + ' — ' + a.customer, author: cfg.appNama });
    this.bingkai(doc, W, H);
    let y = this.kop(doc, cfg, { x: 9, y: 9, w: W - 18, h: 29, besar: 23 }) + 4;
    y = this.pita(doc, 'INVOICE PEMBAYARAN', W / 2, y, { ukuran: 14 }) + 3.5;
    /* nomor, tanggal, jatuh tempo */
    this.kotak(doc, X, y, LW, 11.5);
    const kol = [['No. Invoice', a.noInvoice], ['Tanggal', tgl(a.tanggalInvoice, 'dd/MM/yyyy')], ['Jatuh Tempo', a.jatuhTempo ? tgl(a.jatuhTempo, 'dd/MM/yyyy') : '-']];
    kol.forEach((k, i) => { const x0 = X + i * LW / 3 + 6; this.c(doc, 'f', 'navy'); doc.roundedRect(x0, y + 2.8, 6, 6, 1, 1, 'F'); this.c(doc, 'd', 'emas'); doc.setLineWidth(0.4); doc.line(x0 + 1.5, y + 4.8, x0 + 4.5, y + 4.8); doc.line(x0 + 1.5, y + 6.4, x0 + 4.5, y + 6.4); this.c(doc, 't', 'tinta'); this.f(doc, 'bold', 8.2); doc.text(k[0] + ' :', x0 + 8.5, y + 5); this.f(doc, 'bold', 9.4); doc.text(String(k[1]), x0 + 8.5, y + 9.1); if (i) { this.c(doc, 'd', 'emas'); doc.setLineWidth(0.3); doc.line(X + i * LW / 3, y + 2.4, X + i * LW / 3, y + 9.2); } });
    y += 15.5;
    /* informasi customer — dua kolom */
    y = this.seksi(doc, 'INFORMASI CUSTOMER', X, y, LW);
    const kiri = [['Nama Customer', a.customer], ['Nama Acara', a.namaAcara], ['Tanggal Acara', tgl(a.tanggalAcara, 'EEEE, d MMMM yyyy')]];
    const kanan = [['Lokasi Acara', a.lokasi || '-']]; if (a.noHp) kanan.push(['No. HP / WA', a.noHp]);
    let yk = y + 4.2, yn = y + 4.2; const half = (LW - 6) / 2;
    kiri.forEach((r) => { this.c(doc, 'f', 'emas'); doc.circle(X + 2.5, yk - 1.2, 0.9, 'F'); yk = this.baris(doc, r[0], r[1], X + 5, yk, { lebarLabel: 27, ukuran: 9.2, maks: half - 34 }); });
    kanan.forEach((r) => { this.c(doc, 'f', 'emas'); doc.circle(X + half + 8.5, yn - 1.2, 0.9, 'F'); yn = this.baris(doc, r[0], r[1], X + half + 11, yn, { lebarLabel: 24, ukuran: 9.2, maks: half - 38 }); });
    y = Math.max(yk, yn) + 1.5;
    /* rincian pesanan */
    y = this.seksi(doc, 'RINCIAN PESANAN', X, y, LW);
    const dipilih = {}; (a.items || []).forEach((i) => { if (i.idPaket) dipilih[i.idPaket] = true; });
    const pk = {}; paketList.forEach((p) => { pk[p.id] = p; });
    const body = [];
    (a.items || []).forEach((i) => {
      body.push([i.nama, (i.idPaket ? i.qty + ' Paket' : fmtNum(i.qty)), rp(i.harga), rp(i.total)]);
      const p = pk[i.idPaket]; if (p && p.isi && p.isi.length) body.push([{ content: 'Termasuk: ' + p.isi.join(' • '), colSpan: 4, styles: { fontSize: 7.2, fontStyle: 'italic', textColor: this.W.abu, cellPadding: { top: 0.3, bottom: 1.4, left: 3, right: 3 } } }]);
    });
    const lain = paketList.filter((p) => p.aktif && !dipilih[p.id]);
    if (lain.length && lain.length + (a.items || []).length <= 4) lain.forEach((p) => body.push([p.nama, '-', '-', '-']));
    doc.autoTable({
      startY: y, margin: { left: X, right: X }, theme: 'grid', head: [['Deskripsi', 'Jumlah', 'Harga', 'Total']], body,
      styles: { font: 'helvetica', fontSize: 9.2, cellPadding: 1.7, textColor: this.W.tinta, lineColor: this.W.emas, lineWidth: 0.25, fillColor: this.W.putih },
      headStyles: { fillColor: this.W.navy, textColor: this.W.emasT, fontStyle: 'bold', halign: 'center', font: 'times', fontSize: 9.8 },
      columnStyles: { 0: { cellWidth: 'auto', fontStyle: 'bold' }, 1: { halign: 'center', cellWidth: 30 }, 2: { halign: 'center', cellWidth: 40 }, 3: { halign: 'center', cellWidth: 40, fontStyle: 'bold' } }
    });
    y = doc.lastAutoTable.finalY + 2;
    /* subtotal & total (kanan) + request varian (kiri) */
    const bw = 92, bx = X + LW - bw;
    if (a.varian && a.varian.length) { this.c(doc, 't', 'tinta'); this.f(doc, 'bold', 8.2); doc.text('Request varian:', X + 1, y + 5); this.f(doc, 'normal', 8.2); doc.text(doc.splitTextToSize(a.varian.map((v) => v.nama + ' ' + v.qty + ' cup').join(', '), LW - bw - 8), X + 1, y + 9); }
    this.kotak(doc, bx, y + 1, bw, 21);
    let yt = y + 6;
    [['Subtotal', rp(a.subtotal)], ['Biaya Tambahan' + (a.ketBiayaTambahan ? ' (' + a.ketBiayaTambahan + ')' : ''), rp(a.biayaTambahan)]].forEach((r) => { this.c(doc, 't', 'tinta'); this.f(doc, 'bold', 8.6); doc.text(doc.splitTextToSize(r[0], 50)[0], bx + 4, yt); doc.text(':', bx + 54, yt); doc.text(r[1], bx + bw - 4, yt, { align: 'right' }); yt += 4.8; });
    this.c(doc, 'f', 'navy'); doc.roundedRect(bx + 2, yt - 1.8, bw - 4, 7.6, 1.4, 1.4, 'F'); this.c(doc, 'f', 'emas'); doc.roundedRect(bx + 56, yt - 1, bw - 59, 6, 1.2, 1.2, 'F');
    this.c(doc, 't', 'emasT'); this.f(doc, 'bold', 9.6, 'times'); doc.text('TOTAL PEMBAYARAN', bx + 5, yt + 3.4); this.c(doc, 't', 'navy'); this.f(doc, 'bold', 10.6, 'times'); doc.text(rp(a.total), bx + bw - 5, yt + 3.5, { align: 'right' });
    y += 26;
    /* rincian pembayaran & transfer */
    const dp = a.dpPersen, dpN = a.dpNominal, sisaN = a.total - dpN;
    const bayar = (a.bayar || []).filter((b) => !b.batal), tinggi = bayar.length ? 28 : 21;
    const yb = y; let yl = this.seksi(doc, 'RINCIAN PEMBAYARAN', X, yb, half);
    this.kotak(doc, X, yl - 1.5, half, tinggi);
    yl += 3.4;
    const opsiB = { lebarLabel: 26, ukuran: 8.8 };
    yl = this.baris(doc, 'DP ' + fmtNum(dp) + '%', rp(dpN), X + 4, yl, opsiB);
    yl = this.baris(doc, 'Pelunasan ' + fmtNum(100 - dp) + '%', rp(sisaN), X + 4, yl, opsiB);
    if (bayar.length) { yl = this.baris(doc, 'Sudah dibayar', rp(a.dibayar), X + 4, yl, opsiB); yl = this.baris(doc, 'Sisa tagihan', rp(a.sisa), X + 4, yl, opsiB); }
    this.c(doc, 't', 'tinta'); this.f(doc, 'bold', 8.8); doc.text('Status Pembayaran :', X + 4, yl + 1);
    this.status(doc, a.status === 'DP' ? 'DP DITERIMA' : a.status === 'LUNAS' ? 'LUNAS' : 'BELUM LUNAS', X + 36, yl + 1);
    let yr = this.seksi(doc, 'INFORMASI TRANSFER', X + half + 6, yb, half);
    this.kotak(doc, X + half + 6, yr - 1.5, half, tinggi);
    yr += 4; const bk = cfg.bank || {}, bxx = X + half + 6;
    this.c(doc, 'f', 'navy'); doc.roundedRect(bxx + 4, yr - 1.5, 9, 12, 1.4, 1.4, 'F'); this.c(doc, 'f', 'emas'); doc.rect(bxx + 6, yr + 1.5, 5, 1.2, 'F'); doc.rect(bxx + 6, yr + 4.5, 5, 1.2, 'F');
    const opsiT = { lebarLabel: 22, ukuran: 8.8, maks: half - 44 };
    yr = this.baris(doc, 'Bank', bk.bank, bxx + 17, yr, opsiT);
    yr = this.baris(doc, 'Atas Nama', bk.atasNama, bxx + 17, yr, opsiT);
    yr = this.baris(doc, 'No. Rekening', bk.noRek, bxx + 17, yr, opsiT);
    y = yb + 8.5 + tinggi + 1.5;
    /* ketentuan */
    const ket = (cfg.ketentuan || []).map((k) => String(k).replace(/\{DP\}/g, fmtNum(dp)));
    if (ket.length) {
      y = this.seksi(doc, 'KETENTUAN PEMBAYARAN', X, y, LW);
      this.f(doc, 'normal', 8.3);
      const L = ket.map((k) => doc.splitTextToSize(k, LW - 16)), tk = L.reduce((t, l) => t + l.length * 3.4 + 0.9, 0);
      this.kotak(doc, X, y - 1.5, LW, tk + 3.2);
      let yk2 = y + 2.6;
      L.forEach((l, i) => { this.c(doc, 'f', 'emas'); doc.circle(X + 5, yk2 - 1.1, 1.8, 'F'); this.c(doc, 't', 'navy'); this.f(doc, 'bold', 7); doc.text(String(i + 1), X + 5, yk2, { align: 'center' }); this.c(doc, 't', 'tinta'); this.f(doc, 'normal', 8.3); doc.text(l, X + 9, yk2); yk2 += l.length * 3.4 + 0.9; });
      y += tk + 4;
    }
    if (y > H - 50) { this.kaki(doc, cfg, W, H); doc.addPage(); this.bingkai(doc, W, H); y = 16; }
    /* penutup */
    if (cfg.terimaKasihInv) { this.c(doc, 't', 'navy'); this.f(doc, 'bolditalic', 9.6, 'times'); doc.text(cfg.terimaKasihInv, W / 2, y + 2.4, { align: 'center', maxWidth: LW }); }
    const yp = y + 6;
    this.roda(doc, X + 8, yp + 8.5, 7, 'navy', 0.6);
    this.c(doc, 't', 'navy'); this.f(doc, 'bold', 12, 'times'); doc.text(cfg.appNama.toUpperCase(), X + 18, yp + 7);
    this.motto(doc, cfg, X + 18, yp + 9.4, 92);
    this.ttd(doc, cfg, X + LW - 32, yp + 1.5);
    this.kaki(doc, cfg, W, H);
    return doc;
  },

  /* ======================= KWITANSI (A4 mendatar) ======================= */
  async kwitansi(b, a, cfgIn) {
    const cfg = this.cfg(cfgIn), doc = await this.baru({ format: 'a4', orientation: 'landscape' }), W = 297, H = 210, X = 14;
    doc.setProperties({ title: 'Kwitansi ' + b.noKwitansi, subject: b.jenis + ' — ' + a.customer, author: cfg.appNama });
    this.bingkai(doc, W, H);
    /* kepala */
    this.c(doc, 'f', 'navy'); doc.roundedRect(9, 9, W - 18, 30, 3, 3, 'F'); this.c(doc, 'd', 'emas'); doc.setLineWidth(0.6); doc.roundedRect(10.4, 10.4, W - 20.8, 27.2, 2.4, 2.4, 'S');
    this.roda(doc, 26, 24, 11); this.roda(doc, W - 26, 24, 11);
    this.c(doc, 't', 'emas'); this.f(doc, 'bold', 25, 'times'); doc.text(cfg.appNama.toUpperCase(), W / 2, 24.5, { align: 'center', charSpace: 0.8 });
    if (cfg.tagline) { this.c(doc, 't', 'emasT'); this.f(doc, 'italic', 11, 'times'); doc.text(cfg.tagline, W / 2, 32.5, { align: 'center' }); }
    /* judul & nomor */
    this.pita(doc, 'KWITANSI PEMBAYARAN', 92, 45, { ukuran: 17, lebar: 118 });
    this.kotak(doc, 186, 44.5, 97, 11);
    this.c(doc, 't', 'tinta'); this.f(doc, 'bold', 10); doc.text('No. Kwitansi :', 190, 51.6); this.f(doc, 'bold', 11); doc.text(b.noKwitansi, 279, 51.6, { align: 'right' });
    /* kolom kiri */
    const LX = X + 2, LV = LX + 40, LWv = 122;
    let y = 70;
    const garis = (yy, x1, x2) => { this.c(doc, 'd', 'abu'); doc.setLineWidth(0.2); doc.setLineDashPattern([0.8, 0.8], 0); doc.line(x1, yy, x2, yy); doc.setLineDashPattern([], 0); };
    const label = (t, yy) => { this.c(doc, 't', 'tinta'); this.f(doc, 'bold', 10.4, 'times'); doc.text(t, LX, yy); doc.text(':', LV - 3, yy); };
    label('Telah diterima dari', y); this.c(doc, 't', 'navy'); this.f(doc, 'bold', 16, 'times'); doc.text(a.customer, LV, y + 0.4, { maxWidth: LWv }); garis(y + 2, LV, LV + LWv);
    y += 13.5; label('Uang sejumlah', y);
    this.c(doc, 'f', 'emas'); doc.roundedRect(LV - 1, y - 6.4, LWv * 0.7, 9.2, 1.6, 1.6, 'F'); this.c(doc, 't', 'navy'); this.f(doc, 'bold', 17, 'times'); doc.text(rp(b.nominal), LV + 3, y + 0.8);
    y += 12.5; label('Terbilang', y);
    const tb = doc.splitTextToSize(terbilang(b.nominal).toUpperCase(), LWv - 6); this.f(doc, 'bold', 10.4);
    const tH = Math.max(1, doc.splitTextToSize(terbilang(b.nominal).toUpperCase(), LWv - 6).length) * 4.4 + 3;
    this.c(doc, 'f', 'emasT'); doc.roundedRect(LV - 1, y - 4.6, LWv, tH, 1.4, 1.4, 'F'); this.c(doc, 't', 'navy'); this.f(doc, 'bold', 10.4); doc.text(tb, LV + 2, y);
    y += tH + 5.5; label('Untuk pembayaran', y);
    this.c(doc, 't', 'navy'); this.f(doc, 'bold', 9.8); const ut = doc.splitTextToSize(String(b.untuk || '').toUpperCase(), LWv); doc.text(ut, LV, y); y += (ut.length - 1) * 4.2; garis(y + 1.8, LV, LV + LWv);
    y += 10;
    [['Nama Acara', a.namaAcara], ['Tanggal Acara', tgl(a.tanggalAcara, 'd MMM yyyy')], ['Lokasi Acara', a.lokasi || '-']].forEach((r) => {
      this.c(doc, 'f', 'navy'); doc.roundedRect(LX, y - 3.6, 4.4, 4.4, 0.8, 0.8, 'F');
      this.c(doc, 't', 'tinta'); this.f(doc, 'bold', 10.4, 'times'); doc.text(r[0], LX + 6.4, y); doc.text(':', LV - 3, y);
      this.c(doc, 't', 'navy'); this.f(doc, 'bold', 11.5, 'times'); doc.text(String(r[1]), LV, y, { maxWidth: LWv }); garis(y + 1.8, LV, LV + LWv); y += 9.4;
    });
    /* kolom kanan: rincian */
    const RX = 186, RW = 97;
    let yr = 62;
    this.c(doc, 'f', 'navy'); doc.roundedRect(RX, yr, RW, 8, 1.4, 1.4, 'F'); this.c(doc, 't', 'emasT'); this.f(doc, 'bold', 10.4, 'times'); doc.text('RINCIAN PEMBAYARAN', RX + RW / 2, yr + 5.6, { align: 'center' });
    const aktif = (a.bayar || []).filter((x) => !x.batal), idx = aktif.findIndex((x) => x.id === b.id);
    const sebelum = aktif.slice(0, Math.max(0, idx)).reduce((s, x) => s + x.nominal, 0), sisa = Math.max(0, a.total - sebelum - b.nominal);
    const rows = [['Total Tagihan', a.total]];
    if (sebelum) rows.push(['Sudah dibayar sebelumnya', sebelum]);
    rows.push(['Pembayaran ' + (b.jenis || ''), b.nominal], ['Sisa Pembayaran', sisa]);
    doc.autoTable({ startY: yr + 8, margin: { left: RX }, tableWidth: RW, theme: 'grid', head: [['Keterangan', 'Jumlah']], body: rows.map((r) => [r[0], rp(r[1])]),
      styles: { fontSize: 9.6, cellPadding: 1.8, textColor: this.W.tinta, lineColor: this.W.emas, lineWidth: 0.25, fontStyle: 'bold', fillColor: this.W.putih },
      headStyles: { fillColor: this.W.emas, textColor: this.W.navy, halign: 'center', font: 'times' }, columnStyles: { 1: { halign: 'right', cellWidth: 38 } } });
    yr = doc.lastAutoTable.finalY + 3;
    this.c(doc, 'f', 'emas'); doc.roundedRect(RX, yr, RW, 9, 1.4, 1.4, 'F');
    this.c(doc, 't', 'navy'); this.f(doc, 'bold', 10.4, 'times'); doc.text('Status :', RX + 6, yr + 6.2);
    const cek = (x, on, t) => { this.c(doc, 'f', 'putih'); this.c(doc, 'd', 'navy'); doc.setLineWidth(0.4); doc.rect(x, yr + 2.2, 5, 5, 'FD'); if (on) { this.c(doc, 'd', 'merah'); doc.setLineWidth(0.9); doc.line(x + 1, yr + 4.6, x + 2.2, yr + 6.2); doc.line(x + 2.2, yr + 6.2, x + 4.6, yr + 2.8); } this.c(doc, 't', 'navy'); this.f(doc, 'bold', 10); doc.text(t, x + 7, yr + 6.2); };
    cek(RX + 30, sisa > 0, sisa > 0 && b.jenis === 'Cicilan' ? 'CICILAN' : 'DP'); cek(RX + 62, sisa <= 0, 'LUNAS');
    yr += 15;
    [['Metode Pembayaran', b.metode || '-'], ['Tanggal Pembayaran', tgl(b.tanggal, 'dd/MM/yyyy')]].forEach((r) => { this.c(doc, 't', 'tinta'); this.f(doc, 'bold', 9.2); doc.text(r[0], RX, yr); doc.text(':', RX + 37, yr); this.c(doc, 't', 'navy'); this.f(doc, 'bold', 10.4, 'times'); doc.text(String(r[1]), RX + 41, yr); garis(yr + 1.4, RX + 40, RX + RW); yr += 6.6; });
    yr += 3;
    this.c(doc, 't', 'tinta'); this.f(doc, 'bold', 10.4, 'times'); doc.text((cfg.kota || '') + ', ' + tgl(b.tanggal, 'dd MMMM yyyy'), RX + RW / 2, yr, { align: 'center' });
    this.f(doc, 'normal', 9.2); doc.text('Penerima Pembayaran,', RX + RW / 2, yr + 4.6, { align: 'center' });
    this.f(doc, 'bold', 9.6); doc.text(cfg.appNama.toUpperCase(), RX + RW / 2, yr + 9.2, { align: 'center' });
    this.f(doc, 'bold', 11, 'times'); doc.text('(' + (cfg.ttdNama || '..............................') + ')', RX + RW / 2, yr + 27, { align: 'center' });
    this.c(doc, 'd', 'emas'); doc.setLineWidth(0.3); doc.line(RX + RW / 2 - 28, yr + 28.6, RX + RW / 2 + 28, yr + 28.6);
    /* penutup */
    const yb = H - 26;
    this.c(doc, 'd', 'emas'); doc.setLineWidth(0.4); doc.line(LX, yb - 8, LV + LWv - 24, yb - 8); this.jangkar(doc, (LX + LV + LWv - 24) / 2, yb - 8.4, 6);
    if (cfg.terimaKasihKw) { this.c(doc, 't', 'navy'); this.f(doc, 'bolditalic', 11, 'times'); doc.text(cfg.terimaKasihKw, LX, yb, { maxWidth: 165 }); }
    this.motto(doc, cfg, LX, yb + 4, 150);
    if (b.batal) { this.c(doc, 't', 'merah'); this.f(doc, 'bold', 46); doc.text('DIBATALKAN', W / 2, H / 2 + 10, { align: 'center', angle: 18 }); }
    return doc;
  },

  /* ======================= NOTA BELANJA (A5 tegak) ======================= */
  async notaBelanja(n) {
    const cfg = this.cfg(), doc = await this.baru({ format: 'a5', orientation: 'portrait' }), W = 148, H = 210, X = 10, LW = W - 20;
    doc.setProperties({ title: 'Nota belanja ' + n.id, author: cfg.appNama });
    this.bingkai(doc, W, H);
    let y = this.kop(doc, cfg, { x: 7, y: 7, w: W - 14, h: 27, besar: 19 }) + 4;
    y = this.pita(doc, 'NOTA BELANJA', W / 2, y, { ukuran: 12 }) + 4;
    this.kotak(doc, X, y, LW, 21);
    const meta = [['No. Nota', n.id], ['Tanggal', tgl(n.tanggal, 'EEEE, d MMM yyyy')], ['Tempat belanja', n.sumber || '-'], ['Pembayaran', n.metode || '-']];
    meta.forEach((m, i) => { const cx = X + 4 + (i % 2) * LW / 2, cy = y + 6 + Math.floor(i / 2) * 9; this.c(doc, 't', 'abu'); this.f(doc, 'normal', 7); doc.text(m[0], cx, cy); this.c(doc, 't', 'tinta'); this.f(doc, 'bold', 8.6); doc.text(doc.splitTextToSize(String(m[1]), LW / 2 - 8)[0], cx, cy + 4); });
    y += 25;
    doc.autoTable({ startY: y, margin: { left: X, right: X }, theme: 'grid', head: [['No', 'Barang', 'Jenis', 'Qty', 'Harga', 'Total']],
      body: n.items.map((i, k) => [k + 1, i.nama, i.jenis, fmtDec(i.qty) + ' ' + i.satuan, rp(i.harga), rp(i.total)]),
      styles: { fontSize: 7.6, cellPadding: 1.6, textColor: this.W.tinta, lineColor: this.W.emas, lineWidth: 0.2, fillColor: this.W.putih }, headStyles: { fillColor: this.W.navy, textColor: this.W.emasT, fontStyle: 'bold', halign: 'center' },
      columnStyles: { 0: { halign: 'center', cellWidth: 8 }, 2: { cellWidth: 13 }, 3: { halign: 'right', cellWidth: 18 }, 4: { halign: 'right', cellWidth: 22 }, 5: { halign: 'right', cellWidth: 24, fontStyle: 'bold' } },
      didDrawPage: (d) => { if (d.pageNumber > 1) { this.c(doc, 't', 'abu'); this.f(doc, 'normal', 7); doc.text(n.id + ' · lanjutan', X, 8); } } });
    y = doc.lastAutoTable.finalY + 3;
    if (y > H - 50) { doc.addPage(); this.bingkai(doc, W, H); y = 14; }
    const bx = X + LW - 70;
    const sum = [['Belanja bahan', n.bahan], ['Belanja alat (masuk aset)', n.alat]].filter((s) => s[1]);
    sum.forEach((s) => { this.c(doc, 't', 'tinta'); this.f(doc, 'normal', 8); doc.text(s[0], bx, y + 3.6); doc.text(rp(s[1]), X + LW, y + 3.6, { align: 'right' }); y += 4.6; });
    this.c(doc, 'f', 'navy'); doc.roundedRect(bx - 2, y + 0.6, 72, 7.4, 1.2, 1.2, 'F'); this.c(doc, 't', 'emasT'); this.f(doc, 'bold', 9.4, 'times'); doc.text('TOTAL NOTA', bx + 1, y + 5.4); this.c(doc, 't', 'emas'); doc.text(rp(n.total), X + LW - 2, y + 5.4, { align: 'right' });
    y += 12;
    if (n.catatan) { this.c(doc, 't', 'tinta'); this.f(doc, 'bold', 8); doc.text('Catatan:', X, y); this.f(doc, 'normal', 8); const L = doc.splitTextToSize(n.catatan, LW - 14); doc.text(L, X + 13, y); y += L.length * 3.4 + 2; }
    this.c(doc, 't', 'abu'); this.f(doc, 'normal', 7.4); doc.text('Dicatat oleh ' + (n.oleh || '-') + (n.dibuat ? ' · ' + tgl(n.dibuat, 'd MMM yyyy HH:mm') : '') + (n.diubah ? ' · diubah ' + (n.diubahOleh || '') : ''), X, y + 2);
    if (n.batal) { this.c(doc, 't', 'merah'); this.f(doc, 'bold', 30); doc.text('DIBATALKAN', W / 2, H / 2, { align: 'center', angle: 20 }); this.f(doc, 'normal', 8); doc.text('Alasan: ' + (n.alasanBatal || '-'), W / 2, H / 2 + 10, { align: 'center', maxWidth: LW }); }
    this.kaki(doc, cfg, W, H);
    return doc;
  }
};
