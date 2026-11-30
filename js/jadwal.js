/**
 * ============================================================
 *  SIMUS — Jadwal pengawas: susun otomatis (F-08) dan editor
 *  grid manual (F-09). Pemeriksaan bentrok/peringatan berjalan
 *  langsung di browser dengan aturan yang sama dengan server.
 * ============================================================
 */
'use strict';

Hal.jadwal = {
  draf: {},          // "ID_Sesi|ID_Ruang" → { ID_Pengawas_1, ID_Pengawas_2, Terkunci, Catatan }
  tanggal: null,
  tukar: null,       // { key, slot } saat mode tukar aktif
  kotor() { return Object.keys(this.draf).length > 0; },
  buang() { this.draf = {}; this.tukar = null; },

  render(root, q) {
    this.root = root;
    if (q && q.tanggal && M.tanggal.indexOf(q.tanggal) > -1) this.tanggal = q.tanggal;
    if (!this.tanggal || M.tanggal.indexOf(this.tanggal) === -1) this.tanggal = M.tanggal.indexOf(hariIni()) > -1 ? hariIni() : (M.tanggal[0] || '');
    this.gambar();
    on(root, 'click', '[data-tgl]', (e, b) => { this.tanggal = b.dataset.tgl; this.gambar(); });
    on(root, 'click', '[data-slot]', (e, b) => this.klikSlot(b.dataset.key, Number(b.dataset.slot)));
    on(root, 'click', '[data-kunci-sel]', (e, b) => { e.stopPropagation(); this.kunci(b.dataset.kunciSel); });
    on(root, 'click', '[data-susun]', (e, b) => this.susun(b, false));
    on(root, 'click', '[data-acak]', (e, b) => this.susun(b, true));
    on(root, 'click', '[data-kosongkan]', (e, b) => this.kosongkan(b));
    on(root, 'click', '[data-simpan]', (e, b) => this.simpan(b));
    on(root, 'click', '[data-batal]', async () => { if (await konfirmasi({ judul: 'Batalkan semua perubahan?', teks: Object.keys(this.draf).length + ' sel yang diubah dikembalikan ke versi tersimpan.', ya: 'Batalkan perubahan', bahaya: true })) { this.buang(); this.gambar(); } });
    on(root, 'click', '[data-riwayat]', () => { if (this.kotor()) return toast('peringatan', 'Simpan atau batalkan perubahan dulu'); Riwayat.buka('TUGAS'); });
    on(root, 'click', '[data-batal-tukar]', () => { this.tukar = null; this.gambar(); });
  },

  // ---------- Data efektif = server + draf ----------
  efektif() {
    const list = M.tugas.map((t) => Object.assign({}, t, this.draf[t.ID_Sesi + '|' + t.ID_Ruang] || {}));
    const ada = {};
    list.forEach((t) => { ada[t.ID_Sesi + '|' + t.ID_Ruang] = true; });
    Object.keys(this.draf).forEach((k) => {
      if (ada[k]) return;
      const [sid, rid] = k.split('|');
      list.push(Object.assign({ ID_Sesi: sid, ID_Ruang: rid, ID_Pengawas_1: '', ID_Pengawas_2: '', Terkunci: 'YA', Sumber: 'MANUAL', Catatan: '' }, this.draf[k]));
    });
    return list;
  },
  sel(list, key) {
    const t = list.find((x) => x.ID_Sesi + '|' + x.ID_Ruang === key);
    if (t) return t;
    const [sid, rid] = key.split('|');
    return { ID_Sesi: sid, ID_Ruang: rid, ID_Pengawas_1: '', ID_Pengawas_2: '', Terkunci: 'TIDAK', Sumber: '', Catatan: '' };
  },
  setDraf(key, ubah) {
    const list = this.efektif();
    const cur = this.sel(list, key);
    const asli = M.tugasByKey[key] || { ID_Pengawas_1: '', ID_Pengawas_2: '', Terkunci: 'TIDAK', Catatan: '' };
    const baru = { ID_Pengawas_1: cur.ID_Pengawas_1 || '', ID_Pengawas_2: cur.ID_Pengawas_2 || '', Terkunci: cur.Terkunci || 'TIDAK', Catatan: cur.Catatan || '' };
    Object.assign(baru, ubah);
    if (baru.ID_Pengawas_1 === (asli.ID_Pengawas_1 || '') && baru.ID_Pengawas_2 === (asli.ID_Pengawas_2 || '') && baru.Terkunci === (asli.Terkunci || 'TIDAK')) delete this.draf[key];
    else this.draf[key] = baru;
  },

  gambar() {
    const u = M.ujian;
    const needs = M.kebutuhan();
    const list = this.efektif();
    const cek = periksaTugas(list);
    const beban = hitungBeban(list);
    const nilai = Object.values(beban);
    let terisi = 0;
    needs.forEach((n) => { const t = this.sel(list, n.sesi.ID_Sesi + '|' + n.ruang.ID_Ruang); if (t.ID_Pengawas_1) terisi++; if (M.N === 2 && t.ID_Pengawas_2) terisi++; });
    const slot = needs.length * M.N;
    const nDraf = Object.keys(this.draf).length;
    const nKurangTgl = {};
    needs.forEach((n) => { const t = this.sel(list, n.sesi.ID_Sesi + '|' + n.ruang.ID_Ruang); const isi = (t.ID_Pengawas_1 ? 1 : 0) + (M.N === 2 && t.ID_Pengawas_2 ? 1 : 0); if (isi < M.N) nKurangTgl[n.sesi.Tanggal] = (nKurangTgl[n.sesi.Tanggal] || 0) + 1; });
    const bentrokTgl = {};
    cek.bentrok.forEach((b) => { const s = M.sesiById[b.ID_Sesi]; if (s) bentrokTgl[s.Tanggal] = (bentrokTgl[s.Tanggal] || 0) + 1; });
    setHtml(this.root, html`<header class="pagehead">
        <div class="pagehead__titles"><div class="eyebrow">${(u.Singkatan || u.Nama_Ujian) + ' ' + (u.Tahun_Pelajaran || '')} <span class="badge badge--success badge--xs">${ic('circle', 'ms--xs ms--fill')}Periode aktif</span></div>
          <div class="pagehead__title"><h1 class="pagehead__h1">Jadwal Pengawas</h1><span class="pagehead__sub">Matriks pengawas berbasis beban seimbang</span></div></div>
        <div class="pagehead__tools">
          <button class="btn btn--secondary" data-riwayat>${ic('history')}Versi Sebelumnya</button>
          <button class="btn btn--secondary" data-acak ${needs.length ? '' : raw('disabled')}>${ic('shuffle')}Acak Ulang</button>
          <button class="btn btn--danger-soft" data-kosongkan ${M.tugas.length ? '' : raw('disabled')}>${ic('delete_sweep')}Kosongkan yang Belum Terkunci</button>
          <button class="btn btn--primary" data-susun ${needs.length ? '' : raw('disabled')}>${ic('auto_awesome')}Susun Otomatis</button>
          <button class="btn btn--dark" data-simpan ${nDraf ? '' : raw('disabled')}>${ic('save')}Simpan${nDraf ? ' (' + nDraf + ')' : ''}</button>
          <a class="btn btn--secondary btn--icon" href="#/rekap?tab=matriks" aria-label="Cetak matriks jadwal" title="Cetak matriks jadwal">${ic('print')}</a>
        </div></header>
      <section class="summary">
        <div class="summary__item">${ic('groups')}<span><small>Keterisian</small><b>${angka(terisi)}<span class="muted"> / ${angka(slot)} slot</span></b></span></div>
        <div class="summary__item ${slot - terisi ? 'tone--warning' : 'tone--success'}">${ic(slot - terisi ? 'warning' : 'check_circle')}<span><small>Kebutuhan</small><b>${slot - terisi ? (slot - terisi) + ' pengawas kurang' : 'Terpenuhi'}</b></span></div>
        <div class="summary__item ${cek.bentrok.length ? 'tone--danger' : 'tone--success'}">${ic(cek.bentrok.length ? 'error' : 'verified')}<span><small>Integritas</small><b>${cek.bentrok.length} bentrok · ${cek.peringatan.length} peringatan</b></span></div>
        <div class="summary__item">${ic('balance')}<span><small>Distribusi beban</small><b>${nilai.length ? Math.min(...nilai) + '–' + Math.max(...nilai) : 0} sesi / guru</b></span></div>
      </section>
      ${!needs.length ? html`<div class="card">${kosong({ ikon: 'assignment_ind', judul: 'Belum ada ruang yang membutuhkan pengawas', teks: 'Pengawas dijadwalkan untuk ruang yang berisi peserta dari tingkat yang memiliki mata ujian pada sesi tersebut. Lengkapi sesi, jadwal mata ujian, dan penempatan peserta.', aksi: html`<div class="row"><a class="btn btn--secondary" href="#/sesi">Sesi & jadwal mapel</a><a class="btn btn--primary" href="#/penempatan">Penempatan peserta</a></div>` })}</div>` : html`
      <div class="tabbar">
        <div class="tabs tabs--pill" role="tablist" aria-label="Tanggal ujian">${M.tanggal.map((t) => html`<button class="tab ${t === this.tanggal ? 'is-active' : ''}" role="tab" aria-selected="${t === this.tanggal}" data-tgl="${t}">${tglTab(t)}${bentrokTgl[t] ? html`<span class="dot dot--danger" aria-label="ada bentrok"></span>` : nKurangTgl[t] ? html`<span class="dot dot--warning" aria-label="ada slot kurang"></span>` : ''}</button>`)}</div>
        <div class="legend">
          <span class="legend__item"><span class="legend__sw legend__sw--ok"></span>Lengkap</span>
          <span class="legend__item"><span class="legend__sw legend__sw--warning"></span>Peringatan / kurang</span>
          <span class="legend__item"><span class="legend__sw legend__sw--danger"></span>Bentrok</span>
          <span class="legend__item">${ic('lock', 'ms--xs')}Terkunci</span>
        </div>
      </div>
      ${this.tukar ? html`<div class="banner banner--info">${ic('swap_horiz')}<span><b>Mode tukar:</b> pilih slot pengawas lain pada sesi yang sama untuk ditukar dengan <b>${M.namaGuru(this.sel(list, this.tukar.key)['ID_Pengawas_' + this.tukar.slot]) || 'slot kosong'}</b>.</span><button class="btn btn--secondary btn--sm" data-batal-tukar>Batal</button></div>` : ''}
      ${this.matriks(list, cek, needs)}`}
      ${nDraf ? html`<div class="savebar" role="region" aria-label="Perubahan belum disimpan">${ic('edit_note')}<span><b>${nDraf} sel diubah</b> · ${cek.bentrok.length ? html`<span class="text-danger">${cek.bentrok.length} bentrok harus diperbaiki sebelum menyimpan</span>` : 'periksa lalu simpan'}</span>
        <button class="btn btn--secondary btn--sm" data-batal>Batalkan</button><button class="btn btn--primary btn--sm" data-simpan ${cek.bentrok.length ? raw('disabled') : ''}>${ic('save')}Simpan perubahan</button></div>` : ''}`);
    Admin.perbaruiShell();
  },

  matriks(list, cek, needs) {
    const tgl = this.tanggal;
    const sesi = M.sesi.filter((s) => s.Tanggal === tgl);
    const needKey = {};
    needs.forEach((n) => { needKey[n.sesi.ID_Sesi + '|' + n.ruang.ID_Ruang] = n; });
    const ruang = M.ruangAktif.filter((r) => sesi.some((s) => needKey[s.ID_Sesi + '|' + r.ID_Ruang]));
    const bentrokSel = {};
    cek.bentrok.forEach((b) => b.ruang.forEach((r) => { (bentrokSel[b.ID_Sesi + '|' + r] = bentrokSel[b.ID_Sesi + '|' + r] || []).push(b.ID_Guru); }));
    const warnSel = {};
    cek.peringatan.forEach((w) => { (warnSel[w.ID_Sesi + '|' + w.ID_Ruang] = warnSel[w.ID_Sesi + '|' + w.ID_Ruang] || []).push(w); });
    const menit = (s) => { const a = String(s.Jam_Mulai).split(':'), b = String(s.Jam_Selesai).split(':'); return (Number(b[0]) * 60 + Number(b[1])) - (Number(a[0]) * 60 + Number(a[1])); };
    return html`<section class="card card--flush">
      <div class="card__head card__head--pad"><span class="card__icon tone--navy">${ic('grid_view')}</span><div><h2 class="card__title">Matriks pengawas: ${tglPanjang(tgl)}</h2><p class="card__sub">Klik nama pengawas untuk mengganti atau menugaskan.</p></div>
        <span class="badge badge--neutral card__aside">Standar: ${M.N} pengawas / ruang</span></div>
      <div class="grid-wrap grid-wrap--flat"><table class="sched">
        <thead><tr><th scope="col">${ic('meeting_room', 'ms--sm')} Ruang ujian</th>${sesi.map((s) => {
          const ms = M.mapelSesi[s.ID_Sesi] || {};
          return html`<th scope="col"><span class="sched__sesi">Sesi ${s.Sesi_Ke} · ${jamTitik(s.Jam_Mulai)}–${jamTitik(s.Jam_Selesai)}</span><span class="sched__time">${menit(s)} menit</span>
            <span class="sched__mapel">${Object.keys(ms).sort().map((t) => M.chipMapel(ms[t], t, true))}</span></th>`;
        })}</tr></thead>
        <tbody>${ruang.map((r) => {
          const isi = M.isiRuang[r.ID_Ruang] || {};
          const jml = Object.keys(isi).reduce((a, t) => a + isi[t].length, 0);
          return html`<tr><th scope="row"><span class="sched__room">${r.Nama_Ruang}</span><span class="sched__roomsub">${ic('groups', 'ms--xs')}${jml} peserta · Kls ${Object.keys(isi).sort().join(', ')}</span>${r.Lokasi ? html`<span class="sched__roomsub">${r.Lokasi}</span>` : ''}</th>
            ${sesi.map((s) => {
              const key = s.ID_Sesi + '|' + r.ID_Ruang;
              const n = needKey[key];
              if (!n) return html`<td class="sched__none"><span class="muted">Tidak ada ujian</span></td>`;
              return html`<td>${this.selHtml(key, this.sel(list, key), bentrokSel[key] || [], warnSel[key] || [], n)}</td>`;
            })}</tr>`;
        })}</tbody></table></div>
      <div class="card__foot pad-x">${ic('info', 'ms--xs')} Sistem memeriksa bentrok sesi, batas ${M.maksHari} tugas/hari, ketidaksediaan guru${M.larang ? ', dan larangan mengawasi mapel yang diampu' : ''}.</div>
    </section>`;
  },

  selHtml(key, t, bentrokGuru, warn, n) {
    const isi = (t.ID_Pengawas_1 ? 1 : 0) + (M.N === 2 && t.ID_Pengawas_2 ? 1 : 0);
    const kunci = t.Terkunci === 'YA';
    const diubah = !!this.draf[key];
    let kelas = '', flag;
    if (bentrokGuru.length) { kelas = 'is-conflict'; flag = html`<span class="slot__flag">${ic('error')}Bentrok jadwal</span>`; }
    else if (warn.length) { kelas = 'is-warning'; flag = html`<span class="slot__flag" title="${warn.map((w) => w.pesan).join('; ')}">${ic('warning')}${warn[0].jenis === 'MAPEL' ? 'Mengampu mapel ujian' : warn[0].jenis === 'TIDAK_BERSEDIA' ? 'Tidak bersedia' : 'Melebihi batas tugas'}</span>`; }
    else if (isi < M.N) { kelas = 'is-warning'; flag = html`<span class="slot__flag">${ic('warning')}Kurang ${M.N - isi} pengawas</span>`; }
    else { flag = html`<span class="badge badge--success badge--xs">${ic('check_circle')}Lengkap · ${t.Sumber === 'MANUAL' || diubah ? 'Manual' : 'Otomatis'}</span>`; }
    if (kunci && !bentrokGuru.length && !warn.length && isi >= M.N) kelas = 'is-locked';
    const sedang = this.tukar && this.tukar.key === key;
    return html`<div class="slot ${kelas} ${diubah ? 'is-dirty' : ''} ${sedang ? 'is-selected' : ''}">
      <div class="slot__top">${flag}<button class="slot__lock" data-kunci-sel="${key}" aria-pressed="${kunci}" aria-label="${kunci ? 'Buka kunci sel' : 'Kunci sel'}" title="${kunci ? 'Terkunci: dipertahankan saat susun otomatis' : 'Tidak terkunci'}">${ic(kunci ? 'lock' : 'lock_open')}</button></div>
      ${[1, 2].slice(0, M.N).map((i) => {
        const g = t['ID_Pengawas_' + i];
        const bt = g && bentrokGuru.indexOf(g) > -1;
        const wr = g && warn.some((w) => w.ID_Guru === g);
        const tk = this.tukar && this.tukar.key === key && this.tukar.slot === i;
        return g ? html`<button class="person ${bt ? 'is-conflict' : wr ? 'is-warning' : ''} ${tk ? 'is-picked' : ''}" data-slot="${i}" data-key="${key}" aria-label="Pengawas ${i}: ${M.namaGuru(g)}. Ganti">${avatar(M.namaGuru(g), bt ? 'danger' : wr ? 'warning' : 'blue')}<span class="person__name">${M.namaGuru(g) || g}</span></button>`
          : html`<button class="slot__empty" data-slot="${i}" data-key="${key}">${ic('person_add')}Isi pengawas ${i}</button>`;
      })}
      ${t.Catatan ? html`<span class="slot__src">${ic('sticky_note_2', 'ms--xs')}${t.Catatan}</span>` : ''}
    </div>`;
  },

  kunci(key) {
    const t = this.sel(this.efektif(), key);
    this.setDraf(key, { Terkunci: t.Terkunci === 'YA' ? 'TIDAK' : 'YA' });
    this.gambar();
  },

  klikSlot(key, slot) {
    if (this.tukar) {
      const a = this.tukar;
      this.tukar = null;
      if (a.key === key && a.slot === slot) { this.gambar(); return; }
      if (a.key.split('|')[0] !== key.split('|')[0]) { toast('peringatan', 'Tukar hanya dalam sesi yang sama', 'Pilih slot pada kolom sesi yang sama.'); this.gambar(); return; }
      const list = this.efektif();
      const ta = this.sel(list, a.key), tb = this.sel(list, key);
      const ga = ta['ID_Pengawas_' + a.slot] || '', gb = tb['ID_Pengawas_' + slot] || '';
      if (a.key === key) this.setDraf(key, { ['ID_Pengawas_' + a.slot]: gb, ['ID_Pengawas_' + slot]: ga, Terkunci: 'YA' });
      else { this.setDraf(a.key, { ['ID_Pengawas_' + a.slot]: gb, Terkunci: 'YA' }); this.setDraf(key, { ['ID_Pengawas_' + slot]: ga, Terkunci: 'YA' }); }
      toast('info', 'Pengawas ditukar', 'Periksa lalu simpan perubahan.');
      this.gambar();
      return;
    }
    this.laci(key, slot);
  },

  // ---------- Kandidat untuk satu slot ----------
  kandidat(key, slot) {
    const [sid, rid] = key.split('|');
    const s = M.sesiById[sid];
    const list = this.efektif();
    const cur = this.sel(list, key);
    const sekarang = cur['ID_Pengawas_' + slot] || '';
    const lain = M.N === 2 ? (cur['ID_Pengawas_' + (slot === 1 ? 2 : 1)] || '') : '';
    const n = M.kebutuhan().find((x) => x.sesi.ID_Sesi === sid && x.ruang.ID_Ruang === rid);
    const total = {}, hari = {}, diSesi = {}, ruangPernah = {};
    list.forEach((t) => {
      const ts = M.sesiById[t.ID_Sesi];
      if (!ts) return;
      [1, 2].slice(0, M.N).forEach((i) => {
        const g = t['ID_Pengawas_' + i];
        if (!g) return;
        if (t.ID_Sesi + '|' + t.ID_Ruang === key && i === slot) return; // abaikan pemegang slot ini
        total[g] = (total[g] || 0) + 1;
        if (ts.Tanggal === s.Tanggal) hari[g] = (hari[g] || 0) + 1;
        if (t.ID_Sesi === sid) diSesi[g] = t.ID_Ruang;
        if (t.ID_Ruang === rid) ruangPernah[g] = true;
      });
    });
    const layak = [], tidak = [];
    M.guru.filter((g) => g.Aktif !== 'TIDAK' && g.Bisa_Mengawas !== 'TIDAK').forEach((g) => {
      const id = g.ID_Guru;
      if (id === sekarang) return;
      const alasan = [];
      let blok = false;
      if (id === lain) { alasan.push({ t: 'Sudah pengawas ' + (slot === 1 ? 2 : 1) + ' di sel ini', n: 'info' }); blok = true; }
      else if (diSesi[id]) { alasan.push({ t: 'Bentrok di ' + ((M.ruangById[diSesi[id]] || {}).Nama_Ruang || 'ruang lain'), n: 'danger' }); blok = true; }
      const al = tidakSedia(M.tdk, id, s);
      if (al) alasan.push({ t: 'Tidak bersedia: ' + al, n: 'neutral' });
      if (M.larang && n) { const a = ampuGuru(g); const m = n.mapel.filter((x) => a[x]); if (m.length) alasan.push({ t: 'Mengampu ' + m.map((x) => M.namaMapel(x)).join(', '), n: 'warning' }); }
      if ((hari[id] || 0) >= M.maksHari) alasan.push({ t: 'Sudah ' + hari[id] + ' tugas hari ini', n: 'warning' });
      if (g.Maks_Tugas && (total[id] || 0) >= Number(g.Maks_Tugas)) alasan.push({ t: 'Batas pribadi ' + g.Maks_Tugas + ' tugas', n: 'warning' });
      const o = { g: g, total: total[id] || 0, hari: hari[id] || 0, pernah: !!ruangPernah[id], alasan: alasan, blok: blok };
      (alasan.length ? tidak : layak).push(o);
    });
    layak.sort((a, b) => a.total - b.total || a.hari - b.hari || (a.pernah ? 1 : 0) - (b.pernah ? 1 : 0) || bandingAlami(a.g.Nama, b.g.Nama));
    tidak.sort((a, b) => (a.blok ? 1 : 0) - (b.blok ? 1 : 0) || a.total - b.total);
    return { layak: layak, tidak: tidak, sekarang: sekarang, n: n, s: s, cur: cur };
  },

  laci(key, slot) {
    const [sid, rid] = key.split('|');
    const r = M.ruangById[rid];
    const k = this.kandidat(key, slot);
    const mapel = k.n ? k.n.mapel.map((x) => M.namaMapel(x)).join(', ') : '';
    let q = '';
    const isi = () => {
      const f = (o) => !q || o.g.Nama.toLowerCase().indexOf(q) > -1 || String(o.g.NIP).indexOf(q) > -1;
      const L = k.layak.filter(f), T = k.tidak.filter(f);
      return html`
        ${k.sekarang ? html`<div class="cand cand--current"><span class="cand__main"><span class="section-label">Saat ini</span><span class="cand__name">${M.namaGuru(k.sekarang)}</span></span>
          <button class="btn btn--secondary btn--sm" data-kosong>${ic('person_remove')}Kosongkan</button></div>` : ''}
        <div class="section-label section-label--row"><span>${ic('check_circle', 'ms--xs')} Layak (${L.length} guru)</span><span class="muted">Urut: beban terendah</span></div>
        ${L.length ? L.map((o, i) => html`<div class="cand ${i === 0 && !q ? 'is-best' : ''}">${avatar(o.g.Nama, 'blue', 'md')}
          <span class="cand__main"><span class="cand__name">${o.g.Nama}</span><span class="cand__meta">${o.total} tugas · ${o.hari} hari ini${o.pernah ? ' · pernah di ruang ini' : ''}${o.g.Mapel_Diampu ? ' · ' + o.g.Mapel_Diampu.replace(/,/g, ', ') : ''}</span></span>
          ${i === 0 && !q ? html`<span class="badge badge--info badge--xs">Terbaik</span>` : ''}<button class="btn ${i === 0 && !q ? 'btn--primary' : 'btn--secondary'} btn--sm" data-pilih="${o.g.ID_Guru}">Pilih</button></div>`)
          : html`<p class="muted">Tidak ada guru yang memenuhi semua aturan untuk slot ini.</p>`}
        ${T.length ? html`<details class="details" ${L.length ? '' : raw('open')}><summary><span class="section-label">${ic('block', 'ms--xs')} Tidak layak (${T.length} guru)</span></summary>
          <div class="stack-sm">${T.map((o) => html`<div class="cand is-blocked"><span class="cand__main"><span class="cand__name">${o.g.Nama}</span><span class="cand__meta">${o.total} tugas · ${o.hari} hari ini</span>
            <span class="chips">${o.alasan.map((a) => badge(a.n, a.t))}</span></span>
            ${o.blok ? '' : html`<button class="btn btn--ghost btn--sm" data-pilih="${o.g.ID_Guru}" data-paksa>Tetap pilih</button>`}</div>`)}</div></details>` : ''}`;
    };
    const d = drawer({
      judul: 'Pilih pengawas ' + slot, sub: r.Nama_Ruang + ' · ' + tglTab(k.s.Tanggal) + ' · Sesi ' + k.s.Sesi_Ke + (mapel ? ' (' + mapel + ')' : ''),
      isi: html`<div class="search">${ic('search')}<input class="input" type="search" data-cari placeholder="Cari nama atau NIP…" aria-label="Cari guru"></div><div class="stack-sm" data-daftar>${isi()}</div>`,
      aksi: html`<button class="btn btn--secondary" data-mode-tukar>${ic('swap_horiz')}Tukar dengan slot lain</button><button class="btn btn--primary" data-pengganti ${k.layak.length ? '' : raw('disabled')}>${ic('auto_fix_high')}Cari Pengganti</button>`
    });
    const daftar = $('[data-daftar]', d.el);
    $('[data-cari]', d.el).oninput = debounce((e) => { q = e.target.value.toLowerCase().trim(); setHtml(daftar, isi()); }, 120);
    const pilih = (id, paksa) => {
      if (paksa) {
        const o = k.tidak.find((x) => x.g.ID_Guru === id);
        toast('peringatan', 'Dipilih dengan peringatan', o ? o.alasan.map((a) => a.t).join('; ') : '');
      }
      this.setDraf(key, { ['ID_Pengawas_' + slot]: id, Terkunci: 'YA' });
      d.tutup();
      this.gambar();
    };
    on(d.el, 'click', '[data-pilih]', (e, b) => pilih(b.dataset.pilih, b.hasAttribute('data-paksa')));
    on(d.el, 'click', '[data-kosong]', () => { this.setDraf(key, { ['ID_Pengawas_' + slot]: '', Terkunci: 'YA' }); d.tutup(); this.gambar(); });
    on(d.el, 'click', '[data-pengganti]', () => { if (k.layak[0]) pilih(k.layak[0].g.ID_Guru); });
    on(d.el, 'click', '[data-mode-tukar]', () => { this.tukar = { key: key, slot: slot }; d.tutup(); this.gambar(); });
  },

  // ---------- Aksi server ----------
  async susun(b, acak) {
    if (this.kotor() && !(await konfirmasi({ judul: 'Buang perubahan manual?', teks: 'Ada ' + Object.keys(this.draf).length + ' sel yang belum disimpan. Penyusunan otomatis memakai data tersimpan.', ya: 'Buang & lanjutkan', bahaya: true }))) return;
    if (M.tugas.length && !(await konfirmasi({ judul: acak ? 'Acak ulang jadwal?' : 'Susun ulang jadwal otomatis?', teks: 'Sel yang tidak terkunci akan disusun ulang. Versi saat ini disimpan dan bisa dipulihkan.', ya: acak ? 'Acak ulang' : 'Susun otomatis' }))) return;
    this.buang();
    const pr = progres(acak ? 'Mengacak ulang jadwal' : 'Menyusun jadwal pengawas', 'Menghitung pemerataan beban…');
    let p = 5;
    const t = setInterval(() => { p = Math.min(92, p + (95 - p) * 0.08); pr.set(p); }, 400);
    try {
      const r = await apiPatch('tugas.susun', { acak: !!acak }, { timeout: 330000 });
      clearInterval(t); pr.set(100, 'Selesai'); pr.tutup();
      this.ringkasan(r.ringkasan);
      this.gambar();
    } catch (e) { clearInterval(t); pr.tutup(); galat(e, 'Penyusunan gagal'); }
  },
  ringkasan(rk) {
    if (!rk) return;
    const kurang = (rk.kurang || []).map((x) => { const s = M.sesiById[x.ID_Sesi] || {}; return ((M.ruangById[x.ID_Ruang] || {}).Nama_Ruang || x.ID_Ruang) + ' · ' + tglTab(s.Tanggal) + ' sesi ' + s.Sesi_Ke; });
    modal({
      judul: 'Hasil penyusunan', ikon: kurang.length ? 'warning' : 'task_alt', nada: kurang.length ? 'warning' : 'success', lebar: 'md',
      isi: html`<div class="summary summary--dialog">
          <div class="summary__item">${ic('groups')}<span><small>Slot terisi</small><b>${rk.terisi} / ${rk.slot}</b></span></div>
          <div class="summary__item ${kurang.length ? 'tone--warning' : 'tone--success'}">${ic('person_off')}<span><small>Ruang kekurangan</small><b>${kurang.length}</b></span></div>
          <div class="summary__item">${ic('balance')}<span><small>Beban per guru</small><b>${rk.bebanMin}–${rk.bebanMaks}</b></span></div></div>
        ${kurang.length ? html`<p class="mt"><b>Ruang yang kekurangan pengawas:</b></p><ul class="list-plain list-plain--scroll">${kurang.map((k) => html`<li>${k}</li>`)}</ul>
          <div class="note">${ic('lightbulb')}<span>Saran: tambah guru yang bisa mengawas, ubah <b>jumlah pengawas per ruang</b> menjadi 1, naikkan <b>maks. tugas per hari</b>, atau matikan larangan mengawasi mapel sendiri di <a href="#/pengaturan">Pengaturan</a>.</span></div>` : html`<p class="mt">Semua ruang terisi tanpa bentrok dan tanpa melanggar aturan wajib.</p>`}`,
      aksi: html`<button class="btn btn--primary" data-tutup>Tutup</button>`
    });
  },
  async kosongkan(b) {
    if (!(await konfirmasi({ judul: 'Kosongkan sel yang belum terkunci?', teks: 'Pengawas pada sel tidak terkunci dihapus. Versi saat ini disimpan dan bisa dipulihkan.', ya: 'Kosongkan', bahaya: true }))) return;
    this.buang();
    await sibuk(b, async () => { await apiPatch('tugas.kosongkan', {}); toast('sukses', 'Sel yang belum terkunci dikosongkan'); this.gambar(); });
  },
  async simpan(b) {
    const changes = Object.keys(this.draf).map((k) => { const [sid, rid] = k.split('|'); return Object.assign({ ID_Sesi: sid, ID_Ruang: rid }, this.draf[k]); });
    if (!changes.length) return;
    const kirim = async (konfirmasi) => {
      try {
        await apiPatch('tugas.simpan', { changes: changes, versi: (S.data.versi || {}).tugas, konfirmasi: konfirmasi });
        this.buang();
        toast('sukses', 'Jadwal berhasil disimpan', changes.length + ' sel disimpan sebagai manual & terkunci.');
        this.gambar();
      } catch (e) {
        if (e.code === 'PERLU_KONFIRMASI') {
          const w = (e.res && e.res.peringatan) || [];
          const ya = await konfirmasi_({ judul: 'Simpan dengan peringatan?', teks: 'Perubahan berikut melanggar aturan anjuran. Tetap simpan?',
            isi: html`<ul class="list-plain list-plain--scroll">${w.map((x) => { const s = M.sesiById[x.ID_Sesi] || {}; return html`<li>${ic('warning', 'ms--xs text-warning')} <b>${(M.ruangById[x.ID_Ruang] || {}).Nama_Ruang}</b> · ${tglTab(s.Tanggal)} sesi ${s.Sesi_Ke}: ${x.pesan}</li>`; })}</ul>`, ya: 'Tetap simpan' });
          if (ya) await kirim(true);
          return;
        }
        if (/diubah admin lain/i.test(e.message)) {
          if (await konfirmasi_({ judul: 'Data diubah admin lain', teks: 'Jadwal sudah disimpan oleh admin lain setelah Anda membuka halaman ini. Muat ulang data terbaru? Perubahan Anda yang belum disimpan akan dibuang.', ya: 'Muat ulang', bahaya: true })) {
            this.buang(); await Admin.segarkan(true);
          }
          return;
        }
        throw e;
      }
    };
    await sibuk(b, () => kirim(false));
  }
};
const konfirmasi_ = konfirmasi;
