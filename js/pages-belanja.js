/* =====================================================================
   Belanja bahan & alat (Superadmin / Admin): isi nota → preview (ubah, tambah, kurangi) → simpan → PDF.
   Daftar belanja per hari. Aset inventaris (alat dari nota masuk otomatis).
   ===================================================================== */
'use strict';
/* Pilih foto → pratinjau → unggah ke Drive */
function unggahFotoUI(jenis, id, onUrl, opt = {}) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    try {
      const dataUrl = await kompresFoto(f);
      if (!(await Pratinjau.gambar(dataUrl, { judul: 'Pratinjau foto', ket: 'Foto dikecilkan otomatis sebelum disimpan ke Google Drive.', ok: 'Unggah foto' }))) return;
      opt.sebelum && opt.sebelum(dataUrl);
      const r = await tulis('foto.unggah', { jenis, id, dataUrl }, { teks: 'Mengunggah foto…', sub: 'Menyimpan ke Google Drive', ok: 'Foto tersimpan.' });
      if (r.success) onUrl(r.data.url, dataUrl); else opt.gagal && opt.gagal();
    } catch (e) { toast(e.message, 'error'); }
  };
  inp.click();
}
/* Jenis belanja v2.1: Bahan Seduh (Kas Seduh) · Bahan Ice (Kas Ice) · Alat (aset; dibayar dari Kas Seduh / Kas Ice / Dana Aset) */
const JENIS_BLJ = ['Bahan Seduh', 'Bahan Ice', 'Alat'];
const SUMBER_KAS = ['Kas Seduh', 'Kas Ice', 'Dana Aset'];
const jenisBlj = (j) => (j === 'Alat' ? 'Alat' : j === 'Bahan Ice' ? 'Bahan Ice' : 'Bahan Seduh');
const badgeJenisBlj = (j) => { j = jenisBlj(j); return `<span class="badge ${j === 'Alat' ? 'info' : j === 'Bahan Ice' ? 'ice' : 'seduh'} plain">${j}</span>`; };
const LABEL_STATUS_DANA = { Menunggu_Persetujuan: ['Menunggu 2 owner', 'warning'], Disetujui_1: ['Disetujui 1 dari 2', 'warning'], Disetujui_Penuh: ['Disetujui penuh', 'success'], Ditolak: ['Ditolak owner', 'danger'], Dibatalkan: ['Dibatalkan', 'plain'] };
const badgeDana = (st) => { const x = LABEL_STATUS_DANA[st]; return x ? `<span class="badge ${x[1]}">${x[0]}</span>` : ''; };
/* angka desimal ≥ 0 dari input (kg, liter…) */
function angkaDesimal(v) { const s = String(v === undefined || v === null ? '' : v).trim().replace(',', '.'); if (s === '') return NaN; const x = Number(s); return isFinite(x) ? x : NaN; }
/* Buat & tampilkan PDF (pratinjau di aplikasi, lalu unduh / cetak) */
async function tampilPDF(buat, nama, judul, ket, btn) {
  if (btn) btn.classList.add('busy');
  try { const doc = await buat(); Pratinjau.pdfDoc(doc, nama, judul, ket); }
  catch (e) { toast(e.message, 'error', 'PDF gagal dibuat'); }
  finally { if (btn) btn.classList.remove('busy'); }
}

/* ============================== BELANJA BAHAN & ALAT ============================== */
Pages.belanja = {
  render(el, q) {
    let tab = q.tab === 'daftar' || q.nota ? 'daftar' : 'catat', langkah = 'isi', saran = [], tempat = [], tersimpan = null;
    let rentang = q.dari && q.sampai ? { dari: q.dari, sampai: q.sampai } : Param.bulan30(), denganBatal = false, cari = q.nota ? String(q.nota).toLowerCase() : '';
    const KUNCI = 'rp:draftBelanja';
    const metodeList = () => ['Kas Lapak'].concat((Store.opsi || {}).metodeSemua || ['Tunai', 'Transfer']).filter((v, i, a) => a.indexOf(v) === i);
    const satuanList = () => (Store.opsi || {}).satuan || ['kg', 'pcs', 'unit'];
    const katAset = () => (Store.opsi || {}).kategoriAset || ['Peralatan'];
    const barisKosong = (jenis = 'Bahan Seduh') => ({ jenis: jenisBlj(jenis), nama: '', qty: '', satuan: '', harga: 0, kategoriAset: '' });
    const draftBaru = () => ({ id: '', tanggal: hariIni(), sumber: '', metode: 'Kas Lapak', catatan: '', sumberKas: 'Kas Seduh', baris: [barisKosong(), barisKosong(), barisKosong()] });
    let draft = (() => { try { const x = JSON.parse(localStorage.getItem(KUNCI) || 'null'); if (x && x.baris) { x.baris.forEach((b) => { b.jenis = jenisBlj(b.jenis); }); x.sumberKas = SUMBER_KAS.includes(x.sumberKas) ? x.sumberKas : 'Kas Seduh'; return x; } return draftBaru(); } catch (e) { return draftBaru(); } })();
    const simpanDraft = () => { try { localStorage.setItem(KUNCI, JSON.stringify(draft)); } catch (e) { } };
    const bolehUbah = (n) => !n.batal && (Store.bolehDataLain() || milikSaya(n));
    const bolehBatal = (n) => !n.batal && (Store.bolehDataLain() || (milikSaya(n) && Store.aturan.batalSendiri));
    const isi = (b) => !!String(b.nama || '').trim();
    const totalBaris = (b) => Math.round(Math.max(0, angkaDesimal(b.qty) || 0) * num(b.harga));
    const hitung = () => { const t = { bahan: 0, bahanS: 0, bahanI: 0, alat: 0, n: 0 }; draft.baris.filter(isi).forEach((b) => { const v = totalBaris(b); if (b.jenis === 'Alat') t.alat += v; else { t.bahan += v; if (b.jenis === 'Bahan Ice') t.bahanI += v; else t.bahanS += v; } t.n++; }); t.total = t.bahan + t.alat; return t; };
    const adaAlat = () => draft.baris.some((b) => isi(b) && b.jenis === 'Alat');

    el.innerHTML = `${kepala({ judul: 'Belanja bahan & alat', desc: 'Catat nota belanja pasar atau toko. Bahan Seduh memotong Kas Seduh Hangat, Bahan Ice memotong Kas Varian Ice; alat otomatis masuk Aset inventaris.', acts: `<div id="tabs"></div>` })}<div id="isi"></div>`;
    $('#tabs', el).innerHTML = segHTML([{ v: 'catat', i: 'plus', l: 'Catat nota' }, { v: 'daftar', i: 'list', l: 'Daftar per hari' }], tab);
    pasangSeg($('#tabs .seg', el), (v) => { tab = v; history.replaceState(null, '', '#/belanja' + (v === 'daftar' ? '?tab=daftar' : '')); gambar(); });
    const wadah = $('#isi', el);
    const gambar = () => { if (tab === 'daftar') return daftar(); if (langkah === 'preview') return preview(); if (langkah === 'selesai') return selesai(); form(); };

    /* ---------- langkah 1: isi nota ---------- */
    const form = () => {
      const t = hitung();
      wadah.innerHTML = `<div class="stack">
        ${draft.id ? `<div class="notice info">${ic('edit')}<div class="grow"><b>Mengubah nota ${esc(draft.id)}</b><div class="small">Perubahan menggantikan isi nota lama. Alat yang dihapus dari nota ikut keluar dari daftar aset.</div></div><button class="btn sm" data-act="batal-ubah">Batal ubah</button></div>` : ''}
        <div class="grid blj-grid">
          <div class="card">
            <div class="form-grid">
              <div class="field"><label>Tanggal belanja</label><input type="date" class="input" id="b-tgl" value="${esc(draft.tanggal)}" max="${hariIni()}"></div>
              <div class="field"><label>Tempat belanja</label><input class="input" id="b-sumber" list="dl-sumber" placeholder="mis. Pasar Sanggam, Toko Sinar" value="${esc(draft.sumber)}"></div>
              <div class="field"><label>Dibayar dengan</label><select class="input" id="b-metode">${metodeList().map((m) => `<option ${m === draft.metode ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></div>
              <div class="field"><label>Catatan <span class="hint">opsional</span></label><input class="input" id="b-cat" placeholder="mis. stok untuk 3 hari" value="${esc(draft.catatan)}"></div>
            </div>
            <div class="card-head mt-16"><div><h3>Daftar barang</h3><div class="sub">Ketik nama barang — harga & satuan terakhir terisi otomatis</div></div><div class="row wrap gap-8"><button class="btn sm" data-tambah="Bahan Seduh">${ic('plus', 'sm')}Bahan Seduh</button><button class="btn sm" data-tambah="Bahan Ice">${ic('plus', 'sm')}Bahan Ice</button><button class="btn sm" data-tambah="Alat">${ic('plus', 'sm')}Alat</button></div></div>
            <div class="table-wrap"><table class="tbl cards blj" id="blj"><thead><tr><th style="width:96px">Jenis</th><th style="min-width:190px">Barang</th><th style="width:84px">Qty</th><th style="width:96px">Satuan</th><th style="width:140px">Harga satuan</th><th class="r" style="width:110px">Total</th><th style="width:44px"></th></tr></thead><tbody>${draft.baris.map((b, i) => barisHTML(b, i)).join('')}</tbody></table></div>
            <datalist id="dl-brg">${saran.map((s) => `<option value="${esc(s.nama)}">${esc(s.jenis)} · ${esc(s.satuan)} · ${rp(s.harga)}</option>`).join('')}</datalist>
            <datalist id="dl-sat">${satuanList().map((s) => `<option value="${esc(s)}">`).join('')}</datalist>
            <datalist id="dl-sumber">${tempat.map((s) => `<option value="${esc(s)}">`).join('')}</datalist>
          </div>
          <div class="stack">
            <div class="card sticky-side"><h3>Ringkasan nota</h3>
              <div class="mt-12"><div class="sum-row"><span>Barang</span><span class="v" id="s-n">${t.n} baris</span></div><div class="sum-row"><span class="row gap-6"><i class="lini-dot"></i>Bahan Seduh <span class="xs muted">Kas Seduh</span></span><span class="v" id="s-bs">${rp(t.bahanS)}</span></div><div class="sum-row"><span class="row gap-6"><i class="lini-dot ice"></i>Bahan Ice <span class="xs muted">Kas Ice</span></span><span class="v" id="s-bi">${rp(t.bahanI)}</span></div><div class="sum-row"><span>Belanja alat <span class="xs muted">→ aset</span></span><span class="v" id="s-alat">${rp(t.alat)}</span></div></div>
              <div class="field mt-12 ${adaAlat() ? '' : 'hidden'}" id="sk-wrap"><label>Alat dibayar dari</label><select class="input" id="b-sk">${SUMBER_KAS.map((k) => `<option ${k === draft.sumberKas ? 'selected' : ''}>${k}</option>`).join('')}</select><div class="xs muted mt-4" id="sk-ket">${draft.sumberKas === 'Dana Aset' ? 'Otomatis diajukan ke Dana Aset — sah setelah disetujui 2 owner (dengan PIN).' : 'Memotong ' + esc(draft.sumberKas) + ' pada tanggal belanja (tidak mengurangi laba).'}</div></div>
              <div class="big-total mt-12"><div><b>Total nota</b></div><span class="v" id="s-total">${rp(t.total)}</span></div>
              <button class="btn primary block lg mt-12" data-act="preview">${ic('eye', 'sm')}Lihat preview</button>
              <button class="link-btn xs mt-8" data-act="kosongkan">Kosongkan isian</button></div>
            <div class="card"><div class="row gap-8 top"><span class="icon-box s">${ic('info', 'sm')}</span><div class="small muted"><b style="color:var(--c-text)">Bahan Seduh</b>: rempah, madu, gula, cup, gas — memotong Kas Seduh Hangat.<br><b style="color:var(--c-text)">Bahan Ice</b>: botol, segel, es, sirup khusus Ice — memotong Kas Varian Ice.<br><b style="color:var(--c-text)">Alat</b>: panci, termos, cooler, dll. — tidak mengurangi laba, otomatis tercatat di Aset inventaris.</div></div></div>
          </div>
        </div></div>`;
    };
    const barisHTML = (b, i) => `<tr data-i="${i}" class="${b.jenis === 'Alat' ? 'alat' : ''}">
      <td data-l="Jenis"><select class="input sm" data-f="jenis" aria-label="Jenis">${JENIS_BLJ.map((j) => `<option ${j === jenisBlj(b.jenis) ? 'selected' : ''}>${j}</option>`).join('')}</select></td>
      <td data-l="Barang" class="main-cell"><input class="input sm" data-f="nama" list="dl-brg" placeholder="${b.jenis === 'Alat' ? 'mis. Termos 12 L' : 'mis. Jahe merah'}" value="${esc(b.nama)}" aria-label="Nama barang">${b.jenis === 'Alat' ? `<select class="input sm mt-4" data-f="kategoriAset" aria-label="Kategori aset">${katAset().map((k) => `<option ${k === b.kategoriAset ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>` : ''}</td>
      <td data-l="Qty"><input class="input sm" data-f="qty" inputmode="decimal" placeholder="0" value="${esc(b.qty)}" aria-label="Jumlah"></td>
      <td data-l="Satuan"><input class="input sm" data-f="satuan" list="dl-sat" placeholder="${b.jenis === 'Alat' ? 'unit' : 'kg'}" value="${esc(b.satuan)}" aria-label="Satuan"></td>
      <td data-l="Harga"><div class="input-rp sm"><span>Rp</span><input class="input sm" data-f="harga" inputmode="numeric" placeholder="0" value="${b.harga ? fmtNum(b.harga) : ''}" aria-label="Harga satuan"></div></td>
      <td data-l="Total" class="r tnum strong" data-tot>${totalBaris(b) ? rp(totalBaris(b)) : '<span class="muted">—</span>'}</td>
      <td class="r" data-l=""><button class="btn ghost icon-only sm" data-hapus="${i}" aria-label="Hapus baris">${ic('trash', 'sm')}</button></td></tr>`;
    const segarRingkas = () => { const t = hitung(), s = (id, v) => { const e = $(id, wadah); if (e) e.textContent = v; }; s('#s-n', t.n + ' baris'); s('#s-bs', rp(t.bahanS)); s('#s-bi', rp(t.bahanI)); s('#s-alat', rp(t.alat)); s('#s-total', rp(t.total)); const w = $('#sk-wrap', wadah); if (w) w.classList.toggle('hidden', !adaAlat()); };
    const bacaMeta = () => { const g = (id) => $(id, wadah); if (!g('#b-tgl')) return; draft.tanggal = g('#b-tgl').value || hariIni(); draft.sumber = g('#b-sumber').value.trim(); draft.metode = g('#b-metode').value; draft.catatan = g('#b-cat').value.trim(); if (g('#b-sk')) draft.sumberKas = g('#b-sk').value; };
    const validasi = () => {
      bacaMeta();
      if (!draft.tanggal || draft.tanggal > hariIni()) return 'Tanggal belanja tidak boleh melebihi hari ini.';
      const L = draft.baris.filter(isi);
      if (!L.length) return 'Isi minimal satu barang.';
      for (const b of L) {
        const q = angkaDesimal(b.qty);
        if (!(q > 0)) return 'Jumlah "' + b.nama + '" harus lebih dari 0.';
        if (b.jenis === 'Alat' && q !== Math.floor(q)) return 'Jumlah alat "' + b.nama + '" harus bilangan bulat.';
        if (!(num(b.harga) > 0)) return 'Harga "' + b.nama + '" belum diisi.';
      }
      return '';
    };
    const notaDraft = () => {
      const items = draft.baris.filter(isi).map((b) => ({ jenis: b.jenis, nama: b.nama.trim(), qty: angkaDesimal(b.qty), satuan: b.satuan || (b.jenis === 'Alat' ? 'unit' : 'pcs'), harga: num(b.harga), total: totalBaris(b), kategoriAset: b.jenis === 'Alat' ? (b.kategoriAset || katAset()[0]) : '' }));
      const t = hitung();
      items.forEach((i) => { i.sumberKas = i.jenis === 'Alat' ? draft.sumberKas : i.jenis === 'Bahan Ice' ? 'Kas Ice' : 'Kas Seduh'; });
      return { id: draft.id || '(nomor dibuat saat disimpan)', tanggal: draft.tanggal, sumber: draft.sumber, metode: draft.metode, catatan: draft.catatan, oleh: Store.me.nama, items, bahan: t.bahan, bahanS: t.bahanS, bahanI: t.bahanI, alat: t.alat, alatDana: draft.sumberKas === 'Dana Aset' ? t.alat : 0, sumberKasAlat: t.alat ? draft.sumberKas : '', total: t.total };
    };
    /* ---------- langkah 2: preview ---------- */
    const notaHTML = (n, opt = {}) => `<div class="nota-pv ${n.batal ? 'batal' : ''}">
      <div class="np-head"><div><div class="np-brand">${esc((Store.app || {}).nama || '')}</div><div class="xs">${esc((Store.app || {}).lokasi || '')}</div></div><div class="np-title">NOTA BELANJA</div></div>
      <div class="np-meta"><div><span>No. nota</span><b>${esc(n.id)}</b></div><div><span>Tanggal</span><b>${tgl(n.tanggal, 'EEEE, d MMM yyyy')}</b></div><div><span>Tempat</span><b>${esc(n.sumber || '—')}</b></div><div><span>Dibayar dengan</span><b>${esc(n.metode || '—')}</b></div></div>
      <div class="table-wrap"><table class="tbl compact"><thead><tr><th>Barang</th><th>Jenis</th><th class="r">Qty</th><th class="r">Harga</th><th class="r">Total</th></tr></thead><tbody>${n.items.map((i) => `<tr><td><b>${esc(i.nama)}</b>${i.jenis === 'Alat' ? `<div class="xs muted">Aset${i.kategoriAset ? ' · ' + esc(i.kategoriAset) : ''} · dari ${esc(i.sumberKas || n.sumberKasAlat || 'Kas Seduh')}</div>` : ''}</td><td>${badgeJenisBlj(i.jenis)}</td><td class="r tnum">${fmtDec(i.qty)} ${esc(i.satuan)}</td><td class="r tnum">${rp(i.harga)}</td><td class="r tnum strong">${rp(i.total)}</td></tr>`).join('')}</tbody></table></div>
      <div class="np-sum">${n.bahanS ? `<div class="sum-row"><span>Bahan Seduh (Kas Seduh)</span><span class="v">${rp(n.bahanS)}</span></div>` : ''}${n.bahanI ? `<div class="sum-row"><span>Bahan Ice (Kas Ice)</span><span class="v">${rp(n.bahanI)}</span></div>` : ''}${n.alat ? `<div class="sum-row"><span>Belanja alat (masuk aset)${n.alatDana ? ` · Dana Aset ${badgeDana(n.statusDana || 'Menunggu_Persetujuan')}` : ''}</span><span class="v">${rp(n.alat)}</span></div>` : ''}<div class="big-total"><div><b>Total nota</b></div><span class="v">${rp(n.total)}</span></div></div>
      ${n.catatan ? `<p class="small mt-8"><b>Catatan:</b> ${esc(n.catatan)}</p>` : ''}
      <p class="xs muted mt-8">Dicatat oleh ${esc(n.oleh || '-')}${opt.waktu ? ' · ' + esc(opt.waktu) : ''}</p></div>`;
    const preview = () => {
      const n = notaDraft();
      wadah.innerHTML = `<div class="grid g-main-l"><div class="card">${notaHTML(n)}</div>
        <div class="stack"><div class="card"><h3>Periksa sebelum disimpan</h3><p class="small muted mt-4">Masih ada yang kurang atau salah? Kembali untuk mengubah, menambah, atau mengurangi barang.</p>
          <div class="col gap-8 mt-12"><button class="btn primary lg block" data-act="simpan">${ic('check', 'sm')}${draft.id ? 'Simpan perubahan' : 'Simpan nota'}</button><button class="btn block" data-act="kembali">${ic('arr-l', 'sm')}Ubah / tambah / kurangi</button></div></div>
          ${n.alat ? `<div class="notice info">${ic('stall')}<div class="small">${n.items.filter((i) => i.jenis === 'Alat').length} alat akan ${draft.id ? 'diperbarui di' : 'ditambahkan ke'} <b>Aset inventaris</b>${n.alatDana ? ` dan <b>${rp(n.alatDana)}</b> diajukan ke <b>Dana Aset</b> (perlu persetujuan 2 owner)` : `, dibayar dari <b>${esc(draft.sumberKas)}</b>`}.</div></div>` : ''}</div></div>`;
    };
    /* ---------- langkah 3: tersimpan ---------- */
    const selesai = () => {
      const n = tersimpan;
      wadah.innerHTML = `<div class="grid g-main-l"><div class="card">${notaHTML(n, { waktu: relatif(n.diubah || n.dibuat) })}</div>
        <div class="stack"><div class="notice success">${ic('check-c')}<div class="grow"><b>Nota ${esc(n.id)} tersimpan.</b><div class="small">${rp(n.total)}${n.alat ? ' · alat masuk aset' : ''}</div></div></div>
          <div class="card col gap-8"><button class="btn primary block" data-act="pdf">${ic('download', 'sm')}Lihat & unduh PDF</button><button class="btn block" data-act="baru">${ic('plus', 'sm')}Catat nota baru</button><button class="btn block" data-act="ke-daftar">${ic('list', 'sm')}Daftar belanja per hari</button></div></div></div>`;
    };
    const simpan = async (btn) => {
      const n = notaDraft();
      const d = { tanggal: draft.tanggal, sumber: draft.sumber, metode: draft.metode, catatan: draft.catatan, sumberKas: draft.sumberKas, items: n.items.map((i) => ({ jenis: i.jenis, nama: i.nama, qty: i.qty, satuan: i.satuan, harga: i.harga, kategoriAset: i.kategoriAset, sumberKas: i.sumberKas })) };
      if (draft.id) d.id = draft.id;
      const r = await tulis(draft.id ? 'belanja.ubah' : 'belanja.simpan', d, { btn, teks: 'Menyimpan nota belanja…', pinSub: 'Mengubah nota belanja perlu PIN Anda.' });
      if (!r.success) return;
      tersimpan = Object.assign({}, r.data.nota || {}, { items: ((r.data.nota || {}).items || []).map((i, k) => Object.assign({ kategoriAset: (n.items[k] || {}).kategoriAset || '' }, i)) });
      draft = draftBaru(); localStorage.removeItem(KUNCI); langkah = 'selesai'; gambar();
      pakai('belanja.saran', {}, (x) => { saran = x.rows || []; tempat = x.tempat || []; }, { force: true, maxAge: 0 });
    };
    /* ---------- daftar per hari ---------- */
    let dataList = null;
    const daftar = () => {
      wadah.innerHTML = `<div class="stack"><div class="card"><div class="row wrap gap-8">
          <div id="rg"></div><input type="date" class="input" id="d1" value="${rentang.dari}" max="${hariIni()}" style="max-width:160px" aria-label="Dari"><input type="date" class="input" id="d2" value="${rentang.sampai}" max="${hariIni()}" style="max-width:160px" aria-label="Sampai">
          <div class="search grow" style="min-width:200px">${ic('search')}<input class="input" id="cari" placeholder="Cari barang, tempat, nomor nota…" value="${esc(cari)}"></div>
          <label class="check small"><input type="checkbox" id="cb-batal" ${denganBatal ? 'checked' : ''}><span>Tampilkan yang dibatalkan</span></label>
          <button class="btn" data-act="rekap-pdf">${ic('download', 'sm')}Rekap</button></div></div>
        <div id="dl"><div class="skel h-200"></div></div></div>`;
      $('#rg', wadah).innerHTML = segHTML([{ v: '7', l: '7 hari' }, { v: '30', l: '30 hari' }, { v: 'bulan', l: 'Bulan ini' }], '');
      pasangSeg($('#rg .seg', wadah), (v) => { rentang = v === 'bulan' ? Param.rekap() : { dari: addDays(hariIni(), -(+v - 1)), sampai: hariIni() }; $('#d1', wadah).value = rentang.dari; $('#d2', wadah).value = rentang.sampai; muatDaftar(); });
      ['d1', 'd2'].forEach((id) => $('#' + id, wadah).addEventListener('change', () => { const a = $('#d1', wadah).value, b = $('#d2', wadah).value; if (a && b && a <= b) { rentang = { dari: a, sampai: b }; muatDaftar(); } }));
      $('#cb-batal', wadah).addEventListener('change', (e) => { denganBatal = e.target.checked; muatDaftar(); });
      $('#cari', wadah).addEventListener('input', debounce((e) => { cari = e.target.value.toLowerCase(); daftarIsi(); }, 180));
      muatDaftar();
    };
    const muatDaftar = () => pakai('belanja.list', Object.assign({}, rentang, denganBatal ? { batal: true } : {}), (d) => { dataList = d.rows; daftarIsi(); }, { maxAge: 20000, onError: (m) => { const x = $('#dl', wadah); if (x) x.innerHTML = `<div class="card">${kosongHTML(m, 'alert')}</div>`; } });
    const daftarIsi = () => {
      const box = $('#dl', wadah); if (!box || !dataList) return;
      const L = dataList.filter((n) => !cari || (n.id + ' ' + n.sumber + ' ' + n.oleh + ' ' + n.catatan + ' ' + n.items.map((i) => i.nama).join(' ')).toLowerCase().includes(cari));
      const aktif = L.filter((n) => !n.batal), bahan = aktif.reduce((a, n) => a + n.bahan, 0), alat = aktif.reduce((a, n) => a + n.alat, 0), bahanS = aktif.reduce((a, n) => a + (n.bahanS || 0), 0), bahanI = aktif.reduce((a, n) => a + (n.bahanI || 0), 0);
      const per = {}; L.forEach((n) => { (per[n.tanggal] = per[n.tanggal] || []).push(n); });
      const hari = Object.keys(per).sort().reverse();
      box.innerHTML = `<div class="grid g-4 kpis">${kpiHTML({ label: 'Bahan Seduh', ikon: 'bag', cls: 'accent', val: rp(bahanS), foot: 'Kas Seduh · ' + tgl(rentang.dari, 'd MMM') + ' – ' + tgl(rentang.sampai, 'd MMM') })}${kpiHTML({ label: 'Bahan Ice', ikon: 'drop', val: rp(bahanI), foot: 'Kas Varian Ice' })}${kpiHTML({ label: 'Belanja alat', ikon: 'stall', val: rp(alat), foot: 'masuk aset inventaris' })}${kpiHTML({ label: 'Jumlah nota', ikon: 'receipt', val: fmtNum(aktif.length), foot: hari.length + ' hari belanja · total ' + rp(bahan + alat) })}</div>
        ${hari.length ? hari.map((t) => { const ns = per[t], ak = ns.filter((n) => !n.batal); return `<div class="card blj-hari"><div class="card-head"><div><h3>${tgl(t, 'EEEE, d MMMM yyyy')}</h3><div class="sub">${ak.length} nota${ak.some((n) => n.alat) ? ' · alat ' + rp(ak.reduce((a, n) => a + n.alat, 0)) : ''}</div></div><b class="tnum">${rp(ak.reduce((a, n) => a + n.total, 0))}</b></div>
          ${ns.map((n) => `<details class="nota-li ${n.batal ? 'batal' : ''}"><summary><span class="icon-box s ${n.alat ? 'info' : ''}">${ic(n.alat && !n.bahan ? 'stall' : 'bag', 'sm')}</span><div class="grow" style="min-width:0"><div class="t"><b>${esc(n.id)}</b> · ${esc(n.sumber || 'Tanpa tempat')} ${n.batal ? badgeStatus('Dibatalkan') : ''}${!n.batal && n.alatDana ? ' ' + badgeDana(n.statusDana) : ''}</div><div class="s truncate">${esc(n.items.map((i) => i.nama + ' ' + fmtDec(i.qty) + ' ' + i.satuan).join(', '))}</div></div><b class="tnum ${n.batal ? 'coret' : ''}">${rp(n.total)}</b>${ic('chev-d', 'sm chev')}</summary>
            <div class="nota-body"><div class="table-wrap"><table class="tbl compact"><thead><tr><th>Barang</th><th>Jenis</th><th class="r">Qty</th><th class="r">Harga</th><th class="r">Total</th></tr></thead><tbody>${n.items.map((i) => `<tr><td>${esc(i.nama)}${i.idAset ? ` <a class="xs" href="#/aset?q=${esc(i.idAset)}">${esc(i.idAset)}</a>` : ''}${i.jenis === 'Alat' ? `<div class="xs muted">dari ${esc(i.sumberKas || '')}</div>` : ''}</td><td>${badgeJenisBlj(i.jenis)}</td><td class="r tnum">${fmtDec(i.qty)} ${esc(i.satuan)}</td><td class="r tnum">${rp(i.harga)}</td><td class="r tnum">${rp(i.total)}</td></tr>`).join('')}</tbody></table></div>
              <div class="row wrap gap-8 mt-8"><span class="xs muted grow">${esc(n.metode || '')} · dicatat ${esc(n.oleh)}${n.diubah ? ' · diubah ' + esc(n.diubahOleh) : ''}${n.catatan ? ' · ' + esc(n.catatan) : ''}${n.batal ? ' · dibatalkan ' + esc(n.dibatalkanOleh) + ': ' + esc(n.alasanBatal) : ''}</span>
                <button class="btn sm" data-pdf="${esc(n.id)}">${ic('download', 'sm')}PDF</button>${bolehUbah(n) ? `<button class="btn sm" data-ubah="${esc(n.id)}">${ic('edit', 'sm')}Ubah</button>` : ''}${bolehBatal(n) ? `<button class="btn sm danger" data-batal="${esc(n.id)}">${ic('ban', 'sm')}Batalkan</button>` : ''}</div></div></details>`).join('')}</div>`; }).join('') : `<div class="card">${kosongHTML('Belum ada nota belanja pada rentang ini.', 'bag')}</div>`}`;
    };
    /* ---------- event ---------- */
    el.addEventListener('input', (e) => {
      const tr = e.target.closest('#blj tr[data-i]');
      if (tr) {
        const b = draft.baris[+tr.dataset.i], f = e.target.dataset.f; if (!b || !f) return;
        if (f === 'harga') b.harga = angkaRp(e.target, 'Harga');
        else if (f === 'qty') { e.target.value = e.target.value.replace(/[^\d.,]/g, ''); b.qty = e.target.value; }
        else if (f === 'nama') { b.nama = e.target.value; const s = saran.find((x) => x.nama.toLowerCase() === b.nama.trim().toLowerCase()); if (s) { if (!b.satuan) { b.satuan = s.satuan; $('[data-f=satuan]', tr).value = s.satuan; } if (!b.harga && s.harga) { b.harga = s.harga; $('[data-f=harga]', tr).value = fmtNum(s.harga); } } }
        else b[f] = e.target.value;
        const td = $('[data-tot]', tr); if (td) { const v = totalBaris(b); td.innerHTML = v ? rp(v) : '<span class="muted">—</span>'; }
        simpanDraft(); segarRingkas(); return;
      }
      if (['b-tgl', 'b-sumber', 'b-metode', 'b-cat'].includes(e.target.id)) { bacaMeta(); simpanDraft(); }
    });
    el.addEventListener('change', (e) => {
      if (e.target.id === 'b-sk') { draft.sumberKas = e.target.value; simpanDraft(); const k = $('#sk-ket', wadah); if (k) k.textContent = draft.sumberKas === 'Dana Aset' ? 'Otomatis diajukan ke Dana Aset — sah setelah disetujui 2 owner (dengan PIN).' : 'Memotong ' + draft.sumberKas + ' pada tanggal belanja (tidak mengurangi laba).'; return; }
      const tr = e.target.closest('#blj tr[data-i]'); if (!tr) return;
      const i = +tr.dataset.i, b = draft.baris[i];
      if (e.target.id === 'b-sk') { draft.sumberKas = e.target.value; simpanDraft(); const k = $('#sk-ket', wadah); if (k) k.textContent = draft.sumberKas === 'Dana Aset' ? 'Otomatis diajukan ke Dana Aset — sah setelah disetujui 2 owner (dengan PIN).' : 'Memotong ' + draft.sumberKas + ' pada tanggal belanja (tidak mengurangi laba).'; return; }
      if (e.target.dataset.f === 'jenis') { b.jenis = e.target.value; if (b.jenis === 'Alat' && !b.kategoriAset) b.kategoriAset = katAset()[0]; simpanDraft(); tr.outerHTML = barisHTML(b, i); segarRingkas(); }
      if (e.target.dataset.f === 'kategoriAset') { b.kategoriAset = e.target.value; simpanDraft(); }
      if (e.target.dataset.f === 'nama') { const s = saran.find((x) => x.nama.toLowerCase() === b.nama.trim().toLowerCase()); if (s && s.jenis && s.jenis !== b.jenis && !b.qty) { b.jenis = s.jenis; if (b.jenis === 'Alat' && !b.kategoriAset) b.kategoriAset = katAset()[0]; simpanDraft(); tr.outerHTML = barisHTML(b, i); segarRingkas(); const q = $(`#blj tr[data-i="${i}"] [data-f=qty]`, wadah); if (q) q.focus(); } }
    });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest('#blj') && e.target.tagName === 'INPUT' && !e.isComposing) { e.preventDefault(); const tr = e.target.closest('tr'); if (!tr.nextElementSibling) { draft.baris.push(barisKosong(draft.baris[draft.baris.length - 1].jenis)); simpanDraft(); form(); const last = $$('#blj [data-f=nama]', wadah).pop(); if (last) last.focus(); } else { const n = $('[data-f=nama]', tr.nextElementSibling); if (n) n.focus(); } } });
    el.addEventListener('click', async (e) => {
      const tb = e.target.closest('[data-tambah]'); if (tb) { bacaMeta(); draft.baris.push(barisKosong(tb.dataset.tambah)); if (tb.dataset.tambah === 'Alat') draft.baris[draft.baris.length - 1].kategoriAset = katAset()[0]; simpanDraft(); form(); const last = $$('#blj [data-f=nama]', wadah).pop(); if (last) last.focus(); return; }
      const hp = e.target.closest('[data-hapus]'); if (hp) { bacaMeta(); draft.baris.splice(+hp.dataset.hapus, 1); if (!draft.baris.length) draft.baris.push(barisKosong()); simpanDraft(); form(); return; }
      const pdf = e.target.closest('[data-pdf]'); if (pdf) { const n = (dataList || []).find((x) => x.id === pdf.dataset.pdf); if (n) tampilPDF(() => Dok.notaBelanja(n), Dok.nama('Nota', n.id), 'Nota belanja ' + n.id, tgl(n.tanggal, 'EEEE, d MMM yyyy') + ' · ' + rp(n.total), pdf); return; }
      const ub = e.target.closest('[data-ubah]'); if (ub) { const n = (dataList || []).find((x) => x.id === ub.dataset.ubah); if (!n) return; const alatPertama = n.items.find((i) => i.jenis === 'Alat'); draft = { id: n.id, tanggal: n.tanggal, sumber: n.sumber, metode: n.metode || 'Kas Lapak', catatan: n.catatan, sumberKas: alatPertama && SUMBER_KAS.includes(alatPertama.sumberKas) ? alatPertama.sumberKas : 'Kas Seduh', baris: n.items.map((i) => ({ jenis: jenisBlj(i.jenis), nama: i.nama, qty: String(i.qty), satuan: i.satuan, harga: i.harga, kategoriAset: '' })) }; langkah = 'isi'; tab = 'catat'; $('#tabs', el).innerHTML = segHTML([{ v: 'catat', i: 'plus', l: 'Catat nota' }, { v: 'daftar', i: 'list', l: 'Daftar per hari' }], tab); pasangSeg($('#tabs .seg', el), (v) => { tab = v; gambar(); }); gambar(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
      const bt = e.target.closest('[data-batal]'); if (bt) { const r = await batalkanData([{ jenis: 'BELANJA', id: bt.dataset.batal }], { judul: 'Batalkan nota ' + bt.dataset.batal, contoh: 'mis. nota tercatat dua kali', catatan: 'Nota ditandai "Dibatalkan" (tidak dihapus) dan tidak dihitung lagi. Alat dari nota ini ikut keluar dari daftar aset.' }); if (r && r.success) muatDaftar(); return; }
      const a = e.target.closest('[data-act]'); if (!a) return;
      const act = a.dataset.act;
      if (act === 'preview') { const g = validasi(); if (g) return toast(g, 'warning'); simpanDraft(); langkah = 'preview'; gambar(); scrollTo({ top: 0, behavior: 'smooth' }); }
      if (act === 'kembali') { langkah = 'isi'; gambar(); }
      if (act === 'simpan') simpan(a);
      if (act === 'kosongkan' && await konfirmasi({ title: 'Kosongkan isian nota?', text: 'Semua baris yang belum disimpan dihapus dari perangkat ini.', ok: 'Kosongkan', danger: true })) { draft = draftBaru(); localStorage.removeItem(KUNCI); gambar(); }
      if (act === 'batal-ubah') { draft = draftBaru(); localStorage.removeItem(KUNCI); gambar(); }
      if (act === 'baru') { langkah = 'isi'; tersimpan = null; gambar(); }
      if (act === 'ke-daftar') { langkah = 'isi'; tersimpan = null; tab = 'daftar'; $('#tabs', el).innerHTML = segHTML([{ v: 'catat', i: 'plus', l: 'Catat nota' }, { v: 'daftar', i: 'list', l: 'Daftar per hari' }], tab); pasangSeg($('#tabs .seg', el), (v) => { tab = v; gambar(); }); rentang = Param.bulan30(); gambar(); }
      if (act === 'pdf' && tersimpan) tampilPDF(() => Dok.notaBelanja(tersimpan), Dok.nama('Nota', tersimpan.id), 'Nota belanja ' + tersimpan.id, rp(tersimpan.total), a);
      if (act === 'rekap-pdf' && dataList) {
        const rows = [].concat(...dataList.filter((n) => !n.batal).map((n) => n.items.map((i) => ({ tanggal: n.tanggal, nota: n.id, sumber: n.sumber, jenis: i.jenis, sumberKas: i.sumberKas, nama: i.nama, qty: i.qty, satuan: i.satuan, harga: i.harga, total: i.total }))));
        unduhPDF('Belanja-' + rentang.dari + '_' + rentang.sampai, 'Belanja bahan & alat ' + tgl(rentang.dari) + ' – ' + tgl(rentang.sampai), LAPORAN.belanja.kol, rows, LAPORAN.belanja.sum(rows), { landscape: true });
      }
    });
    gambar();
    pakai('belanja.saran', {}, (x) => { saran = x.rows || []; tempat = x.tempat || []; if (tab === 'catat' && langkah === 'isi') { const dl = $('#dl-brg', wadah); if (dl) dl.innerHTML = saran.map((s) => `<option value="${esc(s.nama)}">${esc(s.jenis)} · ${esc(s.satuan)} · ${rp(s.harga)}</option>`).join(''); const ds = $('#dl-sumber', wadah); if (ds) ds.innerHTML = tempat.map((s) => `<option value="${esc(s)}">`).join(''); } }, { maxAge: 120000 });
  }
};

/* ============================== ASET INVENTARIS ============================== */
Pages.aset = {
  render(el, q) {
    let kond = 'Semua', kat = 'Semua', cari = q.q ? q.q.toLowerCase() : '', hal = 1, data = null, dihapus = false, dataHapus = null;
    const P = Pilih(el, { onChange: () => bar() });
    const bar = () => { const b = $('#bulk', el); if (b) b.innerHTML = bulkBarHTML(P.ids().length, dihapus ? `<button class="btn sm" data-bulk="pulih">${ic('refresh', 'sm')}Pulihkan</button>` : `<button class="btn sm danger" data-bulk="hapus">${ic('trash', 'sm')}Hapus dari daftar</button>`); };
    el.innerHTML = `${kepala({ judul: 'Aset inventaris', desc: 'Perlengkapan gerobak, alat masak, dan sarana lapak. Alat dari nota belanja masuk otomatis (jumlah & harga mengikuti nota). Aset yang dihapus tetap tersimpan untuk riwayat.', acts: `<button class="btn" data-act="unduh">${ic('eye', 'sm')}Laporan aset</button><button class="btn primary" data-act="baru">${ic('plus', 'sm')}Aset baru</button>` })}<div id="isi"></div>`;
    const isi = $('#isi', el);
    const gambar = (d) => {
      data = d; const s = d.ringkas;
      const kats = (Store.opsi || {}).kategoriAset || Object.keys(s.kategori);
      isi.innerHTML = `<div class="stack">
        <div class="grid g-4 kpis">
          ${kpiHTML({ label: 'Nilai aset', ikon: 'coins', val: rp(s.total), foot: s.item + ' item · ' + fmtNum(s.unit) + ' unit' })}
          ${kpiHTML({ label: 'Kondisi baik', ikon: 'check-c', cls: 'success', val: s.Baik || 0, foot: fmtNum((s.Baik || 0) / Math.max(1, s.item) * 100, 0) + '% dari semua item' })}
          ${kpiHTML({ label: 'Perlu ganti', ikon: 'settings', cls: 'warning', val: s['Perlu Ganti'] || 0, foot: esc(d.rows.filter((a) => a.kondisi === 'Perlu Ganti').map((a) => a.nama.split(' ').slice(0, 2).join(' ')).slice(0, 2).join(', ')) || '—' })}
          ${kpiHTML({ label: 'Rusak', ikon: 'alert', cls: 'danger', val: s.Rusak || 0, foot: s.Rusak ? 'Perlu diganti' : '—' })}
        </div>
        <div class="grid g-main">
          <div class="card">
            <div class="card-head"><div><h2>Daftar aset</h2><div class="sub">${dihapus ? 'Aset yang dihapus dari daftar aktif' : s.item + ' item aktif'}</div></div><div class="row gap-8 wrap"><div id="mode-a"></div><div id="kond"></div></div></div>
            <div class="search mb-12">${ic('search')}<input class="input" id="cari" placeholder="Cari nama, kode, lokasi, atau nomor nota…" value="${esc(cari)}"></div>
            <div class="chips scroll mb-12" id="kat">${['Semua'].concat(kats).map((k) => `<button class="chip ${k === kat ? 'on' : ''}" data-kat="${esc(k)}">${esc(k)}</button>`).join('')}</div>
            <div id="bulk"></div><div id="tbl"></div>
          </div>
          <div class="stack">
            <div class="card"><div class="card-head"><h3 id="f-judul">Aset baru</h3><span class="badge plain" id="next-id"></span></div><div id="form"></div></div>
            <div class="card"><div class="card-head"><h3>Sebaran nilai</h3><span class="xs muted">${rpK(s.total)}</span></div>${segbarHTML(Object.keys(s.kategori).sort((a, b) => s.kategori[b] - s.kategori[a]).map((k, i) => ({ name: k, value: s.kategori[k], color: SERI[i % 5] })), rpK)}</div>
          </div>
        </div></div>`;
      $('#kond', isi).innerHTML = segHTML(['Semua', 'Baik', 'Perlu Ganti', 'Rusak'].map((k) => ({ v: k, l: k })), kond, 'mini');
      pasangSeg($('#kond .seg', isi), (v) => { kond = v; hal = 1; tabel(); });
      $('#mode-a', isi).innerHTML = segHTML([{ v: 'aktif', l: 'Aktif' }, { v: 'hapus', l: 'Dihapus' }], dihapus ? 'hapus' : 'aktif', 'mini');
      pasangSeg($('#mode-a .seg', isi), async (v) => { dihapus = v === 'hapus'; P.kosongkan(); hal = 1; if (dihapus && !dataHapus) { tabel(); const r = await API.call('aset.list', { dihapus: true }).catch((e) => ({ success: false, message: e.message })); dataHapus = r.success ? r.data.rows : []; if (!r.success) toast(r.message, 'error'); } tabel(); });
      $('#cari', isi).addEventListener('input', debounce((e) => { cari = e.target.value.toLowerCase(); hal = 1; tabel(); }, 180));
      tabel(); form(null);
    };
    const tabel = () => {
      if (dihapus && !dataHapus) { $('#tbl', isi).innerHTML = '<div class="skel h-120"></div>'; return; }
      const src = dihapus ? dataHapus : data.rows;
      const rows = src.filter((a) => (kond === 'Semua' || a.kondisi === kond) && (kat === 'Semua' || a.kategori === kat) && (!cari || (a.nama + ' ' + a.id + ' ' + a.lokasi + ' ' + a.catatan + ' ' + a.sumberNota).toLowerCase().includes(cari)));
      const per = 12, page = rows.slice((hal - 1) * per, hal * per);
      $('#tbl', isi).innerHTML = rows.length ? `<div class="table-wrap"><table class="tbl cards"><thead><tr>${P.th()}<th>Barang</th><th>Dibeli</th><th class="r">Qty</th><th class="r">Nilai</th><th>Kondisi</th><th></th></tr></thead><tbody>${page.map((a) => `<tr>${P.td(a.id, true)}<td data-l="Barang" class="main-cell"><div class="row gap-8"><img class="thumb" src="${esc(fotoUrl(a.foto, 'assets/img/aset/lainnya.svg'))}" alt="" loading="lazy" onerror="this.src='assets/img/aset/lainnya.svg'"><div><b>${esc(a.nama)}</b><div class="id">${esc(a.id)} · ${esc(a.kategori)} · ${esc(a.lokasi || '—')}</div>${a.sumberNota ? `<div class="xs muted">${ic('receipt', 'sm')} dari nota ${esc(a.sumberNota)}</div>` : ''}${a.catatan && !a.sumberNota ? `<div class="xs ${a.kondisi === 'Baik' ? 'muted' : 'bad'}">${esc(a.catatan)}</div>` : ''}${a.alasanHapus ? `<div class="xs bad">Dihapus: ${esc(a.alasanHapus)}</div>` : ''}</div></div></td><td data-l="Dibeli">${tgl(a.tanggal, 'd MMM yyyy')}</td><td data-l="Qty" class="r">${fmtNum(a.qty)} ${esc(a.satuan)}</td><td data-l="Nilai" class="r"><b>${rp(a.nilai)}</b>${a.qty > 1 ? `<div class="xs muted">@ ${rp(a.harga)}</div>` : ''}</td><td data-l="Kondisi">${badgeStatus(a.kondisi)}</td><td data-l="" class="r">${dihapus ? '' : `<button class="btn ghost icon-only sm" data-edit="${esc(a.id)}" aria-label="Ubah ${esc(a.nama)}">${ic('edit', 'sm')}</button>`}</td></tr>`).join('')}</tbody></table></div>${pagerHTML(rows.length, hal, per, 'aset')}` : kosongHTML(dihapus ? 'Tidak ada aset yang dihapus.' : 'Aset tidak ditemukan.', 'stall');
      P.segar(); bar();
    };
    const form = (a) => {
      const f = $('#form', isi), baru = !a; a = a || { tanggal: hariIni(), qty: 1, satuan: 'unit', harga: 0, kondisi: 'Baik', kategori: ((Store.opsi || {}).kategoriAset || [])[0], nama: '', lokasi: '', catatan: '', sumberNota: '' };
      const dariNota = !!a.sumberNota;
      const maxId = Math.max(0, ...data.rows.map((x) => +String(x.id).replace(/\D/g, '') || 0));
      $('#next-id', isi).textContent = baru ? 'AST-' + String(maxId + 1).padStart(3, '0') : a.id;
      $('#f-judul', isi).textContent = baru ? 'Aset baru' : 'Ubah aset';
      const satuan = ['unit', 'buah', 'set', 'tabung', 'pcs'].concat((Store.opsi || {}).satuan || []).filter((v, i, x) => x.indexOf(v) === i);
      f.innerHTML = `<div class="col">${dariNota ? `<div class="notice info">${ic('receipt')}<div class="small">Dari nota <b>${esc(a.sumberNota)}</b>. Jumlah, harga & tanggal beli mengikuti nota — ubah lewat <a href="#/belanja?tab=daftar">Belanja</a>.</div></div>` : ''}
        <div class="form-grid"><div class="field span-2"><label>Nama barang <span class="hint">wajib</span></label><input class="input" id="a-n" placeholder="mis. Panci godokan kuningan 30 cm" value="${esc(a.nama)}"></div>
        <div class="field"><label>Tanggal beli</label><input class="input" type="date" id="a-t" value="${esc(a.tanggal)}" max="${hariIni()}" ${dariNota ? 'disabled' : ''}></div>
        <div class="field"><label>Kategori</label><select class="input" id="a-k">${((Store.opsi || {}).kategoriAset || []).map((k) => `<option ${k === a.kategori ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></div>
        <div class="field"><label>Jumlah</label><input class="input" id="a-q" type="number" min="1" step="1" value="${a.qty}" ${dariNota ? 'disabled' : ''}></div>
        <div class="field"><label>Satuan</label><select class="input" id="a-s">${satuan.map((k) => `<option ${k === a.satuan ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></div>
        <div class="field span-2"><label>Harga beli per satuan</label><div class="input-rp"><span>Rp</span><input class="input" id="a-h" inputmode="numeric" value="${a.harga ? fmtNum(a.harga) : ''}" placeholder="0" ${dariNota ? 'disabled' : ''}></div></div></div>
        <div class="field"><label>Kondisi</label>${segHTML(['Baik', 'Perlu Ganti', 'Rusak'].map((k) => ({ v: k, l: k })), a.kondisi, 'full')}</div>
        <div class="field"><label>Lokasi</label><input class="input" id="a-l" placeholder="mis. gerobak depan, lemari bawah" value="${esc(a.lokasi)}"></div>
        <div class="field"><label>Catatan</label><input class="input" id="a-c" placeholder="Opsional" value="${esc(a.catatan)}"></div>
        <div class="row wrap">${baru ? '' : `<button class="btn" data-act="batal-edit">Batal</button><button class="btn" data-act="foto">${ic('image', 'sm')}Foto</button>`}<button class="btn primary grow" data-act="simpan-aset">${ic('check', 'sm')}${baru ? 'Simpan aset' : 'Simpan perubahan'}</button></div></div>`;
      let kondisi = a.kondisi; pasangSeg($('.seg', f), (v) => { kondisi = v; });
      $('#a-h', f).addEventListener('input', (e) => angkaRp(e.target, 'Harga beli'));
      $('#a-q', f).addEventListener('input', (e) => { if (/-/.test(e.target.value)) { e.target.value = '1'; toast('Jumlah minimal 1.', 'warning'); } });
      f.dataset.id = baru ? '' : a.id; f._kondisi = () => kondisi; f._dariNota = dariNota;
    };
    el.onclick = async (e) => {
      if (e.target.closest('td.ck, th.ck')) return;
      const k = e.target.closest('[data-kat]'); if (k) { kat = k.dataset.kat; hal = 1; $$('#kat .chip', isi).forEach((x) => x.classList.toggle('on', x === k)); tabel(); return; }
      const pg = e.target.closest('[data-pg]'); if (pg) { hal = +pg.dataset.pg; tabel(); return; }
      const ed = e.target.closest('[data-edit]'); if (ed) { form(data.rows.find((x) => x.id === ed.dataset.edit)); $('#form', isi).scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      const b = e.target.closest('[data-bulk]');
      if (b && b.dataset.bulk === 'batal-pilih') return P.kosongkan();
      if (b && b.dataset.bulk === 'hapus') { const al = await mintaTeks({ title: 'Hapus ' + P.ids().length + ' aset dari daftar', label: 'Alasan (dijual, hilang, rusak total…)', min: 3, ok: 'Hapus', catatan: 'Aset tidak dihitung lagi di nilai inventaris, tetapi tetap tersimpan dan bisa dipulihkan.' }); if (al && (await tulis('aset.hapus', { ids: P.ids(), alasan: al }, { btn: b, teks: 'Menghapus aset…' })).success) { P.kosongkan(); dataHapus = null; muat(true); } return; }
      if (b && b.dataset.bulk === 'pulih') { if ((await tulis('aset.hapus', { ids: P.ids(), pulihkan: true }, { btn: b, teks: 'Memulihkan aset…' })).success) { P.kosongkan(); dataHapus = null; dihapus = false; muat(true); } return; }
      const a = e.target.closest('[data-act]'); if (!a || !data) return; const f = $('#form', isi);
      if (a.dataset.act === 'baru') { form(null); f.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => $('#a-n', f).focus(), 300); }
      if (a.dataset.act === 'batal-edit') form(null);
      if (a.dataset.act === 'foto') unggahFotoUI('aset', f.dataset.id, () => muat(true));
      if (a.dataset.act === 'simpan-aset') {
        const nama = $('#a-n', f).value.trim(); if (!nama) { $('#a-n', f).classList.add('err'); return toast('Nama barang wajib diisi.', 'warning'); }
        const qty = Math.round(num($('#a-q', f).value)), harga = parseRp($('#a-h', f).value);
        if (!f._dariNota && !(qty >= 1)) { $('#a-q', f).classList.add('err'); return toast('Jumlah aset minimal 1.', 'warning'); }
        const d = { id: f.dataset.id, nama, kategori: $('#a-k', f).value, satuan: $('#a-s', f).value, kondisi: f._kondisi(), lokasi: $('#a-l', f).value, catatan: $('#a-c', f).value };
        if (!f._dariNota) Object.assign(d, { tanggal: $('#a-t', f).value, qty, harga: Math.max(0, harga) });
        const r = await tulis('aset.simpan', d, { btn: a, teks: 'Menyimpan aset…' });
        if (r.success) muat(true);
      }
      if (a.dataset.act === 'unduh') { const ring = [['Total nilai aset', rp(data.ringkas.total)], ['Baik / Perlu ganti / Rusak', (data.ringkas.Baik || 0) + ' / ' + (data.ringkas['Perlu Ganti'] || 0) + ' / ' + (data.ringkas.Rusak || 0)]]; unduhPDF('Aset-Inventaris-' + hariIni(), 'Aset & inventaris lapak', LAPORAN.aset.kol, data.rows, ring, { landscape: true }); }
    };
    const muat = (force) => pakai('aset.list', {}, gambar, { maxAge: force ? 0 : 60000, force, onError: (m) => { isi.innerHTML = `<div class="card">${kosongHTML(m, 'alert')}</div>`; } });
    isi.innerHTML = '<div class="stack"><div class="grid g-4 kpis">' + '<div class="skel h-120"></div>'.repeat(4) + '</div><div class="skel h-200"></div></div>';
    muat(false);
  }
};
