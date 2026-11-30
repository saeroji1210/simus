/**
 * ============================================================
 *  SIMUS — Desain Dokumen (F-10): profil kop, template per jenis
 *  dokumen, placeholder {{...}}, pratinjau langsung.
 *  Cetak Dokumen (F-11–F-15): wizard 3 langkah + panduan cetak.
 * ============================================================
 */
'use strict';

// Data contoh untuk pratinjau saat data nyata belum ada
const Contoh = {
  pakai(fn) {
    const simpan = {};
    const kunci = ['siswaByNis', 'ruangById', 'isiRuang', 'mapelSesi', 'sesiById', 'tugasByKey', 'guruById', 'mapelByKode', 'sesi', 'ruangAktif'];
    kunci.forEach((k) => { simpan[k] = M[k]; });
    const nama = ['Ahmad Fauzi', 'Bunga Lestari', 'Citra Ramadhani', 'Dimas Pratama', 'Eka Saputri', 'Fajar Nugroho', 'Gita Maharani', 'Hendra Wijaya', 'Indah Permata', 'Joko Susilo',
      'Kartika Sari', 'Lukman Hakim', 'Maya Anggraini', 'Nanda Prakoso', 'Oktavia Putri', 'Putra Mahendra', 'Qori Amalia', 'Rizky Firmansyah', 'Salsa Nabila', 'Taufik Hidayat'];
    const sb = {}, pnp = [];
    nama.forEach((n, i) => {
      const nis = String(12345 + i);
      sb[nis] = { NIS: nis, NISN: '01234567' + String(10 + i), Nama: n, Tempat_Lahir: 'Bandung', Tanggal_Lahir: '2012-05-' + String(1 + (i % 28)).padStart(2, '0'), Kelas: i % 2 ? '9B' : '9A', Tingkat: '9', Sekolah_Asal: M.p.NAMA_SEKOLAH || 'SMP Negeri 1 Contoh' };
      pnp.push({ ID_Ujian: 'X', NIS: nis, Nomor_Peserta: (M.p.KODE_SEKOLAH || '0396') + '-9-' + String(i + 1).padStart(3, '0'), Username_Ujian: 'P0396' + String(i + 1).padStart(3, '0'), ID_Ruang: 'RX', Nomor_Meja: i + 1 });
    });
    const sesi = { ID_Sesi: 'SX', Tanggal: (M.ujian && M.ujian.Tanggal_Mulai) || hariIni(), Sesi_Ke: 1, Jam_Mulai: '07:30', Jam_Selesai: '09:30' };
    const ruang = { ID_Ruang: 'RX', Nama_Ruang: 'Ruang 01', Kode_Ruang: 'R01', Kapasitas: 20, Lokasi: 'Lantai 1', Aktif: 'YA', Urutan: 1 };
    const g1 = M.guru[0] || { ID_Guru: 'GX1', Nama: 'Drs. H. Mulyadi', NIP: '196805121994031007' };
    const g2 = M.guru[1] || { ID_Guru: 'GX2', Nama: 'Nurul Hidayati, S.Pd', NIP: '198203152006042011' };
    Object.assign(M, {
      siswaByNis: sb, ruangById: { RX: ruang }, isiRuang: { RX: { 9: pnp } }, mapelSesi: { SX: { 9: 'CTH' } }, sesiById: { SX: sesi }, sesi: [sesi], ruangAktif: [ruang],
      tugasByKey: { 'SX|RX': { ID_Sesi: 'SX', ID_Ruang: 'RX', ID_Pengawas_1: g1.ID_Guru, ID_Pengawas_2: g2.ID_Guru } },
      guruById: Object.assign({}, M.guruById, { [g1.ID_Guru]: g1, [g2.ID_Guru]: g2 }),
      mapelByKode: Object.assign({}, M.mapelByKode, { CTH: { Kode_Mapel: 'CTH', Nama_Mapel: 'Matematika' } })
    });
    try { return fn({ pnp: pnp, sesi: sesi, ruang: ruang }); }
    finally { Object.assign(M, simpan); }
  }
};

// Sisipan placeholder: ketik {{ → muncul daftar
const PH = {
  semua() { return Dok.PLACEHOLDER.flatMap((g) => g[1]); },
  pasang(root) {
    let pop = null, ta = null;
    const tutup = () => { if (pop) { pop.remove(); pop = null; } };
    const sisip = (nama) => {
      const v = ta.value, c = ta.selectionStart;
      const awal = v.slice(0, c).replace(/\{\{[a-z0-9_]*$/i, '');
      ta.value = awal + '{{' + nama + '}}' + v.slice(c);
      const pos = awal.length + nama.length + 4;
      ta.setSelectionRange(pos, pos);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      ta.focus();
      tutup();
    };
    root.addEventListener('input', (e) => {
      const t = e.target;
      if (!t.matches || !t.matches('[data-ph]')) return;
      const m = t.value.slice(0, t.selectionStart).match(/\{\{([a-z0-9_]*)$/i);
      tutup();
      if (!m) return;
      ta = t;
      const cocok = this.semua().filter((p) => p.indexOf(m[1].toLowerCase()) === 0).slice(0, 10);
      if (!cocok.length) return;
      pop = document.createElement('div');
      pop.className = 'ph-pop';
      pop.setAttribute('role', 'listbox');
      setHtml(pop, html`${cocok.map((p, i) => html`<button type="button" role="option" class="ph-pop__item ${i === 0 ? 'is-active' : ''}" data-ph-pilih="${p}">{{${p}}}</button>`)}`);
      t.parentElement.style.position = 'relative';
      t.insertAdjacentElement('afterend', pop);
      pop.onmousedown = (ev) => { const b = ev.target.closest('[data-ph-pilih]'); if (b) { ev.preventDefault(); sisip(b.dataset.phPilih); } };
    });
    root.addEventListener('keydown', (e) => {
      if (!pop || e.target !== ta) return;
      const items = $$('.ph-pop__item', pop);
      const i = items.findIndex((x) => x.classList.contains('is-active'));
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        items[i].classList.remove('is-active');
        items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].classList.add('is-active');
      } else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); sisip(items[i].dataset.phPilih); }
      else if (e.key === 'Escape') tutup();
    });
    root.addEventListener('focusout', (e) => { if (e.target === ta) setTimeout(tutup, 150); });
  },
  tombol(target) {
    return html`<details class="ph-menu"><summary class="btn btn--ghost btn--sm">${ic('data_object')}Sisipkan placeholder</summary>
      <div class="ph-menu__pop">${Dok.PLACEHOLDER.map((g) => html`<div class="ph-menu__grp"><span class="section-label">${g[0]}</span><div class="chips">${g[1].map((p) => html`<button type="button" class="chip chip--0 chip--btn" data-ph-sisip="${p}" data-target="${target}">${p}</button>`)}</div></div>`)}</div></details>`;
  }
};

// ============================================================
// DESAIN DOKUMEN
// ============================================================
Hal.desain = {
  jenis: 'KARTU_PESERTA', mode: 'template', tab: 'kop', tpl: null, kop: null, ubah: false, sumber: 'nyata', sumberDipilih: false, skala: 0,
  kotor() { return this.ubah; },
  buang() { this.ubah = false; this.tpl = null; this.kop = null; },
  render(root, q) {
    this.root = root;
    if (q && q.jenis && Dok.JENIS[q.jenis]) { this.jenis = q.jenis; this.mode = 'template'; this.tpl = null; }
    if (!this.tpl) this.muatTpl();
    this.gambar();
    PH.pasang(root);
    Dok.muatAset(Dok.asetDipakai(Object.keys(Dok.JENIS))).then(() => this.pratinjau()).catch(() => {});
    on(root, 'click', '[data-jenis]', async (e, b) => {
      if (this.ubah && !(await konfirmasi({ judul: 'Buang perubahan?', teks: 'Perubahan template/kop belum disimpan.', ya: 'Buang', bahaya: true }))) return;
      this.jenis = b.dataset.jenis; this.mode = 'template'; this.ubah = false; this.muatTpl(); this.gambar(); this.pratinjau();
    });
    on(root, 'click', '[data-kop-edit]', async (e, b) => {
      if (this.ubah && !(await konfirmasi({ judul: 'Buang perubahan?', teks: 'Perubahan template/kop belum disimpan.', ya: 'Buang', bahaya: true }))) return;
      this.mode = 'kop'; this.ubah = false; this.muatKop(b.dataset.kopEdit); this.gambar(); this.pratinjau();
    });
    on(root, 'click', '[data-tab]', (e, b) => { this.tab = b.dataset.tab; this.gambarEditor(); });
    on(root, 'input', '[data-t]', (e, el) => this.setNilai(el));
    on(root, 'change', '[data-t]', (e, el) => this.setNilai(el));
    on(root, 'click', '[data-ph-sisip]', (e, b) => {
      const ta = $('[data-t="' + b.dataset.target + '"]', root);
      if (!ta) return;
      const s = ta.selectionStart || ta.value.length;
      ta.value = ta.value.slice(0, s) + '{{' + b.dataset.phSisip + '}}' + ta.value.slice(ta.selectionEnd || s);
      this.setNilai(ta);
      b.closest('details').open = false;
      ta.focus();
    });
    on(root, 'click', '[data-simpan]', (e, b) => this.simpan(b));
    on(root, 'click', '[data-reset]', (e, b) => this.reset(b));
    on(root, 'click', '[data-batal]', () => { this.ubah = false; if (this.mode === 'kop') this.muatKop(this.kop.ID_Kop); else this.muatTpl(); this.gambar(); this.pratinjau(); });
    on(root, 'change', '[data-sumber]', (e, s) => { this.sumber = s.value; this.sumberDipilih = true; this.gambarSumber(); this.pratinjau(); });
    on(root, 'change', '[data-pv]', () => this.pratinjau());
    on(root, 'click', '[data-zoom]', (e, b) => { this.skala = b.dataset.zoom === 'fit' ? 0 : Math.max(0.3, Math.min(1.2, (this.skala || 0.5) + Number(b.dataset.zoom))); this.pratinjau(); });
    on(root, 'change', '[data-unggah]', (e, inp) => this.unggahAset(inp));
    on(root, 'click', '[data-hapus-aset]', (e, b) => { this.setPath(b.dataset.hapusAset, ''); this.gambarEditor(); this.pratinjau(); });
    on(root, 'click', '[data-baris-tambah]', () => { if (this.kop.baris.length < 6) { this.kop.baris.push({ teks: '', ukuran: 12, tebal: false }); this.ubah = true; this.gambarEditor(); } });
    on(root, 'click', '[data-baris-hapus]', (e, b) => { this.kop.baris.splice(Number(b.dataset.barisHapus), 1); this.ubah = true; this.gambarEditor(); this.pratinjau(); });
    on(root, 'click', '[data-baris-geser]', (e, b) => {
      const [i, d] = b.dataset.barisGeser.split('|').map(Number);
      const j = i + d;
      if (j < 0 || j >= this.kop.baris.length) return;
      [this.kop.baris[i], this.kop.baris[j]] = [this.kop.baris[j], this.kop.baris[i]];
      this.ubah = true; this.gambarEditor(); this.pratinjau();
    });
    on(root, 'click', '[data-kop-baru]', async () => {
      if (this.ubah && !(await konfirmasi({ judul: 'Buang perubahan?', ya: 'Buang', bahaya: true }))) return;
      const dasar = Dok.kop((S.data.kop || [])[0] ? S.data.kop[0].ID_Kop : '');
      this.mode = 'kop'; this.kop = { ID_Kop: '', Nama_Profil: 'Kop Baru', Logo_Kiri_ID: dasar.Logo_Kiri_ID || '', Logo_Kanan_ID: '', baris: JSON.parse(JSON.stringify(dasar.baris || [])), Garis_Bawah: 'GANDA', Tinggi_Logo_mm: 25 };
      this.ubah = true; this.gambar(); this.pratinjau();
    });
    on(root, 'click', '[data-kop-hapus]', async (e, b) => {
      if (!(await konfirmasi({ judul: 'Hapus profil kop "' + this.kop.Nama_Profil + '"?', teks: 'Profil yang masih dipakai template tidak bisa dihapus.', ya: 'Hapus', bahaya: true }))) return;
      await sibuk(b, async () => { await apiPatch('kop.hapus', { id: this.kop.ID_Kop }); this.mode = 'template'; this.ubah = false; this.muatTpl(); toast('sukses', 'Profil kop dihapus'); this.gambar(); this.pratinjau(); });
    });
    if (this._resize) window.removeEventListener('resize', this._resize);
    this._resize = debounce(() => { if (this.root.isConnected) this.pratinjau(); }, 200);
    window.addEventListener('resize', this._resize);
  },
  muatTpl() {
    const t = Dok.template(this.jenis);
    this.tpl = JSON.parse(JSON.stringify(t));
    if (!this.tpl.ID_Kop && (S.data.kop || [])[0]) this.tpl.ID_Kop = S.data.kop[0].ID_Kop;
    const tabs = this.tabs();
    if (!tabs.find((x) => x[0] === this.tab)) this.tab = tabs[0][0];
  },
  muatKop(id) { const k = Dok.kop(id); this.kop = JSON.parse(JSON.stringify(k)); this.kop.baris = k.baris; },
  tabs() {
    if (this.mode === 'kop') return [['kop', 'Profil kop']];
    const j = this.jenis;
    const t = [['kop', 'Kop'], ['judul', 'Judul & teks']];
    if (j !== 'BERITA_ACARA') t.push(['bidang', 'Bidang']);
    if (j === 'KARTU_PESERTA' || j === 'DAFTAR_HADIR' || j === 'BERITA_ACARA') t.push(['ttd', 'Tanda tangan']);
    t.push(['kertas', 'Kertas']);
    return t;
  },
  gambar() {
    const kops = S.data.kop || [];
    setHtml(this.root, html`${pageHead({ judul: 'Desain Dokumen', sub: 'Kop, logo & template cetak',
      alat: html`<span class="muted" id="infoUbah">${this.ubah ? 'Perubahan belum disimpan' : ''}</span>
        <button class="btn btn--secondary" data-batal ${this.ubah ? '' : raw('disabled')}>Batalkan</button>
        ${this.mode === 'template' ? html`<button class="btn btn--secondary" data-reset>${ic('restart_alt')}Kembalikan ke Bawaan</button>` : (this.kop && this.kop.ID_Kop ? html`<button class="btn btn--danger-soft" data-kop-hapus>${ic('delete')}Hapus Profil</button>` : '')}
        <button class="btn btn--primary" data-simpan>${ic('save')}Simpan ${this.mode === 'kop' ? 'Kop' : 'Template'}</button>` })}
      <section class="desain">
        <aside class="desain__list card">
          <div class="section-label">Jenis dokumen</div>
          <nav class="stack-xs">${Object.keys(Dok.JENIS).map((j) => html`<button class="doclink ${this.mode === 'template' && this.jenis === j ? 'is-active' : ''}" data-jenis="${j}">${ic(Dok.JENIS[j].ikon)}<span><b>${Dok.JENIS[j].nama}</b><small>${Dok.JENIS[j].ket}</small></span></button>`)}</nav>
          <div class="section-label mt">Profil kop</div>
          <nav class="stack-xs">${kops.map((k) => html`<button class="doclink ${this.mode === 'kop' && this.kop && this.kop.ID_Kop === k.ID_Kop ? 'is-active' : ''}" data-kop-edit="${k.ID_Kop}">${ic('approval')}<span><b>${k.Nama_Profil}</b><small>${(S.data.template || []).filter((t) => t.ID_Kop === k.ID_Kop).length} template memakai</small></span></button>`)}
            <button class="doclink doclink--add ${this.mode === 'kop' && this.kop && !this.kop.ID_Kop ? 'is-active' : ''}" data-kop-baru>${ic('add')}<span><b>Profil kop baru</b><small>Mis. Kop Dinas, Kop Yayasan</small></span></button></nav>
        </aside>
        <div class="desain__editor card card--flush" id="editor"></div>
        <div class="desain__preview card card--flush">
          <div class="card__head card__head--pad"><span class="card__icon">${ic('visibility')}</span><div><h2 class="card__title">Pratinjau</h2><p class="card__sub" id="pvInfo"></p></div>
            <div class="card__aside row row--nowrap"><button class="btn btn--ghost btn--icon btn--sm" data-zoom="-0.1" aria-label="Perkecil">${ic('zoom_out')}</button><button class="btn btn--ghost btn--sm" data-zoom="fit">Pas</button><button class="btn btn--ghost btn--icon btn--sm" data-zoom="0.1" aria-label="Perbesar">${ic('zoom_in')}</button></div></div>
          <div class="toolbar pad-x" id="pvSumber"></div>
          <div class="prev" id="prev"></div>
        </div>
      </section>`);
    this.gambarEditor();
    this.gambarSumber();
  },
  gambarSumber() {
    const el = $('#pvSumber', this.root);
    const adaData = M.pnp.length && M.sesi.length;
    if (!adaData) this.sumber = 'contoh';
    else if (!this.sumberDipilih) this.sumber = 'nyata';
    const sesiOpsi = M.sesi.map((s) => ({ v: s.ID_Sesi, l: tglTab(s.Tanggal) + ' · S' + s.Sesi_Ke }));
    const ruangOpsi = M.ruangAktif.filter((r) => M.isiRuang[r.ID_Ruang]).map((r) => ({ v: r.ID_Ruang, l: r.Nama_Ruang }));
    setHtml(el, html`<label class="filter filter--sm"><span class="filter__label">Data</span><select data-sumber>${selectOpsi([{ v: 'contoh', l: 'Data contoh' }].concat(adaData ? [{ v: 'nyata', l: 'Data nyata' }] : []), this.sumber)}</select>${ic('expand_more')}</label>
      ${this.sumber === 'nyata' ? html`<label class="filter filter--sm"><span class="filter__label">Ruang</span><select data-pv="ruang" id="pvRuang">${selectOpsi(ruangOpsi, (ruangOpsi[0] || {}).v)}</select>${ic('expand_more')}</label>
        ${['DAFTAR_HADIR', 'BERITA_ACARA'].indexOf(this.jenis) > -1 || this.mode === 'kop' ? html`<label class="filter filter--sm"><span class="filter__label">Sesi</span><select data-pv="sesi" id="pvSesi">${selectOpsi(sesiOpsi, (sesiOpsi[0] || {}).v)}</select>${ic('expand_more')}</label>` : ''}` : ''}`);
  },
  gambarEditor() {
    const el = $('#editor', this.root);
    const tabs = this.tabs();
    if (!tabs.find((x) => x[0] === this.tab)) this.tab = tabs[0][0];
    setHtml(el, html`<div class="tabs tabs--line pad-x" role="tablist">${tabs.map((t) => html`<button class="tab ${this.tab === t[0] ? 'is-active' : ''}" role="tab" aria-selected="${this.tab === t[0]}" data-tab="${t[0]}">${t[1]}</button>`)}</div>
      <div class="pad stack">${this.mode === 'kop' ? this.formKop() : this.formTpl()}</div>`);
  },
  // ---------- Form template ----------
  formTpl() {
    const t = this.tpl, o = t.opsi, j = this.jenis;
    const cek = (path, label, val) => html`<label class="check"><input type="checkbox" data-t="${path}" ${val ? raw('checked') : ''}>${label}</label>`;
    if (this.tab === 'kop') {
      return html`<fieldset class="field"><legend class="field__label">Mode kop</legend><div class="radio-cards">${[['LENGKAP', 'Kop lengkap', 'Logo + baris kop + garis, lalu judul'], ['LOGO_JUDUL', 'Logo + judul', 'Logo di kiri, judul di tengah'], ['TANPA', 'Tanpa kop', 'Hanya judul']].map((m) => html`<label class="radio-card"><input type="radio" name="modeKop" data-t="Mode_Kop" value="${m[0]}" ${t.Mode_Kop === m[0] ? raw('checked') : ''}><span><b>${m[1]}</b><small>${m[2]}</small></span></label>`)}</div></fieldset>
        ${field('Profil kop', html`<div class="row row--nowrap"><div class="select-wrap grow"><select class="select" data-t="ID_Kop">${selectOpsi((S.data.kop || []).map((k) => ({ v: k.ID_Kop, l: k.Nama_Profil })), t.ID_Kop)}</select>${ic('expand_more')}</div><button type="button" class="btn btn--secondary" data-kop-edit="${t.ID_Kop}">${ic('edit')}Ubah kop</button></div>`, { hint: 'Mengubah logo/baris kop pada profil langsung berlaku di semua dokumen yang memakainya.' })}`;
    }
    if (this.tab === 'judul') {
      return html`<div class="field"><div class="row"><span class="field__label grow">Judul (boleh beberapa baris)</span>${PH.tombol('Judul')}</div>
          <textarea class="textarea" rows="3" data-t="Judul" data-ph maxlength="600">${t.Judul}</textarea><span class="hint">Ketik <code>{{</code> untuk memunculkan daftar placeholder. Format: <code>**tebal**</code>, <code>_miring_</code>.</span></div>
        ${j === 'DAFTAR_HADIR' ? html`
          <div class="field"><div class="row"><span class="field__label grow">Blok informasi (Label = isi, satu per baris; dua kolom)</span>${PH.tombol('opsi.info')}</div><textarea class="textarea mono" rows="8" data-t="opsi.info" data-ph>${o.info}</textarea></div>
          <div class="field"><span class="field__label">Keterangan (satu poin per baris)</span><textarea class="textarea" rows="3" data-t="opsi.keterangan" data-ph>${o.keterangan}</textarea></div>
          ${field('Teks footer berbingkai (opsional)', html`<input class="input" data-t="opsi.footer" data-ph value="${o.footer}" placeholder="mis. nama instansi">`)}` : ''}
        ${j === 'BERITA_ACARA' ? html`
          <div class="field"><div class="row"><span class="field__label grow">Isi berita acara</span>${PH.tombol('opsi.isi')}</div>
            <textarea class="textarea" rows="16" data-t="opsi.isi" data-ph>${o.isi}</textarea>
            <span class="hint">Baris berformat <code>Label : isi</code> otomatis disusun rata. Isian tulis tangan: <code>{{isian}}</code>, <code>{{isian_panjang}}</code>, <code>{{isian_3_baris}}</code>.</span></div>
          <fieldset class="field"><legend class="field__label">Isi dari data / kosongkan untuk ditulis tangan</legend><div class="toggle-list">${Dok.DATA_BA.filter((p) => new RegExp('\\{\\{\\s*' + p + '(_kapital|_terbilang)?\\s*\\}\\}').test(o.isi)).map((p) => html`<label class="check"><input type="checkbox" data-kosong="${p}" data-t="opsi.kosongkan" value="${p}" ${(o.kosongkan || []).indexOf(p) > -1 ? '' : raw('checked')}><code>{{${p}}}</code> diisi dari data</label>`)}</div></fieldset>
          ${field('Catatan kaki', html`<input class="input" data-t="opsi.catatanKaki" value="${o.catatanKaki}">`)}
          ${field('Teks footer (opsional)', html`<input class="input" data-t="opsi.footer" data-ph value="${o.footer}">`)}` : ''}`;
    }
    if (this.tab === 'bidang') {
      if (j === 'KARTU_PESERTA') {
        return html`<fieldset class="field"><legend class="field__label">Bidang yang tampil</legend><div class="toggle-list">${Dok.BIDANG_KARTU.map((b) => html`<label class="check"><input type="checkbox" data-t="opsi.bidang" value="${b[0]}" ${o.bidang.indexOf(b[0]) > -1 ? raw('checked') : ''}>${b[1]}</label>`)}</div></fieldset>
          <fieldset class="field"><legend class="field__label">Ukuran pas foto</legend><div class="row">${[['3x4', '3 × 4 cm'], ['2x3', '2 × 3 cm']].map((u) => html`<label class="check check--box"><input type="radio" name="uf" data-t="opsi.ukuranFoto" value="${u[0]}" ${o.ukuranFoto === u[0] ? raw('checked') : ''}>${u[1]}</label>`)}</div></fieldset>
          <fieldset class="field"><legend class="field__label">Mode salinan</legend><div class="radio-cards">${[['GANDA', 'Ganda', 'Dua kartu berdampingan per peserta'], ['TUNGGAL', 'Tunggal', 'Satu kartu per peserta']].map((m) => html`<label class="radio-card"><input type="radio" name="ms" data-t="opsi.modeSalinan" value="${m[0]}" ${o.modeSalinan === m[0] ? raw('checked') : ''}><span><b>${m[1]}</b><small>${m[2]}</small></span></label>`)}</div></fieldset>
          <div class="form-grid">${field('Label salinan 1', html`<input class="input" data-t="opsi.labelSalinan.0" value="${o.labelSalinan[0]}" maxlength="20">`)}${field('Label salinan 2', html`<input class="input" data-t="opsi.labelSalinan.1" value="${o.labelSalinan[1]}" maxlength="20">`)}</div>
          ${cek('opsi.qr', 'Tampilkan QR verifikasi di pojok bawah', o.qr)}`;
      }
      if (j === 'KARTU_MEJA') {
        return html`<fieldset class="field"><legend class="field__label">Bidang yang tampil</legend><div class="toggle-list">${Dok.BIDANG_MEJA.map((b) => html`<label class="check"><input type="checkbox" data-t="opsi.bidang" value="${b[0]}" ${o.bidang.indexOf(b[0]) > -1 ? raw('checked') : ''}>${b[1]}</label>`)}</div></fieldset>
          ${cek('opsi.tampilFoto', 'Tampilkan foto peserta', o.tampilFoto)}
          ${field('Kartu per halaman', html`<select class="select" data-t="opsi.perHalaman">${selectOpsi(['4', '6', '8'], String(o.perHalaman))}</select>`)}`;
      }
      if (j === 'DAFTAR_HADIR') {
        return html`<div class="form-grid">${field('Label kolom nomor', html`<input class="input" data-t="opsi.labelNomor" value="${o.labelNomor}" maxlength="30">`, { hint: 'mis. Nomor Peserta atau Username' })}
          ${field('Warna header tabel', html`<input class="input input--color" type="color" data-t="opsi.warnaHeader" value="${o.warnaHeader}">`)}
          ${field('Baris per halaman (A4)', html`<input class="input" type="number" min="5" max="40" data-t="opsi.barisA4" value="${o.barisA4}">`)}
          ${field('Baris per halaman (F4)', html`<input class="input" type="number" min="5" max="45" data-t="opsi.barisF4" value="${o.barisF4}">`)}</div>
          ${cek('opsi.tampilKelas', 'Tampilkan kolom kelas', o.tampilKelas)}${cek('opsi.rekap', 'Tampilkan kotak rekap kehadiran', o.rekap)}${cek('opsi.rekapOtomatis', 'Jumlah peserta seharusnya diisi otomatis', o.rekapOtomatis)}`;
      }
      return html`${cek('opsi.tampilJadwal', 'Tampilkan jadwal ujian ruang', o.tampilJadwal)}${cek('opsi.tampilKelas', 'Tampilkan kolom kelas', o.tampilKelas)}`;
    }
    if (this.tab === 'ttd') {
      if (j === 'KARTU_PESERTA') {
        const p = o.penandaTangan;
        const aset = (path, label, id) => html`<div class="field"><span class="field__label">${label}</span><div class="row">${id && S.aset[id] ? html`<img class="aset-thumb" src="${S.aset[id]}" alt=""><button type="button" class="btn btn--ghost btn--sm" data-hapus-aset="${path}">${ic('delete')}Hapus</button>` : html`<span class="muted">Belum ada</span>`}
          <label class="btn btn--secondary btn--sm">${ic('upload')}Unggah PNG<input type="file" accept="image/png,image/jpeg" hidden data-unggah="${path}"></label></div></div>`;
        return html`<div class="form-grid">
          ${field('Tempat', html`<input class="input" data-t="opsi.penandaTangan.tempat" data-ph value="${p.tempat}">`)}${field('Tanggal', html`<input class="input" data-t="opsi.penandaTangan.tanggal" data-ph value="${p.tanggal}">`)}
          ${field('Jabatan', html`<input class="input" data-t="opsi.penandaTangan.jabatan" data-ph value="${p.jabatan}">`, { kelas: 'span-2', hint: 'mis. Kepala Sekolah Penyelenggara atau Ketua Panitia' })}
          ${field('Nama', html`<input class="input" data-t="opsi.penandaTangan.nama" data-ph value="${p.nama}">`)}${field('NIP', html`<input class="input" data-t="opsi.penandaTangan.nip" data-ph value="${p.nip}">`)}</div>
          ${cek('opsi.penandaTangan.tampilGambar', 'Tampilkan gambar tanda tangan & stempel', p.tampilGambar)}
          <div class="form-grid">${aset('opsi.penandaTangan.gambarTtd', 'Gambar tanda tangan (PNG transparan)', p.gambarTtd)}${aset('opsi.penandaTangan.stempel', 'Stempel (PNG transparan)', p.stempel)}</div>`;
      }
      return html`<div class="form-grid">${field('Label penanda tangan 1', html`<input class="input" data-t="opsi.ttd.0.label" data-ph value="${(o.ttd[0] || {}).label || ''}">`)}${field('Label penanda tangan 2', html`<input class="input" data-t="opsi.ttd.1.label" data-ph value="${(o.ttd[1] || {}).label || ''}">`)}</div>
        ${cek('opsi.ttdOtomatis', 'Isi nama & NIP pengawas otomatis dari jadwal (matikan untuk ditulis tangan)', o.ttdOtomatis)}`;
    }
    // kertas
    const kartu = j === 'KARTU_PESERTA' || j === 'KARTU_MEJA';
    return html`<div class="form-grid">
      ${field('Ukuran kertas', html`<select class="select" data-t="Kertas">${selectOpsi([{ v: 'A4', l: 'A4 (210 × 297 mm)' }, { v: 'F4', l: 'F4 (215 × 330 mm)' }], t.Kertas)}</select>`)}
      ${field('Orientasi', html`<select class="select" data-t="Orientasi" ${kartu ? raw('disabled') : ''}>${selectOpsi([{ v: 'PORTRAIT', l: 'Tegak (portrait)' }, { v: 'LANDSCAPE', l: 'Mendatar (landscape)' }], t.Orientasi)}</select>`, { hint: kartu ? 'Kartu selalu tegak' : '' })}
      ${field('Font', html`<select class="select" data-t="Font">${selectOpsi(Object.keys(Dok.FONT), t.Font)}</select>`, { hint: 'Font cadangan dipakai bila tidak terpasang' })}
      ${field('Ukuran huruf (pt)', html`<input class="input" type="number" min="6" max="16" step="0.5" data-t="Ukuran_Font" value="${t.Ukuran_Font}">`)}
      ${j === 'KARTU_PESERTA' ? field('Kartu per halaman', html`<select class="select" data-t="opsi.perHalaman">${selectOpsi(t.Kertas === 'F4' ? ['8', '10'] : ['8'], String(o.perHalaman))}</select>`, { hint: 'F4 bisa 8 atau 10 kartu' }) : ''}</div>`;
  },
  // ---------- Form profil kop ----------
  formKop() {
    const k = this.kop;
    const logo = (path, label, id) => html`<div class="field"><span class="field__label">${label}</span><div class="logo-slot">${id && S.aset[id] ? html`<img src="${S.aset[id]}" alt="">` : ic('image')}</div>
      <div class="row"><label class="btn btn--secondary btn--sm">${ic('upload')}Unggah<input type="file" accept="image/png,image/jpeg" hidden data-unggah="${path}"></label>${id ? html`<button type="button" class="btn btn--ghost btn--sm" data-hapus-aset="${path}">${ic('delete')}Hapus</button>` : ''}</div></div>`;
    return html`${field('Nama profil', html`<input class="input" data-t="k.Nama_Profil" value="${k.Nama_Profil}" maxlength="60">`)}
      <div class="form-grid">${logo('k.Logo_Kiri_ID', 'Logo kiri', k.Logo_Kiri_ID)}${logo('k.Logo_Kanan_ID', 'Logo kanan (opsional)', k.Logo_Kanan_ID)}</div>
      <span class="hint">PNG atau JPG, maksimal 1 MB. Logo diperkecil otomatis; SVG ditolak demi keamanan.</span>
      ${field('Tinggi logo: ' + k.Tinggi_Logo_mm + ' mm', html`<input type="range" min="10" max="40" step="1" data-t="k.Tinggi_Logo_mm" value="${k.Tinggi_Logo_mm}">`)}
      <div class="field"><div class="row"><span class="field__label grow">Baris teks kop (maks. 6)</span><button type="button" class="btn btn--ghost btn--sm" data-baris-tambah ${k.baris.length >= 6 ? raw('disabled') : ''}>${ic('add')}Tambah baris</button></div>
        <div class="stack-sm">${k.baris.map((b, i) => html`<div class="kop-row">
          <input class="input" data-t="k.baris.${i}.teks" data-ph value="${b.teks}" aria-label="Teks baris ${i + 1}" maxlength="160">
          <input class="input input--num" type="number" min="7" max="28" data-t="k.baris.${i}.ukuran" value="${b.ukuran}" aria-label="Ukuran baris ${i + 1} (pt)">
          <label class="check check--box" title="Tebal"><input type="checkbox" data-t="k.baris.${i}.tebal" ${b.tebal ? raw('checked') : ''}><b>B</b></label>
          <button type="button" class="btn btn--ghost btn--icon btn--sm" data-baris-geser="${i}|-1" aria-label="Naikkan baris">${ic('arrow_upward')}</button>
          <button type="button" class="btn btn--ghost btn--icon btn--sm" data-baris-hapus="${i}" aria-label="Hapus baris">${ic('close')}</button></div>`)}</div>
        <span class="hint">Placeholder seperti <code>{{nama_sekolah_kapital}}</code> diisi dari Pengaturan.</span></div>
      ${field('Garis bawah kop', html`<select class="select" data-t="k.Garis_Bawah">${selectOpsi([{ v: 'GANDA', l: 'Ganda (tebal–tipis)' }, { v: 'TUNGGAL', l: 'Tunggal' }, { v: 'TIDAK', l: 'Tidak ada' }], k.Garis_Bawah)}</select>`)}`;
  },
  // ---------- Ubah nilai bertingkat via data-t="opsi.a.b" ----------
  setPath(path, val) {
    const parts = path.split('.');
    let obj = this.tpl, i0 = 0;
    if (parts[0] === 'k') { obj = this.kop; i0 = 1; }
    for (let i = i0; i < parts.length - 1; i++) {
      const p = /^\d+$/.test(parts[i]) ? Number(parts[i]) : parts[i];
      if (obj[p] === undefined || obj[p] === null) obj[p] = /^\d+$/.test(parts[i + 1]) ? [] : {};
      obj = obj[p];
    }
    const last = /^\d+$/.test(parts[parts.length - 1]) ? Number(parts[parts.length - 1]) : parts[parts.length - 1];
    obj[last] = val;
    this.ubah = true;
    const info = $('#infoUbah', this.root);
    if (info) info.textContent = 'Perubahan belum disimpan';
    const bb = $('[data-batal]', this.root);
    if (bb) bb.disabled = false;
  },
  setNilai(el) {
    const path = el.dataset.t;
    let v;
    if (path === 'opsi.bidang') { v = $$('[data-t="opsi.bidang"]:checked', this.root).map((x) => x.value); }
    else if (path === 'opsi.kosongkan') { v = $$('[data-t="opsi.kosongkan"]', this.root).filter((x) => !x.checked).map((x) => x.value); }
    else if (el.type === 'checkbox') v = el.checked;
    else if (el.type === 'radio') { if (!el.checked) return; v = el.value; }
    else if (el.type === 'number' || el.type === 'range') v = Number(el.value);
    else v = el.value;
    if (/^opsi\.(perHalaman)$/.test(path)) v = Number(v);
    this.setPath(path, v);
    if (path === 'k.Tinggi_Logo_mm') { const lab = el.closest('.field').querySelector('.field__label'); if (lab) lab.textContent = 'Tinggi logo: ' + v + ' mm'; }
    if (path === 'Kertas' && this.jenis === 'KARTU_PESERTA' && v === 'A4') this.tpl.opsi.perHalaman = 8;
    if (path === 'Kertas' && this.tab === 'kertas') this.gambarEditor();
    if (path === 'opsi.isi' && this.tab === 'judul') { /* daftar sakelar diperbarui saat pindah tab */ }
    this._pv = this._pv || debounce(() => this.pratinjau(), 160);
    this._pv();
  },
  async unggahAset(inp) {
    const f = inp.files[0];
    inp.value = '';
    if (!f) return;
    if (f.size > 1024 * 1024 * 1.2) return toast('galat', 'Berkas terlalu besar', 'Maksimal 1 MB.');
    await sibuk(inp.closest('label'), async () => {
      const data = await kecilkanGambar(f, inp.dataset.unggah.indexOf('Logo') > -1 ? 500 : 700);
      const r = await api('aset.unggah', { data: data, nama: f.name.replace(/\.[^.]+$/, '') });
      S.aset[r.data.id] = r.data.data || data;
      this.setPath(inp.dataset.unggah, r.data.id);
      this.gambarEditor();
      this.pratinjau();
      toast('sukses', 'Gambar diunggah', 'Jangan lupa simpan ' + (this.mode === 'kop' ? 'profil kop' : 'template') + '.');
    });
  },
  // ---------- Pratinjau ----------
  pratinjau() {
    const el = $('#prev', this.root);
    if (!el) return;
    let tpl, jenis = this.jenis;
    if (this.mode === 'kop') {
      jenis = 'BERITA_ACARA';
      tpl = Object.assign(Dok.template('BERITA_ACARA'), { Mode_Kop: 'LENGKAP', ID_Kop: '__edit__' });
    } else {
      tpl = JSON.parse(JSON.stringify(this.tpl));
    }
    const kopAsli = S.data.kop;
    if (this.mode === 'kop') S.data.kop = [Object.assign({}, this.kop, { ID_Kop: '__edit__', Baris_Teks: JSON.stringify(this.kop.baris) })].concat(kopAsli || []);
    let pages = [];
    const ukuran = jenis === 'KARTU_PESERTA' || jenis === 'KARTU_MEJA' ? Dok.ukuran(Object.assign({}, tpl, { Orientasi: 'PORTRAIT' })) : Dok.ukuran(tpl);
    try {
      const buat = (pnp, sesi, ruang) => {
        if (jenis === 'KARTU_PESERTA') return Dok.kartuPeserta(pnp.slice(0, tpl.opsi.modeSalinan === 'GANDA' ? 4 : 8).map((x) => ({ pnp: x })), tpl, { qr: Object.fromEntries(pnp.map((x) => [x.NIS, 'CONTOH.' + x.NIS])) });
        if (jenis === 'KARTU_MEJA') return Dok.kartuMeja([{ ruang: ruang, pnp: pnp.slice(0, Number(tpl.opsi.perHalaman) || 6) }], tpl);
        if (jenis === 'LEMBAR_RUANG') return Dok.lembarRuang([ruang], tpl).slice(0, 1);
        const docs = Dok.kombinasi([sesi.ID_Sesi], [ruang.ID_Ruang], 'SESI').slice(0, 1);
        return jenis === 'DAFTAR_HADIR' ? Dok.daftarHadir(docs, tpl).slice(0, 2) : Dok.beritaAcara(docs, tpl);
      };
      if (this.sumber === 'nyata' && M.pnp.length) {
        const rid = ($('#pvRuang', this.root) || {}).value || (M.ruangAktif.find((r) => M.isiRuang[r.ID_Ruang]) || {}).ID_Ruang;
        const r = M.ruangById[rid];
        let sid = ($('#pvSesi', this.root) || {}).value;
        if (!sid || !Dok.kombinasi([sid], [rid], 'SESI').length) sid = (M.sesi.find((s) => Dok.kombinasi([s.ID_Sesi], [rid], 'SESI').length) || M.sesi[0] || {}).ID_Sesi;
        const pnp = M.pnp.filter((x) => x.ID_Ruang === rid).sort((a, b) => Number(a.Nomor_Meja) - Number(b.Nomor_Meja));
        if (jenis === 'KARTU_PESERTA' || (jenis === 'KARTU_MEJA' && tpl.opsi.tampilFoto)) {
          const perlu = pnp.slice(0, 8).map((x) => x.NIS).filter((n) => S.foto[n] === undefined);
          if (perlu.length) Dok.muatFoto(perlu).then(() => this.pratinjau()).catch(() => {});
        }
        pages = r && sid ? buat(pnp, M.sesiById[sid], r) : [];
        if (!pages.length) pages = Contoh.pakai((c) => buat(c.pnp, c.sesi, c.ruang));
      } else {
        pages = Contoh.pakai((c) => buat(c.pnp, c.sesi, c.ruang));
      }
    } catch (e) { console.error(e); pages = ['<section class="pg"><p style="padding:10mm;color:#b91c1c">Pratinjau gagal: ' + esc(e.message) + '</p></section>']; }
    finally { S.data.kop = kopAsli; }
    const lebar = el.clientWidth - 32;
    const pxMm = 96 / 25.4;
    const skala = this.skala || Math.max(0.25, Math.min(1, lebar / (ukuran[0] * pxMm)));
    Dok.pratinjau(el, pages, ukuran, skala);
    const info = $('#pvInfo', this.root);
    if (info) info.textContent = (this.mode === 'kop' ? 'Contoh kop pada berita acara' : Dok.JENIS[jenis].nama) + ' · ' + (tpl.Kertas || 'A4') + ' · ' + Math.round(skala * 100) + '%';
  },
  async simpan(b) {
    await sibuk(b, async () => {
      if (this.mode === 'kop') {
        const k = this.kop;
        const r = await apiPatch('kop.simpan', { kop: { ID_Kop: k.ID_Kop, Nama_Profil: k.Nama_Profil, Logo_Kiri_ID: k.Logo_Kiri_ID, Logo_Kanan_ID: k.Logo_Kanan_ID, Baris_Teks: k.baris, Garis_Bawah: k.Garis_Bawah, Tinggi_Logo_mm: k.Tinggi_Logo_mm } });
        this.ubah = false;
        this.muatKop(r.id || k.ID_Kop);
        toast('sukses', 'Profil kop disimpan', 'Semua dokumen yang memakai profil ini ikut berubah.');
        Admin.brand();
      } else {
        const t = this.tpl;
        await apiPatch('template.simpan', { template: { Jenis_Dokumen: this.jenis, Mode_Kop: t.Mode_Kop, ID_Kop: t.ID_Kop, Kertas: t.Kertas, Orientasi: t.Orientasi, Font: t.Font, Ukuran_Font: t.Ukuran_Font, Judul: t.Judul, Opsi: JSON.stringify(t.opsi) } });
        this.ubah = false;
        this.muatTpl();
        toast('sukses', 'Template ' + Dok.JENIS[this.jenis].nama + ' disimpan');
      }
      this.gambar();
      this.pratinjau();
    });
  },
  async reset(b) {
    if (!(await konfirmasi({ judul: 'Kembalikan template ke bawaan?', teks: 'Semua pengaturan ' + Dok.JENIS[this.jenis].nama + ' diganti dengan bawaan aplikasi.', ya: 'Kembalikan', bahaya: true }))) return;
    await sibuk(b, async () => { await apiPatch('template.reset', { jenis: this.jenis }); this.ubah = false; this.muatTpl(); this.gambar(); this.pratinjau(); toast('sukses', 'Template dikembalikan ke bawaan'); });
  }
};

// ============================================================
// CETAK DOKUMEN — wizard 3 langkah
// ============================================================
Hal.cetak = {
  langkah: 1, jenis: null, pilih: {}, pages: [], ukuran: null, nisCetak: [],
  render(root, q) {
    this.root = root;
    if (q && q.jenis && Dok.JENIS[q.jenis]) { this.jenis = q.jenis; this.langkah = 2; this.pilih = this.bawaan(q); }
    else this.langkah = 1;
    this.gambar();
    on(root, 'click', '[data-pilih-jenis]', (e, b) => { this.jenis = b.dataset.pilihJenis; this.pilih = this.bawaan({}); this.langkah = 2; this.gambar(); });
    on(root, 'click', '[data-ke]', (e, b) => { const l = Number(b.dataset.ke); if (l === 3) return this.siapkan(b); this.langkah = l; this.gambar(); });
    on(root, 'change', '[data-p]', () => { this.baca(); this.gambarRingkas(); });
    on(root, 'click', '[data-semua]', (e, b) => { $$('[name="' + b.dataset.semua + '"]', root).forEach((x) => { x.checked = b.dataset.nilai === '1'; }); this.baca(); this.gambarRingkas(); });
    on(root, 'click', '[data-cetak]', (e, b) => this.cetak(b));
    on(root, 'input', '[data-cari-peserta]', debounce((e) => this.cariPeserta(e.target.value), 150));
    on(root, 'click', '[data-tambah-peserta]', (e, b) => { this.pilih.nis = unik((this.pilih.nis || []).concat([b.dataset.tambahPeserta])); this.gambarPeserta(); this.gambarRingkas(); });
    on(root, 'click', '[data-hapus-peserta]', (e, b) => { this.pilih.nis = (this.pilih.nis || []).filter((n) => n !== b.dataset.hapusPeserta); this.gambarPeserta(); this.gambarRingkas(); });
  },
  bawaan(q) {
    const tgl = q.tanggal && M.tanggal.indexOf(q.tanggal) > -1 ? [q.tanggal] : M.tanggal.slice();
    return {
      filter: 'semua', ruang: q.ruang ? [q.ruang] : M.ruangAktif.map((r) => r.ID_Ruang), kelas: [], nis: [],
      tanggal: tgl, sesiKe: unik(M.sesi.map((s) => String(s.Sesi_Ke))), urutan: 'SESI', salinan: Dok.template('KARTU_PESERTA').opsi.modeSalinan
    };
  },
  gambar() {
    const L = this.langkah;
    const step = (n, label) => html`<li class="wiz__step ${L === n ? 'is-current' : L > n ? 'is-done' : ''}"><span class="wiz__num">${L > n ? ic('check') : n}</span><span>${label}</span></li>`;
    setHtml(this.root, html`${pageHead({ judul: 'Cetak Dokumen', sub: 'Pilih dokumen → atur cakupan → pratinjau & cetak' })}
      <ol class="wiz">${step(1, 'Pilih dokumen')}${step(2, 'Pilih tanggal, sesi & ruang')}${step(3, 'Pratinjau & cetak')}</ol>
      <div id="isiCetak"></div>`);
    const el = $('#isiCetak', this.root);
    if (L === 1) this.langkah1(el);
    else if (L === 2) this.langkah2(el);
    else this.langkah3(el);
  },
  langkah1(el) {
    setHtml(el, html`<section class="doc-cards">${Object.keys(Dok.JENIS).map((j) => {
      const t = Dok.template(j);
      return html`<button class="doc-card ${this.jenis === j ? 'is-selected' : ''}" data-pilih-jenis="${j}">
        <span class="doc-card__icon">${ic(Dok.JENIS[j].ikon)}</span><span class="doc-card__name">${Dok.JENIS[j].nama}</span><span class="doc-card__ket">${Dok.JENIS[j].ket}</span>
        <span class="chips">${badge('neutral', t.Kertas + (t.Orientasi === 'LANDSCAPE' ? ' landscape' : ''))}${badge('neutral', t.Font + ' ' + t.Ukuran_Font + ' pt')}${j === 'KARTU_PESERTA' ? badge('neutral', t.opsi.modeSalinan === 'GANDA' ? 'Ganda' : 'Tunggal') : ''}</span></button>`;
    })}</section>
    <div class="note">${ic('design_services')}<span>Kop, judul, bidang, dan tanda tangan diatur di <a href="#/desain">Desain Dokumen</a>.</span></div>`);
  },
  langkah2(el) {
    const j = this.jenis, p = this.pilih;
    const daftarCek = (nama, items, terpilih) => html`<div class="row row--between"><span class="section-label">${nama === 'ruang' ? 'Ruang' : nama === 'kelas' ? 'Kelas' : nama === 'tanggal' ? 'Tanggal' : 'Sesi'}</span>
        <span class="row"><button type="button" class="link" data-semua="${nama}" data-nilai="1">Pilih semua</button><button type="button" class="link" data-semua="${nama}" data-nilai="0">Kosongkan</button></span></div>
      <div class="checks">${items.map((it) => html`<label class="check check--box"><input type="checkbox" name="${nama}" value="${it.v}" data-p ${terpilih.indexOf(String(it.v)) > -1 ? raw('checked') : ''}>${it.l}</label>`)}</div>`;
    const ruangItems = M.ruangAktif.filter((r) => M.isiRuang[r.ID_Ruang]).map((r) => ({ v: r.ID_Ruang, l: r.Nama_Ruang }));
    let isi;
    if (j === 'KARTU_PESERTA') {
      const kelas = unik(M.pnp.map((x) => (M.siswaByNis[x.NIS] || {}).Kelas).filter(Boolean)).sort(bandingAlami);
      isi = html`<fieldset class="field"><legend class="field__label">Peserta yang dicetak</legend><div class="radio-cards radio-cards--5">${[['semua', 'Semua peserta', 'groups'], ['ruang', 'Per ruang', 'meeting_room'], ['kelas', 'Per kelas', 'school'], ['tertentu', 'Peserta tertentu', 'person_search'], ['belum', 'Belum pernah dicetak', 'new_releases']].map((f) => html`<label class="radio-card"><input type="radio" name="filter" value="${f[0]}" data-p ${p.filter === f[0] ? raw('checked') : ''}><span>${ic(f[2])}<b>${f[1]}</b></span></label>`)}</div></fieldset>
        ${p.filter === 'ruang' ? daftarCek('ruang', ruangItems, p.ruang) : ''}
        ${p.filter === 'kelas' ? daftarCek('kelas', kelas.map((k) => ({ v: k, l: k })), p.kelas) : ''}
        ${p.filter === 'tertentu' ? html`<div class="search">${ic('search')}<input class="input" data-cari-peserta placeholder="Cari nama, NIS, atau nomor peserta…"></div><ul class="list list--pick" id="hasilPeserta"></ul><div class="chips" id="pesertaDipilih"></div>` : ''}
        <fieldset class="field"><legend class="field__label">Mode salinan untuk cetakan ini</legend><div class="row">${[['GANDA', 'Ganda (PANITIA + PESERTA)'], ['TUNGGAL', 'Tunggal']].map((m) => html`<label class="check check--box"><input type="radio" name="salinan" value="${m[0]}" data-p ${p.salinan === m[0] ? raw('checked') : ''}>${m[1]}</label>`)}</div></fieldset>`;
    } else if (j === 'KARTU_MEJA' || j === 'LEMBAR_RUANG') {
      isi = html`${daftarCek('ruang', ruangItems, p.ruang)}<p class="hint">${j === 'KARTU_MEJA' ? 'Setiap ruang dimulai di halaman baru, diurutkan per nomor meja.' : 'Satu lembar per ruang untuk ditempel di pintu.'}</p>`;
    } else {
      isi = html`${daftarCek('tanggal', M.tanggal.map((t) => ({ v: t, l: tglTab(t) })), p.tanggal)}
        ${daftarCek('sesiKe', unik(M.sesi.map((s) => String(s.Sesi_Ke))).sort().map((s) => ({ v: s, l: 'Sesi ' + s })), p.sesiKe)}
        ${daftarCek('ruang', ruangItems, p.ruang)}
        <fieldset class="field"><legend class="field__label">Urutan cetak</legend><div class="row">${[['SESI', 'Per sesi, lalu ruang'], ['RUANG', 'Per ruang, lalu sesi']].map((u) => html`<label class="check check--box"><input type="radio" name="urutan" value="${u[0]}" data-p ${p.urutan === u[0] ? raw('checked') : ''}>${u[1]}</label>`)}</div></fieldset>`;
    }
    setHtml(el, html`<section class="grid grid--main-side">
      <div class="card"><div class="card__head"><span class="card__icon">${ic(Dok.JENIS[j].ikon)}</span><div><h2 class="card__title">${Dok.JENIS[j].nama}</h2><p class="card__sub">Tentukan cakupan dokumen</p></div></div><div class="stack" id="formCakupan">${isi}</div></div>
      <aside class="stack"><div class="card" id="ringkas"></div>
        <div class="row row--between"><button class="btn btn--secondary" data-ke="1">${ic('arrow_back')}Kembali</button><button class="btn btn--primary" data-ke="3" id="btnLanjut">Pratinjau${ic('arrow_forward')}</button></div></aside></section>`);
    if (p.filter === 'tertentu') this.gambarPeserta();
    this.gambarRingkas();
  },
  baca() {
    const f = $('#formCakupan', this.root);
    if (!f) return;
    const ambil = (n) => $$('[name="' + n + '"]', f);
    const ceklist = (n) => ambil(n).filter((x) => x.checked).map((x) => x.value);
    const radio = (n) => (ambil(n).find((x) => x.checked) || {}).value;
    const lamaFilter = this.pilih.filter;
    if (ambil('filter').length) this.pilih.filter = radio('filter');
    if (ambil('ruang').length) this.pilih.ruang = ceklist('ruang');
    if (ambil('kelas').length) this.pilih.kelas = ceklist('kelas');
    if (ambil('tanggal').length) this.pilih.tanggal = ceklist('tanggal');
    if (ambil('sesiKe').length) this.pilih.sesiKe = ceklist('sesiKe');
    if (ambil('urutan').length) this.pilih.urutan = radio('urutan');
    if (ambil('salinan').length) this.pilih.salinan = radio('salinan');
    if (lamaFilter !== this.pilih.filter) this.langkah2($('#isiCetak', this.root));
  },
  // Item yang akan dicetak sesuai pilihan
  item() {
    const j = this.jenis, p = this.pilih;
    const urutPnp = (a, b) => urutRuang(M.ruangById[a.ID_Ruang] || {}, M.ruangById[b.ID_Ruang] || {}) || Number(a.Nomor_Meja) - Number(b.Nomor_Meja);
    if (j === 'KARTU_PESERTA') {
      let list = M.pnp.filter((x) => M.siswaByNis[x.NIS] && M.siswaByNis[x.NIS].Aktif !== 'TIDAK');
      if (p.filter === 'ruang') list = list.filter((x) => p.ruang.indexOf(x.ID_Ruang) > -1);
      if (p.filter === 'kelas') list = list.filter((x) => p.kelas.indexOf(M.siswaByNis[x.NIS].Kelas) > -1);
      if (p.filter === 'tertentu') list = list.filter((x) => (p.nis || []).indexOf(x.NIS) > -1);
      if (p.filter === 'belum') list = list.filter((x) => !x.Kartu_Dicetak_Pada);
      return list.sort(urutPnp);
    }
    if (j === 'KARTU_MEJA') return M.ruangAktif.filter((r) => p.ruang.indexOf(r.ID_Ruang) > -1 && M.isiRuang[r.ID_Ruang]).map((r) => ({ ruang: r, pnp: M.pnp.filter((x) => x.ID_Ruang === r.ID_Ruang).sort(urutPnp) }));
    if (j === 'LEMBAR_RUANG') return M.ruangAktif.filter((r) => p.ruang.indexOf(r.ID_Ruang) > -1 && M.isiRuang[r.ID_Ruang]);
    const sesiIds = M.sesi.filter((s) => p.tanggal.indexOf(s.Tanggal) > -1 && p.sesiKe.indexOf(String(s.Sesi_Ke)) > -1).map((s) => s.ID_Sesi);
    return Dok.kombinasi(sesiIds, p.ruang, p.urutan);
  },
  gambarRingkas() {
    const el = $('#ringkas', this.root);
    if (!el) return;
    const it = this.item();
    const j = this.jenis, t = Dok.template(j);
    let jumlah = it.length, satuan = 'dokumen', hal = it.length;
    if (j === 'KARTU_PESERTA') { const per = t.Kertas === 'F4' && Number(t.opsi.perHalaman) === 10 ? 10 : 8; const kartu = it.length * (this.pilih.salinan === 'GANDA' ? 2 : 1); satuan = 'peserta'; hal = Math.ceil(kartu / per); }
    if (j === 'KARTU_MEJA') { const per = Number(t.opsi.perHalaman) || 6; jumlah = it.reduce((a, g) => a + g.pnp.length, 0); satuan = 'kartu meja'; hal = it.reduce((a, g) => a + Math.ceil(g.pnp.length / per), 0); }
    if (j === 'DAFTAR_HADIR') { const b = t.Kertas === 'F4' ? t.opsi.barisF4 : t.opsi.barisA4; hal = it.reduce((a, d) => a + Math.max(1, Math.ceil(d.peserta.length / b)), 0); }
    if (j === 'LEMBAR_RUANG') satuan = 'ruang';
    setHtml(el, html`<div class="card__head"><span class="card__icon tone--emerald">${ic('summarize')}</span><div><h2 class="card__title">Ringkasan</h2><p class="card__sub">${t.Kertas} · ${t.Font} ${t.Ukuran_Font} pt</p></div></div>
      <dl class="dl"><dt>Jumlah</dt><dd>${angka(jumlah)} ${satuan}</dd><dt>Perkiraan</dt><dd>±${angka(hal)} halaman ${t.Kertas}</dd>${j === 'KARTU_PESERTA' ? html`<dt>Tanpa foto</dt><dd>${it.filter((x) => !(M.siswaByNis[x.NIS] || {}).ID_Foto).length} peserta</dd>` : ''}</dl>
      ${!jumlah ? html`<p class="text-danger mt">${ic('error', 'ms--xs')} Tidak ada dokumen untuk pilihan ini.</p>` : ''}`);
    const b = $('#btnLanjut', this.root);
    if (b) b.disabled = !jumlah;
  },
  cariPeserta(q) {
    q = q.toLowerCase().trim();
    const el = $('#hasilPeserta', this.root);
    if (!q) { el.innerHTML = ''; return; }
    const hasil = M.pnp.filter((x) => { const s = M.siswaByNis[x.NIS] || {}; return String(s.Nama).toLowerCase().indexOf(q) > -1 || x.NIS.indexOf(q) > -1 || String(x.Nomor_Peserta).toLowerCase().indexOf(q) > -1; }).slice(0, 8);
    setHtml(el, html`${hasil.map((x) => { const s = M.siswaByNis[x.NIS] || {}; return html`<li><button class="list__item list__item--btn" data-tambah-peserta="${x.NIS}"><span class="grow"><b>${s.Nama}</b><span class="cell-sub">${x.Nomor_Peserta} · ${s.Kelas}</span></span>${ic('add')}</button></li>`; })}`);
  },
  gambarPeserta() {
    const el = $('#pesertaDipilih', this.root);
    if (!el) return;
    setHtml(el, html`${(this.pilih.nis || []).map((n) => html`<span class="chip chip--0">${(M.siswaByNis[n] || {}).Nama || n}<button class="chip__x" data-hapus-peserta="${n}" aria-label="Hapus">${ic('close', 'ms--xs')}</button></span>`)}`);
  },
  // ---------- Langkah 3: siapkan halaman (foto, QR, aset) ----------
  async siapkan(btn) {
    this.baca();
    const it = this.item();
    if (!it.length) return;
    const j = this.jenis;
    const tpl = Dok.template(j);
    if (j === 'KARTU_PESERTA') tpl.opsi.modeSalinan = this.pilih.salinan;
    const pr = progres('Menyiapkan dokumen', 'Memuat logo & aset…');
    try {
      await Dok.muatAset(Dok.asetDipakai([j]));
      let ekstra = {};
      if (j === 'KARTU_PESERTA' || (j === 'KARTU_MEJA' && tpl.opsi.tampilFoto)) {
        const nis = j === 'KARTU_PESERTA' ? it.map((x) => x.NIS) : it.flatMap((g) => g.pnp.map((x) => x.NIS));
        pr.set(10, 'Memuat foto peserta…');
        await Dok.muatFoto(nis, (a, b) => pr.set(10 + (a / b) * 70, 'Memuat foto ' + a + ' dari ' + b + '…'));
        if (j === 'KARTU_PESERTA' && tpl.opsi.qr) {
          pr.set(82, 'Menandatangani kode QR…');
          const r = await api('cetak.qr', { nis: nis });
          ekstra.qr = r.data;
        }
      }
      pr.set(90, 'Menyusun halaman…');
      await tunggu(30);
      if (j === 'KARTU_PESERTA') { this.pages = Dok.kartuPeserta(it.map((x) => ({ pnp: x })), tpl, ekstra); this.nisCetak = it.map((x) => x.NIS); }
      else if (j === 'KARTU_MEJA') this.pages = Dok.kartuMeja(it, tpl);
      else if (j === 'LEMBAR_RUANG') this.pages = Dok.lembarRuang(it, tpl);
      else if (j === 'DAFTAR_HADIR') this.pages = Dok.daftarHadir(it, tpl);
      else this.pages = Dok.beritaAcara(it, tpl);
      this.ukuran = j === 'KARTU_PESERTA' || j === 'KARTU_MEJA' ? Dok.ukuran(Object.assign({}, tpl, { Orientasi: 'PORTRAIT' })) : Dok.ukuran(tpl);
      this.jumlahDok = it.length;
      this.langkah = 3;
      pr.tutup();
      this.gambar();
    } catch (e) { pr.tutup(); galat(e, 'Gagal menyiapkan dokumen'); }
  },
  langkah3(el) {
    const t = Dok.template(this.jenis);
    setHtml(el, html`<section class="grid grid--main-side">
      <div class="card card--flush"><div class="card__head card__head--pad"><span class="card__icon">${ic('preview')}</span><div><h2 class="card__title">Pratinjau ${Dok.JENIS[this.jenis].nama}</h2><p class="card__sub">${this.pages.length} halaman ${t.Kertas} · ${this.jumlahDok} ${this.jenis === 'KARTU_PESERTA' ? 'peserta' : 'dokumen'}</p></div></div>
        <div class="prev prev--tall" id="prevCetak"></div></div>
      <aside class="stack">
        <div class="card card--tip"><div class="card__head"><span class="card__icon tone--amber">${ic('tips_and_updates')}</span><div><h2 class="card__title">Panduan cetak</h2><p class="card__sub">Agar ukuran tepat (±1 mm)</p></div></div>
          <ol class="guide"><li>Gunakan <b>Chrome</b> atau <b>Edge</b> versi desktop.</li><li>Pilih ukuran kertas <b>${t.Kertas}${t.Kertas === 'F4' ? ' (215 × 330 mm, atur sebagai ukuran khusus bila tidak ada)' : ''}</b> dan skala <b>100%</b>.</li>
            <li>Atur margin ke <b>Default</b> atau <b>Tidak ada</b>.</li><li>Centang <b>Grafis latar belakang</b> (agar warna header tabel tercetak).</li><li>Pilih <b>Simpan sebagai PDF</b> bila ingin berkas PDF.</li></ol></div>
        <button class="btn btn--primary btn--lg" data-cetak>${ic('print')}Cetak ${this.pages.length} halaman</button>
        <button class="btn btn--secondary" data-ke="2">${ic('arrow_back')}Ubah pilihan</button>
      </aside></section>`);
    const prev = $('#prevCetak', this.root);
    const pxMm = 96 / 25.4;
    Dok.pratinjau(prev, this.pages, this.ukuran, Math.max(0.3, Math.min(0.75, (prev.clientWidth - 40) / (this.ukuran[0] * pxMm))));
  },
  async cetak(b) {
    await sibuk(b, async () => {
      await Dok.cetak(this.pages, this.ukuran);
      if (this.jenis === 'KARTU_PESERTA') {
        if (await konfirmasi({ judul: 'Tandai kartu sudah dicetak?', teks: this.nisCetak.length + ' kartu peserta akan ditandai tercetak. Pilih "Belum" bila pencetakan dibatalkan.', ya: 'Ya, tandai', tidak: 'Belum' })) {
          for (let i = 0; i < this.nisCetak.length; i += 1000) await apiPatch('cetak.tandai', { nis: this.nisCetak.slice(i, i + 1000) });
          toast('sukses', 'Kartu ditandai tercetak');
        }
      } else {
        api('cetak.log', { jenis: this.jenis, jumlah: this.pages.length, keterangan: this.jumlahDok + ' dokumen' }).catch(() => {});
      }
    });
  }
};
