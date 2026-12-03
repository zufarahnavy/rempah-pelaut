/* =====================================================================
   Pesanan acara (wedding / event): paket harga, invoice, pembayaran DP / pelunasan, kwitansi.
   Pemasukan acara masuk buku kas pada TANGGAL UANG DITERIMA.
   ===================================================================== */
'use strict';
const selisihHari = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
const hitungMundur = (t) => { const n = selisihHari(hariIni(), t); return n === 0 ? 'Hari ini' : n === 1 ? 'Besok' : n > 0 ? 'H-' + n : Math.abs(n) + ' hari lalu'; };

Pages.acara = {
  render(el, q) {
    let data = null, filter = 'aktif', cari = '', batalRows = null, detailId = q.id || '';
    const boleh = { ubah: (a) => !a.batal && (Store.bolehDataLain() || milikSaya(a)), batal: (a) => !a.batal && (Store.bolehDataLain() || (milikSaya(a) && Store.aturan.batalSendiri)) };
    el.innerHTML = `${kepala({ judul: 'Pesanan acara', desc: 'Pesanan wedding & event dengan paket harga. Buat invoice, catat DP / pelunasan, dan cetak kwitansi tiap pembayaran. Pemasukan dihitung pada tanggal uang diterima.', acts: `${Store.sup() ? `<button class="btn" data-act="paket">${ic('gift', 'sm')}Paket harga</button>` : ''}<button class="btn primary" data-act="baru">${ic('plus', 'sm')}Pesanan baru</button>` })}<div id="isi"></div>`;
    const isi = $('#isi', el);
    const cfg = () => (data && data.cetak) || {};
    const pkt = () => (data && data.paket) || [];
    const cariA = (id) => (data ? data.rows : []).concat(batalRows || []).find((a) => a.id === id);

    /* ---------------- daftar ---------------- */
    const daftar = () => {
      if (!data) { isi.innerHTML = '<div class="stack"><div class="grid g-4 kpis">' + '<div class="skel h-120"></div>'.repeat(4) + '</div><div class="skel h-200"></div></div>'; return; }
      const s = data.ringkas, t = hariIni();
      const F = { aktif: ['Mendatang', (a) => a.tanggalAcara >= t], belum: ['Belum lunas', (a) => a.sisa > 0], lunas: ['Lunas', (a) => a.status === 'LUNAS'], lalu: ['Sudah lewat', (a) => a.tanggalAcara < t], semua: ['Semua', () => true], batal: ['Dibatalkan', () => true] };
      const src = filter === 'batal' ? (batalRows || []) : data.rows;
      const rows = src.filter(F[filter][1]).filter((a) => !cari || (a.noInvoice + ' ' + a.customer + ' ' + a.namaAcara + ' ' + a.lokasi + ' ' + a.noHp).toLowerCase().includes(cari))
        .sort((a, b) => (filter === 'aktif' || filter === 'belum' ? (a.tanggalAcara < b.tanggalAcara ? -1 : 1) : (a.tanggalAcara < b.tanggalAcara ? 1 : -1)));
      isi.innerHTML = `<div class="stack">
        <div class="grid g-4 kpis">
          ${kpiHTML({ label: 'Acara mendatang', ikon: 'calendar', cls: 'accent', val: fmtNum(s.mendatang), foot: s.pesanan + ' pesanan aktif' })}
          ${kpiHTML({ label: 'Nilai pesanan', ikon: 'gift', val: rp(s.nilai), foot: 'Semua pesanan aktif' })}
          ${kpiHTML({ label: 'Sudah diterima', ikon: 'cash', val: rp(s.dibayar), foot: fmtNum(s.nilai ? s.dibayar / s.nilai * 100 : 0, 0) + '% dari nilai pesanan' })}
          ${kpiHTML({ label: 'Sisa tagihan', ikon: 'receipt', hero: true, val: rp(s.sisa), foot: s.belumLunas + ' pesanan belum lunas' })}
        </div>
        <div class="card">
          <div class="row wrap gap-8 mb-12"><div class="chips scroll grow" id="flt">${Object.keys(F).map((k) => `<button class="chip ${k === filter ? 'on' : ''}" data-f="${k}">${F[k][0]}${k !== 'batal' ? ` <span class="n">(${data.rows.filter(F[k][1]).length})</span>` : ''}</button>`).join('')}</div><div class="search" style="min-width:220px">${ic('search')}<input class="input" id="cari" placeholder="Cari customer, acara, invoice…" value="${esc(cari)}"></div></div>
          ${filter === 'batal' && !batalRows ? '<div class="skel h-120"></div>' : rows.length ? `<div class="acara-list">${rows.map((a) => `<button class="acara-card ${a.batal ? 'batal' : ''}" data-id="${esc(a.id)}">
              <div class="ac-tgl"><b>${tgl(a.tanggalAcara, 'd')}</b><span>${tgl(a.tanggalAcara, 'MMM yyyy')}</span><em>${a.batal ? 'Batal' : hitungMundur(a.tanggalAcara)}</em></div>
              <div class="grow" style="min-width:0"><div class="row gap-8 wrap"><b class="truncate">${esc(a.customer)}</b>${badgeStatus(a.status)}${liniDari(a.lini) === LINI_ICE ? badgeLini(a.lini, true) : ''}</div><div class="small muted truncate">${esc(a.namaAcara)} · ${esc(a.lokasi || 'Lokasi belum diisi')}</div>
                <div class="xs muted mt-4">${esc(a.noInvoice)} · ${esc(a.items.map((i) => i.nama + (i.qty > 1 ? ' ×' + i.qty : '')).join(', '))}</div>
                <div class="meter s mt-8 ${a.status === 'LUNAS' ? 'success' : ''}"><i data-w="${a.total ? Math.min(100, a.dibayar / a.total * 100) : 0}"></i></div></div>
              <div class="r"><b class="tnum">${rp(a.total)}</b><div class="xs ${a.sisa ? 'warn' : 'ok'}">${a.sisa ? 'sisa ' + rp(a.sisa) : 'lunas'}</div></div></button>`).join('')}</div>` : kosongHTML(filter === 'aktif' ? 'Belum ada acara mendatang. Tekan "Pesanan baru" untuk mencatat pesanan wedding / event.' : 'Tidak ada pesanan pada filter ini.', 'gift')}
        </div></div>`;
      animasiBatang(isi);
      $('#cari', isi).addEventListener('input', debounce((e) => { cari = e.target.value.toLowerCase(); daftar(); const c = $('#cari', isi); c.focus(); c.setSelectionRange(c.value.length, c.value.length); }, 220));
    };

    /* ---------------- detail ---------------- */
    const detail = (a) => {
      if (!a) { isi.innerHTML = `<div class="card">${kosongHTML('Pesanan tidak ditemukan.', 'gift')}<div class="center mt-12"><button class="btn" data-act="kembali">${ic('arr-l', 'sm')}Kembali</button></div></div>`; return; }
      const bayar = a.bayar || [], aktifB = bayar.filter((b) => !b.batal);
      const pk = {}; pkt().forEach((p) => { pk[p.id] = p; });
      isi.innerHTML = `<div class="stack">
        <div class="row wrap gap-8"><button class="btn sm ghost" data-act="kembali">${ic('arr-l', 'sm')}Semua pesanan</button><span class="grow"></span>
          <button class="btn" data-inv="${esc(a.id)}">${ic('file', 'sm')}Invoice PDF</button>
          ${!a.batal && a.sisa > 0 ? `<button class="btn primary" data-bayar="${esc(a.id)}">${ic('cash', 'sm')}Catat pembayaran</button>` : ''}</div>
        ${a.batal ? `<div class="notice danger">${ic('ban')}<div><b>Pesanan dibatalkan</b><div class="small">${esc(a.dibatalkanOleh)}: ${esc(a.alasanBatal)}</div></div></div>` : ''}
        <div class="grid g-main">
          <div class="stack">
            <div class="card"><div class="card-head"><div><div class="row gap-8 wrap"><h2>${esc(a.customer)}</h2>${badgeStatus(a.status)}</div><div class="sub">${esc(a.noInvoice)} · dibuat ${esc(a.oleh)} ${esc(relatif(a.dibuat))}${a.diubah ? ' · diubah ' + esc(a.diubahOleh) : ''}</div></div>
              ${boleh.ubah(a) ? `<button class="btn sm" data-ubah="${esc(a.id)}">${ic('edit', 'sm')}Ubah</button>` : ''}</div>
              <div class="grid g-2 info-grid">${[['Nama acara', a.namaAcara, 'gift'], ['Tanggal acara', tgl(a.tanggalAcara, 'EEEE, d MMMM yyyy') + (a.batal ? '' : ' · ' + hitungMundur(a.tanggalAcara)), 'calendar'], ['Lokasi', a.lokasi || '—', 'pin'], ['No. HP / WA', a.noHp || '—', 'wa'], ['Tanggal invoice', tgl(a.tanggalInvoice, 'd MMM yyyy'), 'file'], ['Jatuh tempo pelunasan', a.jatuhTempo ? tgl(a.jatuhTempo, 'd MMM yyyy') : '—', 'alert'], ['Masuk pembukuan', liniDari(a.lini), 'book']].map((x) => `<div class="li"><span class="icon-box s">${ic(x[2], 'sm')}</span><div class="grow"><div class="s">${x[0]}</div><div class="t">${esc(x[1])}</div></div></div>`).join('')}</div>
              ${a.catatan ? `<p class="small muted mt-8">Catatan: ${esc(a.catatan)}</p>` : ''}</div>
            <div class="card"><h3>Rincian pesanan</h3>
              <div class="table-wrap mt-8"><table class="tbl compact"><thead><tr><th>Deskripsi</th><th class="c">Jumlah</th><th class="r">Harga</th><th class="r">Total</th></tr></thead><tbody>${a.items.map((i) => `<tr><td><b>${esc(i.nama)}</b>${pk[i.idPaket] && pk[i.idPaket].isi.length ? `<div class="xs muted">${esc(pk[i.idPaket].isi.join(' · '))}</div>` : ''}</td><td class="c">${i.qty}${i.idPaket ? ' paket' : ''}</td><td class="r tnum">${rp(i.harga)}</td><td class="r tnum strong">${rp(i.total)}</td></tr>`).join('')}</tbody></table></div>
              <div class="mt-8"><div class="sum-row"><span>Subtotal</span><span class="v">${rp(a.subtotal)}</span></div><div class="sum-row"><span>Biaya tambahan${a.ketBiayaTambahan ? ' <span class="xs muted">(' + esc(a.ketBiayaTambahan) + ')</span>' : ''}</span><span class="v">${rp(a.biayaTambahan)}</span></div><div class="big-total mt-8"><div><b>Total pembayaran</b><div class="xs muted">DP ${fmtNum(a.dpPersen)}% = ${rp(a.dpNominal)}</div></div><span class="v">${rp(a.total)}</span></div></div>
              ${a.varian && a.varian.length ? `<div class="mt-12"><div class="small strong">Request varian</div><div class="chips mt-4">${a.varian.map((v) => `<span class="badge plain">${esc(v.nama)} · ${v.qty} cup</span>`).join('')}</div></div>` : ''}</div>
          </div>
          <div class="stack">
            <div class="card"><h3>Pembayaran</h3>
              <div class="row between mt-12 small"><span class="muted">Sudah dibayar</span><b class="tnum">${rp(a.dibayar)}</b></div><div class="meter mt-4 ${a.status === 'LUNAS' ? 'success' : ''}"><i data-w="${a.total ? Math.min(100, a.dibayar / a.total * 100) : 0}"></i></div>
              <div class="row between mt-4 small"><span class="muted">Sisa tagihan</span><b class="tnum ${a.sisa ? 'warn' : 'ok'}">${rp(a.sisa)}</b></div>
              <div class="mt-12">${bayar.length ? bayar.map((b) => `<div class="li top ${b.batal ? 'redup' : ''}"><span class="icon-box s ${b.batal ? '' : 'success'}">${ic(b.batal ? 'ban' : 'cash', 'sm')}</span><div class="grow" style="min-width:0"><div class="row between gap-8"><b class="${b.batal ? 'coret' : ''}">${esc(b.jenis)}</b><b class="tnum ${b.batal ? 'coret' : ''}">${rp(b.nominal)}</b></div><div class="s">${esc(b.noKwitansi)} · ${tgl(b.tanggal, 'd MMM yyyy')} · ${esc(b.metode)}</div>${b.batal ? `<div class="xs bad">Dibatalkan: ${esc(b.alasanBatal)}</div>` : ''}
                <div class="row gap-4 mt-4"><button class="btn xs" data-kw="${esc(b.id)}" title="Kwitansi PDF">${ic('download', 'sm')}Kwitansi</button>${!b.batal && boleh.batal(a) ? `<button class="btn xs ghost" data-batal-bayar="${esc(b.id)}">${ic('ban', 'sm')}Batalkan</button>` : ''}</div></div></div>`).join('') : kosongHTML('Belum ada pembayaran. Catat DP saat uang diterima.', 'cash')}</div>
              ${!a.batal && a.sisa > 0 ? `<button class="btn primary block mt-12" data-bayar="${esc(a.id)}">${ic('cash', 'sm')}${aktifB.length ? 'Catat pelunasan / cicilan' : 'Catat DP'}</button>` : ''}</div>
            ${boleh.batal(a) ? `<button class="btn danger block" data-batal-acara="${esc(a.id)}">${ic('ban', 'sm')}Batalkan pesanan</button>` : ''}
          </div>
        </div></div>`;
      animasiBatang(isi);
    };
    const gambar = () => { if (detailId) detail(cariA(detailId)); else daftar(); };
    const buka = (id) => { detailId = id; history.replaceState(null, '', '#/acara' + (id ? '?id=' + encodeURIComponent(id) : '')); gambar(); scrollTo({ top: 0, behavior: 'smooth' }); };

    /* ---------------- form pesanan ---------------- */
    const formPesanan = (lama) => {
      const o = (Store.opsi || {}).acara || {}, varianOn = o.varianAktif !== false;
      const f = lama ? JSON.parse(JSON.stringify(lama)) : { lini: LINI_SEDUH, customer: '', noHp: '', namaAcara: 'Wedding / Pernikahan', tanggalAcara: addDays(hariIni(), 14), lokasi: '', tanggalInvoice: hariIni(), jatuhTempo: '', items: [], biayaTambahan: 0, ketBiayaTambahan: '', dpPersen: o.dpPersen === undefined ? 60 : o.dpPersen, varian: [], catatan: '' };
      const qPaket = {}; f.items.filter((i) => i.idPaket).forEach((i) => { qPaket[i.idPaket] = i.qty; });
      const hargaPaket = {}; f.items.filter((i) => i.idPaket).forEach((i) => { hargaPaket[i.idPaket] = i.harga; });
      let lain = f.items.filter((i) => !i.idPaket).map((i) => ({ nama: i.nama, qty: i.qty, harga: i.harga }));
      let varian = (f.varian || []).map((v) => ({ idMenu: v.idMenu || '', nama: v.nama, qty: v.qty }));
      let tempoManual = !!(lama && lama.jatuhTempo);
      const paketAktif = pkt().filter((p) => p.aktif || qPaket[p.id]);
      const m = Modal.open({ title: lama ? 'Ubah pesanan ' + esc(lama.noInvoice) : 'Pesanan acara baru', sub: 'Nomor invoice dibuat otomatis saat disimpan.', size: 'xl', tutupLuar: false,
        body: `<div class="grid g-main acara-form"><div class="col">
          <div class="form-grid">
            <div class="field"><label>Nama customer <span class="hint">wajib</span></label><input class="input" id="f-cust" value="${esc(f.customer)}" placeholder="mis. Kak Issah"></div>
            <div class="field"><label>No. HP / WA</label><input class="input" id="f-hp" inputmode="tel" value="${esc(f.noHp)}" placeholder="08…"></div>
            <div class="field"><label>Nama acara <span class="hint">wajib</span></label><input class="input" id="f-acara" list="dl-acara" value="${esc(f.namaAcara)}"><datalist id="dl-acara"><option value="Wedding / Pernikahan"><option value="Lamaran"><option value="Aqiqah"><option value="Ulang Tahun"><option value="Event Kantor"><option value="Wisuda"></datalist></div>
            <div class="field"><label>Tanggal acara <span class="hint">wajib</span></label><input class="input" type="date" id="f-tgl" value="${esc(f.tanggalAcara)}"></div>
            <div class="field span-2"><label>Lokasi acara</label><input class="input" id="f-lok" value="${esc(f.lokasi)}" placeholder="mis. Gedung Aula Paraduta Kodim Berau"></div>
            <div class="field span-2"><label>Masuk pembukuan</label><div class="pill-pilih" role="radiogroup" aria-label="Masuk pembukuan">${[LINI_SEDUH, LINI_ICE].map((l) => `<label><input type="radio" name="f-lini" value="${l}" ${l === liniDari(f.lini) ? 'checked' : ''}><span><i class="lini-dot ${l === LINI_ICE ? 'ice' : ''}"></i>${l}</span></label>`).join('')}</div><div class="xs muted mt-4">DP & pelunasan pesanan ini masuk ke kas lini yang dipilih (pada tanggal uang diterima).</div></div>
            <div class="field"><label>Tanggal invoice</label><input class="input" type="date" id="f-tinv" value="${esc(f.tanggalInvoice)}" max="${hariIni()}"></div>
            <div class="field"><label>Jatuh tempo pelunasan <span class="hint" id="tempo-hint"></span></label><input class="input" type="date" id="f-tempo" value="${esc(f.jatuhTempo)}"></div>
          </div>
          <div class="card-head mt-16"><div><h3>Paket</h3><div class="sub">Pilih jumlah paket yang dipesan</div></div></div>
          <div class="paket-pilih">${paketAktif.length ? paketAktif.map((p) => `<div class="paket-opsi ${qPaket[p.id] ? 'on' : ''}" data-pk="${esc(p.id)}"><div class="grow"><div class="row gap-8"><b>${esc(p.nama)}</b>${p.aktif ? '' : '<span class="badge plain">nonaktif</span>'}</div><div class="kpi-val" style="font-size:18px">${rp(hargaPaket[p.id] || p.harga)}</div><div class="xs muted">${esc(p.isi.join(' · '))}</div></div>
              <div class="stepper"><button type="button" data-pk-min="${esc(p.id)}" aria-label="Kurangi">${ic('minus', 'sm')}</button><input class="qin" inputmode="numeric" data-pk-q="${esc(p.id)}" value="${qPaket[p.id] || ''}" placeholder="0" aria-label="Jumlah ${esc(p.nama)}"><button type="button" class="plus" data-pk-plus="${esc(p.id)}" aria-label="Tambah">${ic('plus', 'sm')}</button></div></div>`).join('') : `<div class="notice">${ic('info')}<div class="small">Belum ada paket aktif.${Store.sup() ? ' Tambahkan lewat tombol Paket harga.' : ''} Anda tetap bisa mengisi item lain di bawah.</div></div>`}</div>
          <div class="card-head mt-16"><div><h3>Item lain <span class="hint">opsional</span></h3><div class="sub">mis. tambahan cup di luar paket</div></div><button class="btn sm" data-lain-tambah>${ic('plus', 'sm')}Item</button></div>
          <div id="lain"></div>
          <div class="form-grid mt-12"><div class="field"><label>Biaya tambahan</label><div class="input-rp"><span>Rp</span><input class="input" id="f-biaya" inputmode="numeric" value="${f.biayaTambahan ? fmtNum(f.biayaTambahan) : ''}" placeholder="0"></div></div><div class="field"><label>Keterangan biaya tambahan</label><input class="input" id="f-ketb" value="${esc(f.ketBiayaTambahan)}" placeholder="mis. ongkos kirim luar kota"></div></div>
          ${varianOn ? `<div class="card-head mt-16"><div><h3>Request varian <span class="hint">opsional</span></h3><div class="sub" id="varian-sub">Varian menu yang diminta pemesan</div></div><button class="btn sm" data-var-tambah>${ic('plus', 'sm')}Varian</button></div><div id="varian"></div><datalist id="dl-menu">${(Store.menu || []).map((mn) => `<option value="${esc(mn.nama)}">`).join('')}</datalist>` : ''}
          <div class="field mt-12"><label>Catatan <span class="hint">opsional</span></label><textarea class="input" id="f-cat" placeholder="mis. minta gelas bertutup, datang jam 09.00">${esc(f.catatan)}</textarea></div>
        </div>
        <aside><div class="card sticky-side"><h3>Ringkasan</h3><div id="rk" class="mt-8"></div>
          <div class="field mt-12"><label>DP (%)</label><input class="input" id="f-dp" inputmode="decimal" value="${esc(f.dpPersen)}"></div></div></aside></div>`,
        foot: `<button class="btn" data-x2>Batal</button><span class="grow"></span><button class="btn" data-pv>${ic('eye', 'sm')}Pratinjau invoice</button><button class="btn primary" data-ok>${ic('check', 'sm')}${lama ? 'Simpan perubahan' : 'Simpan pesanan'}</button>` });
      const M = m.el;
      const lainHTML = () => lain.length ? lain.map((x, i) => `<div class="row wrap gap-8 li" data-lain="${i}"><input class="input grow" data-lf="nama" value="${esc(x.nama)}" placeholder="Nama item" aria-label="Nama item"><input class="input" style="width:80px" data-lf="qty" inputmode="numeric" value="${x.qty || ''}" placeholder="Qty" aria-label="Jumlah"><div class="input-rp" style="width:150px"><span>Rp</span><input class="input" data-lf="harga" inputmode="numeric" value="${x.harga ? fmtNum(x.harga) : ''}" placeholder="Harga" aria-label="Harga"></div><button class="btn ghost icon-only sm" data-lain-hapus="${i}" aria-label="Hapus">${ic('trash', 'sm')}</button></div>`).join('') : '';
      const varianHTML = () => varian.map((v, i) => `<div class="row gap-8 li" data-var="${i}"><input class="input grow" data-vf="nama" list="dl-menu" value="${esc(v.nama)}" placeholder="Nama varian / menu" aria-label="Varian"><input class="input" style="width:90px" data-vf="qty" inputmode="numeric" value="${v.qty || ''}" placeholder="Cup" aria-label="Jumlah cup"><button class="btn ghost icon-only sm" data-var-hapus="${i}" aria-label="Hapus">${ic('trash', 'sm')}</button></div>`).join('');
      const kumpulkan = () => {
        const items = [];
        pkt().forEach((p) => { const qn = num(qPaket[p.id]); if (qn > 0) items.push({ idPaket: p.id, nama: p.nama, qty: qn, harga: hargaPaket[p.id] || p.harga, total: qn * (hargaPaket[p.id] || p.harga) }); });
        lain.filter((x) => x.nama && num(x.qty) > 0).forEach((x) => items.push({ idPaket: '', nama: x.nama, qty: num(x.qty), harga: num(x.harga), total: num(x.qty) * num(x.harga) }));
        const subtotal = items.reduce((s, x) => s + x.total, 0), biaya = parseRp($('#f-biaya', M).value), dp = Math.max(0, Math.min(100, Number(String($('#f-dp', M).value).replace(',', '.')) || 0));
        return { items, subtotal, biaya, total: subtotal + biaya, dp, dpNominal: Math.round((subtotal + biaya) * dp / 100) };
      };
      const tempoAuto = () => { const t = $('#f-tgl', M).value, ti = $('#f-tinv', M).value || hariIni(); if (!t) return ''; let x = addDays(t, -(num(o.jatuhTempoHari) || 0)); if (x < ti) x = ti; return x; };
      const segar = () => {
        const k = kumpulkan();
        if (!tempoManual) $('#f-tempo', M).value = tempoAuto();
        $('#tempo-hint', M).textContent = tempoManual ? '' : 'otomatis';
        const kuota = pkt().reduce((s, p) => s + num(qPaket[p.id]) * (p.varianCup || 0), 0), dipakai = varian.reduce((s, v) => s + num(v.qty), 0);
        const vs = $('#varian-sub', M); if (vs) vs.innerHTML = kuota ? `Kuota request varian dari paket: <b>${kuota} cup</b> · terisi <b class="${dipakai > kuota ? 'bad' : ''}">${dipakai} cup</b>` : 'Varian menu yang diminta pemesan';
        $('#rk', M).innerHTML = `${k.items.map((i) => `<div class="sum-row"><span class="small">${esc(i.nama)} × ${i.qty}</span><span class="v small">${rp(i.total)}</span></div>`).join('') || '<div class="small muted">Belum ada paket / item.</div>'}
          <div class="sum-row mt-8"><span>Subtotal</span><span class="v">${rp(k.subtotal)}</span></div><div class="sum-row"><span>Biaya tambahan</span><span class="v">${rp(k.biaya)}</span></div>
          <div class="big-total mt-8"><div><b>Total</b></div><span class="v">${rp(k.total)}</span></div>
          <div class="sum-row mt-8"><span>DP ${fmtNum(k.dp)}%</span><span class="v">${rp(k.dpNominal)}</span></div><div class="sum-row"><span>Pelunasan ${fmtNum(100 - k.dp)}%</span><span class="v">${rp(k.total - k.dpNominal)}</span></div>
          ${lama && lama.dibayar ? `<div class="sum-row"><span>Sudah dibayar</span><span class="v ok">${rp(lama.dibayar)}</span></div>` : ''}`;
        $$('.paket-opsi', M).forEach((x) => x.classList.toggle('on', num(qPaket[x.dataset.pk]) > 0));
      };
      $('#lain', M).innerHTML = lainHTML(); const vEl = $('#varian', M); if (vEl) vEl.innerHTML = varianHTML(); segar();
      const dataKirim = () => {
        const k = kumpulkan();
        const lr = $('[name=f-lini]:checked', M);
        return { id: lama ? lama.id : '', lini: lr ? lr.value : LINI_SEDUH, customer: $('#f-cust', M).value.trim(), noHp: $('#f-hp', M).value.trim(), namaAcara: $('#f-acara', M).value.trim(), tanggalAcara: $('#f-tgl', M).value, lokasi: $('#f-lok', M).value.trim(), tanggalInvoice: $('#f-tinv', M).value || hariIni(), jatuhTempo: $('#f-tempo', M).value,
          items: k.items.map((i) => ({ idPaket: i.idPaket, nama: i.nama, qty: i.qty, harga: i.harga })), biayaTambahan: k.biaya, ketBiayaTambahan: $('#f-ketb', M).value.trim(), dpPersen: k.dp,
          varian: varian.filter((v) => v.nama && num(v.qty) > 0).map((v) => ({ idMenu: ((Store.menu || []).find((mn) => mn.nama === v.nama) || {}).id || '', nama: v.nama, qty: num(v.qty) })), catatan: $('#f-cat', M).value.trim(), _k: k };
      };
      const cek = (d) => { if (!d.customer) return 'Nama customer wajib diisi.'; if (!d.namaAcara) return 'Nama acara wajib diisi.'; if (!d.tanggalAcara) return 'Tanggal acara wajib diisi.'; if (!d.items.length) return 'Pilih minimal satu paket atau isi item lain.'; if (d.items.some((i) => !(i.harga > 0))) return 'Harga item lain harus diisi.'; if (lama && d._k.total < lama.dibayar) return 'Total baru lebih kecil dari yang sudah dibayar (' + rp(lama.dibayar) + ').'; return ''; };
      M.addEventListener('input', (e) => {
        const t = e.target;
        if (t.dataset.pkQ) { t.value = t.value.replace(/[^\d]/g, '').slice(0, 3); qPaket[t.dataset.pkQ] = num(t.value); segar(); return; }
        const rl = t.closest('[data-lain]'); if (rl) { const x = lain[+rl.dataset.lain]; if (t.dataset.lf === 'harga') x.harga = angkaRp(t, 'Harga'); else if (t.dataset.lf === 'qty') { t.value = t.value.replace(/[^\d]/g, ''); x.qty = num(t.value); } else x.nama = t.value; segar(); return; }
        const rv = t.closest('[data-var]'); if (rv) { const v = varian[+rv.dataset.var]; if (t.dataset.vf === 'qty') { t.value = t.value.replace(/[^\d]/g, ''); v.qty = num(t.value); } else v.nama = t.value; segar(); return; }
        if (t.id === 'f-biaya') { angkaRp(t, 'Biaya tambahan'); segar(); }
        if (t.id === 'f-dp' || t.id === 'f-tgl' || t.id === 'f-tinv') segar();
        if (t.id === 'f-tempo') { tempoManual = !!t.value; segar(); }
      });
      M.addEventListener('click', async (e) => {
        const pl = e.target.closest('[data-pk-plus]'), mn = e.target.closest('[data-pk-min]');
        if (pl || mn) { const id = (pl || mn).dataset[pl ? 'pkPlus' : 'pkMin']; qPaket[id] = Math.max(0, num(qPaket[id]) + (pl ? 1 : -1)); const inp = $(`[data-pk-q="${CSS.escape(id)}"]`, M); if (inp) inp.value = qPaket[id] || ''; segar(); return; }
        if (e.target.closest('[data-lain-tambah]')) { lain.push({ nama: '', qty: 1, harga: 0 }); $('#lain', M).innerHTML = lainHTML(); $$('[data-lf=nama]', M).pop().focus(); return; }
        const lh = e.target.closest('[data-lain-hapus]'); if (lh) { lain.splice(+lh.dataset.lainHapus, 1); $('#lain', M).innerHTML = lainHTML(); segar(); return; }
        if (e.target.closest('[data-var-tambah]')) { varian.push({ nama: '', qty: '' }); $('#varian', M).innerHTML = varianHTML(); $$('[data-vf=nama]', M).pop().focus(); return; }
        const vh = e.target.closest('[data-var-hapus]'); if (vh) { varian.splice(+vh.dataset.varHapus, 1); $('#varian', M).innerHTML = varianHTML(); segar(); return; }
        if (e.target.closest('[data-x2]')) return m.close();
        if (e.target.closest('[data-pv]')) {
          const d = dataKirim(), g = cek(d); if (g) return toast(g, 'warning');
          const a = { noInvoice: lama ? lama.noInvoice : '(draf — nomor dibuat saat disimpan)', tanggalInvoice: d.tanggalInvoice, jatuhTempo: d.jatuhTempo, customer: d.customer, noHp: d.noHp, namaAcara: d.namaAcara, tanggalAcara: d.tanggalAcara, lokasi: d.lokasi, items: d._k.items, subtotal: d._k.subtotal, biayaTambahan: d._k.biaya, ketBiayaTambahan: d.ketBiayaTambahan, total: d._k.total, dpPersen: d._k.dp, dpNominal: d._k.dpNominal, varian: d.varian, bayar: lama ? lama.bayar : [], dibayar: lama ? lama.dibayar : 0 };
          a.sisa = Math.max(0, a.total - a.dibayar); a.status = a.dibayar <= 0 ? 'BELUM BAYAR' : a.dibayar < a.total ? 'DP' : 'LUNAS';
          return tampilPDF(() => Dok.invoice(a, cfg(), pkt()), Dok.nama('Invoice-draf', d.customer), 'Pratinjau invoice', 'Draf — belum disimpan', e.target.closest('[data-pv]'));
        }
        const ok = e.target.closest('[data-ok]');
        if (ok) {
          const d = dataKirim(), g = cek(d); if (g) return toast(g, 'warning');
          delete d._k;
          const r = await tulis('acara.simpan', d, { btn: ok, teks: 'Menyimpan pesanan…' });
          if (!r.success) return;
          m.close(); await muat(true);
          const p = r.data.pesanan; if (p) { buka(p.id); if (!lama) setTimeout(() => toast('Tekan "Invoice PDF" untuk mengunduh invoice.', 'info', p.noInvoice), 600); }
        }
      });
    };

    /* ---------------- catat pembayaran ---------------- */
    const formBayar = (a) => {
      const sudah = (a.bayar || []).some((b) => !b.batal);
      let jenis = !sudah ? (a.dpNominal >= a.sisa ? 'Pelunasan' : 'DP') : 'Pelunasan';
      const nominalDefault = (j) => (j === 'DP' ? Math.min(a.dpNominal, a.sisa) : j === 'Pelunasan' ? a.sisa : 0);
      const untukDefault = (j) => (j === 'DP' ? 'DP pembayaran' : j === 'Pelunasan' ? 'Pelunasan pembayaran' : 'Pembayaran') + ' konsumsi ' + ((Store.app || {}).nama || '') + ' untuk acara ' + a.namaAcara;
      let untukManual = false;
      const metode = (cfg().metode || ['Tunai', 'Transfer']);
      const m = Modal.open({ title: 'Catat pembayaran', sub: esc(a.customer) + ' · ' + esc(a.noInvoice) + ' · sisa ' + rp(a.sisa), size: 'md',
        body: `<div class="col"><div class="field"><label>Jenis pembayaran</label><div id="by-j">${segHTML(['DP', 'Cicilan', 'Pelunasan'].map((x) => ({ v: x, l: x })), jenis, 'full')}</div></div>
          <div class="form-grid"><div class="field"><label>Tanggal uang diterima</label><input class="input" type="date" id="by-t" value="${hariIni()}" max="${hariIni()}"></div><div class="field"><label>Metode</label><select class="input" id="by-m">${metode.map((x) => `<option ${x === 'Transfer' ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div></div>
          <div class="field"><label>Nominal</label><div class="input-rp lg"><span>Rp</span><input class="input" id="by-n" inputmode="numeric" value="${fmtNum(nominalDefault(jenis))}"></div><div class="xs muted mt-4" id="by-tb"></div></div>
          <div class="field"><label>Untuk pembayaran</label><textarea class="input" id="by-u" rows="2">${esc(untukDefault(jenis))}</textarea></div>
          <div class="field"><label>Catatan <span class="hint">opsional</span></label><input class="input" id="by-c" placeholder="mis. transfer dari rekening a.n. suami"></div>
          <div class="notice info">${ic('info')}<div class="small">Uang ini masuk buku kas pada tanggal diterima. Kwitansi bernomor otomatis langsung bisa diunduh.</div></div></div>`,
        foot: `<button class="btn" data-x2>Batal</button><button class="btn primary" data-ok>${ic('check', 'sm')}Simpan & buat kwitansi</button>` });
      const M = m.el, nom = $('#by-n', M);
      const tb = () => { const v = parseRp(nom.value); $('#by-tb', M).textContent = v ? terbilang(v) + (v > a.sisa ? ' — melebihi sisa ' + rp(a.sisa) : '') : ''; };
      tb();
      pasangSeg($('#by-j .seg', M), (v) => { jenis = v; const d = nominalDefault(v); if (d) nom.value = fmtNum(d); if (!untukManual) $('#by-u', M).value = untukDefault(v); tb(); });
      nom.addEventListener('input', () => { angkaRp(nom, 'Nominal'); tb(); });
      $('#by-u', M).addEventListener('input', () => { untukManual = true; });
      $('[data-x2]', M).onclick = () => m.close();
      $('[data-ok]', M).onclick = async (e) => {
        const n = parseRp(nom.value);
        if (!(n > 0)) return toast('Isi nominal pembayaran.', 'warning');
        if (n > a.sisa) return toast('Nominal melebihi sisa tagihan ' + rp(a.sisa) + '.', 'warning');
        const j = n === a.sisa ? 'Pelunasan' : jenis === 'Pelunasan' ? 'Cicilan' : jenis;
        const r = await tulis('acara.bayar', { idPesanan: a.id, tanggal: $('#by-t', M).value, jenis: j, nominal: n, metode: $('#by-m', M).value, untuk: $('#by-u', M).value.trim(), catatan: $('#by-c', M).value.trim() }, { btn: e.currentTarget, teks: 'Mencatat pembayaran…' });
        if (!r.success) return;
        m.close(); await muat(true); buka(a.id);
        const p = r.data.pesanan, b = r.data.bayar;
        if (p && b) tampilPDF(() => Dok.kwitansi(b, p, cfg()), Dok.nama('Kwitansi', b.noKwitansi), 'Kwitansi ' + b.noKwitansi, esc(p.customer) + ' · ' + b.jenis + ' ' + rp(b.nominal));
      };
    };

    /* ---------------- paket harga (Superadmin) ---------------- */
    const kelolaPaket = () => {
      let edit = null;
      const m = Modal.open({ title: 'Paket harga acara', sub: 'Paket tampil di form pesanan dan di invoice. Paket nonaktif tidak bisa dipilih untuk pesanan baru.', size: 'lg', body: '<div id="pk"></div>', foot: '<button class="btn" data-x2>Tutup</button>' });
      const M = m.el;
      const gb = () => {
        const L = pkt();
        if (edit) {
          const p = edit;
          $('#pk', M).innerHTML = `<div class="col"><div class="form-grid"><div class="field"><label>Nama paket</label><input class="input" id="p-n" value="${esc(p.nama || '')}" placeholder="mis. Package 3"></div><div class="field"><label>Harga</label><div class="input-rp"><span>Rp</span><input class="input" id="p-h" inputmode="numeric" value="${p.harga ? fmtNum(p.harga) : ''}"></div></div>
            <div class="field"><label>Jumlah cup</label><input class="input" id="p-c" inputmode="numeric" value="${p.cup || ''}"></div><div class="field"><label>Bonus cup</label><input class="input" id="p-b" inputmode="numeric" value="${p.bonus || ''}"></div>
            <div class="field"><label>Kuota request varian (cup)</label><input class="input" id="p-v" inputmode="numeric" value="${p.varianCup || ''}"></div><div class="field"><label>Urutan</label><input class="input" id="p-u" inputmode="numeric" value="${p.urutan || ''}"></div></div>
            <div class="field"><label>Isi paket <span class="hint">satu baris satu poin</span></label><textarea class="input" id="p-i" rows="5" placeholder="Stand Booth&#10;Peralatan & 1 Crew&#10;50 Cup (Free 10 Cup)">${esc((p.isi || []).join('\n'))}</textarea></div>
            <label class="check"><input type="checkbox" id="p-a" ${p.aktif !== false ? 'checked' : ''}><span>Paket aktif (bisa dipilih)</span></label>
            <div class="row"><button class="btn" data-pk-batal>Kembali</button><button class="btn primary grow" data-pk-simpan>${ic('check', 'sm')}Simpan paket</button></div></div>`;
          return;
        }
        $('#pk', M).innerHTML = `${L.map((p) => `<div class="li"><span class="icon-box s ${p.aktif ? 'success' : ''}">${ic('gift', 'sm')}</span><div class="grow"><div class="t">${esc(p.nama)} · ${rp(p.harga)} ${p.aktif ? '' : '<span class="badge plain">nonaktif</span>'}</div><div class="s">${esc(p.isi.join(' · '))}</div></div><button class="btn sm" data-pk-edit="${esc(p.id)}">${ic('edit', 'sm')}Ubah</button></div>`).join('') || kosongHTML('Belum ada paket.', 'gift')}<button class="btn block mt-12" data-pk-baru>${ic('plus', 'sm')}Paket baru</button>`;
      };
      gb();
      M.addEventListener('input', (e) => { if (e.target.id === 'p-h') angkaRp(e.target, 'Harga'); if (/^p-[cbvu]$/.test(e.target.id)) e.target.value = e.target.value.replace(/[^\d]/g, ''); });
      M.addEventListener('click', async (e) => {
        if (e.target.closest('[data-x2]')) return m.close();
        const ed = e.target.closest('[data-pk-edit]'); if (ed) { edit = pkt().find((p) => p.id === ed.dataset.pkEdit); gb(); return; }
        if (e.target.closest('[data-pk-baru]')) { edit = { aktif: true, isi: [], urutan: pkt().length + 1 }; gb(); return; }
        if (e.target.closest('[data-pk-batal]')) { edit = null; gb(); return; }
        const sv = e.target.closest('[data-pk-simpan]');
        if (sv) {
          const d = { id: edit.id || '', nama: $('#p-n', M).value.trim(), harga: parseRp($('#p-h', M).value), cup: num($('#p-c', M).value), bonus: num($('#p-b', M).value), varianCup: num($('#p-v', M).value), urutan: num($('#p-u', M).value) || 99, isi: $('#p-i', M).value.split('\n').map((x) => x.trim()).filter(Boolean), aktif: $('#p-a', M).checked };
          if (!d.nama) return toast('Nama paket wajib diisi.', 'warning'); if (!(d.harga > 0)) return toast('Harga paket harus diisi.', 'warning');
          const r = await tulis('paket.simpan', d, { btn: sv, teks: 'Menyimpan paket…' });
          if (r.success) { await muat(true); edit = null; gb(); }
        }
      });
    };

    /* ---------------- event & muat ---------------- */
    el.addEventListener('click', async (e) => {
      const f = e.target.closest('[data-f]'); if (f && f.closest('#flt')) { filter = f.dataset.f; if (filter === 'batal' && !batalRows) { daftar(); const r = await API.call('acara.list', { batal: 'saja' }).catch((x) => ({ success: false, message: x.message })); batalRows = r.success ? r.data.rows : []; } daftar(); return; }
      const c = e.target.closest('.acara-card[data-id]'); if (c) return buka(c.dataset.id);
      const inv = e.target.closest('[data-inv]'); if (inv) { const a = cariA(inv.dataset.inv); if (a) tampilPDF(() => Dok.invoice(a, cfg(), pkt()), Dok.nama('Invoice', a.noInvoice + '_' + a.customer), 'Invoice ' + a.noInvoice, esc(a.customer) + ' · ' + rp(a.total), inv); return; }
      const kw = e.target.closest('[data-kw]'); if (kw) { const a = cariA(detailId), b = a && a.bayar.find((x) => x.id === kw.dataset.kw); if (b) tampilPDF(() => Dok.kwitansi(b, a, cfg()), Dok.nama('Kwitansi', b.noKwitansi), 'Kwitansi ' + b.noKwitansi, esc(a.customer) + ' · ' + b.jenis + ' ' + rp(b.nominal), kw); return; }
      const by = e.target.closest('[data-bayar]'); if (by) { const a = cariA(by.dataset.bayar); if (a) formBayar(a); return; }
      const ub = e.target.closest('[data-ubah]'); if (ub) { const a = cariA(ub.dataset.ubah); if (a) formPesanan(a); return; }
      const bb = e.target.closest('[data-batal-bayar]'); if (bb) { const r = await batalkanData([{ jenis: 'BAYAR', id: bb.dataset.batalBayar }], { judul: 'Batalkan pembayaran', contoh: 'mis. salah nominal, transfer gagal', catatan: 'Pembayaran ditandai "Dibatalkan" dan tidak dihitung di buku kas. Kwitansinya tetap bisa dilihat dengan tanda DIBATALKAN.' }); if (r && r.success) { await muat(true); gambar(); } return; }
      const ba = e.target.closest('[data-batal-acara]'); if (ba) { const r = await batalkanData([{ jenis: 'ACARA', id: ba.dataset.batalAcara }], { judul: 'Batalkan pesanan', contoh: 'mis. acara batal dari pihak customer', catatan: 'Pesanan dan semua pembayarannya ditandai "Dibatalkan" (tidak dihapus). Bila DP tidak dikembalikan, catat ulang sebagai pesanan / pembayaran terpisah.' }); if (r && r.success) { batalRows = null; await muat(true); buka(''); } return; }
      const a = e.target.closest('[data-act]'); if (!a) return;
      if (a.dataset.act === 'baru') { if (!data) return toast('Tunggu data pesanan dimuat…', 'info'); formPesanan(null); }
      if (a.dataset.act === 'paket') { if (data) kelolaPaket(); }
      if (a.dataset.act === 'kembali') buka('');
    });
    const muat = (force) => pakai('acara.list', {}, (d) => { data = d; gambar(); }, { maxAge: force ? 0 : 20000, force, onError: (m) => { isi.innerHTML = `<div class="card">${kosongHTML(m, 'alert')}</div>`; } });
    gambar();
    muat(false).then(() => { if (q.baru && data) formPesanan(null); });
    Lib.siapkan();
  }
};
