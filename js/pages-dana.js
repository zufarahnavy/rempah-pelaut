/* =====================================================================
   v2.1 — Tutup buku bulanan (bagi hasil MOU per lini, petty cash → saldo awal bulan berikutnya)
          Dana Aset (mutasi dengan persetujuan 2 owner + PIN)
   ===================================================================== */
'use strict';
const namaBulan = (b) => (b ? BULAN[+b.slice(5, 7) - 1] + ' ' + b.slice(0, 4) : '');
const daftarBulan = (dari, sampai) => { const out = []; let b = dari; let n = 0; while (b && b <= sampai && n < 120) { out.push(b); b = addDays(b + '-01', 32).slice(0, 7); n++; } return out; };

/* ============================== TUTUP BUKU BULANAN ============================== */
Pages.tutupbuku = {
  izin() { return Store.punya('tutupbuku'); },
  render(el, q) {
    let list = null, bulan = q.b || '', pv = null, sudah = {}, memuat = false;
    el.innerHTML = `${kepala({ judul: 'Tutup buku bulanan', desc: 'Setelah satu bulan selesai dan semua tanggal sudah di-closing: hitung laba bersih tiap lini, sisihkan Dana Aset sesuai MOU, bagi gaji owner, lalu sisa kas (petty cash) otomatis menjadi saldo awal bulan berikutnya.', acts: `<a class="btn" href="#/rekap">${ic('book', 'sm')}Rekap kas</a>${Store.punya('danaAset') ? `<a class="btn" href="#/dana">${ic('shield', 'sm')}Dana Aset</a>` : ''}` })}<div id="isi"><div class="skel h-200"></div></div>`;
    const isi = $('#isi', el);
    const mouBar = (x) => { const d = x.pDana, o1 = (100 - d) * x.p1 / 100, o2 = 100 - d - o1; return `<div class="mou-bar mt-8" title="Dana Aset ${d}% · ${esc(x.owner1)} ${fmtNum(o1, 1)}% · ${esc(x.owner2)} ${fmtNum(o2, 1)}% dari laba"><i style="width:${d}%;background:var(--c-secondary)"></i><i style="width:${o1}%;background:var(--c-primary)"></i><i style="width:${o2}%;background:color-mix(in srgb, var(--c-primary) 50%, var(--c-card))"></i></div><div class="row wrap gap-8 xs muted mt-4"><span>Dana Aset ${fmtNum(d, 1)}%</span><span>· ${esc(x.owner1)} ${fmtNum(x.p1, 1)}% dari sisa</span><span>· ${esc(x.owner2)} ${fmtNum(x.p2, 1)}% dari sisa</span></div>`; };
    /* kartu alur hitungan satu lini (dipakai pratinjau & riwayat) */
    const kartuLini = (x, k) => {
      const ice = k === 'I', nama = ice ? 'Varian Ice' : 'Seduh Hangat';
      const r = (l, v, cls, sub) => `<div class="kas-row ${cls || ''}"><span>${l}${sub ? `<div class="xs muted">${sub}</div>` : ''}</span><b>${v}</b></div>`;
      const laba = x.laba, masuk = x.masuk !== undefined ? x.masuk : x.omset;
      return `<div class="card kas-card ${ice ? 'ice' : ''}"><div class="kas-head"><span class="ico">${ic(ice ? 'drop' : 'cup', 'sm')}</span><div class="grow"><h3>${nama}</h3><div class="xs muted">${x.qty !== undefined ? fmtNum(x.qty) + (ice ? ' botol' : ' cup') : ''}</div></div>${laba < 0 ? '<span class="badge danger">Rugi</span>' : ''}</div>
        <div class="tb-flow">
          ${r('Saldo awal bulan', rp(x.saldoAwal))}
          ${r('Pemasukan', '+' + rp(masuk), 'hasil', x.tips || x.acara ? [x.tips ? 'tips ' + rpK(x.tips) : '', x.acara ? 'acara ' + rpK(x.acara) : ''].filter(Boolean).join(' · ') : '')}
          ${r('Belanja bahan', '−' + rp(x.bahan), 'minus')}
          ${r('Biaya operasional', '−' + rp(x.ops), 'minus')}
          ${r('Biaya tetap (belum dicatat harian)', x.biayaTetap ? '−' + rp(x.biayaTetap) : rp(0), x.biayaTetap ? 'minus' : '')}
          ${r('<b>Laba bersih</b>', rp(laba), 'total')}
          ${mouBar(x)}
          ${r('Dana Aset ' + fmtNum(x.pDana, 1) + '%', rp(x.dana), '', laba > 0 ? 'masuk saldo Dana Aset (otomatis disetujui)' : 'tidak ada bagi hasil saat rugi')}
          ${r('Gaji ' + esc(x.owner1) + ' (' + fmtNum(x.p1, 1) + '%)', rp(x.gaji1))}
          ${r('Gaji ' + esc(x.owner2) + ' (' + fmtNum(x.p2, 1) + '%)', rp(x.gaji2))}
          ${x.alat ? r('Alat dibeli dari kas', '−' + rp(x.alat), 'minus', 'aset, bukan biaya') : ''}
          ${x.talangan ? r('Talangan Dana Aset', '+' + rp(x.talangan), 'hasil', 'menambah kas, bukan omset') : ''}
          ${r('Kas akhir bulan', rp(x.kasAkhir))}
          <div class="saldo-akhir mt-8"><div class="small muted">Petty cash disisakan → saldo awal bulan berikutnya</div><div class="v ${x.petty < 0 ? 'bad' : ''}">${rp(x.petty)}</div></div>
        </div></div>`;
    };
    const gambar = () => {
      if (!list) return;
      const bIni = list.bulanIni, semua = daftarBulan(list.pertama, addDays(bIni + '-01', -1).slice(0, 7)).reverse();
      const sudahTB = {}; list.bulan.forEach((b) => { sudahTB[b.bulan] = b; });
      if (!bulan) bulan = list.calon || semua[0] || '';
      const tb = sudahTB[bulan];
      isi.innerHTML = `<div class="stack anim">
        <div class="card"><div class="grid g-3" style="align-items:end"><div class="field"><label>Bulan</label><select class="input" id="tb-bln">${semua.map((b) => `<option value="${b}" ${b === bulan ? 'selected' : ''}>${namaBulan(b)}${sudahTB[b] ? ' · sudah tutup buku' : b === list.calon ? ' · siap ditutup' : ''}</option>`).join('') || '<option value="">Belum ada bulan yang selesai</option>'}</select></div>
          <div class="inset"><div class="xs muted row gap-6"><i class="lini-dot"></i>MOU Seduh Hangat</div><b class="small">Dana Aset ${fmtNum(list.mou.S.danaAset, 1)}% · ${esc(list.owner[0])} ${fmtNum(list.mou.S.owner1, 1)}% · ${esc(list.owner[1])} ${fmtNum(list.mou.S.owner2, 1)}%</b></div>
          <div class="inset"><div class="xs muted row gap-6"><i class="lini-dot ice"></i>MOU Varian Ice${Store.sup() ? ` · <a href="#/pengaturan?tab=keuangan">atur</a>` : ''}</div><b class="small">Dana Aset ${fmtNum(list.mou.I.danaAset, 1)}% · ${esc(list.owner[0])} ${fmtNum(list.mou.I.owner1, 1)}% · ${esc(list.owner[1])} ${fmtNum(list.mou.I.owner2, 1)}%</b></div></div></div>
        <div id="tb-isi">${tb ? hasilHTML(tb) : pratinjauHTML()}</div>
        ${riwayatHTML(sudahTB)}
        ${Store.sup() ? sabHTML(sudahTB) : ''}
      </div>`;
      animasiBatang(isi);
    };
    const hasilHTML = (tb) => `<div class="stack"><div class="notice success">${ic('lock')}<div class="grow"><b>${namaBulan(tb.bulan)} sudah tutup buku.</b><div class="small">Oleh ${esc(tb.oleh)} · ${esc(tgl(tb.waktu, 'd MMM yyyy, HH:mm'))}. Tanggal-tanggal di bulan ini terkunci permanen.</div></div><button class="btn sm" data-act="pdf-tb" data-b="${tb.bulan}">${ic('download', 'sm')}PDF</button>${Store.sup() ? `<button class="btn sm danger" data-act="batal-tb" data-b="${tb.bulan}">${ic('unlock', 'sm')}Batalkan</button>` : ''}</div>
      <div class="kas-duo">${tb.S ? kartuLini(tb.S, 'S') : ''}${tb.I ? kartuLini(tb.I, 'I') : ''}</div></div>`;
    const pratinjauHTML = () => {
      if (!bulan) return `<div class="card">${kosongHTML('Belum ada bulan yang selesai untuk ditutup.', 'calendar')}</div>`;
      if (!pv || pv.bulan !== bulan) return `<div class="kas-duo"><div class="skel h-200"></div><div class="skel h-200"></div></div>`;
      const tetap = pv.rincianTetap || [];
      return `<div class="stack">
        ${pv.masalah.length ? `<div class="notice ${pv.boleh ? '' : 'danger'}">${ic('alert')}<div class="grow"><b>Belum bisa tutup buku ${namaBulan(bulan)}</b>${pv.masalah.map((m) => `<div class="small mt-4">• ${esc(m)}</div>`).join('')}${(pv.belumClosing || []).length ? `<div class="chips mt-8">${pv.belumClosing.slice(0, 8).map((t) => `<a class="chip" href="#/closing?t=${t}">${tgl(t, 'EEE, d MMM')}</a>`).join('')}</div>` : ''}</div></div>` : `<div class="notice info">${ic('info')}<div class="grow small"><b>Pratinjau ${namaBulan(bulan)}.</b> Periksa angka di bawah. Setelah disimpan, Dana Aset tercatat, gaji owner terhitung, dan petty cash menjadi saldo awal ${namaBulan(addDays(bulan + '-01', 32).slice(0, 7))}.</div></div>`}
        ${tetap.length ? `<div class="card"><div class="card-head"><div><h3>Biaya tetap bulanan</h3><div class="sub">Centang bila sudah dicatat di Biaya Operasional harian bulan ini — agar tidak terpotong dua kali.</div></div>${Store.sup() ? `<a class="link-btn small" href="#/pengaturan?tab=keuangan">Atur ${ic('chev-r', 'sm')}</a>` : ''}</div>
          ${tetap.map((b) => `<label class="tetap-row li"><div class="tetap-info"><div class="row gap-6 wrap"><b class="small">${esc(b.nama)}</b>${badgeLini(b.lini, true)}</div><div class="xs muted">${rp(b.nominal)}${b.terdeteksi ? ' · terdeteksi di biaya harian bulan ini' : ''}</div></div><span class="tetap-q small">Sudah dicatat di Biaya Operasional harian bulan ini?</span><span class="switch"><input type="checkbox" data-tetap="${b.i}" ${b.sudah ? 'checked' : ''} aria-label="Sudah dicatat di Biaya Operasional harian bulan ini?"><span></span></span></label>`).join('')}</div>` : ''}
        <div class="kas-duo">${kartuLini(pv.S, 'S')}${kartuLini(pv.I, 'I')}</div>
        <div class="card"><div class="row wrap gap-8"><div class="grow"><b>Gabungan ${namaBulan(bulan)}</b><div class="small muted">Laba ${rp(pv.S.laba + pv.I.laba)} · Dana Aset ${rp(pv.S.dana + pv.I.dana)} · ${esc(pv.S.owner1)} ${rp(pv.S.gaji1 + pv.I.gaji1)} · ${esc(pv.S.owner2)} ${rp(pv.S.gaji2 + pv.I.gaji2)} · petty cash ${rp(pv.S.petty + pv.I.petty)}</div></div>
          ${Store.sup() ? `<button class="btn dark lg" data-act="simpan-tb" ${pv.boleh ? '' : 'disabled'}>${ic('lock', 'sm')}Tutup buku ${namaBulan(bulan)}</button>` : '<span class="small muted">Hanya Superadmin yang dapat menyimpan tutup buku.</span>'}</div></div>
      </div>`;
    };
    const riwayatHTML = (sudahTB) => {
      const L = list.bulan;
      if (!L.length) return '';
      return `<div class="card"><div class="card-head"><div><h3>Riwayat tutup buku</h3><div class="sub">${L.length} bulan</div></div><button class="btn sm" data-act="pdf-semua">${ic('download', 'sm')}Unduh</button></div>
        <div class="table-wrap"><table class="tbl cards"><thead><tr><th>Bulan</th><th class="r">Laba Seduh</th><th class="r">Laba Ice</th><th class="r">Dana Aset</th><th class="r">${esc(list.owner[0])}</th><th class="r">${esc(list.owner[1])}</th><th class="r">Petty cash</th></tr></thead><tbody>${L.map((b) => { const S = b.S || {}, I = b.I || {}; return `<tr><td data-l="Bulan" class="main-cell"><a href="#/tutupbuku?b=${b.bulan}" data-pilih="${b.bulan}"><b>${namaBulan(b.bulan)}</b></a><div class="xs muted">oleh ${esc(b.oleh)}</div></td><td data-l="Laba Seduh" class="r">${rp(S.laba || 0)}</td><td data-l="Laba Ice" class="r">${rp(I.laba || 0)}</td><td data-l="Dana Aset" class="r">${rp((S.dana || 0) + (I.dana || 0))}</td><td data-l="${esc(list.owner[0])}" class="r">${rp((S.gaji1 || 0) + (I.gaji1 || 0))}</td><td data-l="${esc(list.owner[1])}" class="r">${rp((S.gaji2 || 0) + (I.gaji2 || 0))}</td><td data-l="Petty cash" class="r"><b>${rp((S.petty || 0) + (I.petty || 0))}</b></td></tr>`; }).join('')}</tbody></table></div></div>`;
    };
    const sabHTML = (sudahTB) => {
      const man = list.saldoAwal.filter((x) => x.sumber === 'Manual'), per = {};
      man.forEach((x) => { (per[x.bulan] = per[x.bulan] || {})[x.lini === LINI_ICE ? 'I' : 'S'] = x; });
      return `<div class="card"><div class="card-head"><div><h3>Saldo awal bulan (manual)</h3><div class="sub">Hanya untuk bulan yang bulan sebelumnya tidak ditutup di aplikasi (mis. awal memakai aplikasi). Setelah tutup buku, saldo awal bulan berikutnya terisi otomatis.</div></div><button class="btn sm" data-act="sab-baru">${ic('plus', 'sm')}Isi saldo awal</button></div>
        ${Object.keys(per).length ? Object.keys(per).sort().reverse().map((b) => `<div class="li"><span class="icon-box s">${ic('wallet', 'sm')}</span><div class="grow"><div class="t">${namaBulan(b)}</div><div class="s">Seduh ${per[b].S ? rp(per[b].S.nominal) : '—'} · Ice ${per[b].I ? rp(per[b].I.nominal) : '—'}${(per[b].S || per[b].I).catatan ? ' · ' + esc((per[b].S || per[b].I).catatan) : ''}</div></div>${sudahTB[b] ? '<span class="badge plain">dipakai tutup buku</span>' : `<button class="btn sm ghost" data-act="sab-hapus" data-b="${b}">${ic('trash', 'sm')}</button>`}</div>`).join('') : kosongHTML('Belum ada saldo awal manual.', 'wallet')}</div>`;
    };
    const muatPv = () => {
      if (!bulan || (list && list.bulan.some((b) => b.bulan === bulan))) return;
      const data = { bulan, sudah };
      memuat = true;
      pakai('tutupbuku.preview', data, (d) => { memuat = false; pv = d; const box = $('#tb-isi', isi); if (box) { box.innerHTML = pratinjauHTML(); animasiBatang(box); } }, { maxAge: 10000, onError: (m) => { const box = $('#tb-isi', isi); if (box) box.innerHTML = `<div class="card">${kosongHTML(m, 'alert')}</div>`; } });
    };
    const muat = (force) => pakai('tutupbuku.list', {}, (d) => { list = d; gambar(); muatPv(); }, { maxAge: force ? 0 : 20000, force, onError: (m) => { isi.innerHTML = `<div class="card">${kosongHTML(m, 'alert')}</div>`; } });
    const pdfTB = (bs) => {
      const kol = [{ k: 'uraian', l: 'Uraian' }, { k: 'v', l: 'Nilai', t: 'rp' }];
      const baris = (x) => [{ uraian: 'Saldo awal bulan', v: x.saldoAwal }, { uraian: 'Pemasukan', v: x.omset !== undefined ? x.omset : x.masuk }, { uraian: 'Belanja bahan', v: -x.bahan }, { uraian: 'Biaya operasional', v: -x.ops }, { uraian: 'Biaya tetap tambahan', v: -x.biayaTetap }, { uraian: 'Laba bersih', v: x.laba }, { uraian: 'Dana Aset (' + fmtNum(x.pDana, 1) + '%)', v: x.dana }, { uraian: 'Gaji ' + x.owner1 + ' (' + fmtNum(x.p1, 1) + '%)', v: x.gaji1 }, { uraian: 'Gaji ' + x.owner2 + ' (' + fmtNum(x.p2, 1) + '%)', v: x.gaji2 }, { uraian: 'Alat dari kas', v: -x.alat }, { uraian: 'Talangan Dana Aset', v: x.talangan }, { uraian: 'Kas akhir bulan', v: x.kasAkhir }, { uraian: 'Petty cash disisakan', v: x.petty }];
      const bagian = [];
      bs.forEach((b) => { if (b.S) bagian.push({ judul: 'Seduh Hangat · ' + namaBulan(b.bulan), warna: 'emas', kolom: kol, baris: baris(b.S) }); if (b.I) bagian.push({ judul: 'Varian Ice · ' + namaBulan(b.bulan), warna: 'ice', kolom: kol, baris: baris(b.I) }); });
      const tot = (k) => bs.reduce((a, b) => a + ((b.S || {})[k] || 0) + ((b.I || {})[k] || 0), 0);
      const ring = [['Laba bersih gabungan', rp(tot('laba'))], ['Dana Aset', rp(tot('dana'))], ['Gaji ' + list.owner[0], rp(tot('gaji1'))], ['Gaji ' + list.owner[1], rp(tot('gaji2'))], ['Petty cash', rp(tot('petty'))]];
      unduhPDF('Tutup-Buku-' + (bs.length === 1 ? bs[0].bulan : bs[bs.length - 1].bulan + '_' + bs[0].bulan), 'Tutup buku ' + (bs.length === 1 ? namaBulan(bs[0].bulan) : bs.length + ' bulan'), kol, [], ring, { bagian });
    };
    el.addEventListener('change', (e) => {
      if (e.target.id === 'tb-bln') { bulan = e.target.value; pv = null; sudah = {}; history.replaceState(null, '', '#/tutupbuku?b=' + bulan); gambar(); muatPv(); return; }
      const t = e.target.closest('[data-tetap]'); if (t) { sudah[t.dataset.tetap] = t.checked; muatPv(); }
    });
    el.addEventListener('click', async (e) => {
      const pl = e.target.closest('[data-pilih]'); if (pl) { e.preventDefault(); bulan = pl.dataset.pilih; pv = null; gambar(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
      const a = e.target.closest('[data-act]'); if (!a) return;
      const act = a.dataset.act;
      if (act === 'simpan-tb' && pv) {
        if (!(await konfirmasi({ title: 'Tutup buku ' + namaBulan(bulan) + '?', text: `Seduh Hangat: laba <b>${rp(pv.S.laba)}</b> · Dana Aset ${rp(pv.S.dana)} · petty cash ${rp(pv.S.petty)}<br>Varian Ice: laba <b>${rp(pv.I.laba)}</b> · Dana Aset ${rp(pv.I.dana)} · petty cash ${rp(pv.I.petty)}<br>Semua tanggal di ${namaBulan(bulan)} terkunci permanen. Perlu PIN Anda.`, ok: 'Tutup buku', ikon: 'lock' }))) return;
        const r = await tulis('tutupbuku.simpan', { bulan, sudah }, { btn: a, teks: 'Menutup buku…', pinSub: 'Tutup buku bulanan wajib PIN.' });
        if (r.success) { pv = null; Cache.basi(); App.segarkanBoot(); muat(true); }
      }
      if (act === 'batal-tb') {
        const b = a.dataset.b;
        const alasan = await mintaTeks({ title: 'Batalkan tutup buku ' + namaBulan(b), label: 'Alasan (tercatat di riwayat)', placeholder: 'mis. ada biaya bulan ini yang terlewat', min: 5, area: true, ok: 'Lanjut', catatan: 'Dana Aset otomatis & saldo awal bulan berikutnya ikut dibatalkan. Hanya bisa bila bulan berikutnya belum tutup buku dan Dana Aset dari bulan ini belum terpakai.' });
        if (!alasan) return;
        const r = await tulis('tutupbuku.batal', { bulan: b, alasan }, { btn: a, teks: 'Membatalkan tutup buku…', pinSub: 'Membatalkan tutup buku wajib PIN.' });
        if (r.success) { pv = null; Cache.basi(); muat(true); }
      }
      if (act === 'pdf-tb') { const b = list.bulan.find((x) => x.bulan === a.dataset.b); if (b) pdfTB([b]); }
      if (act === 'pdf-semua') pdfTB(list.bulan);
      if (act === 'sab-hapus' && await konfirmasi({ title: 'Hapus saldo awal manual ' + namaBulan(a.dataset.b) + '?', text: 'Saldo kas mulai tanggal 1 bulan itu kembali dihitung dari rantai harian.', ok: 'Hapus', danger: true })) { if ((await tulis('saldoawal.simpan', { bulan: a.dataset.b, hapus: true }, { btn: a, teks: 'Menghapus…', pinSub: 'Mengubah saldo awal bulan wajib PIN.' })).success) muat(true); }
      if (act === 'sab-baru') {
        const m = Modal.open({ title: 'Saldo awal bulan', sub: 'Isi hasil hitung fisik kas di awal bulan', size: 'sm', body: `<div class="col"><div class="field"><label>Bulan</label><input type="month" class="input" id="sb-b" value="${hariIni().slice(0, 7)}" max="${addDays(hariIni().slice(0, 7) + '-01', 32).slice(0, 7)}"></div>
          <div class="field"><label>Kas Seduh Hangat</label><div class="input-rp"><span>Rp</span><input class="input" id="sb-s" inputmode="numeric" placeholder="0"></div></div>
          <div class="field"><label>Kas Varian Ice</label><div class="input-rp"><span>Rp</span><input class="input" id="sb-i" inputmode="numeric" placeholder="0"></div></div>
          <div class="field"><label>Catatan <span class="hint">opsional</span></label><input class="input" id="sb-c" placeholder="mis. hitung fisik laci 1 Des"></div></div>`, foot: `<button class="btn" data-b>Batal</button><button class="btn primary" data-ok>${ic('check', 'sm')}Simpan</button>` });
        $$('#sb-s, #sb-i', m.el).forEach((i) => i.addEventListener('input', () => angkaRp(i, 'Saldo')));
        $('[data-b]', m.el).onclick = () => m.close();
        $('[data-ok]', m.el).onclick = async (ev) => {
          const d = { bulan: $('#sb-b', m.el).value, catatan: $('#sb-c', m.el).value.trim() };
          if ($('#sb-s', m.el).value) d.S = parseRp($('#sb-s', m.el).value); if ($('#sb-i', m.el).value) d.I = parseRp($('#sb-i', m.el).value);
          if (d.S === undefined && d.I === undefined) return toast('Isi saldo awal minimal satu lini.', 'warning');
          const r = await tulis('saldoawal.simpan', d, { btn: ev.currentTarget, teks: 'Menyimpan saldo awal…', pinSub: 'Mengubah saldo awal bulan wajib PIN.' });
          if (r.success) { m.close(); muat(true); }
        };
      }
    });
    muat(false);
  }
};

/* ============================== DANA ASET ============================== */
const LABEL_JENIS_DANA = { Pemasukan_Otomatis: 'Pemasukan otomatis', Pemasukan_Manual: 'Pemasukan manual', Pengeluaran: 'Pengeluaran', Talangan_Kas: 'Talangan kas' };
const STATUS_DANA = { Menunggu_Persetujuan: ['Menunggu', 'warning'], Disetujui_1: ['Disetujui 1/2', 'warning'], Disetujui_Penuh: ['Disetujui penuh', 'success'], Ditolak: ['Ditolak', 'danger'], Dibatalkan: ['Dibatalkan', ''] };
Pages.dana = {
  izin() { return Store.punya('danaAset'); },
  render(el, q) {
    let data = null, tab = 'perlu', cari = '', hal = 1;
    el.innerHTML = `${kepala({ judul: 'Dana Aset', desc: 'Kas cadangan untuk aset & talangan. Pemasukan otomatis dari tutup buku. Pemasukan manual, pengeluaran, dan talangan kas baru sah setelah disetujui 2 owner berbeda (masing-masing dengan PIN).', acts: `<button class="btn primary" data-act="ajukan">${ic('plus', 'sm')}Ajukan mutasi</button><button class="btn" data-act="pdf">${ic('download', 'sm')}Unduh</button>` })}<div id="isi"><div class="skel h-200"></div></div>`;
    const isi = $('#isi', el);
    const pending = (x) => x.status === 'Menunggu_Persetujuan' || x.status === 'Disetujui_1';
    const sayaBoleh = (x) => data && data.saya && pending(x) && !(x.ap1 && x.ap1.id === Store.me.id);
    const apprHTML = (x) => {
      const i1 = x.ap1 ? `<i class="ok" title="${esc(x.ap1.nama)} · ${esc(tgl(x.ap1.waktu, 'd MMM HH:mm'))}">${esc(inisialNama(x.ap1.nama))}</i>` : x.status === 'Ditolak' ? '<i class="no">×</i>' : '<i>1</i>';
      const i2 = x.ap2 ? `<i class="ok" title="${esc(x.ap2.nama)} · ${esc(tgl(x.ap2.waktu, 'd MMM HH:mm'))}">${esc(inisialNama(x.ap2.nama))}</i>` : x.status === 'Ditolak' ? '<i class="no">×</i>' : '<i>2</i>';
      return `<span class="appr" aria-label="Persetujuan">${i1}${i2}</span>`;
    };
    const gambar = () => {
      if (!data) return;
      const s = data.ringkas, ap = data.approver || [];
      const F = { perlu: ['Perlu persetujuan', pending], semua: ['Semua', () => true], ok: ['Disetujui', (x) => x.status === 'Disetujui_Penuh'], tolak: ['Ditolak / batal', (x) => x.status === 'Ditolak' || x.status === 'Dibatalkan'] };
      const rows = data.rows.filter(F[tab][1]).filter((x) => !cari || (x.id + ' ' + x.keterangan + ' ' + x.label + ' ' + x.oleh + ' ' + x.referensi).toLowerCase().includes(cari));
      const per = 12, page = rows.slice((hal - 1) * per, hal * per);
      isi.innerHTML = `<div class="stack anim">
        ${ap.length < 2 ? `<div class="notice danger">${ic('users')}<div class="grow"><b>Approver Dana Aset belum lengkap (${ap.length}/2).</b><div class="small">Tandai 2 akun owner sebagai "Approver Dana Aset" di Pengguna & PIN. Tanpa 2 approver, pengeluaran & talangan tidak bisa disetujui penuh.</div></div>${Store.sup() ? `<a class="btn sm" href="#/pengguna">${ic('users', 'sm')}Pengguna & PIN</a>` : ''}</div>` : ''}
        <div class="grid g-4 kpis">
          <div class="card kpi hero"><div class="top"><span class="lbl2">Saldo Dana Aset</span><span class="icon-box s">${ic('shield', 'sm')}</span></div><div class="saldo-dana ${s.saldo < 0 ? 'bad' : ''}">${rp(s.saldo)}</div><div class="foot">Hanya mutasi yang disetujui penuh</div></div>
          ${kpiHTML({ label: 'Total pemasukan', ikon: 'trend-up', cls: 'accent', val: rp(s.masuk), foot: 'Otomatis (tutup buku) + manual' })}
          ${kpiHTML({ label: 'Pengeluaran & talangan', ikon: 'trend-down', val: rp(s.keluar + s.talangan), foot: 'Pengeluaran ' + rpK(s.keluar) + ' · talangan ' + rpK(s.talangan) })}
          ${kpiHTML({ label: 'Menunggu persetujuan', ikon: 'clock', val: fmtNum(s.menunggu), foot: s.perluSaya ? '<b>' + s.perluSaya + ' perlu persetujuan Anda</b>' : s.menungguNominal ? 'Keluar ' + rpK(s.menungguNominal) : '—' })}
        </div>
        <div class="card"><div class="row wrap gap-8"><span class="small muted">Approver:</span>${ap.map((u) => `<span class="badge ${u.id === Store.me.id ? 'success' : ''} plain">${ic('user', 'sm')}${esc(u.nama)}${u.id === Store.me.id ? ' (Anda)' : ''}</span>`).join('') || '<span class="small muted">belum ada</span>'}<div class="grow"></div><div class="search" style="min-width:200px">${ic('search')}<input class="input" id="cari" placeholder="Cari keterangan, nota…" value="${esc(cari)}"></div></div>
          <div class="chips scroll mt-12 mb-12">${Object.keys(F).map((k) => `<button class="chip ${k === tab ? 'on' : ''}" data-tab="${k}">${F[k][0]} <span class="n">(${data.rows.filter(F[k][1]).length})</span></button>`).join('')}</div>
          ${rows.length ? `<div class="table-wrap"><table class="tbl cards"><thead><tr><th>Mutasi</th><th class="r">Nominal</th><th class="c">Status</th><th class="c">Persetujuan</th><th></th></tr></thead><tbody>${page.map((x) => `<tr class="${q.id === x.id ? 'sorot' : ''} ${x.status === 'Ditolak' || x.status === 'Dibatalkan' ? 'redup' : ''}"><td data-l="Mutasi" class="main-cell"><div class="row gap-8 top"><span class="icon-box s ${x.masuk ? 'success' : x.jenis === 'Talangan_Kas' ? 'info' : 'danger'}">${ic(x.masuk ? 'trend-up' : x.jenis === 'Talangan_Kas' ? 'refresh' : 'trend-down', 'sm')}</span><div><b>${esc(LABEL_JENIS_DANA[x.jenis] || x.jenis)}</b>${x.lini ? ' ' + badgeLini(x.lini, true) : ''}<div class="small" style="white-space:normal;max-width:360px">${esc(x.keterangan)}</div><div class="xs muted">${tgl(x.tanggal, 'd MMM yyyy')} · diajukan ${esc(x.oleh)}${x.efektif && x.jenis === 'Talangan_Kas' && x.status === 'Disetujui_Penuh' ? ' · masuk kas ' + tgl(x.efektif, 'd MMM') : ''}${x.referensi && x.referensi.indexOf('Nota:') === 0 ? ` · <a href="#/belanja?tab=daftar&nota=${esc(x.referensi.slice(5))}">${esc(x.referensi.slice(5))}</a>` : ''}</div>${x.alasanTolak ? `<div class="xs bad mt-4">${esc(x.status === 'Dibatalkan' ? 'Dibatalkan' : 'Ditolak')} ${esc(x.ditolakOleh)}: ${esc(x.alasanTolak)}</div>` : ''}</div></div></td>
              <td data-l="Nominal" class="r nowrap"><b class="${x.masuk ? 'ok' : 'bad'}">${x.masuk ? '+' : '−'}${rp(x.nominal)}</b></td>
              <td data-l="Status" class="c"><span class="badge ${(STATUS_DANA[x.status] || ['', ''])[1]}">${(STATUS_DANA[x.status] || [x.status])[0]}</span></td>
              <td data-l="Persetujuan" class="c">${x.jenis === 'Pemasukan_Otomatis' ? '<span class="xs muted">otomatis</span>' : apprHTML(x)}</td>
              <td data-l="" class="r"><div class="row gap-4" style="justify-content:flex-end;flex-wrap:wrap">${sayaBoleh(x) ? `<button class="btn xs success" data-setuju="${esc(x.id)}">${ic('check', 'sm')}Setujui</button><button class="btn xs danger" data-tolak="${esc(x.id)}">Tolak</button>` : ''}${pending(x) && (x.idPengaju === Store.me.id || Store.sup()) && x.referensi.indexOf('Nota:') !== 0 ? `<button class="btn xs ghost" data-batal="${esc(x.id)}">Batalkan</button>` : ''}</div></td></tr>`).join('')}</tbody></table></div>${pagerHTML(rows.length, hal, per, 'mutasi')}` : kosongHTML(tab === 'perlu' ? 'Tidak ada pengajuan yang menunggu persetujuan.' : 'Belum ada mutasi.', 'shield')}
        </div>
        <div class="card"><b>Aturan Dana Aset</b><ul class="small muted" style="margin:8px 0 0;padding-left:18px"><li><b>Pemasukan otomatis</b>: bagian Dana Aset dari tutup buku bulanan (langsung sah).</li><li><b>Pemasukan manual, Pengeluaran, Talangan kas</b>: berstatus Menunggu, sah setelah disetujui 2 owner berbeda (masing-masing memasukkan PIN).</li><li><b>Talangan kas</b> menambah Kas Seduh Hangat / Kas Varian Ice pada tanggal disetujui penuh — bukan omset & bukan laba.</li><li>Belanja alat dengan sumber "Dana Aset" otomatis diajukan sebagai Pengeluaran.</li></ul></div>
      </div>`;
      $('#cari', isi).addEventListener('input', debounce((e) => { cari = e.target.value.toLowerCase(); hal = 1; gambar(); const c = $('#cari', isi); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }, 250));
      if (q.id) { const r = $('tr.sorot', isi); if (r) setTimeout(() => r.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120); }
    };
    const muat = (force) => pakai('dana.list', { semua: true }, (d) => { data = d; if (q.id && !d.rows.some((x) => x.id === q.id && pending(x))) tab = 'semua'; gambar(); }, { maxAge: force ? 0 : 15000, force, onError: (m) => { isi.innerHTML = `<div class="card">${kosongHTML(m, 'alert')}</div>`; } });
    const ajukan = () => {
      const m = Modal.open({ title: 'Ajukan mutasi Dana Aset', sub: 'Sah setelah disetujui 2 owner berbeda (dengan PIN)', body: `<div class="col">
          <div class="field"><label>Jenis</label><div class="pill-pilih" role="radiogroup">${[['Pengeluaran', 'Pengeluaran'], ['Talangan_Kas', 'Talangan kas'], ['Pemasukan_Manual', 'Pemasukan manual']].map((j, i) => `<label><input type="radio" name="dj" value="${j[0]}" ${i === 0 ? 'checked' : ''}><span>${j[1]}</span></label>`).join('')}</div></div>
          <div class="field hidden" id="dj-lini"><label>Talangan ke kas</label><div class="pill-pilih">${[LINI_SEDUH, LINI_ICE].map((l, i) => `<label><input type="radio" name="dl" value="${l}" ${i === 0 ? 'checked' : ''}><span><i class="lini-dot ${l === LINI_ICE ? 'ice' : ''}"></i>${l}</span></label>`).join('')}</div><div class="xs muted mt-4">Masuk ke kas lini itu pada tanggal disetujui penuh (menambah saldo kas, bukan omset).</div></div>
          <div class="form-grid"><div class="field"><label>Tanggal</label><input type="date" class="input" id="dj-tgl" value="${hariIni()}" max="${hariIni()}"></div><div class="field"><label>Nominal</label><div class="input-rp"><span>Rp</span><input class="input" id="dj-nom" inputmode="numeric" placeholder="0"></div></div></div>
          <div class="field"><label>Keterangan <span class="hint">wajib</span></label><textarea class="input" id="dj-ket" placeholder="mis. servis kompor & ganti regulator"></textarea></div>
          <div class="xs muted">Saldo Dana Aset saat ini: <b>${rp((data || { ringkas: { saldo: 0 } }).ringkas.saldo)}</b></div></div>`, foot: `<button class="btn" data-b>Batal</button><button class="btn primary" data-ok>${ic('check', 'sm')}Ajukan</button>` });
      const jn = () => ($('[name=dj]:checked', m.el) || {}).value;
      $$('[name=dj]', m.el).forEach((r) => r.onchange = () => $('#dj-lini', m.el).classList.toggle('hidden', jn() !== 'Talangan_Kas'));
      $('#dj-nom', m.el).addEventListener('input', (e) => angkaRp(e.target, 'Nominal'));
      $('[data-b]', m.el).onclick = () => m.close();
      $('[data-ok]', m.el).onclick = async (ev) => {
        const d = { jenis: jn(), tanggal: $('#dj-tgl', m.el).value, nominal: parseRp($('#dj-nom', m.el).value), keterangan: $('#dj-ket', m.el).value.trim() };
        if (d.jenis === 'Talangan_Kas') d.lini = ($('[name=dl]:checked', m.el) || {}).value;
        if (!(d.nominal > 0)) return toast('Isi nominal lebih dari 0.', 'warning');
        if (d.keterangan.length < 3) return toast('Tuliskan keterangan.', 'warning');
        const r = await tulis('dana.ajukan', d, { btn: ev.currentTarget, teks: 'Mengajukan…' });
        if (r.success) { m.close(); tab = 'perlu'; muat(true); App.segarkanBoot(); }
      };
    };
    el.addEventListener('click', async (e) => {
      const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; hal = 1; gambar(); return; }
      const pg = e.target.closest('[data-pg]'); if (pg) { hal = +pg.dataset.pg; gambar(); return; }
      const st = e.target.closest('[data-setuju]');
      if (st) { const x = data.rows.find((y) => y.id === st.dataset.setuju); if (!x) return; if (!(await konfirmasi({ title: 'Setujui ' + (LABEL_JENIS_DANA[x.jenis] || x.jenis).toLowerCase() + ' ' + rp(x.nominal) + '?', text: esc(x.keterangan) + '<br>' + (x.ap1 ? 'Ini persetujuan kedua — mutasi langsung sah.' : 'Ini persetujuan pertama — masih perlu persetujuan owner kedua.'), ok: 'Setujui dengan PIN', ikon: 'shield' }))) return; const r = await tulis('dana.setujui', { id: x.id }, { btn: st, teks: 'Menyimpan persetujuan…', pinSub: 'Persetujuan Dana Aset wajib PIN Anda.' }); if (r.success) { Cache.basi(); muat(true); App.segarkanBoot(); } return; }
      const tl = e.target.closest('[data-tolak]');
      if (tl) { const alasan = await mintaTeks({ title: 'Tolak pengajuan', label: 'Alasan penolakan', placeholder: 'mis. belum mendesak', min: 3, area: true, ok: 'Lanjut' }); if (!alasan) return; const r = await tulis('dana.tolak', { id: tl.dataset.tolak, alasan }, { btn: tl, teks: 'Menolak…', pinSub: 'Penolakan Dana Aset wajib PIN Anda.' }); if (r.success) { muat(true); App.segarkanBoot(); } return; }
      const bt = e.target.closest('[data-batal]');
      if (bt && await konfirmasi({ title: 'Batalkan pengajuan?', text: 'Pengajuan ditandai Dibatalkan dan tidak bisa disetujui lagi.', ok: 'Batalkan', danger: true })) { if ((await tulis('dana.batal', { id: bt.dataset.batal }, { btn: bt, teks: 'Membatalkan…' })).success) { muat(true); App.segarkanBoot(); } return; }
      const a = e.target.closest('[data-act]'); if (!a) return;
      if (a.dataset.act === 'ajukan') ajukan();
      if (a.dataset.act === 'pdf' && data) {
        const rows = data.rows.map((x) => ({ tanggal: x.tanggal, jenis: LABEL_JENIS_DANA[x.jenis] || x.jenis, lini: x.lini || '', ket: x.keterangan, nominal: x.masuk ? x.nominal : -x.nominal, status: (STATUS_DANA[x.status] || [x.status])[0], ap: [x.ap1 && x.ap1.nama, x.ap2 && x.ap2.nama].filter((n) => n && n !== 'Tutup buku').join(' & ') || (x.jenis === 'Pemasukan_Otomatis' ? 'otomatis' : '') }));
        unduhPDF('Dana-Aset-' + hariIni(), 'Mutasi Dana Aset per ' + tgl(hariIni(), 'd MMMM yyyy'), [{ k: 'tanggal', l: 'Tanggal', t: 'tgl' }, { k: 'jenis', l: 'Jenis' }, { k: 'lini', l: 'Lini' }, { k: 'ket', l: 'Keterangan' }, { k: 'nominal', l: 'Nominal', t: 'rp' }, { k: 'status', l: 'Status' }, { k: 'ap', l: 'Disetujui' }], rows, [['Saldo Dana Aset', rp(data.ringkas.saldo)], ['Total pemasukan', rp(data.ringkas.masuk)], ['Pengeluaran', rp(data.ringkas.keluar)], ['Talangan kas', rp(data.ringkas.talangan)]], { landscape: true });
      }
    });
    muat(false);
  }
};
function inisialNama(n) { return String(n || '?').replace(/^(H\.|Hj\.|Haji|Mas|Mbak)\s*/i, '').split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join('').toUpperCase(); }
