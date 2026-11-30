/**
 * ============================================================
 *  SIMUS — tampilan admin: kerangka (sidebar + topbar), dashboard,
 *  periode ujian, pengaturan, siswa & foto, guru & ketidaksediaan,
 *  ruang & mapel, sesi & jadwal mapel, penempatan, rekap,
 *  pengguna, log aktivitas.
 * ============================================================
 */
'use strict';

const NAV = [
  ['UJIAN', [['dashboard', 'dashboard', 'Dashboard'], ['periode', 'event_available', 'Periode Ujian']]],
  ['DATA', [['siswa', 'school', 'Data Siswa'], ['guru', 'badge', 'Data Guru'], ['ruang', 'meeting_room', 'Ruang & Mapel'], ['sesi', 'schedule', 'Sesi Ujian']]],
  ['JADWAL', [['penempatan', 'group_add', 'Penempatan Peserta'], ['jadwal', 'assignment_ind', 'Jadwal Pengawas']]],
  ['DOKUMEN', [['desain', 'design_services', 'Desain Dokumen'], ['cetak', 'print', 'Cetak Dokumen'], ['rekap', 'analytics', 'Rekap & Laporan']]],
  ['SISTEM', [['pengguna', 'manage_accounts', 'Pengguna'], ['log', 'history', 'Log Aktivitas'], ['pengaturan', 'settings', 'Pengaturan']]]
];
const PERLU_UJIAN = ['sesi', 'penempatan', 'jadwal', 'cetak'];
const Hal = {}; // modul halaman admin: Hal[nama] = { render(root, q), kotor?() }

const Admin = {
  halaman: null,
  waktuData: null,

  // ---------- Kerangka ----------
  async mulai() {
    const c = Cache.muat();
    if (c) { S.data = c.d; this.waktuData = new Date(c.t); }
    M.bangun();
    this.shell();
    Router.saatBerubah = () => this.tampil();
    window.onhashchange = () => this.tampil();
    if (!Router.baca().nama) history.replaceState(null, '', '#/dashboard');
    if (c) this.tampil(); else setHtml($('#view'), skeletonHalaman());
    await this.segarkan(!c);
    Dok.muatAset(Dok.asetDipakai(Object.keys(Dok.JENIS))).then(() => this.brand()).catch(() => {});
  },
  async segarkan(paksaTampil) {
    try {
      const r = await api('admin.boot', {}, { ulang: true });
      const lama = JSON.stringify(S.data);
      const baru = Object.assign({}, r.data);
      delete baru.profil;
      S.data = baru;
      if (r.data.profil) Sesi.simpan(S.token, r.data.profil);
      this.waktuData = new Date();
      M.bangun();
      Cache.simpan();
      const berubah = lama !== JSON.stringify(S.data);
      const h = this.halaman && Hal[this.halaman];
      if (paksaTampil || (berubah && !(h && h.kotor && h.kotor()))) this.tampil();
      else this.perbaruiShell();
    } catch (e) {
      if (e.code !== 'UNAUTHENTICATED') galat(e, 'Gagal memuat data');
      if (paksaTampil) setHtml($('#view'), kosong({ ikon: 'cloud_off', judul: 'Data belum bisa dimuat', teks: e.message, aksi: html`<button class="btn btn--primary" data-muat-ulang>${ic('refresh')}Muat ulang</button>` }));
      const b = $('[data-muat-ulang]');
      if (b) b.onclick = () => location.reload();
    }
  },
  shell() {
    setHtml($('#app'), html`<div class="app" id="adminApp">
      <aside class="sidebar" id="sidebar" aria-label="Menu utama">
        <div class="brand" id="brand"></div>
        <nav class="nav" aria-label="Navigasi">${NAV.map((g) => html`<div class="nav__label">${g[0]}</div>${g[1].map((n) => html`<a class="nav__item" href="#/${n[0]}" data-nav="${n[0]}">${ic(n[1])}<span>${n[2]}</span>${n[0] === 'jadwal' ? html`<span class="count" id="navJadwalCount" hidden></span>` : ''}</a>`)}`)}</nav>
        <div class="sidebar__foot">
          <div class="exam-card" id="examCard"></div>
          <button class="nav__item nav__item--keluar" data-keluar>${ic('logout')}<span>Keluar</span></button>
        </div>
      </aside>
      <div class="scrim-nav" data-tutup-nav></div>
      <div class="main">
        <header class="topbar">
          <button class="btn btn--ghost btn--icon topbar__menu" data-buka-nav aria-label="Buka menu">${ic('menu')}</button>
          <div class="search topbar__search">
            ${ic('search')}<input class="input" id="cariGlobal" type="search" placeholder="Cari peserta, guru, atau ruang…" autocomplete="off" aria-label="Cari peserta, guru, atau ruang">
            <div class="search-pop" id="cariPop" hidden></div>
          </div>
          <a class="pill" id="pillUjian" href="#/periode" title="Periode ujian aktif">${ic('tune')}<span id="pillUjianTeks">—</span>${ic('arrow_drop_down')}</a>
          <span class="topbar__spacer"></span>
          <a class="btn btn--soft topbar__cetak" href="#/cetak">${ic('print')}<span>Cetak Dokumen</span></a>
          <a class="btn btn--secondary btn--icon has-count" href="#/dashboard?fokus=tindak" aria-label="Perlu ditindak">${ic('notifications')}<span class="count" id="bellCount" hidden></span></a>
          <div class="user" id="userChip"></div>
        </header>
        <main id="view" class="view" tabindex="-1"></main>
        <footer class="footnote" id="footnote"></footer>
      </div>
    </div>`);
    const app = $('#adminApp');
    on(app, 'click', '[data-buka-nav]', () => app.classList.add('is-nav-open'));
    on(app, 'click', '[data-tutup-nav]', () => app.classList.remove('is-nav-open'));
    on(app, 'click', '.nav__item[data-nav]', () => app.classList.remove('is-nav-open'));
    on(app, 'click', '[data-keluar]', () => App.keluar());
    this.pasangCari();
    this.perbaruiShell();
  },
  brand() {
    const logo = S.logo || (() => { const k = (S.data.kop || []).find((x) => x.Logo_Kiri_ID && S.aset[x.Logo_Kiri_ID]); return k ? S.aset[k.Logo_Kiri_ID] : ''; })();
    const el = $('#brand');
    if (!el) return;
    setHtml(el, html`<span class="brand__logo">${logo ? html`<img src="${logo}" alt="">` : ic('school')}</span>
      <span><span class="brand__name">${M.p.NAMA_SEKOLAH || 'Nama sekolah'}</span><span class="brand__sub">${M.p.NAMA_APLIKASI || 'SIMUS'}</span></span>`);
  },
  perbaruiShell() {
    if (!$('#adminApp')) return;
    this.brand();
    const u = M.ujian;
    setHtml($('#examCard'), u ? html`<span class="exam-card__icon">${ic('calendar_month')}</span><span class="exam-card__label">Ujian aktif</span>
      <span class="exam-card__name">${u.Nama_Ujian}</span><span class="exam-card__date">${rentangTgl(u.Tanggal_Mulai, u.Tanggal_Selesai)}</span>`
      : html`<span class="exam-card__label">Ujian aktif</span><span class="exam-card__name">Belum ada</span><a class="exam-card__date" href="#/periode">Buat periode ujian →</a>`);
    $('#pillUjianTeks').textContent = u ? ((u.Singkatan || u.Nama_Ujian) + ' ' + (u.Tahun_Pelajaran || '')) : 'Belum ada ujian aktif';
    const p = S.profil || {};
    setHtml($('#userChip'), html`${avatar(p.nama || p.email, 'blue', 'md')}<span class="user__txt"><span class="user__name">${p.nama || p.email}</span><span class="user__role">${p.darurat ? 'Admin (akses darurat)' : 'Admin Panitia'}</span></span>`);
    const st = this.statistik();
    const nJ = st.kurang + st.bentrok;
    const c = $('#navJadwalCount');
    c.hidden = !nJ; c.textContent = nJ;
    const b = $('#bellCount');
    b.hidden = !st.alerts.length; b.textContent = st.alerts.length;
    $('#footnote').textContent = 'Data diperbarui ' + (this.waktuData ? waktuLokal(this.waktuData.toISOString()) + ' ' + (M.p.ZONA_WAKTU || 'WIB') : '—') + ' · Sumber: Google Sheets sekolah · SIMUS v' + APP_VERSI;
  },
  tampil() {
    const r = Router.baca();
    let nama = r.nama || 'dashboard';
    if (!Hal[nama]) nama = 'dashboard';
    const lama = this.halaman && Hal[this.halaman];
    if (lama && lama.kotor && lama.kotor() && this.halaman !== nama) {
      if (!confirm('Ada perubahan yang belum disimpan. Tinggalkan halaman ini?')) {
        history.replaceState(null, '', '#/' + this.halaman);
        return;
      }
      if (lama.buang) lama.buang();
    }
    this.halaman = nama;
    $$('.nav__item[data-nav]').forEach((a) => {
      const aktif = a.dataset.nav === nama;
      a.classList.toggle('is-active', aktif);
      if (aktif) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    this.perbaruiShell();
    const view = $('#view');
    const root = document.createElement('div');
    root.className = 'view-in';
    view.replaceChildren(root);
    if (PERLU_UJIAN.indexOf(nama) > -1 && !M.ujian) {
      setHtml(root, html`${pageHead({ judul: NAV.flatMap((g) => g[1]).find((n) => n[0] === nama)[2] })}
        <div class="card">${kosong({ ikon: 'event_busy', judul: 'Belum ada periode ujian aktif', teks: 'Buat atau aktifkan periode ujian terlebih dahulu. Semua menu bekerja pada ujian aktif.', aksi: html`<a class="btn btn--primary" href="#/periode">${ic('add')}Buat Periode Ujian</a>` })}</div>`);
      return;
    }
    try { Hal[nama].render(root, r.q); }
    catch (e) { console.error(e); setHtml(root, kosong({ ikon: 'error', judul: 'Halaman gagal ditampilkan', teks: e.message })); }
    window.scrollTo(0, 0);
    if (r.q.fokus) { const f = $('#' + r.q.fokus); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  },
  pasangCari() {
    const inp = $('#cariGlobal'), pop = $('#cariPop');
    const tutup = () => { pop.hidden = true; };
    inp.addEventListener('input', debounce(() => {
      const q = inp.value.trim().toLowerCase();
      if (q.length < 2) return tutup();
      const hasil = [];
      M.siswa.forEach((s) => {
        if (hasil.length >= 6) return;
        const x = M.pnpByNis[s.NIS];
        if (String(s.Nama).toLowerCase().indexOf(q) > -1 || String(s.NIS).indexOf(q) > -1 || (x && String(x.Nomor_Peserta).toLowerCase().indexOf(q) > -1)) {
          hasil.push({ ikon: 'school', judul: s.Nama, sub: s.NIS + ' · ' + s.Kelas + (x ? ' · ' + ((M.ruangById[x.ID_Ruang] || {}).Nama_Ruang || '') + ' meja ' + x.Nomor_Meja : ''), ke: '#/siswa?q=' + encodeURIComponent(s.NIS) });
        }
      });
      M.guru.filter((g) => String(g.Nama).toLowerCase().indexOf(q) > -1 || String(g.NIP).indexOf(q) > -1).slice(0, 4)
        .forEach((g) => hasil.push({ ikon: 'badge', judul: g.Nama, sub: 'Guru' + (g.NIP ? ' · ' + g.NIP : ''), ke: '#/guru?q=' + encodeURIComponent(g.Nama) }));
      M.ruang.filter((r) => String(r.Nama_Ruang).toLowerCase().indexOf(q) > -1).slice(0, 3)
        .forEach((r) => hasil.push({ ikon: 'meeting_room', judul: r.Nama_Ruang, sub: 'Ruang · kapasitas ' + r.Kapasitas, ke: '#/penempatan?ruang=' + encodeURIComponent(r.ID_Ruang) }));
      setHtml(pop, hasil.length ? html`${hasil.map((h) => html`<a class="search-pop__item" href="${h.ke}">${ic(h.ikon)}<span><b>${h.judul}</b><small>${h.sub}</small></span></a>`)}`
        : html`<div class="search-pop__none">Tidak ada hasil untuk “${inp.value}”.</div>`);
      pop.hidden = false;
    }, 180));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Escape') { tutup(); inp.blur(); } if (e.key === 'Enter') { const a = $('a', pop); if (a) { location.hash = a.getAttribute('href'); tutup(); inp.value = ''; } } });
    pop.addEventListener('click', () => { tutup(); inp.value = ''; });
    document.addEventListener('click', (e) => { if (!e.target.closest('.topbar__search')) tutup(); });
  },

  // ---------- Statistik kesiapan (dipakai dashboard, lonceng, badge menu) ----------
  _stat: null, _statVer: -1,
  statistik() {
    if (this._statVer === M.ver && this._stat) return this._stat;
    const peserta = M.peserta;
    const fotoAda = peserta.filter((s) => s.ID_Foto).length;
    const pnpAktif = M.pnp.filter((x) => M.siswaByNis[x.NIS]);
    const belumTempat = peserta.filter((s) => !M.pnpByNis[s.NIS]).length;
    const needs = M.kebutuhan();
    const slot = needs.length * M.N;
    let terisi = 0;
    needs.forEach((n) => {
      const t = M.tugasByKey[n.sesi.ID_Sesi + '|' + n.ruang.ID_Ruang];
      if (!t) return;
      if (t.ID_Pengawas_1) terisi++;
      if (M.N === 2 && t.ID_Pengawas_2) terisi++;
    });
    const cek = periksaTugas(M.tugas);
    const kartu = pnpAktif.filter((x) => x.Kartu_Dicetak_Pada).length;
    const sesiTanpaMapel = M.sesi.filter((s) => !Object.keys(M.mapelSesi[s.ID_Sesi] || {}).length).length;
    const guruPengawas = M.guru.filter((g) => g.Aktif !== 'TIDAK' && g.Bisa_Mengawas !== 'TIDAK');
    const akun = peta(S.data.pengguna || [], 'Email');
    const guruTanpaAkun = guruPengawas.filter((g) => g.Email && !akun[g.Email]).length;
    const kop = (S.data.kop || [])[0];
    const final = M.ujian && M.ujian.Penempatan_Final === 'YA';
    const alerts = [];
    if (!M.ujian) alerts.push({ nada: 'danger', ikon: 'event_busy', teks: 'Belum ada periode ujian aktif', ke: '#/periode', aksi: 'Buat periode' });
    if (!M.p.NAMA_SEKOLAH) alerts.push({ nada: 'warning', ikon: 'domain', teks: 'Identitas sekolah belum diisi', ke: '#/pengaturan', aksi: 'Isi pengaturan' });
    if (kop && !kop.Logo_Kiri_ID) alerts.push({ nada: 'warning', ikon: 'image', teks: 'Logo kop surat belum diunggah', ke: '#/desain', aksi: 'Unggah logo' });
    if (peserta.length - fotoAda > 0) alerts.push({ nada: 'warning', ikon: 'photo_camera', teks: (peserta.length - fotoAda) + ' siswa belum memiliki foto', ke: '#/siswa?foto=belum', aksi: 'Unggah foto', n: peserta.length - fotoAda });
    if (belumTempat && M.pnp.length) alerts.push({ nada: 'warning', ikon: 'person_add', teks: belumTempat + ' peserta belum mendapat ruang', ke: '#/penempatan', aksi: 'Susun penempatan', n: belumTempat });
    if (M.ujian && !M.sesi.length) alerts.push({ nada: 'warning', ikon: 'schedule', teks: 'Sesi ujian belum dibuat', ke: '#/sesi', aksi: 'Buat sesi' });
    if (sesiTanpaMapel) alerts.push({ nada: 'warning', ikon: 'menu_book', teks: sesiTanpaMapel + ' sesi belum punya mata ujian', ke: '#/sesi?fokus=jadwalMapel', aksi: 'Isi jadwal mapel', n: sesiTanpaMapel });
    if (M.ujian && peserta.length && !M.pnp.length) alerts.push({ nada: 'warning', ikon: 'group_add', teks: 'Penempatan peserta belum disusun', ke: '#/penempatan', aksi: 'Susun penempatan' });
    if (cek.bentrok.length) alerts.push({ nada: 'danger', ikon: 'error', teks: cek.bentrok.length + ' bentrok jadwal pengawas', ke: '#/jadwal', aksi: 'Perbaiki jadwal', n: cek.bentrok.length });
    if (slot && slot - terisi > 0) alerts.push({ nada: 'danger', ikon: 'person_off', teks: (slot - terisi) + ' slot pengawas masih kosong', ke: '#/jadwal', aksi: 'Buka jadwal', n: slot - terisi });
    if (guruTanpaAkun) alerts.push({ nada: 'info', ikon: 'manage_accounts', teks: guruTanpaAkun + ' guru pengawas belum punya akun login', ke: '#/pengguna', aksi: 'Buat akun', n: guruTanpaAkun });
    if (M.pnp.length && kartu < pnpAktif.length) alerts.push({ nada: 'info', ikon: 'badge', teks: (pnpAktif.length - kartu) + ' kartu peserta belum dicetak', ke: '#/cetak?jenis=KARTU_PESERTA', aksi: 'Cetak kartu', n: pnpAktif.length - kartu });
    this._stat = {
      peserta: peserta.length, fotoAda: fotoAda, pnp: pnpAktif.length, belumTempat: belumTempat, slot: slot, terisi: terisi,
      kurang: slot - terisi, bentrok: cek.bentrok.length, peringatan: cek.peringatan.length, kartu: kartu, sesiTanpaMapel: sesiTanpaMapel,
      guruPengawas: guruPengawas.length, final: final, alerts: alerts, kop: kop,
      ruangTerpakai: unik(pnpAktif.map((x) => x.ID_Ruang)).length
    };
    this._statVer = M.ver;
    return this._stat;
  }
};

// ============================================================
// DASHBOARD
// ============================================================
Hal.dashboard = {
  render(root) {
    const st = Admin.statistik();
    const u = M.ujian;
    const hari = M.tanggal.length;
    const sesiPerHari = hari ? Math.round(M.sesi.length / hari) : 0;
    const pctFoto = persen(st.fotoAda, st.peserta);
    const langkah = this.langkah(st);
    const selesai = langkah.filter((l) => l.status === 'done').length;
    const tgl = M.tanggal.indexOf(hariIni()) > -1 ? hariIni() : (M.tanggal.find((t) => t >= hariIni()) || M.tanggal[0] || '');
    const kpi = (warna, ikon, label, nilai, unit, ket, ketIkon) => html`<div class="kpi kpi--${warna}">
      <span class="kpi__icon">${ic(ikon)}</span>
      <div class="kpi__body"><span class="kpi__label">${label}</span><span class="kpi__value">${nilai}${unit ? html`<span class="kpi__unit">${unit}</span>` : ''}</span><span class="kpi__delta">${ketIkon ? ic(ketIkon) : ''}${ket}</span></div></div>`;
    setHtml(root, html`
      ${pageHead({ eyebrow: 'Sistem Informasi Manajemen Ujian Sekolah', sorot: 'Pusat Kendali', judul: 'Dashboard', sub: 'Kesiapan ujian sekilas',
        alat: html`<label class="filter"><span class="filter__label">Periode</span><select data-periode>${selectOpsi((S.data.ujianList || []).filter((x) => x.Status !== 'ARSIP').map((x) => ({ v: x.ID_Ujian, l: (x.Singkatan || x.Nama_Ujian) + ' ' + (x.Tahun_Pelajaran || '') })), u ? u.ID_Ujian : '', u ? undefined : '—')}</select>${ic('expand_more')}</label>
          <a class="btn btn--soft" href="#/cetak">${ic('print')}Cetak Dokumen</a>` })}
      <section class="kpis" aria-label="Ringkasan angka">
        ${kpi('blue', 'groups', 'Peserta', angka(st.peserta), '', u ? 'Tingkat ' + M.tingkat.join(', ') : 'Belum ada ujian aktif', 'school')}
        ${kpi('green', 'photo_camera', 'Foto lengkap', pctFoto, '%', st.peserta - st.fotoAda ? (st.peserta - st.fotoAda) + ' siswa belum berfoto' : 'Semua sudah berfoto', st.peserta - st.fotoAda ? 'warning' : 'check_circle')}
        ${kpi('violet', 'meeting_room', 'Ruang terpakai', st.ruangTerpakai, '', 'dari ' + M.ruangAktif.length + ' ruang aktif', 'door_front')}
        ${kpi('orange', 'event', 'Sesi ujian', M.sesi.length, '', hari ? hari + ' hari × ' + sesiPerHari + ' sesi' : 'Belum ada sesi', 'schedule')}
        ${kpi('teal', 'assignment_ind', 'Slot pengawas', angka(st.terisi), '/' + angka(st.slot), st.kurang ? st.kurang + ' slot kurang' : (st.slot ? 'Semua terisi' : 'Belum disusun'), st.kurang ? 'warning' : 'check_circle')}
      </section>
      <section class="card">
        <div class="card__head"><span class="card__icon">${ic('checklist')}</span><div><h2 class="card__title">Kesiapan pelaksanaan ujian</h2><p class="card__sub">Tahapan administrasi sebelum hari H</p></div>
          <span class="badge badge--${selesai === 7 ? 'success' : 'info'} card__aside">${ic(selesai === 7 ? 'verified' : 'pending')}${persen(selesai, 7)}% siap</span></div>
        <ol class="steps">${langkah.map((l, i) => html`<li><a class="step is-${l.status}" href="${l.ke}">
          <span class="step__top"><span class="step__no">${String(i + 1).padStart(2, '0')}</span><span class="step__num">${ic(l.status === 'done' ? 'check' : l.status === 'attention' ? 'priority_high' : l.status === 'current' ? 'more_horiz' : 'radio_button_unchecked')}</span></span>
          <span class="step__label">${l.judul}</span><span class="step__meta">${l.meta}</span></a></li>`)}</ol>
      </section>
      <section class="grid grid--3">
        <div class="card"><div class="card__head"><span class="card__icon tone--violet">${ic('inventory_2')}</span><div><h2 class="card__title">Kelengkapan data</h2><p class="card__sub">Indikator validasi administrasi</p></div></div>
          <ul class="meters">
            ${this.meter('Foto siswa terunggah', st.fotoAda, st.peserta, st.peserta - st.fotoAda ? (st.peserta - st.fotoAda) + ' siswa belum berfoto' : 'Lengkap', 'photo_camera')}
            ${this.meter('Penempatan peserta ke ruang', st.pnp, st.peserta, st.final ? 'Sudah final & terkunci' : (st.pnp ? 'Belum ditetapkan final' : 'Belum disusun'), st.final ? 'lock' : 'lock_open', st.final ? 'ok' : null)}
            ${this.meter('Slot pengawas terisi', st.terisi, st.slot, st.kurang ? st.kurang + ' slot belum terisi' : (st.slot ? 'Lengkap' : 'Belum disusun'), 'assignment_ind')}
            ${this.meter('Kartu peserta dicetak', st.kartu, st.pnp, st.pnp - st.kartu ? (st.pnp - st.kartu) + ' kartu belum dicetak' : 'Semua sudah dicetak', 'badge', st.pnp - st.kartu ? 'info' : 'ok')}
          </ul></div>
        <div class="card" id="kartuBeban"></div>
        <div class="card" id="tindak"><div class="card__head"><span class="card__icon tone--danger">${ic('notification_important')}</span><div><h2 class="card__title">Perlu ditindak</h2><p class="card__sub">Antrean tugas mendesak</p></div>
          ${st.alerts.length ? html`<span class="badge badge--danger card__aside">${st.alerts.length} tertunda</span>` : ''}</div>
          ${st.alerts.length ? html`<ul class="alerts">${st.alerts.slice(0, 7).map((a) => html`<li class="alert tone--${a.nada}"><span class="alert__icon">${ic(a.ikon)}</span><span class="alert__text">${a.teks}<a class="link" href="${a.ke}">${a.aksi} →</a></span></li>`)}</ul>`
            : kosong({ ikon: 'task_alt', judul: 'Semua beres', teks: 'Tidak ada tugas mendesak saat ini.' })}
        </div>
      </section>
      <section class="card card--flush">
        <div class="card__head card__head--pad"><span class="card__icon">${ic('today')}</span><div><h2 class="card__title">Jadwal ${tgl === hariIni() ? 'hari ini' : 'terdekat'} ${tgl ? html`<span class="badge badge--info">${tglPanjang(tgl)}</span>` : ''}</h2>
          <p class="card__sub">${tgl ? 'Ruang yang berisi peserta dan pengawasnya' : 'Belum ada sesi ujian'}</p></div>
          ${tgl ? html`<div class="card__aside row"><a class="btn btn--secondary btn--sm" href="#/cetak?jenis=BERITA_ACARA&tanggal=${tgl}">${ic('download')}Berita Acara</a><a class="btn btn--primary btn--sm" href="#/cetak?jenis=DAFTAR_HADIR&tanggal=${tgl}">${ic('print')}Daftar Hadir</a></div>` : ''}</div>
        ${tgl ? this.tabelHari(tgl) : ''}
      </section>`);
    this.grafik($('#kartuBeban', root), false);
    on(root, 'change', '[data-periode]', async (e, sel) => {
      if (!sel.value || (M.ujian && sel.value === M.ujian.ID_Ujian)) return;
      if (!(await konfirmasi({ judul: 'Ganti ujian aktif?', teks: 'Semua menu akan bekerja pada periode ujian yang dipilih.', ya: 'Aktifkan' }))) { sel.value = M.ujian ? M.ujian.ID_Ujian : ''; return; }
      await sibuk(null, async () => { await apiPatch('ujian.aktifkan', { id: sel.value }); toast('sukses', 'Periode ujian diaktifkan'); Admin.tampil(); });
    });
  },
  meter(nama, a, b, catatan, ikon, nada) {
    const p = persen(a, b);
    const n = nada || (b && a >= b ? 'ok' : (b ? 'warning' : 'info'));
    return html`<li class="meter meter--${n}"><span class="meter__name">${nama}</span><span class="meter__fig">${angka(a)} / ${angka(b)} <small>(${p}%)</small></span>
      <span class="meter__track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}" aria-label="${nama}"><span class="meter__fill" style="width:${p}%"></span></span>
      <span class="meter__note">${ic(n === 'ok' ? 'check_circle' : ikon)}${catatan}</span></li>`;
  },
  langkah(st) {
    const kop = st.kop;
    const l = [];
    const status = (done, mulai, perhatian) => (done ? 'done' : perhatian ? 'attention' : mulai ? 'current' : 'todo');
    l.push({ judul: 'Profil kop & pengaturan', ke: '#/desain', status: status(M.p.NAMA_SEKOLAH && kop && kop.Logo_Kiri_ID, true, !M.p.NAMA_SEKOLAH), meta: !M.p.NAMA_SEKOLAH ? 'Identitas sekolah kosong' : (kop && kop.Logo_Kiri_ID ? 'Selesai' : 'Logo belum ada') });
    l.push({ judul: 'Data siswa & foto', ke: '#/siswa', status: status(st.peserta && st.fotoAda === st.peserta, st.peserta, st.peserta && st.fotoAda < st.peserta), meta: !st.peserta ? 'Belum ada peserta' : (st.fotoAda < st.peserta ? (st.peserta - st.fotoAda) + ' tanpa foto' : angka(st.peserta) + ' peserta') });
    l.push({ judul: 'Data guru & ketidaksediaan', ke: '#/guru', status: status(st.guruPengawas > 0, false, false), meta: st.guruPengawas ? st.guruPengawas + ' guru pengawas' : 'Belum ada guru' });
    l.push({ judul: 'Sesi & jadwal mapel', ke: '#/sesi', status: status(M.sesi.length && !st.sesiTanpaMapel, M.sesi.length, M.sesi.length && st.sesiTanpaMapel), meta: !M.sesi.length ? 'Belum ada sesi' : (st.sesiTanpaMapel ? st.sesiTanpaMapel + ' sesi tanpa mapel' : M.sesi.length + ' sesi') });
    l.push({ judul: 'Penempatan peserta', ke: '#/penempatan', status: status(st.final && !st.belumTempat, st.pnp, st.pnp && st.belumTempat), meta: st.final ? 'Final · terkunci' : (st.pnp ? (st.belumTempat ? st.belumTempat + ' belum dapat ruang' : 'Belum final') : 'Belum disusun') });
    l.push({ judul: 'Jadwal pengawas', ke: '#/jadwal', status: status(st.slot && !st.kurang && !st.bentrok, st.terisi, st.bentrok || (st.terisi && st.kurang)), meta: !st.slot ? 'Belum ada kebutuhan' : (st.bentrok ? st.bentrok + ' bentrok' : (st.kurang ? persen(st.terisi, st.slot) + '% terisi' : 'Lengkap')) });
    l.push({ judul: 'Cetak dokumen', ke: '#/cetak', status: status(st.pnp && st.kartu >= st.pnp, st.kartu, false), meta: st.pnp ? st.kartu + '/' + st.pnp + ' kartu dicetak' : 'Belum dimulai' });
    const cur = l.findIndex((x) => x.status !== 'done');
    if (cur > -1 && l[cur].status === 'todo') l[cur].status = 'current';
    return l;
  },
  // Grafik batang beban tugas per guru (satu seri, garis rata-rata, tooltip, tabel)
  grafik(el, semua, modeTabel) {
    const beban = hitungBeban();
    const data = Object.keys(beban).map((id) => ({ id: id, nama: M.namaGuru(id) || id, n: beban[id] })).sort((a, b) => b.n - a.n || bandingAlami(a.nama, b.nama));
    const total = data.reduce((a, b) => a + b.n, 0);
    const rata = data.length ? total / data.length : 0;
    const maks = Math.max(1, ...data.map((d) => d.n));
    const tampil = semua ? data : data.slice(0, 8);
    const min = data.length ? data[data.length - 1].n : 0, mx = data.length ? data[0].n : 0;
    const skala = (v) => (v / (Math.ceil(maks / 2) * 2 || 1)) * 100;
    const ticks = []; const top = Math.ceil(maks / 2) * 2 || 2;
    for (let i = 0; i <= top; i += Math.max(1, Math.round(top / 4))) ticks.push(i);
    setHtml(el, html`<div class="card__head"><span class="card__icon tone--blue">${ic('bar_chart')}</span><div><h2 class="card__title">Beban tugas guru</h2><p class="card__sub">Jumlah sesi mengawas per guru</p></div>
      <button class="link card__aside" data-tabel>${modeTabel ? 'Lihat grafik' : 'Lihat tabel'}</button></div>
      ${!data.length || !total ? kosong({ ikon: 'bar_chart', judul: 'Belum ada tugas', teks: 'Susun jadwal pengawas untuk melihat sebaran beban.', aksi: html`<a class="btn btn--soft btn--sm" href="#/jadwal">Buka jadwal pengawas</a>` })
        : modeTabel ? html`<div class="table-wrap table-wrap--scroll"><table class="table table--compact"><thead><tr><th>Guru</th><th class="num">Tugas</th><th>Terhadap rata-rata</th></tr></thead>
            <tbody>${data.map((d) => html`<tr><td>${d.nama}</td><td class="num">${d.n}</td><td>${d.n > rata + 1 ? 'Di atas' : d.n < rata - 1 ? 'Di bawah' : 'Sekitar rata-rata'}</td></tr>`)}</tbody></table></div>`
        : html`<figure class="chart" style="--label-w:112px">
          <div class="chart__legend">Rata-rata <b>${rata.toLocaleString('id-ID', { maximumFractionDigits: 1 })}</b> sesi · rentang ${min}–${mx}</div>
          <div class="chart__plot">
            ${ticks.map((t) => html`<span class="chart__grid" style="left:calc(var(--label-w) + 12px + (100% - var(--label-w) - 12px) * ${skala(t) / 100})"></span>`)}
            <span class="chart__ref" style="left:calc(var(--label-w) + 12px + (100% - var(--label-w) - 12px) * ${skala(rata) / 100})"><span class="chart__ref-label">rata-rata</span></span>
            ${tampil.map((d) => html`<div class="hbar" tabindex="0" data-tip="${d.nama}|${d.n}|${d.n > rata + 1 ? 'Di atas rata-rata' : d.n < rata - 1 ? 'Di bawah rata-rata' : 'Sekitar rata-rata'}">
              <span class="hbar__name" title="${d.nama}">${namaSingkat(d.nama)}</span>
              <span class="hbar__track"><span class="hbar__bar" style="width:${skala(d.n)}%"></span><span class="hbar__val" style="left:${skala(d.n)}%">${d.n}${d.n > rata + 1 ? html` ${ic('arrow_upward', 'ms--xs')}` : d.n < rata - 1 ? html` ${ic('arrow_downward', 'ms--xs')}` : ''}</span></span></div>`)}
          </div>
          <div class="chart__axis"><span></span><span class="chart__ticks">${ticks.map((t) => html`<span style="left:${skala(t)}%">${t}</span>`)}</span></div>
          <div class="tooltip" hidden></div>
          ${data.length > 8 ? html`<button class="link chart__more" data-semua>${semua ? 'Tampilkan 8 teratas' : 'Tampilkan semua (' + data.length + ' guru)'}</button>` : ''}
        </figure>`}
      <div class="card__foot">Keadilan beban: <b>${mx - min <= 2 ? 'Proporsional' : 'Perlu diratakan'}</b> (rentang ±${mx - min})</div>`);
    el.onclick = (e) => {
      if (e.target.closest('[data-tabel]')) this.grafik(el, semua, !modeTabel);
      if (e.target.closest('[data-semua]')) this.grafik(el, !semua, modeTabel);
    };
    const tip = $('.tooltip', el);
    const tunjuk = (bar) => {
      if (!tip || !bar) return;
      const [n, v, k] = bar.dataset.tip.split('|');
      setHtml(tip, html`<strong>${n}</strong><span>${v} sesi · ${k}</span>`);
      tip.hidden = false;
      const fb = el.querySelector('.chart').getBoundingClientRect(), bb = bar.getBoundingClientRect();
      tip.style.left = Math.min(fb.width - 180, Math.max(0, bb.left - fb.left + 100)) + 'px';
      tip.style.top = (bb.top - fb.top - 44) + 'px';
    };
    el.onmouseover = (e) => tunjuk(e.target.closest('.hbar'));
    el.onfocusin = (e) => tunjuk(e.target.closest('.hbar'));
    el.onmouseleave = () => { if (tip) tip.hidden = true; };
    el.onfocusout = () => { if (tip) tip.hidden = true; };
  },
  tabelHari(tgl) {
    const sesi = M.sesi.filter((s) => s.Tanggal === tgl);
    const needs = M.kebutuhan().filter((n) => n.sesi.Tanggal === tgl);
    if (!needs.length) return html`<div class="pad">${kosong({ ikon: 'event_note', judul: 'Belum ada ruang terjadwal', teks: 'Pastikan jadwal mata ujian dan penempatan peserta sudah disusun.' })}</div>`;
    const cek = periksaTugas(M.tugas);
    const bentrok = {};
    cek.bentrok.forEach((b) => b.ruang.forEach((r) => { bentrok[b.ID_Sesi + '|' + r] = true; }));
    return html`<div class="table-wrap table-wrap--flat"><table class="table"><thead><tr><th>Sesi</th><th>Jam</th><th>Mata ujian</th><th>Ruang</th><th>Pengawas</th><th>Status</th><th class="act"><span class="sr">Aksi</span></th></tr></thead><tbody>
      ${needs.map((n) => {
        const t = M.tugasByKey[n.sesi.ID_Sesi + '|' + n.ruang.ID_Ruang] || {};
        const isi = (t.ID_Pengawas_1 ? 1 : 0) + (M.N === 2 && t.ID_Pengawas_2 ? 1 : 0);
        const b = bentrok[n.sesi.ID_Sesi + '|' + n.ruang.ID_Ruang];
        return html`<tr><td><b class="link-like">Sesi ${n.sesi.Sesi_Ke}</b></td><td class="num-l">${jamTitik(n.sesi.Jam_Mulai)}–${jamTitik(n.sesi.Jam_Selesai)} ${M.p.ZONA_WAKTU || 'WIB'}</td>
          <td><span class="chips">${n.mapel.map((k) => M.chipMapel(k, n.tingkat.filter((tk) => (M.mapelSesi[n.sesi.ID_Sesi] || {})[tk] === k).join('&'), true))}</span></td>
          <td><b>${n.ruang.Nama_Ruang}</b></td>
          <td class="cell-sub-list">${[1, 2].slice(0, M.N).map((i) => html`<div>${i}. ${t['ID_Pengawas_' + i] ? M.namaGuru(t['ID_Pengawas_' + i]) : html`<span class="muted">belum ditetapkan</span>`}</div>`)}</td>
          <td>${b ? badge('danger', 'Bentrok', 'error') : isi >= M.N ? badge('success', 'Lengkap', 'check_circle') : badge('warning', 'Kurang ' + (M.N - isi), 'warning')}</td>
          <td class="act"><a class="btn btn--ghost btn--icon btn--sm" href="#/jadwal?tanggal=${tgl}" aria-label="Buka di jadwal pengawas">${ic('chevron_right')}</a></td></tr>`;
      })}</tbody></table></div>
      <div class="card__foot pad-x">Menampilkan ${needs.length} jadwal ruang pada ${sesi.length} sesi.</div>`;
  }
};

// ============================================================
// PERIODE UJIAN (F-02)
// ============================================================
function contohNomor(format) {
  return String(format || '').replace(/\{(KODE_SEKOLAH|TINGKAT|RUANG|TAHUN|URUT)(?::(\d+))?\}/g, (_, k, n) => {
    if (k === 'URUT') return '1'.padStart(Number(n) || 3, '0');
    if (k === 'KODE_SEKOLAH') return M.p.KODE_SEKOLAH || '0396';
    if (k === 'TINGKAT') return M.tingkat[0] || '9';
    if (k === 'RUANG') return '01';
    return String(new Date().getFullYear());
  });
}
Hal.periode = {
  render(root) {
    const list = (S.data.ujianList || []).slice().sort((a, b) => String(b.Tanggal_Mulai).localeCompare(String(a.Tanggal_Mulai)));
    const nada = { AKTIF: 'success', DRAF: 'info', ARSIP: 'neutral' };
    setHtml(root, html`${pageHead({ judul: 'Periode Ujian', sub: 'Hanya satu ujian yang aktif', alat: html`<button class="btn btn--primary" data-baru>${ic('add')}Periode Baru</button>` })}
      ${list.length ? html`<div class="table-wrap"><table class="table"><thead><tr><th>Nama ujian</th><th>Tahun pelajaran</th><th>Tingkat</th><th>Tanggal</th><th>Format nomor</th><th>Penempatan</th><th>Status</th><th class="act">Aksi</th></tr></thead><tbody>
        ${list.map((u) => html`<tr class="${u.Status === 'AKTIF' ? 'is-selected' : ''}"><td><span class="cell-name">${u.Nama_Ujian}</span><span class="cell-sub">${u.Singkatan}</span></td>
          <td>${u.Tahun_Pelajaran}<span class="cell-sub">${u.Semester}</span></td><td>${u.Tingkat_Peserta}</td><td>${rentangTgl(u.Tanggal_Mulai, u.Tanggal_Selesai) || '—'}</td>
          <td><code>${u.Format_Nomor_Peserta}</code><span class="cell-sub">contoh ${contohNomor(u.Format_Nomor_Peserta)}</span></td>
          <td>${u.Penempatan_Final === 'YA' ? badge('success', 'Final', 'lock') : badge('neutral', 'Belum final')}</td>
          <td>${badge(nada[u.Status] || 'neutral', u.Status === 'AKTIF' ? 'Aktif' : u.Status === 'ARSIP' ? 'Arsip' : 'Draf')}</td>
          <td class="act"><div class="row row--end">
            <button class="btn btn--ghost btn--sm" data-ubah="${u.ID_Ujian}">${ic('edit')}Ubah</button>
            ${u.Status !== 'AKTIF' ? html`<button class="btn btn--soft btn--sm" data-aktif="${u.ID_Ujian}">${ic('play_circle')}Aktifkan</button>` : ''}
            ${u.Status !== 'ARSIP' ? html`<button class="btn btn--ghost btn--sm" data-arsip="${u.ID_Ujian}">${ic('archive')}Arsipkan</button>` : ''}
          </div></td></tr>`)}</tbody></table></div>`
        : html`<div class="card">${kosong({ ikon: 'event_available', judul: 'Belum ada periode ujian', teks: 'Buat periode ujian pertama. Periode pertama otomatis menjadi ujian aktif.', aksi: html`<button class="btn btn--primary" data-baru>${ic('add')}Buat Periode Ujian</button>` })}</div>`}`);
    on(root, 'click', '[data-baru]', () => this.form());
    on(root, 'click', '[data-ubah]', (e, b) => this.form(list.find((u) => u.ID_Ujian === b.dataset.ubah)));
    on(root, 'click', '[data-aktif]', async (e, b) => {
      if (!(await konfirmasi({ judul: 'Aktifkan periode ini?', teks: 'Ujian aktif sebelumnya berubah menjadi draf. Semua menu akan bekerja pada periode ini.', ya: 'Aktifkan' }))) return;
      await sibuk(b, async () => { await apiPatch('ujian.aktifkan', { id: b.dataset.aktif }); toast('sukses', 'Periode diaktifkan'); Admin.tampil(); });
    });
    on(root, 'click', '[data-arsip]', async (e, b) => {
      if (!(await konfirmasi({ judul: 'Arsipkan periode ini?', teks: 'Periode arsip tidak tampil di pilihan periode. Data tetap tersimpan.', ya: 'Arsipkan', bahaya: true }))) return;
      await sibuk(b, async () => { await apiPatch('ujian.arsipkan', { id: b.dataset.arsip }); toast('sukses', 'Periode diarsipkan'); Admin.tampil(); });
    });
  },
  form(u) {
    const baru = !u;
    u = u || { Format_Nomor_Peserta: '{KODE_SEKOLAH}-{TINGKAT}-{URUT:3}', Semester: 'Ganjil', Tingkat_Peserta: '7,8,9', Tempat_Terbit: M.p.KABUPATEN_KOTA || '' };
    const sumber = (S.data.ujianList || []);
    const tk = String(u.Tingkat_Peserta || '').split(',');
    const m = modal({
      judul: baru ? 'Periode ujian baru' : 'Ubah periode ujian', lebar: 'lg',
      isi: html`<form class="form-grid" id="fUjian">
        ${baru && sumber.length ? field('Salin pengaturan dari', html`<select class="select" data-salin>${selectOpsi(sumber.map((x) => ({ v: x.ID_Ujian, l: x.Nama_Ujian + ' ' + x.Tahun_Pelajaran })), '', '— Tidak menyalin —')}</select>`, { kelas: 'span-2', hint: 'Tingkat, format nomor, dan tempat terbit ikut tersalin. Ruang dan template dipakai bersama; penempatan tidak ikut.' }) : ''}
        ${field('Nama ujian', html`<input class="input" name="Nama_Ujian" required maxlength="120" value="${u.Nama_Ujian || ''}" placeholder="Penilaian Akhir Semester">`, { wajib: true, kelas: 'span-2' })}
        ${field('Singkatan', html`<input class="input" name="Singkatan" maxlength="20" value="${u.Singkatan || ''}" placeholder="PAS">`)}
        ${field('Tahun pelajaran', html`<input class="input" name="Tahun_Pelajaran" maxlength="20" value="${u.Tahun_Pelajaran || ''}" placeholder="2026/2027">`)}
        ${field('Semester', html`<select class="select" name="Semester">${selectOpsi(['Ganjil', 'Genap'], u.Semester)}</select>`)}
        <fieldset class="field"><legend class="field__label">Tingkat peserta<span class="req">*</span></legend><div class="row">${['7', '8', '9', '10', '11', '12'].map((t) => html`<label class="check check--box"><input type="checkbox" name="tk_${t}" ${tk.indexOf(t) > -1 ? raw('checked') : ''}>Kelas ${t}</label>`)}</div></fieldset>
        ${field('Tanggal mulai', html`<input class="input" type="date" name="Tanggal_Mulai" value="${u.Tanggal_Mulai || ''}">`)}
        ${field('Tanggal selesai', html`<input class="input" type="date" name="Tanggal_Selesai" value="${u.Tanggal_Selesai || ''}">`)}
        <div class="field span-2"><span class="field__label">Format nomor peserta<span class="req">*</span></span>
          <input class="input mono" name="Format_Nomor_Peserta" value="${u.Format_Nomor_Peserta}" maxlength="80">
          <div class="row token-row">${['{KODE_SEKOLAH}', '{TINGKAT}', '{RUANG}', '{URUT:3}', '{TAHUN}', '-'].map((t) => html`<button type="button" class="btn btn--secondary btn--sm" data-token="${t}">${t}</button>`)}</div>
          <span class="hint">Contoh hasil: <b data-contoh>${contohNomor(u.Format_Nomor_Peserta)}</b></span></div>
        ${field('Tempat terbit kartu', html`<input class="input" name="Tempat_Terbit" maxlength="80" value="${u.Tempat_Terbit || ''}" placeholder="Kab. Contoh">`)}
        ${field('Tanggal terbit kartu', html`<input class="input" type="date" name="Tanggal_Terbit" value="${u.Tanggal_Terbit || ''}">`)}
      </form>`,
      aksi: html`<button class="btn btn--secondary" data-tutup>Batal</button><button class="btn btn--primary" data-simpan>${ic('save')}Simpan</button>`
    });
    const f = $('#fUjian', m.el);
    const fmt = f.elements.Format_Nomor_Peserta;
    const segar = () => { $('[data-contoh]', f).textContent = contohNomor(fmt.value); };
    fmt.addEventListener('input', segar);
    on(f, 'click', '[data-token]', (e, b) => {
      const s = fmt.selectionStart || fmt.value.length;
      fmt.value = fmt.value.slice(0, s) + b.dataset.token + fmt.value.slice(fmt.selectionEnd || s);
      fmt.focus(); segar();
    });
    const salin = $('[data-salin]', f);
    if (salin) salin.onchange = () => {
      const x = sumber.find((y) => y.ID_Ujian === salin.value);
      if (!x) return;
      fmt.value = x.Format_Nomor_Peserta; f.elements.Tempat_Terbit.value = x.Tempat_Terbit || ''; f.elements.Semester.value = x.Semester || 'Ganjil';
      const t = String(x.Tingkat_Peserta).split(',');
      ['7', '8', '9', '10', '11', '12'].forEach((k) => { f.elements['tk_' + k].checked = t.indexOf(k) > -1; });
      segar();
    };
    $('[data-simpan]', m.el).onclick = (e) => sibuk(e.currentTarget, async () => {
      const v = nilaiForm(f);
      const ting = ['7', '8', '9', '10', '11', '12'].filter((k) => v['tk_' + k]);
      if (!v.Nama_Ujian.trim()) throw new Error('Nama ujian wajib diisi.');
      if (!ting.length) throw new Error('Pilih minimal satu tingkat peserta.');
      const data = { ID_Ujian: baru ? '' : u.ID_Ujian, Nama_Ujian: v.Nama_Ujian, Singkatan: v.Singkatan, Tahun_Pelajaran: v.Tahun_Pelajaran, Semester: v.Semester,
        Tingkat_Peserta: ting.join(','), Tanggal_Mulai: v.Tanggal_Mulai, Tanggal_Selesai: v.Tanggal_Selesai, Format_Nomor_Peserta: v.Format_Nomor_Peserta,
        Tempat_Terbit: v.Tempat_Terbit, Tanggal_Terbit: v.Tanggal_Terbit };
      await apiPatch('ujian.simpan', { ujian: data });
      m.tutup();
      toast('sukses', baru ? 'Periode ujian dibuat' : 'Periode ujian disimpan');
      Admin.tampil();
    });
  }
};

// ============================================================
// PENGATURAN SEKOLAH (F-01)
// ============================================================
Hal.pengaturan = {
  render(root) {
    const p = M.p;
    const inp = (k, label, o) => field(label, html`<input class="input" name="${k}" value="${p[k] || ''}" maxlength="${(o && o.maks) || 120}" ${o && o.ph ? raw('placeholder="' + esc(o.ph) + '"') : ''}>`, o);
    setHtml(root, html`${pageHead({ judul: 'Pengaturan', sub: 'Identitas sekolah & aturan penjadwalan', alat: html`<button class="btn btn--primary" data-simpan>${ic('save')}Simpan Pengaturan</button>` })}
      <form id="fSet" class="stack-lg">
        <section class="card"><div class="card__head"><span class="card__icon">${ic('domain')}</span><div><h2 class="card__title">Identitas sekolah</h2><p class="card__sub">Tampil otomatis di kop, kartu, dan semua dokumen</p></div></div>
          <div class="form-grid form-grid--3">
            ${inp('NAMA_SEKOLAH', 'Nama sekolah', { wajib: true, ph: 'SMP Negeri 1 Contoh', kelas: 'span-2' })}${inp('NAMA_APLIKASI', 'Nama aplikasi', { ph: 'SIMUS', maks: 40 })}
            ${inp('NPSN', 'NPSN', { maks: 20 })}${inp('KODE_SEKOLAH', 'Kode sekolah', { maks: 20, hint: 'Dipakai di nomor peserta {KODE_SEKOLAH}' })}${inp('KODE_KABKOTA', 'Kode kab./kota', { maks: 20 })}
            ${inp('ALAMAT_SEKOLAH', 'Alamat', { kelas: 'span-3', maks: 200 })}
            ${inp('KECAMATAN', 'Kecamatan')}${inp('KABUPATEN_KOTA', 'Kabupaten/Kota', { ph: 'Kabupaten Contoh' })}${inp('PROVINSI', 'Provinsi')}
          </div></section>
        <section class="grid grid--2">
          <div class="card"><div class="card__head"><span class="card__icon tone--violet">${ic('person')}</span><div><h2 class="card__title">Kepala sekolah</h2><p class="card__sub">Penanda tangan bawaan kartu peserta</p></div></div>
            <div class="form-grid">${inp('KEPALA_SEKOLAH', 'Nama & gelar', { kelas: 'span-2' })}${inp('NIP_KEPALA_SEKOLAH', 'NIP', { maks: 30 })}
              ${field('Zona waktu', html`<select class="select" name="ZONA_WAKTU">${selectOpsi(['WIB', 'WITA', 'WIT'], p.ZONA_WAKTU || 'WIB')}</select>`)}</div></div>
          <div class="card"><div class="card__head"><span class="card__icon tone--emerald">${ic('rule')}</span><div><h2 class="card__title">Aturan penjadwalan</h2><p class="card__sub">Dipakai saat menyusun jadwal pengawas</p></div></div>
            <div class="form-grid">
              ${field('Pengawas per ruang', html`<select class="select" name="JUMLAH_PENGAWAS_PER_RUANG">${selectOpsi([{ v: '2', l: '2 pengawas' }, { v: '1', l: '1 pengawas' }], p.JUMLAH_PENGAWAS_PER_RUANG || '2')}</select>`)}
              ${field('Maks. tugas per hari', html`<input class="input" type="number" min="1" max="6" name="MAKS_TUGAS_PER_HARI" value="${p.MAKS_TUGAS_PER_HARI || 2}">`)}
              <label class="check span-2"><input type="checkbox" name="LARANG_MAPEL_SENDIRI" ${p.LARANG_MAPEL_SENDIRI !== 'TIDAK' ? raw('checked') : ''}>Guru tidak mengawasi mata ujian yang ia ampu</label>
            </div></div>
        </section>
        <section class="card"><div class="card__head"><span class="card__icon tone--neutral">${ic('info')}</span><div><h2 class="card__title">Sistem</h2><p class="card__sub">Koneksi ke server Apps Script</p></div></div>
          <div class="row"><button type="button" class="btn btn--secondary" data-ping>${ic('network_check')}Uji koneksi</button><span class="muted" id="hasilPing"></span><span class="muted">Versi aplikasi ${APP_VERSI}</span></div></section>
      </form>`);
    on(root, 'click', '[data-simpan]', (e, b) => sibuk(b, async () => {
      const v = nilaiForm($('#fSet', root));
      v.LARANG_MAPEL_SENDIRI = v.LARANG_MAPEL_SENDIRI ? 'YA' : 'TIDAK';
      if (!String(v.NAMA_SEKOLAH).trim()) throw new Error('Nama sekolah wajib diisi.');
      await apiPatch('pengaturan.simpan', { data: v });
      toast('sukses', 'Pengaturan disimpan', 'Perubahan langsung dipakai di semua pratinjau dokumen.');
      Admin.perbaruiShell();
    }));
    on(root, 'click', '[data-ping]', (e, b) => sibuk(b, async () => {
      const t0 = performance.now();
      const r = await api('ping', {}, { tanpaToken: true });
      $('#hasilPing').textContent = 'Terhubung · ' + Math.round(performance.now() - t0) + ' ms (server ' + r.ms + ' ms, v' + r.v + ')';
    }));
  }
};

// ============================================================
// DATA SISWA & FOTO (F-03)
// ============================================================
const KAMUS_SISWA = {
  NIS: ['nis', 'no induk', 'nomor induk', 'nipd'], NISN: ['nisn'], Nama: ['nama', 'nama lengkap', 'nama siswa', 'nama peserta', 'nama peserta didik'],
  Jenis_Kelamin: ['jk', 'l/p', 'lp', 'jenis kelamin', 'gender', 'kelamin'], Tempat_Lahir: ['tempat lahir', 'tmp lahir', 'tempat'],
  Tanggal_Lahir: ['tanggal lahir', 'tgl lahir', 'tgl. lahir', 'tanggal'], Kelas: ['kelas', 'rombel', 'rombongan belajar'], Sekolah_Asal: ['sekolah asal', 'asal sekolah'],
  TTL: ['ttl', 'tempat tanggal lahir', 'tempat/tanggal lahir', 'tempat tgl lahir']
};
Hal.siswa = {
  st: null,
  render(root, q) {
    this.st = Object.assign({ q: '', kelas: '', foto: '', status: 'aktif', hal: 1 }, this.st || {}, q && q.q ? { q: q.q, hal: 1 } : {}, q && q.foto ? { foto: q.foto, hal: 1 } : {});
    this.root = root;
    this.gambar();
    on(root, 'input', '[data-f=q]', debounce((e, el) => { this.st.q = e.target.value; this.st.hal = 1; this.isiTabel(); }, 200));
    on(root, 'change', '[data-f]', (e, el) => { if (el.dataset.f === 'q') return; this.st[el.dataset.f] = el.value; this.st.hal = 1; this.isiTabel(); });
    on(root, 'click', '[data-hal]', (e, b) => { this.st.hal = Number(b.dataset.hal); this.isiTabel(); });
    on(root, 'click', '[data-tambah]', () => this.form());
    on(root, 'click', '[data-ubah]', (e, b) => this.form(M.siswaByNis[b.dataset.ubah]));
    on(root, 'click', '[data-foto]', (e, b) => this.fotoSatu(M.siswaByNis[b.dataset.foto]));
    on(root, 'click', '[data-aktif]', (e, b) => sibuk(b, async () => {
      const s = M.siswaByNis[b.dataset.aktif];
      const jadi = s.Aktif === 'TIDAK' ? 'YA' : 'TIDAK';
      if (jadi === 'TIDAK' && !(await konfirmasi({ judul: 'Nonaktifkan ' + s.Nama + '?', teks: 'Siswa nonaktif tidak ikut penempatan berikutnya. Data tetap tersimpan.', ya: 'Nonaktifkan', bahaya: true }))) return;
      await apiPatch('siswa.aktif', { nis: s.NIS, aktif: jadi });
      toast('sukses', jadi === 'YA' ? 'Siswa diaktifkan' : 'Siswa dinonaktifkan');
      this.isiTabel();
    }));
    on(root, 'click', '[data-tempel]', () => this.tempel());
    on(root, 'click', '[data-unduh]', () => this.unduh());
    this.pasangDrop();
  },
  gambar() {
    const st = this.st;
    const kelas = unik(M.siswa.map((s) => s.Kelas)).sort(bandingAlami);
    const peserta = M.peserta.length, foto = M.peserta.filter((s) => s.ID_Foto).length;
    setHtml(this.root, html`${pageHead({ judul: 'Data Siswa', sub: angka(M.siswa.length) + ' siswa · ' + angka(peserta) + ' peserta ujian aktif',
      alat: html`<button class="btn btn--secondary" data-unduh>${ic('download')}Unduh Excel</button><button class="btn btn--secondary" data-tempel>${ic('content_paste')}Tempel dari Excel</button><button class="btn btn--primary" data-tambah>${ic('person_add')}Tambah Siswa</button>` })}
      <section class="card foto-card">
        <div>
          <div class="card__head"><span class="card__icon tone--emerald">${ic('photo_library')}</span><div><h2 class="card__title">Unggah foto massal</h2><p class="card__sub">${angka(foto)} dari ${angka(peserta)} peserta sudah berfoto</p></div></div>
          <div class="meter meter--${foto >= peserta && peserta ? 'ok' : 'warning'}"><span class="meter__track"><span class="meter__fill" style="width:${persen(foto, peserta)}%"></span></span></div>
          <p class="hint">Data juga bisa diisi langsung di sheet <b>Siswa</b> di Google Sheets. Tingkat terisi otomatis dari kelas (9A → 9). Klik foto di tabel untuk mengganti satu foto (berkas atau kamera, potong 3:4).</p>
        </div>
        <div>
          <label class="drop" id="dropFoto" tabindex="0">
            <input type="file" accept="image/jpeg,image/png" multiple hidden id="inFotoMassal">
            <span class="drop__icon">${ic('cloud_upload')}</span>
            <span><span class="drop__title">Seret banyak foto ke sini, atau klik untuk memilih</span>
            <span class="drop__hint">Nama berkas = NIS, misalnya <b>12345.jpg</b>. Foto dikompres otomatis (3:4, ≤ 50 KB) dan diunggah 5 per panggilan.</span></span>
          </label>
          <div id="hasilCocok"></div>
        </div>
      </section>
      <section class="card card--flush">
        <div class="toolbar pad">
          <div class="search grow">${ic('search')}<input class="input" data-f="q" type="search" placeholder="Cari nama, NIS, atau NISN…" value="${st.q}" aria-label="Cari siswa"></div>
          <label class="filter filter--sm"><span class="filter__label">Kelas</span><select data-f="kelas">${selectOpsi(kelas, st.kelas, 'Semua')}</select>${ic('expand_more')}</label>
          <label class="filter filter--sm"><span class="filter__label">Foto</span><select data-f="foto">${selectOpsi([{ v: 'ada', l: 'Sudah ada' }, { v: 'belum', l: 'Belum ada' }], st.foto, 'Semua')}</select>${ic('expand_more')}</label>
          <label class="filter filter--sm"><span class="filter__label">Status</span><select data-f="status">${selectOpsi([{ v: 'aktif', l: 'Aktif' }, { v: 'nonaktif', l: 'Nonaktif' }, { v: '', l: 'Semua' }], st.status)}</select>${ic('expand_more')}</label>
        </div>
        <div id="tabelSiswa"></div>
      </section>`);
    this.isiTabel();
  },
  saring() {
    const st = this.st, q = st.q.trim().toLowerCase();
    return M.siswa.filter((s) => {
      if (st.kelas && s.Kelas !== st.kelas) return false;
      if (st.foto === 'ada' && !s.ID_Foto) return false;
      if (st.foto === 'belum' && s.ID_Foto) return false;
      if (st.status === 'aktif' && s.Aktif === 'TIDAK') return false;
      if (st.status === 'nonaktif' && s.Aktif !== 'TIDAK') return false;
      if (q && String(s.Nama).toLowerCase().indexOf(q) === -1 && String(s.NIS).indexOf(q) === -1 && String(s.NISN).indexOf(q) === -1) return false;
      return true;
    }).sort((a, b) => bandingAlami(a.Kelas, b.Kelas) || bandingAlami(a.Nama, b.Nama));
  },
  isiTabel() {
    const el = $('#tabelSiswa', this.root);
    if (!el) return;
    const data = this.saring();
    const per = 50, hal = Math.min(this.st.hal, Math.max(1, Math.ceil(data.length / per)));
    const bag = data.slice((hal - 1) * per, hal * per);
    if (!M.siswa.length) {
      setHtml(el, kosong({ ikon: 'school', judul: 'Belum ada data siswa', teks: 'Tambah siswa satu per satu atau tempel tabel dari Excel.', aksi: html`<button class="btn btn--primary" data-tempel>${ic('content_paste')}Tempel dari Excel</button>` }));
      return;
    }
    setHtml(el, html`<div class="table-wrap table-wrap--flat"><table class="table"><thead><tr><th>Foto</th><th>NIS / NISN</th><th>Nama</th><th>L/P</th><th>Tempat, tgl lahir</th><th>Kelas</th><th>Ruang · meja</th><th>Status</th><th class="act"><span class="sr">Aksi</span></th></tr></thead>
      <tbody>${bag.length ? bag.map((s) => {
        const x = M.pnpByNis[s.NIS];
        return html`<tr><td><button class="thumb" data-foto="${s.NIS}" aria-label="Foto ${s.Nama}">${s.ID_Foto ? (S.foto[s.NIS] ? html`<img src="${S.foto[s.NIS]}" alt="">` : html`<span class="thumb__load" data-lazy="${s.NIS}">${inisial(s.Nama)}</span>`) : html`<span class="thumb__none" title="Belum ada foto">${ic('no_photography')}</span>`}</button></td>
          <td class="num-l">${s.NIS}<span class="cell-sub">${s.NISN || '—'}</span></td>
          <td><span class="cell-name">${s.Nama}</span>${!s.ID_Foto ? html`<span class="cell-sub cell-sub--warn">${ic('warning', 'ms--xs')}Belum berfoto</span>` : ''}</td>
          <td>${s.Jenis_Kelamin}</td><td>${[s.Tempat_Lahir, s.Tanggal_Lahir ? tglPendek(s.Tanggal_Lahir) : ''].filter(Boolean).join(', ')}</td>
          <td><b>${s.Kelas}</b></td><td>${x ? html`${(M.ruangById[x.ID_Ruang] || {}).Nama_Ruang || '-'} · ${x.Nomor_Meja}<span class="cell-sub">${x.Nomor_Peserta}</span>` : html`<span class="muted">—</span>`}</td>
          <td>${s.Aktif === 'TIDAK' ? badge('neutral', 'Nonaktif') : badge('success', 'Aktif')}</td>
          <td class="act"><div class="row row--end"><button class="btn btn--ghost btn--icon btn--sm" data-ubah="${s.NIS}" aria-label="Ubah ${s.Nama}">${ic('edit')}</button>
            <button class="btn btn--ghost btn--icon btn--sm" data-aktif="${s.NIS}" aria-label="${s.Aktif === 'TIDAK' ? 'Aktifkan' : 'Nonaktifkan'} ${s.Nama}">${ic(s.Aktif === 'TIDAK' ? 'toggle_off' : 'toggle_on')}</button></div></td></tr>`;
      }) : html`<tr><td colspan="9">${kosong({ ikon: 'search_off', judul: 'Tidak ada siswa yang cocok', teks: 'Ubah kata kunci atau filter.' })}</td></tr>`}</tbody></table></div>
      <div class="pad-x pad-b">${pager(hal, data.length, per)}</div>`);
    this.muatThumb(bag);
  },
  async muatThumb(bag) {
    const perlu = bag.filter((s) => s.ID_Foto && S.foto[s.NIS] === undefined).map((s) => s.NIS);
    if (!perlu.length) return;
    try {
      await Dok.muatFoto(perlu);
      perlu.forEach((n) => {
        const sp = $('[data-lazy="' + CSS.escape(n) + '"]', this.root);
        if (sp && S.foto[n]) { const img = document.createElement('img'); img.src = S.foto[n]; img.alt = ''; sp.replaceWith(img); }
      });
    } catch (e) { /* thumbnail opsional */ }
  },
  form(s) {
    const baru = !s;
    s = s || { Aktif: 'YA', Sekolah_Asal: M.p.NAMA_SEKOLAH || '' };
    const m = modal({
      judul: baru ? 'Tambah siswa' : 'Ubah data siswa', sub: baru ? '' : s.Nama, lebar: 'lg',
      isi: html`<form class="form-grid" id="fSiswa">
        ${field('NIS', html`<input class="input" name="NIS" required maxlength="30" value="${s.NIS || ''}" ${baru ? '' : raw('readonly')}>`, { wajib: true, hint: baru ? 'Harus unik' : 'NIS tidak bisa diubah' })}
        ${field('NISN', html`<input class="input" name="NISN" maxlength="20" inputmode="numeric" value="${s.NISN || ''}">`)}
        ${field('Nama lengkap', html`<input class="input" name="Nama" required maxlength="120" value="${s.Nama || ''}">`, { wajib: true, kelas: 'span-2' })}
        ${field('Jenis kelamin', html`<select class="select" name="Jenis_Kelamin">${selectOpsi([{ v: 'L', l: 'Laki-laki' }, { v: 'P', l: 'Perempuan' }], s.Jenis_Kelamin, '—')}</select>`)}
        ${field('Kelas', html`<input class="input" name="Kelas" required maxlength="20" value="${s.Kelas || ''}" placeholder="9A">`, { wajib: true, hint: 'Tingkat dibaca otomatis' })}
        ${field('Tempat lahir', html`<input class="input" name="Tempat_Lahir" maxlength="60" value="${s.Tempat_Lahir || ''}">`)}
        ${field('Tanggal lahir', html`<input class="input" type="date" name="Tanggal_Lahir" value="${s.Tanggal_Lahir || ''}">`)}
        ${field('Sekolah asal', html`<input class="input" name="Sekolah_Asal" maxlength="120" value="${s.Sekolah_Asal || ''}">`, { kelas: 'span-2' })}
      </form>`,
      aksi: html`<button class="btn btn--secondary" data-tutup>Batal</button><button class="btn btn--primary" data-simpan>${ic('save')}Simpan</button>`
    });
    $('[data-simpan]', m.el).onclick = (e) => sibuk(e.currentTarget, async () => {
      const v = nilaiForm($('#fSiswa', m.el));
      if (!v.NIS.trim() || !v.Nama.trim() || !v.Kelas.trim()) throw new Error('NIS, nama, dan kelas wajib diisi.');
      v.Aktif = s.Aktif || 'YA';
      v.baru = baru;
      await apiPatch('siswa.simpan', { siswa: v });
      m.tutup();
      toast('sukses', baru ? 'Siswa ditambahkan' : 'Data siswa disimpan');
      this.isiTabel();
    });
  },
  tempel() {
    let hasil = null, rows = [];
    const m = modal({
      judul: 'Tempel data siswa dari Excel', lebar: 'xl',
      sub: 'Salin tabel dari Excel/Google Sheets (termasuk baris judul kolom), lalu tempel di bawah.',
      isi: html`<div class="stack">
        <div class="note">${ic('info')}<span>Kolom yang dikenali: <b>NIS, NISN, Nama, L/P, Tempat Lahir, Tanggal Lahir, Kelas, Sekolah Asal</b> (atau TTL gabungan). Tanpa baris judul, urutan dianggap NIS · NISN · Nama · L/P · Tempat Lahir · Tanggal Lahir · Kelas. NIS yang sudah ada akan diperbarui.</span></div>
        <textarea class="textarea mono" rows="8" id="taTempel" placeholder="NIS&#9;NISN&#9;Nama&#9;L/P&#9;Tempat Lahir&#9;Tanggal Lahir&#9;Kelas"></textarea>
        <div id="hasilTempel"></div></div>`,
      aksi: html`<button class="btn btn--secondary" data-tutup>Batal</button><button class="btn btn--secondary" data-periksa>${ic('fact_check')}Periksa</button><button class="btn btn--primary" data-impor disabled>${ic('upload')}Impor</button>`
    });
    const btnImpor = $('[data-impor]', m.el);
    $('[data-periksa]', m.el).onclick = (e) => sibuk(e.currentTarget, async () => {
      const p = petakanKolom(uraiTempel($('#taTempel', m.el).value), KAMUS_SISWA, ['NIS', 'NISN', 'Nama', 'Jenis_Kelamin', 'Tempat_Lahir', 'Tanggal_Lahir', 'Kelas']);
      rows = p.data.map((r) => {
        if (r.TTL && !r.Tempat_Lahir) { const i = r.TTL.indexOf(','); r.Tempat_Lahir = i > -1 ? r.TTL.slice(0, i).trim() : r.TTL; r.Tanggal_Lahir = i > -1 ? r.TTL.slice(i + 1).trim() : ''; }
        delete r.TTL;
        r.Tanggal_Lahir = normTanggal(r.Tanggal_Lahir);
        return r;
      });
      if (!rows.length) throw new Error('Tidak ada baris yang bisa dibaca.');
      const r = await api('siswa.impor', { rows: rows, dryRun: true });
      hasil = r.data;
      btnImpor.disabled = hasil.galat.length > 0;
      setHtml($('#hasilTempel', m.el), html`<div class="row">${badge('info', angka(rows.length) + ' baris', 'table_rows')}${badge('success', hasil.baru + ' baru', 'person_add')}${badge('info', hasil.ubah + ' diperbarui', 'sync')}${hasil.galat.length ? badge('danger', hasil.galat.length + ' bermasalah', 'error') : badge('success', 'Siap diimpor', 'check_circle')}
        ${p.adaKepala ? '' : badge('warning', 'Tanpa baris judul: urutan bawaan dipakai', 'warning')}</div>
        ${hasil.galat.length ? html`<div class="table-wrap table-wrap--scroll"><table class="table table--compact"><thead><tr><th>Baris</th><th>NIS</th><th>Masalah</th></tr></thead><tbody>${hasil.galat.slice(0, 100).map((g) => html`<tr><td>${g.baris}</td><td>${g.nis}</td><td class="text-danger">${g.pesan}</td></tr>`)}</tbody></table></div>` : ''}
        <div class="section-label">Pratinjau 6 baris pertama</div>
        <div class="table-wrap"><table class="table table--compact"><thead><tr>${['NIS', 'NISN', 'Nama', 'L/P', 'Tempat lahir', 'Tgl lahir', 'Kelas'].map((h) => html`<th>${h}</th>`)}</tr></thead>
          <tbody>${rows.slice(0, 6).map((x) => html`<tr><td>${x.NIS}</td><td>${x.NISN}</td><td>${x.Nama}</td><td>${x.Jenis_Kelamin}</td><td>${x.Tempat_Lahir}</td><td>${x.Tanggal_Lahir}</td><td>${x.Kelas}</td></tr>`)}</tbody></table></div>`);
    });
    btnImpor.onclick = (e) => sibuk(e.currentTarget, async () => {
      const r = await apiPatch('siswa.impor', { rows: rows, dryRun: false }, { timeout: 180000 });
      m.tutup();
      toast('sukses', 'Impor selesai', r.hasil.baru + ' siswa baru, ' + r.hasil.ubah + ' diperbarui.');
      this.gambar();
    });
  },
  unduh() {
    const data = this.saring();
    unduh(buatXlsx([{ nama: 'Siswa', kolom: ['NIS', 'NISN', 'Nama', 'L/P', 'Tempat Lahir', 'Tanggal Lahir', 'Kelas', 'Tingkat', 'Sekolah Asal', 'Foto', 'Nomor Peserta', 'Ruang', 'Meja', 'Status'],
      baris: data.map((s) => { const x = M.pnpByNis[s.NIS] || {}; return [s.NIS, s.NISN, s.Nama, s.Jenis_Kelamin, s.Tempat_Lahir, s.Tanggal_Lahir, s.Kelas, Number(s.Tingkat) || s.Tingkat, s.Sekolah_Asal, s.ID_Foto ? 'Ada' : 'Belum', x.Nomor_Peserta || '', (M.ruangById[x.ID_Ruang] || {}).Nama_Ruang || '', x.Nomor_Meja ? Number(x.Nomor_Meja) : '', s.Aktif === 'TIDAK' ? 'Nonaktif' : 'Aktif']; }) }]), 'Data Siswa SIMUS.xlsx');
  },
  // ---------- Unggah foto massal: cocokkan nama berkas dengan NIS ----------
  pasangDrop() {
    const drop = $('#dropFoto', this.root), inp = $('#inFotoMassal', this.root);
    if (!drop) return;
    drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('is-over'); }));
    drop.addEventListener('drop', (e) => this.cocokkan(Array.from(e.dataTransfer.files || [])));
    inp.addEventListener('change', () => { this.cocokkan(Array.from(inp.files || [])); inp.value = ''; });
  },
  cocokkan(files) {
    const cocok = [], tidak = [];
    files.forEach((f) => {
      const dasar = f.name.replace(/\.[^.]+$/, '').trim();
      const nis = M.siswaByNis[dasar] ? dasar : (dasar.match(/^[A-Za-z0-9.\-\/]+/) || [''])[0];
      if (!/^image\/(jpeg|png)$/.test(f.type)) tidak.push({ f: f, alasan: 'Bukan JPG/PNG' });
      else if (M.siswaByNis[nis]) cocok.push({ f: f, nis: nis });
      else tidak.push({ f: f, alasan: 'NIS tidak dikenali' });
    });
    const el = $('#hasilCocok', this.root);
    setHtml(el, html`<div class="stack-sm mt">
      <div class="row">${badge('success', cocok.length + ' cocok', 'check_circle')}${tidak.length ? badge('danger', tidak.length + ' tidak cocok', 'error') : ''}</div>
      ${tidak.length ? html`<details class="details"><summary>Lihat berkas yang tidak cocok</summary><ul class="list-plain">${tidak.map((t) => html`<li><b>${t.f.name}</b> — ${t.alasan}</li>`)}</ul></details>` : ''}
      ${cocok.length ? html`<button class="btn btn--primary btn--block" data-mulai>${ic('upload')}Unggah ${cocok.length} foto</button>` : ''}</div>`);
    const b = $('[data-mulai]', el);
    if (b) b.onclick = () => this.unggahMassal(cocok, tidak);
  },
  async unggahMassal(cocok, tidak) {
    const pr = progres('Mengunggah foto', 'Menyiapkan ' + cocok.length + ' foto…');
    const gagal = [];
    let ok = 0;
    try {
      for (let i = 0; i < cocok.length; i += 5) {
        const bag = cocok.slice(i, i + 5);
        const items = [];
        for (const c of bag) {
          try { items.push({ nis: c.nis, data: await kompresFoto(await bacaDataUrl(c.f)) }); }
          catch (e) { gagal.push({ nama: c.f.name, pesan: e.message }); }
        }
        if (items.length) {
          const r = await api('foto.unggah', { items: items }, { timeout: 120000 });
          (r.data.hasil || []).forEach((h) => {
            if (h.ok) { ok++; const it = items.find((x) => x.nis === h.nis); S.foto[h.nis] = it ? it.data : S.foto[h.nis]; }
            else gagal.push({ nama: h.nis, pesan: h.pesan });
          });
          (r.data.ubah || []).forEach((u) => { const s = M.siswaByNis[u.NIS]; if (s) s.ID_Foto = u.ID_Foto; });
        }
        pr.set(((i + bag.length) / cocok.length) * 100, 'Terunggah ' + ok + ' dari ' + cocok.length + ' foto…');
      }
    } catch (e) { galat(e, 'Unggah terhenti'); }
    pr.tutup();
    M.bangun(); Cache.simpan();
    const semua = gagal.concat(tidak.map((t) => ({ nama: t.f.name, pesan: t.alasan })));
    modal({
      judul: 'Hasil unggah foto', ikon: semua.length ? 'warning' : 'check_circle', nada: semua.length ? 'warning' : 'success', lebar: 'md',
      isi: html`<p><b>${ok}</b> foto berhasil diunggah.${semua.length ? html` <b>${semua.length}</b> berkas tidak diproses:` : ''}</p>
        ${semua.length ? html`<ul class="list-plain">${semua.map((g) => html`<li><b>${g.nama}</b> — ${g.pesan}</li>`)}</ul>` : ''}`,
      aksi: html`<button class="btn btn--primary" data-tutup>Selesai</button>`
    });
    this.gambar();
  },
  // ---------- Foto satu siswa: berkas atau kamera + potong 3:4 ----------
  fotoSatu(s) {
    let img = null, z = 1, ox = 0, oy = 0, s0 = 1, stream = null;
    const CW = 240, CH = 320;
    const m = modal({
      judul: 'Foto ' + s.Nama, sub: s.NIS + ' · ' + s.Kelas, lebar: 'md',
      isi: html`<div class="crop">
        <div class="crop__stage"><canvas width="${CW}" height="${CH}" class="crop__cv" aria-label="Area potong foto 3:4"></canvas><video class="crop__video" playsinline hidden></video>
          <span class="crop__hint" ${S.foto[s.NIS] || s.ID_Foto ? raw('hidden') : ''}>Belum ada foto</span></div>
        <div class="stack">
          <label class="btn btn--secondary">${ic('upload_file')}Pilih berkas<input type="file" accept="image/*" hidden data-berkas></label>
          <button class="btn btn--secondary" data-kamera>${ic('photo_camera')}Kamera</button>
          <button class="btn btn--primary" data-jepret hidden>${ic('camera')}Ambil gambar</button>
          <label class="field"><span class="field__label">Perbesar</span><input type="range" min="1" max="3" step="0.01" value="1" data-zoom disabled></label>
          <p class="hint">Geser gambar untuk mengatur posisi wajah. Hasil disimpan 300×400 px (≤ 50 KB).</p>
        </div></div>`,
      aksi: html`<button class="btn btn--secondary" data-tutup>Batal</button><button class="btn btn--primary" data-simpan disabled>${ic('save')}Simpan Foto</button>`,
      saatTutup: () => { if (stream) stream.getTracks().forEach((t) => t.stop()); }
    });
    const cv = $('canvas', m.el), g = cv.getContext('2d'), vid = $('video', m.el), zoom = $('[data-zoom]', m.el), simpan = $('[data-simpan]', m.el);
    const batas = () => {
      const s1 = s0 * z, w = img.naturalWidth * s1, h = img.naturalHeight * s1;
      ox = Math.min(0, Math.max(CW - w, ox)); oy = Math.min(0, Math.max(CH - h, oy));
    };
    const lukis = () => {
      g.fillStyle = '#eef2f7'; g.fillRect(0, 0, CW, CH);
      if (!img) return;
      batas();
      const s1 = s0 * z;
      g.drawImage(img, ox, oy, img.naturalWidth * s1, img.naturalHeight * s1);
    };
    const pasang = (src) => muatGambar(src).then((i) => {
      img = i; s0 = Math.max(CW / i.naturalWidth, CH / i.naturalHeight); z = 1; zoom.value = 1; zoom.disabled = false;
      ox = (CW - i.naturalWidth * s0) / 2; oy = (CH - i.naturalHeight * s0) / 2;
      $('.crop__hint', m.el).hidden = true; simpan.disabled = false; lukis();
    });
    if (S.foto[s.NIS]) pasang(S.foto[s.NIS]).then(() => { simpan.disabled = true; });
    else if (s.ID_Foto) Dok.muatFoto([s.NIS]).then(() => S.foto[s.NIS] && pasang(S.foto[s.NIS]).then(() => { simpan.disabled = true; })).catch(() => {});
    $('[data-berkas]', m.el).onchange = async (e) => { const f = e.target.files[0]; if (f) { try { await pasang(await bacaDataUrl(f)); } catch (er) { galat(er); } } };
    zoom.oninput = () => {
      const cx = CW / 2, cy = CH / 2, s1 = s0 * z, z2 = Number(zoom.value), s2 = s0 * z2;
      ox = cx - ((cx - ox) / s1) * s2; oy = cy - ((cy - oy) / s1) * s2; z = z2; simpan.disabled = false; lukis();
    };
    let tarik = null;
    cv.addEventListener('pointerdown', (e) => { if (!img) return; tarik = { x: e.clientX, y: e.clientY, ox: ox, oy: oy }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => { if (!tarik) return; ox = tarik.ox + (e.clientX - tarik.x); oy = tarik.oy + (e.clientY - tarik.y); simpan.disabled = false; lukis(); });
    cv.addEventListener('pointerup', () => { tarik = null; });
    $('[data-kamera]', m.el).onclick = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 1280 } }, audio: false });
        vid.srcObject = stream; vid.hidden = false; cv.hidden = true; await vid.play();
        $('[data-jepret]', m.el).hidden = false;
      } catch (e) { galat(new Error('Kamera tidak bisa dibuka. Izinkan akses kamera atau pilih berkas.')); }
    };
    $('[data-jepret]', m.el).onclick = async () => {
      const c2 = document.createElement('canvas');
      c2.width = vid.videoWidth; c2.height = vid.videoHeight;
      c2.getContext('2d').drawImage(vid, 0, 0);
      stream.getTracks().forEach((t) => t.stop()); stream = null;
      vid.hidden = true; cv.hidden = false; $('[data-jepret]', m.el).hidden = true;
      await pasang(c2.toDataURL('image/jpeg', 0.92));
    };
    simpan.onclick = (e) => sibuk(e.currentTarget, async () => {
      const s1 = s0 * z;
      const data = await kompresFoto(img, { x: -ox / s1, y: -oy / s1, w: CW / s1, h: CH / s1 });
      const r = await api('foto.unggah', { items: [{ nis: s.NIS, data: data }] });
      const h = (r.data.hasil || [])[0];
      if (!h || !h.ok) throw new Error((h && h.pesan) || 'Foto gagal diunggah.');
      (r.data.ubah || []).forEach((u) => { const x = M.siswaByNis[u.NIS]; if (x) x.ID_Foto = u.ID_Foto; });
      S.foto[s.NIS] = data;
      M.bangun(); Cache.simpan();
      m.tutup();
      toast('sukses', 'Foto disimpan', s.Nama);
      this.gambar();
    });
  }
};

// ============================================================
// DATA GURU & KETIDAKSEDIAAN (F-04)
// ============================================================
const KAMUS_GURU = {
  NIP: ['nip', 'nuptk', 'nip/nuptk'], Nama: ['nama', 'nama guru', 'nama lengkap'], Email: ['email', 'e mail', 'surel', 'gmail'],
  Mapel_Diampu: ['mapel', 'mapel diampu', 'mata pelajaran', 'kode mapel'], Asal_Instansi: ['asal instansi', 'instansi', 'asal sekolah', 'unit kerja'],
  Bisa_Mengawas: ['bisa mengawas', 'mengawas', 'pengawas'], Maks_Tugas: ['maks tugas', 'maksimal tugas', 'batas tugas']
};
Hal.guru = {
  st: null, draf: null,
  kotor() { return !!(this.draf && this.draf.ubah); },
  buang() { this.draf = null; },
  render(root, q) {
    this.root = root;
    this.st = Object.assign({ tab: 'daftar', q: '', f: '' }, this.st || {}, q && q.q ? { q: q.q, tab: 'daftar' } : {}, q && q.tab ? { tab: q.tab } : {});
    this.gambar();
    on(root, 'click', '[data-tab]', (e, b) => { if (this.kotor() && b.dataset.tab !== 'tidak' && !confirm('Perubahan ketidaksediaan belum disimpan. Buang?')) return; if (b.dataset.tab !== 'tidak') this.draf = null; this.st.tab = b.dataset.tab; this.gambar(); });
    on(root, 'input', '[data-q]', debounce((e) => { this.st.q = e.target.value; this.isi(); }, 200));
    on(root, 'change', '[data-filter]', (e, el) => { this.st.f = el.value; this.isi(); });
    on(root, 'click', '[data-tambah]', () => this.form());
    on(root, 'click', '[data-ubah]', (e, b) => this.form(M.guruById[b.dataset.ubah]));
    on(root, 'click', '[data-tempel]', () => this.tempel());
    on(root, 'click', '[data-akun]', (e, b) => sibuk(b, async () => {
      const r = await apiPatch('guru.buatAkun', {});
      toast('sukses', r.jumlah ? r.jumlah + ' akun pengawas dibuat' : 'Semua guru ber-email sudah punya akun');
      this.isi();
    }));
    on(root, 'click', '[data-sel]', (e, b) => this.tandai(b));
    on(root, 'click', '[data-simpan-tdk]', (e, b) => this.simpanTdk(b));
    on(root, 'click', '[data-batal-tdk]', () => { this.draf = null; this.gambar(); });
  },
  gambar() {
    const st = this.st;
    setHtml(this.root, html`${pageHead({ judul: 'Data Guru', sub: angka(M.guru.length) + ' guru · ' + M.guru.filter((g) => g.Aktif !== 'TIDAK' && g.Bisa_Mengawas !== 'TIDAK').length + ' bisa mengawas',
      alat: st.tab === 'daftar' ? html`<button class="btn btn--secondary" data-akun>${ic('manage_accounts')}Buat akun pengawas dari data guru</button><button class="btn btn--secondary" data-tempel>${ic('content_paste')}Tempel dari Excel</button><button class="btn btn--primary" data-tambah>${ic('person_add')}Tambah Guru</button>` : '' })}
      <div class="tabs" role="tablist"><button class="tab ${st.tab === 'daftar' ? 'is-active' : ''}" role="tab" aria-selected="${st.tab === 'daftar'}" data-tab="daftar">${ic('list')}Daftar Guru</button>
        <button class="tab ${st.tab === 'tidak' ? 'is-active' : ''}" role="tab" aria-selected="${st.tab === 'tidak'}" data-tab="tidak">${ic('event_busy')}Ketidaksediaan${(S.data.ketidaksediaan || []).length ? html` <span class="count count--soft">${(S.data.ketidaksediaan || []).length}</span>` : ''}</button></div>
      <div id="isiGuru"></div>`);
    this.isi();
  },
  isi() {
    const el = $('#isiGuru', this.root);
    if (this.st.tab === 'tidak') return this.gridTdk(el);
    const q = this.st.q.toLowerCase(), f = this.st.f;
    const beban = hitungBeban();
    const akun = peta(S.data.pengguna || [], 'Email');
    const data = M.guru.filter((g) => {
      if (f === 'awas' && (g.Bisa_Mengawas === 'TIDAK' || g.Aktif === 'TIDAK')) return false;
      if (f === 'tidak' && g.Bisa_Mengawas !== 'TIDAK') return false;
      if (f === 'nonaktif' && g.Aktif !== 'TIDAK') return false;
      if (f === 'tanpaemail' && g.Email) return false;
      return !q || String(g.Nama).toLowerCase().indexOf(q) > -1 || String(g.NIP).indexOf(q) > -1 || String(g.Email).toLowerCase().indexOf(q) > -1;
    });
    setHtml(el, html`<div class="card card--flush"><div class="toolbar pad">
      <div class="search grow">${ic('search')}<input class="input" type="search" data-q placeholder="Cari nama, NIP, atau email…" value="${this.st.q}" aria-label="Cari guru"></div>
      <label class="filter filter--sm"><span class="filter__label">Tampilkan</span><select data-filter>${selectOpsi([{ v: 'awas', l: 'Bisa mengawas' }, { v: 'tidak', l: 'Tidak mengawas' }, { v: 'nonaktif', l: 'Nonaktif' }, { v: 'tanpaemail', l: 'Tanpa email' }], f, 'Semua guru')}</select>${ic('expand_more')}</label></div>
      ${M.guru.length ? html`<div class="table-wrap table-wrap--flat"><table class="table"><thead><tr><th>Nama / NIP</th><th>Mapel diampu</th><th>Email (login)</th><th>Mengawas</th><th class="num">Maks.</th><th class="num">Tugas</th><th>Akun</th><th class="act"><span class="sr">Aksi</span></th></tr></thead><tbody>
        ${data.map((g) => html`<tr class="${g.Aktif === 'TIDAK' ? 'is-dim' : ''}"><td><span class="row row--nowrap">${avatar(g.Nama, 'blue')}<span><span class="cell-name">${g.Nama}</span><span class="cell-sub">${g.NIP || 'NIP —'}${g.Asal_Instansi ? ' · ' + g.Asal_Instansi : ''}</span></span></span></td>
          <td><span class="chips">${String(g.Mapel_Diampu || '').split(',').filter(Boolean).map((k) => M.chipMapel(k, '', true))}</span></td>
          <td>${g.Email || html`<span class="muted">—</span>`}</td>
          <td>${g.Aktif === 'TIDAK' ? badge('neutral', 'Nonaktif') : g.Bisa_Mengawas === 'TIDAK' ? badge('neutral', 'Tidak', 'block') : badge('success', 'Ya', 'check')}</td>
          <td class="num">${g.Maks_Tugas || '—'}</td><td class="num"><b>${beban[g.ID_Guru] || 0}</b></td>
          <td>${g.Email ? (akun[g.Email] ? badge(akun[g.Email].Aktif === 'TIDAK' ? 'neutral' : 'success', akun[g.Email].Peran === 'ADMIN' ? 'Admin' : 'Pengawas', 'key') : badge('warning', 'Belum', 'key_off')) : html`<span class="muted">—</span>`}</td>
          <td class="act"><button class="btn btn--ghost btn--icon btn--sm" data-ubah="${g.ID_Guru}" aria-label="Ubah ${g.Nama}">${ic('edit')}</button></td></tr>`)}
        ${!data.length ? html`<tr><td colspan="8">${kosong({ ikon: 'search_off', judul: 'Tidak ada guru yang cocok' })}</td></tr>` : ''}</tbody></table></div>`
        : kosong({ ikon: 'badge', judul: 'Belum ada data guru', teks: 'Tambah guru atau tempel dari Excel. Kolom Bisa Mengawas dipakai untuk mengecualikan kepala sekolah atau panitia inti.', aksi: html`<button class="btn btn--primary" data-tempel>${ic('content_paste')}Tempel dari Excel</button>` })}</div>`);
  },
  form(g) {
    const baru = !g;
    g = g || { Bisa_Mengawas: 'YA', Aktif: 'YA', Asal_Instansi: M.p.NAMA_SEKOLAH || '' };
    const ampu = ampuGuru(g);
    const m = modal({
      judul: baru ? 'Tambah guru' : 'Ubah data guru', sub: baru ? '' : g.Nama, lebar: 'lg',
      isi: html`<form class="form-grid" id="fGuru">
        ${field('Nama & gelar', html`<input class="input" name="Nama" required maxlength="120" value="${g.Nama || ''}">`, { wajib: true, kelas: 'span-2' })}
        ${field('NIP', html`<input class="input" name="NIP" maxlength="30" value="${g.NIP || ''}" inputmode="numeric">`)}
        ${field('Email Google (untuk login)', html`<input class="input" type="email" name="Email" maxlength="120" value="${g.Email || ''}" placeholder="nama@gmail.com">`)}
        ${field('Asal instansi', html`<input class="input" name="Asal_Instansi" maxlength="120" value="${g.Asal_Instansi || ''}">`, { kelas: 'span-2' })}
        <fieldset class="field span-2"><legend class="field__label">Mapel yang diampu</legend><div class="row">${M.mapel.length ? M.mapel.map((mp) => html`<label class="check check--box"><input type="checkbox" name="mp_${mp.Kode_Mapel}" ${ampu[mp.Kode_Mapel] ? raw('checked') : ''}>${mp.Nama_Mapel}</label>`) : html`<span class="muted">Belum ada mapel. Tambahkan di menu Ruang & Mapel.</span>`}</div></fieldset>
        <label class="check"><input type="checkbox" name="Bisa_Mengawas" ${g.Bisa_Mengawas !== 'TIDAK' ? raw('checked') : ''}>Bisa ditugaskan mengawas</label>
        ${field('Maks. tugas pribadi', html`<input class="input" type="number" min="0" max="99" name="Maks_Tugas" value="${g.Maks_Tugas || ''}" placeholder="Tanpa batas">`)}
        <label class="check"><input type="checkbox" name="Aktif" ${g.Aktif !== 'TIDAK' ? raw('checked') : ''}>Guru aktif</label>
      </form>`,
      aksi: html`<button class="btn btn--secondary" data-tutup>Batal</button><button class="btn btn--primary" data-simpan>${ic('save')}Simpan</button>`
    });
    $('[data-simpan]', m.el).onclick = (e) => sibuk(e.currentTarget, async () => {
      const v = nilaiForm($('#fGuru', m.el));
      if (!v.Nama.trim()) throw new Error('Nama guru wajib diisi.');
      const data = { ID_Guru: baru ? '' : g.ID_Guru, Nama: v.Nama, NIP: v.NIP, Email: v.Email, Asal_Instansi: v.Asal_Instansi,
        Mapel_Diampu: M.mapel.filter((mp) => v['mp_' + mp.Kode_Mapel]).map((mp) => mp.Kode_Mapel).join(','),
        Bisa_Mengawas: v.Bisa_Mengawas ? 'YA' : 'TIDAK', Maks_Tugas: v.Maks_Tugas, Aktif: v.Aktif ? 'YA' : 'TIDAK' };
      await apiPatch('guru.simpan', { guru: data });
      m.tutup(); toast('sukses', baru ? 'Guru ditambahkan' : 'Data guru disimpan'); this.gambar();
    });
  },
  tempel() {
    let rows = [];
    const m = modal({
      judul: 'Tempel data guru dari Excel', lebar: 'xl', sub: 'Sertakan baris judul kolom. Guru dengan NIP atau email yang sama akan diperbarui.',
      isi: html`<div class="stack"><div class="note">${ic('info')}<span>Kolom: <b>NIP, Nama, Email, Mapel</b> (kode mapel dipisah koma, mis. MTK,IPA), <b>Asal Instansi, Bisa Mengawas</b> (YA/TIDAK), <b>Maks Tugas</b>.</span></div>
        <textarea class="textarea mono" rows="8" id="taGuru" placeholder="NIP&#9;Nama&#9;Email&#9;Mapel"></textarea><div id="hasilGuru"></div></div>`,
      aksi: html`<button class="btn btn--secondary" data-tutup>Batal</button><button class="btn btn--secondary" data-periksa>${ic('fact_check')}Periksa</button><button class="btn btn--primary" data-impor disabled>${ic('upload')}Impor</button>`
    });
    const bi = $('[data-impor]', m.el);
    $('[data-periksa]', m.el).onclick = (e) => sibuk(e.currentTarget, async () => {
      rows = petakanKolom(uraiTempel($('#taGuru', m.el).value), KAMUS_GURU, ['NIP', 'Nama', 'Email', 'Mapel_Diampu']).data;
      if (!rows.length) throw new Error('Tidak ada baris yang bisa dibaca.');
      const r = await api('guru.impor', { rows: rows, dryRun: true });
      bi.disabled = r.data.galat.length > 0;
      setHtml($('#hasilGuru', m.el), html`<div class="row">${badge('success', r.data.baru + ' baru', 'person_add')}${badge('info', r.data.ubah + ' diperbarui', 'sync')}${r.data.galat.length ? badge('danger', r.data.galat.length + ' bermasalah', 'error') : badge('success', 'Siap diimpor', 'check_circle')}</div>
        ${r.data.galat.length ? html`<ul class="list-plain">${r.data.galat.map((g) => html`<li>Baris ${g.baris} (${g.nis}): <span class="text-danger">${g.pesan}</span></li>`)}</ul>` : ''}`);
    });
    bi.onclick = (e) => sibuk(e.currentTarget, async () => {
      const r = await apiPatch('guru.impor', { rows: rows, dryRun: false });
      m.tutup(); toast('sukses', 'Impor guru selesai', r.hasil.baru + ' baru, ' + r.hasil.ubah + ' diperbarui.'); this.gambar();
    });
  },
  // ---------- Grid ketidaksediaan: baris guru × kolom sesi ----------
  gridTdk(el) {
    if (!M.ujian) { setHtml(el, html`<div class="card">${kosong({ ikon: 'event_busy', judul: 'Belum ada ujian aktif' })}</div>`); return; }
    if (!M.sesi.length) { setHtml(el, html`<div class="card">${kosong({ ikon: 'schedule', judul: 'Belum ada sesi ujian', teks: 'Buat sesi terlebih dahulu agar ketidaksediaan bisa ditandai per sesi.', aksi: html`<a class="btn btn--primary" href="#/sesi">Buat sesi</a>` })}</div>`); return; }
    if (!this.draf) {
      const set = {};
      (S.data.ketidaksediaan || []).forEach((x) => {
        const sesiList = x.Sesi_Ke === '' || x.Sesi_Ke === null ? M.sesi.filter((s) => s.Tanggal === x.Tanggal) : M.sesi.filter((s) => s.Tanggal === x.Tanggal && Number(s.Sesi_Ke) === Number(x.Sesi_Ke));
        sesiList.forEach((s) => { set[x.ID_Guru + '|' + s.ID_Sesi] = x.Alasan || 'Tidak bersedia'; });
      });
      this.draf = { set: set, ubah: 0 };
    }
    const guru = M.guru.filter((g) => g.Aktif !== 'TIDAK' && g.Bisa_Mengawas !== 'TIDAK');
    const q = this.st.q.toLowerCase();
    const tampil = guru.filter((g) => !q || String(g.Nama).toLowerCase().indexOf(q) > -1);
    setHtml(el, html`<div class="card card--flush">
      <div class="toolbar pad">
        <div class="search grow">${ic('search')}<input class="input" type="search" data-q placeholder="Cari guru…" value="${this.st.q}" aria-label="Cari guru"></div>
        ${field('Alasan untuk tanda baru', html`<input class="input" id="alasanTdk" maxlength="120" value="Dinas luar" list="alasanList"><datalist id="alasanList"><option>Dinas luar</option><option>Sakit</option><option>Cuti</option><option>Panitia inti</option><option>Keperluan keluarga</option></datalist>`, { kelas: 'field--inline' })}
        <span class="toolbar__spacer"></span>
        <span class="muted">${this.draf.ubah ? this.draf.ubah + ' perubahan belum disimpan' : 'Ketuk sel untuk menandai “tidak bisa”'}</span>
        <button class="btn btn--secondary" data-batal-tdk ${this.draf.ubah ? '' : raw('disabled')}>Batalkan</button>
        <button class="btn btn--primary" data-simpan-tdk ${this.draf.ubah ? '' : raw('disabled')}>${ic('save')}Simpan</button>
      </div>
      <div class="legend pad-x"><span class="legend__item"><span class="legend__sw"></span>Bersedia</span><span class="legend__item"><span class="legend__sw legend__sw--danger"></span>${ic('block', 'ms--xs')}Tidak bisa</span></div>
      <div class="grid-wrap mt"><table class="sched sched--tdk"><thead><tr><th scope="col">Guru</th>${M.tanggal.map((t) => html`${M.sesi.filter((s) => s.Tanggal === t).map((s, i) => html`<th scope="col" class="${i === 0 ? 'th-hari' : ''}"><span class="sched__day">${i === 0 ? tglTab(t) : ''}</span>Sesi ${s.Sesi_Ke}<span class="sched__time">${jamTitik(s.Jam_Mulai)}</span></th>`)}`)}</tr></thead>
        <tbody>${tampil.map((g) => html`<tr><th scope="row"><span class="sched__room">${namaSingkat(g.Nama)}</span><span class="sched__roomsub">${String(g.Mapel_Diampu || '').replace(/,/g, ', ') || '—'}</span></th>
          ${M.sesi.map((s) => { const a = this.draf.set[g.ID_Guru + '|' + s.ID_Sesi]; return html`<td><button class="tdk ${a ? 'is-on' : ''}" data-sel="${g.ID_Guru}|${s.ID_Sesi}" aria-pressed="${a ? 'true' : 'false'}" title="${a ? 'Tidak bisa: ' + a : 'Bersedia'}" aria-label="${g.Nama}, ${tglPanjang(s.Tanggal)} sesi ${s.Sesi_Ke}: ${a ? 'tidak bisa (' + a + ')' : 'bersedia'}">${a ? ic('block') : ''}</button></td>`; })}</tr>`)}</tbody></table></div></div>`);
  },
  tandai(b) {
    const k = b.dataset.sel;
    if (this.draf.set[k]) delete this.draf.set[k];
    else this.draf.set[k] = ($('#alasanTdk', this.root).value || 'Tidak bersedia').trim();
    this.draf.ubah++;
    const a = this.draf.set[k];
    b.classList.toggle('is-on', !!a);
    b.setAttribute('aria-pressed', a ? 'true' : 'false');
    b.title = a ? 'Tidak bisa: ' + a : 'Bersedia';
    setHtml(b, a ? ic('block') : '');
    $$('[data-simpan-tdk], [data-batal-tdk]', this.root).forEach((x) => { x.disabled = false; });
    const info = $('.toolbar .muted', this.root);
    if (info) info.textContent = this.draf.ubah + ' perubahan belum disimpan';
  },
  simpanTdk(btn) {
    return sibuk(btn, async () => {
      // Satukan: semua sesi pada satu tanggal dengan alasan sama → satu baris "seharian"
      const perGuruTgl = {};
      Object.keys(this.draf.set).forEach((k) => {
        const [g, sid] = k.split('|');
        const s = M.sesiById[sid];
        if (!s) return;
        const kk = g + '|' + s.Tanggal;
        (perGuruTgl[kk] = perGuruTgl[kk] || []).push({ s: s, a: this.draf.set[k] });
      });
      const list = [];
      Object.keys(perGuruTgl).forEach((kk) => {
        const [g, t] = kk.split('|');
        const arr = perGuruTgl[kk];
        const total = M.sesi.filter((s) => s.Tanggal === t).length;
        if (arr.length === total && arr.every((x) => x.a === arr[0].a)) list.push({ ID_Guru: g, Tanggal: t, Sesi_Ke: '', Alasan: arr[0].a });
        else arr.forEach((x) => list.push({ ID_Guru: g, Tanggal: t, Sesi_Ke: x.s.Sesi_Ke, Alasan: x.a }));
      });
      await apiPatch('ketidaksediaan.set', { list: list });
      this.draf = null;
      toast('sukses', 'Ketidaksediaan disimpan', list.length + ' tanda tersimpan. Penyusunan otomatis tidak akan menjadwalkan guru pada sesi tersebut.');
      this.gambar();
    });
  }
};

// ============================================================
// RUANG & MAPEL (F-05)
// ============================================================
Hal.ruang = {
  render(root) {
    this.root = root;
    this.gambar();
    on(root, 'click', '[data-ruang-baru]', () => this.formRuang());
    on(root, 'click', '[data-ruang]', (e, b) => this.formRuang(M.ruangById[b.dataset.ruang]));
    on(root, 'click', '[data-geser]', (e, b) => this.geser(b, 'ruang'));
    on(root, 'click', '[data-mapel-baru]', () => this.formMapel());
    on(root, 'click', '[data-mapel]', (e, b) => this.formMapel(M.mapelByKode[b.dataset.mapel]));
    on(root, 'click', '[data-geser-mapel]', (e, b) => this.geser(b, 'mapel'));
    on(root, 'click', '[data-hapus-mapel]', async (e, b) => {
      const k = b.dataset.hapusMapel;
      if (!(await konfirmasi({ judul: 'Hapus mapel ' + k + '?', teks: 'Mapel yang masih dipakai di jadwal mata ujian tidak bisa dihapus.', ya: 'Hapus', bahaya: true }))) return;
      await sibuk(b, async () => { await apiPatch('mapel.hapus', { kode: k }); toast('sukses', 'Mapel dihapus'); this.gambar(); });
    });
  },
  gambar() {
    const kap = M.ruangAktif.reduce((a, r) => a + Number(r.Kapasitas || 0), 0);
    setHtml(this.root, html`${pageHead({ judul: 'Ruang & Mapel', sub: M.ruangAktif.length + ' ruang aktif · ' + angka(kap) + ' kursi · ' + angka(M.peserta.length) + ' peserta' })}
      ${kap && M.peserta.length > kap ? html`<div class="banner banner--danger">${ic('error')}<span>Kursi kurang <b>${M.peserta.length - kap}</b>. Tambah ruang atau kapasitas sebelum menyusun penempatan.</span></div>` : ''}
      <section class="grid grid--main-side">
        <div class="card card--flush"><div class="card__head card__head--pad"><span class="card__icon tone--violet">${ic('meeting_room')}</span><div><h2 class="card__title">Ruang ujian</h2><p class="card__sub">Urutan menentukan urutan pengisian peserta</p></div>
          <button class="btn btn--primary btn--sm card__aside" data-ruang-baru>${ic('add')}Tambah Ruang</button></div>
          ${M.ruang.length ? html`<div class="table-wrap table-wrap--flat"><table class="table"><thead><tr><th>Urut</th><th>Nama ruang</th><th>Kode</th><th class="num">Kapasitas</th><th class="num">Terisi</th><th>Lokasi</th><th>Status</th><th class="act"><span class="sr">Aksi</span></th></tr></thead><tbody>
            ${M.ruang.map((r, i) => { const isi = M.pnp.filter((x) => x.ID_Ruang === r.ID_Ruang).length; return html`<tr class="${r.Aktif === 'TIDAK' ? 'is-dim' : ''}"><td><div class="row row--nowrap"><button class="btn btn--ghost btn--icon btn--sm" data-geser="${r.ID_Ruang}|-1" ${i === 0 ? raw('disabled') : ''} aria-label="Naikkan ${r.Nama_Ruang}">${ic('arrow_upward')}</button><button class="btn btn--ghost btn--icon btn--sm" data-geser="${r.ID_Ruang}|1" ${i === M.ruang.length - 1 ? raw('disabled') : ''} aria-label="Turunkan ${r.Nama_Ruang}">${ic('arrow_downward')}</button></div></td>
              <td class="cell-name">${r.Nama_Ruang}</td><td>${r.Kode_Ruang || '—'}</td><td class="num">${r.Kapasitas}</td><td class="num">${isi}</td><td>${r.Lokasi || '—'}</td>
              <td>${r.Aktif === 'TIDAK' ? badge('neutral', 'Nonaktif') : badge('success', 'Aktif')}</td><td class="act"><button class="btn btn--ghost btn--icon btn--sm" data-ruang="${r.ID_Ruang}" aria-label="Ubah ${r.Nama_Ruang}">${ic('edit')}</button></td></tr>`; })}</tbody></table></div>`
            : kosong({ ikon: 'meeting_room', judul: 'Belum ada ruang', teks: 'Tambahkan ruang ujian beserta kapasitasnya.', aksi: html`<button class="btn btn--primary" data-ruang-baru>${ic('add')}Tambah Ruang</button>` })}
        </div>
        <div class="card card--flush"><div class="card__head card__head--pad"><span class="card__icon tone--pink">${ic('menu_book')}</span><div><h2 class="card__title">Mata pelajaran</h2><p class="card__sub">Urutan 1–6 menentukan warna chip</p></div>
          <button class="btn btn--primary btn--sm card__aside" data-mapel-baru>${ic('add')}Tambah</button></div>
          ${M.mapel.length ? html`<ul class="list">${M.mapel.map((mp, i) => html`<li class="list__item"><div class="row row--nowrap"><button class="btn btn--ghost btn--icon btn--sm" data-geser-mapel="${mp.Kode_Mapel}|-1" ${i === 0 ? raw('disabled') : ''} aria-label="Naikkan ${mp.Nama_Mapel}">${ic('arrow_upward')}</button><button class="btn btn--ghost btn--icon btn--sm" data-geser-mapel="${mp.Kode_Mapel}|1" ${i === M.mapel.length - 1 ? raw('disabled') : ''} aria-label="Turunkan ${mp.Nama_Mapel}">${ic('arrow_downward')}</button></div>
              <span class="grow">${M.chipMapel(mp.Kode_Mapel)}<span class="cell-sub">${mp.Kode_Mapel} · ${mp.Nama_Mapel}</span></span>
              <button class="btn btn--ghost btn--icon btn--sm" data-mapel="${mp.Kode_Mapel}" aria-label="Ubah ${mp.Nama_Mapel}">${ic('edit')}</button><button class="btn btn--ghost btn--icon btn--sm" data-hapus-mapel="${mp.Kode_Mapel}" aria-label="Hapus ${mp.Nama_Mapel}">${ic('delete')}</button></li>`)}</ul>`
            : kosong({ ikon: 'menu_book', judul: 'Belum ada mapel', aksi: html`<button class="btn btn--primary" data-mapel-baru>${ic('add')}Tambah Mapel</button>` })}
        </div>
      </section>`);
  },
  async geser(b, jenis) {
    const [id, arah] = (jenis === 'ruang' ? b.dataset.geser : b.dataset.geserMapel).split('|');
    const list = jenis === 'ruang' ? M.ruang.map((r) => r.ID_Ruang) : M.mapel.map((m) => m.Kode_Mapel);
    const i = list.indexOf(id), j = i + Number(arah);
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    await sibuk(b, async () => {
      if (jenis === 'ruang') await apiPatch('ruang.urut', { ids: list }); else await apiPatch('mapel.urut', { kodes: list });
      this.gambar();
    });
  },
  formRuang(r) {
    const baru = !r;
    r = r || { Aktif: 'YA', Kapasitas: 20 };
    const m = modal({
      judul: baru ? 'Tambah ruang' : 'Ubah ruang', lebar: 'md',
      isi: html`<form class="form-grid" id="fRuang">
        ${field('Nama ruang', html`<input class="input" name="Nama_Ruang" required maxlength="60" value="${r.Nama_Ruang || ''}" placeholder="Ruang 01">`, { wajib: true })}
        ${field('Kode ruang', html`<input class="input" name="Kode_Ruang" maxlength="30" value="${r.Kode_Ruang || ''}" placeholder="R01">`, { hint: 'Dipakai token {RUANG} di nomor peserta' })}
        ${field('Kapasitas', html`<input class="input" type="number" min="1" max="200" name="Kapasitas" required value="${r.Kapasitas}">`, { wajib: true })}
        ${field('Lokasi', html`<input class="input" name="Lokasi" maxlength="80" value="${r.Lokasi || ''}" placeholder="Lantai 1, Gedung A">`)}
        <label class="check span-2"><input type="checkbox" name="Aktif" ${r.Aktif !== 'TIDAK' ? raw('checked') : ''}>Ruang aktif (dipakai untuk penempatan & penjadwalan)</label></form>`,
      aksi: html`<button class="btn btn--secondary" data-tutup>Batal</button><button class="btn btn--primary" data-simpan>${ic('save')}Simpan</button>`
    });
    $('[data-simpan]', m.el).onclick = (e) => sibuk(e.currentTarget, async () => {
      const v = nilaiForm($('#fRuang', m.el));
      await apiPatch('ruang.simpan', { ruang: Object.assign({ ID_Ruang: baru ? '' : r.ID_Ruang }, v, { Aktif: v.Aktif ? 'YA' : 'TIDAK' }) });
      m.tutup(); toast('sukses', 'Ruang disimpan'); this.gambar();
    });
  },
  formMapel(mp) {
    const baru = !mp;
    mp = mp || {};
    const m = modal({
      judul: baru ? 'Tambah mapel' : 'Ubah mapel', lebar: 'sm',
      isi: html`<form class="form-grid form-grid--1" id="fMapel">
        ${field('Kode', html`<input class="input mono" name="Kode_Mapel" required maxlength="12" value="${mp.Kode_Mapel || ''}" ${baru ? '' : raw('readonly')} placeholder="MTK">`, { wajib: true, hint: baru ? 'Huruf/angka tanpa spasi; tidak bisa diubah' : 'Kode tidak bisa diubah' })}
        ${field('Nama mata pelajaran', html`<input class="input" name="Nama_Mapel" required maxlength="80" value="${mp.Nama_Mapel || ''}" placeholder="Matematika">`, { wajib: true })}
        ${field('Singkatan (untuk chip)', html`<input class="input" name="Singkatan" maxlength="12" value="${mp.Singkatan || ''}" placeholder="MTK">`)}</form>`,
      aksi: html`<button class="btn btn--secondary" data-tutup>Batal</button><button class="btn btn--primary" data-simpan>${ic('save')}Simpan</button>`
    });
    $('[data-simpan]', m.el).onclick = (e) => sibuk(e.currentTarget, async () => {
      await apiPatch('mapel.simpan', { mapel: nilaiForm($('#fMapel', m.el)), kodeLama: baru ? '' : mp.Kode_Mapel });
      m.tutup(); toast('sukses', 'Mapel disimpan'); this.gambar();
    });
  }
};

// ============================================================
// SESI UJIAN & JADWAL MATA UJIAN (F-06)
// ============================================================
Hal.sesi = {
  draf: null,
  kotor() { return !!(this.draf && this.draf.ubah); },
  buang() { this.draf = null; },
  render(root) {
    this.root = root;
    this.draf = null;
    this.gambar();
    on(root, 'change', '[name=jumlahSesi]', () => this.isiJam());
    on(root, 'click', '[data-buat]', (e, b) => this.buatCepat(b));
    on(root, 'click', '[data-sesi-baru]', () => this.formSesi());
    on(root, 'click', '[data-sesi]', (e, b) => this.formSesi(M.sesiById[b.dataset.sesi]));
    on(root, 'click', '[data-hapus-sesi]', async (e, b) => {
      const s = M.sesiById[b.dataset.hapusSesi];
      if (!(await konfirmasi({ judul: 'Hapus sesi ' + s.Sesi_Ke + ' (' + tglPendek(s.Tanggal) + ')?', teks: 'Jadwal mata ujian dan tugas pengawas pada sesi ini ikut terhapus.', ya: 'Hapus', bahaya: true }))) return;
      await sibuk(b, async () => { await apiPatch('sesi.hapus', { id: s.ID_Sesi }); toast('sukses', 'Sesi dihapus'); this.gambar(); });
    });
    on(root, 'change', '[data-jm]', (e, sel) => {
      if (!this.draf) this.draf = { map: this.petaJm(), ubah: 0 };
      this.draf.map[sel.dataset.jm] = sel.value;
      this.draf.ubah++;
      this.cekJm();
    });
    on(root, 'click', '[data-simpan-jm]', (e, b) => this.simpanJm(b));
    on(root, 'click', '[data-batal-jm]', () => { this.draf = null; this.gambar(); });
  },
  petaJm() { const o = {}; (S.data.jadwalMapel || []).forEach((j) => { o[j.ID_Sesi + '|' + j.Tingkat] = j.Kode_Mapel; }); return o; },
  gambar() {
    const u = M.ujian;
    const jamBawaan = [['07:30', '09:30'], ['10:00', '12:00'], ['13:00', '14:30'], ['15:00', '16:30'], ['16:45', '18:00'], ['18:15', '19:30']];
    const mapJm = this.draf ? this.draf.map : this.petaJm();
    setHtml(this.root, html`${pageHead({ judul: 'Sesi Ujian', sub: M.sesi.length + ' sesi · ' + M.tanggal.length + ' hari', alat: html`<button class="btn btn--secondary" data-sesi-baru>${ic('add')}Tambah Sesi</button>` })}
      <section class="grid grid--side-main">
        <div class="card"><div class="card__head"><span class="card__icon tone--amber">${ic('bolt')}</span><div><h2 class="card__title">Pembuat sesi cepat</h2><p class="card__sub">Semua sesi terbentuk sekaligus</p></div></div>
          <form id="fCepat" class="form-grid">
            ${field('Tanggal mulai', html`<input class="input" type="date" name="mulai" value="${u.Tanggal_Mulai || ''}">`)}
            ${field('Jumlah hari ujian', html`<input class="input" type="number" min="1" max="30" name="jumlahHari" value="6">`)}
            <label class="check"><input type="checkbox" name="lewatiSabtu" checked>Lewati Sabtu</label><label class="check"><input type="checkbox" name="lewatiMinggu" checked>Lewati Minggu</label>
            ${field('Tanggal libur', html`<input class="input" name="libur" placeholder="2026-12-10, 2026-12-11">`, { kelas: 'span-2', hint: 'Pisahkan dengan koma (format yyyy-mm-dd)' })}
            ${field('Sesi per hari', html`<select class="select" name="jumlahSesi">${selectOpsi(['1', '2', '3', '4', '5', '6'], '2')}</select>`, { kelas: 'span-2' })}
            <div class="span-2 stack-sm" id="jamSesi">${[0, 1].map((i) => this.barisJam(i, jamBawaan[i]))}</div>
            <label class="check span-2"><input type="checkbox" name="ganti">Ganti semua sesi yang sudah ada${M.sesi.length ? html` <span class="text-danger">(jadwal mapel & tugas pengawas ikut terhapus)</span>` : ''}</label>
            <button type="button" class="btn btn--primary span-2" data-buat>${ic('auto_awesome')}Buat Sesi</button>
          </form></div>
        <div class="card card--flush"><div class="card__head card__head--pad"><span class="card__icon tone--blue">${ic('calendar_month')}</span><div><h2 class="card__title">Daftar sesi</h2><p class="card__sub">${u.Nama_Ujian}</p></div></div>
          ${M.sesi.length ? html`<div class="table-wrap table-wrap--flat table-wrap--scroll"><table class="table"><thead><tr><th>Hari, tanggal</th><th>Sesi</th><th>Pukul</th><th>Mata ujian</th><th class="act"><span class="sr">Aksi</span></th></tr></thead><tbody>
            ${M.sesi.map((s) => html`<tr><td>${tglPanjang(s.Tanggal)}</td><td><b>Sesi ${s.Sesi_Ke}</b></td><td class="num-l">${jamTitik(s.Jam_Mulai)}–${jamTitik(s.Jam_Selesai)}</td>
              <td><span class="chips">${Object.keys(M.mapelSesi[s.ID_Sesi] || {}).sort().map((t) => M.chipMapel(M.mapelSesi[s.ID_Sesi][t], t, true))}${!Object.keys(M.mapelSesi[s.ID_Sesi] || {}).length ? badge('warning', 'Belum ada mapel', 'warning') : ''}</span></td>
              <td class="act"><div class="row row--end row--nowrap"><button class="btn btn--ghost btn--icon btn--sm" data-sesi="${s.ID_Sesi}" aria-label="Ubah sesi">${ic('edit')}</button><button class="btn btn--ghost btn--icon btn--sm" data-hapus-sesi="${s.ID_Sesi}" aria-label="Hapus sesi">${ic('delete')}</button></div></td></tr>`)}</tbody></table></div>`
            : kosong({ ikon: 'schedule', judul: 'Belum ada sesi', teks: 'Gunakan pembuat sesi cepat di samping.' })}
        </div>
      </section>
      <section class="card card--flush" id="jadwalMapel">
        <div class="card__head card__head--pad"><span class="card__icon tone--pink">${ic('grid_on')}</span><div><h2 class="card__title">Jadwal mata ujian</h2><p class="card__sub">Baris sesi × kolom tingkat. Satu mapel hanya boleh sekali per tingkat.</p></div>
          <div class="card__aside row"><span class="muted" id="infoJm">${this.draf && this.draf.ubah ? 'Ada perubahan belum disimpan' : ''}</span>
            <button class="btn btn--secondary btn--sm" data-batal-jm ${this.kotor() ? '' : raw('disabled')}>Batalkan</button><button class="btn btn--primary btn--sm" data-simpan-jm ${this.kotor() ? '' : raw('disabled')}>${ic('save')}Simpan Jadwal Mapel</button></div></div>
        ${!M.sesi.length ? html`<div class="pad">${kosong({ ikon: 'grid_on', judul: 'Buat sesi terlebih dahulu' })}</div>` : !M.mapel.length ? html`<div class="pad">${kosong({ ikon: 'menu_book', judul: 'Belum ada mapel', aksi: html`<a class="btn btn--primary" href="#/ruang">Tambah mapel</a>` })}</div>`
          : html`<div class="table-wrap table-wrap--flat"><table class="table jm-tabel"><thead><tr><th>Sesi</th>${M.tingkat.map((t) => html`<th>Kelas ${t}</th>`)}</tr></thead><tbody>
            ${M.sesi.map((s) => html`<tr><td><b>${tglTab(s.Tanggal)}</b><span class="cell-sub">Sesi ${s.Sesi_Ke} · ${jamTitik(s.Jam_Mulai)}–${jamTitik(s.Jam_Selesai)}</span></td>
              ${M.tingkat.map((t) => html`<td><div class="select-wrap"><select class="select select--sm" data-jm="${s.ID_Sesi}|${t}" aria-label="Mapel kelas ${t}, ${tglPanjang(s.Tanggal)} sesi ${s.Sesi_Ke}">${selectOpsi(M.mapel.map((mp) => ({ v: mp.Kode_Mapel, l: mp.Nama_Mapel })), mapJm[s.ID_Sesi + '|' + t] || '', '—')}</select>${ic('expand_more')}</div></td>`)}</tr>`)}
          </tbody></table></div><div class="pad-x pad-b" id="galatJm"></div>`}
      </section>`);
    this.cekJm();
  },
  barisJam(i, def) {
    return html`<div class="jam-row"><span class="jam-row__no">Sesi ${i + 1}</span><input class="input" type="time" name="jm_${i}" value="${def[0]}" aria-label="Jam mulai sesi ${i + 1}"><span>–</span><input class="input" type="time" name="js_${i}" value="${def[1]}" aria-label="Jam selesai sesi ${i + 1}"></div>`;
  },
  isiJam() {
    const f = $('#fCepat', this.root), n = Number(f.elements.jumlahSesi.value);
    const bawaan = [['07:30', '09:30'], ['10:00', '12:00'], ['13:00', '14:30'], ['15:00', '16:30'], ['16:45', '18:00'], ['18:15', '19:30']];
    const lama = [];
    for (let i = 0; i < 6; i++) if (f.elements['jm_' + i]) lama.push([f.elements['jm_' + i].value, f.elements['js_' + i].value]);
    setHtml($('#jamSesi', this.root), html`${Array.from({ length: n }, (_, i) => this.barisJam(i, lama[i] || bawaan[i]))}`);
  },
  async buatCepat(b) {
    const f = $('#fCepat', this.root), v = nilaiForm(f);
    const n = Number(v.jumlahSesi);
    const jam = Array.from({ length: n }, (_, i) => ({ mulai: v['jm_' + i], selesai: v['js_' + i] }));
    const conf = { mulai: v.mulai, jumlahHari: Number(v.jumlahHari), lewatiSabtu: v.lewatiSabtu, lewatiMinggu: v.lewatiMinggu, libur: String(v.libur || '').split(/[,\s]+/).filter(Boolean), jam: jam, ganti: v.ganti };
    if (!conf.mulai) return toast('peringatan', 'Isi tanggal mulai');
    if (v.ganti && M.sesi.length && !(await konfirmasi({ judul: 'Ganti semua sesi?', teks: 'Semua sesi lama, jadwal mata ujian, dan tugas pengawas periode ini akan dihapus lalu dibuat ulang.', ya: 'Ganti semua', bahaya: true }))) return;
    await sibuk(b, async () => {
      const lama = M.sesi.length;
      await apiPatch('sesi.buatCepat', { config: conf });
      toast('sukses', 'Sesi dibuat', (M.sesi.length - (v.ganti ? 0 : lama)) + ' sesi pada ' + M.tanggal.length + ' hari.');
      this.draf = null; this.gambar();
    });
  },
  formSesi(s) {
    const baru = !s;
    s = s || { Tanggal: M.tanggal[M.tanggal.length - 1] || (M.ujian.Tanggal_Mulai || ''), Sesi_Ke: 1, Jam_Mulai: '07:30', Jam_Selesai: '09:30' };
    const m = modal({
      judul: baru ? 'Tambah sesi' : 'Ubah sesi', lebar: 'sm',
      isi: html`<form class="form-grid" id="fSesi">
        ${field('Tanggal', html`<input class="input" type="date" name="Tanggal" required value="${s.Tanggal}">`, { kelas: 'span-2' })}
        ${field('Sesi ke', html`<input class="input" type="number" min="1" max="6" name="Sesi_Ke" value="${s.Sesi_Ke}">`, { kelas: 'span-2' })}
        ${field('Jam mulai', html`<input class="input" type="time" name="Jam_Mulai" value="${s.Jam_Mulai}">`)}${field('Jam selesai', html`<input class="input" type="time" name="Jam_Selesai" value="${s.Jam_Selesai}">`)}</form>`,
      aksi: html`<button class="btn btn--secondary" data-tutup>Batal</button><button class="btn btn--primary" data-simpan>${ic('save')}Simpan</button>`
    });
    $('[data-simpan]', m.el).onclick = (e) => sibuk(e.currentTarget, async () => {
      await apiPatch('sesi.simpan', { sesi: Object.assign({ ID_Sesi: baru ? '' : s.ID_Sesi }, nilaiForm($('#fSesi', m.el))) });
      m.tutup(); toast('sukses', 'Sesi disimpan'); this.gambar();
    });
  },
  cekJm() {
    const el = $('#galatJm', this.root);
    if (!el) return;
    const map = this.draf ? this.draf.map : this.petaJm();
    const dilihat = {}, ganda = {};
    Object.keys(map).forEach((k) => { if (!map[k]) return; const t = k.split('|')[1]; const kk = t + '|' + map[k]; (dilihat[kk] = dilihat[kk] || []).push(k); if (dilihat[kk].length > 1) ganda[kk] = dilihat[kk]; });
    $$('[data-jm]', this.root).forEach((sel) => {
      const t = sel.dataset.jm.split('|')[1];
      sel.closest('td').classList.toggle('is-conflict', !!(sel.value && ganda[t + '|' + sel.value]));
    });
    const g = Object.keys(ganda);
    setHtml(el, g.length ? html`<div class="banner banner--danger">${ic('error')}<span>Mapel muncul dua kali untuk tingkat yang sama: ${g.map((k) => 'Kelas ' + k.split('|')[0] + ' – ' + M.namaMapel(k.split('|')[1])).join('; ')}</span></div>` : '');
    const ada = this.kotor();
    $$('[data-simpan-jm]', this.root).forEach((b) => { b.disabled = !ada || g.length > 0; });
    $$('[data-batal-jm]', this.root).forEach((b) => { b.disabled = !ada; });
    const info = $('#infoJm', this.root);
    if (info) info.textContent = ada ? 'Ada perubahan belum disimpan' : '';
  },
  simpanJm(b) {
    return sibuk(b, async () => {
      const list = Object.keys(this.draf.map).filter((k) => this.draf.map[k]).map((k) => { const [sid, t] = k.split('|'); return { ID_Sesi: sid, Tingkat: t, Kode_Mapel: this.draf.map[k] }; });
      await apiPatch('jadwalMapel.set', { list: list });
      this.draf = null;
      toast('sukses', 'Jadwal mata ujian disimpan', list.length + ' entri.');
      this.gambar();
    });
  }
};

// ============================================================
// PENEMPATAN PESERTA (F-07)
// ============================================================
Hal.penempatan = {
  ruangPilih: null,
  render(root, q) {
    this.root = root;
    if (q && q.ruang) this.ruangPilih = q.ruang;
    this.gambar();
    on(root, 'click', '[data-pilih-ruang]', (e, b) => { this.ruangPilih = b.dataset.pilihRuang; this.gambar(); $('#tabelMeja', root).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    on(root, 'click', '[data-susun]', (e, b) => this.susun(b));
    on(root, 'click', '[data-final]', (e, b) => this.final(b));
    on(root, 'click', '[data-riwayat]', () => Riwayat.buka('PENEMPATAN'));
    on(root, 'click', '[data-kunci]', (e, b) => this.ubah(b, [{ jenis: 'kunci', nis: b.dataset.kunci, nilai: M.pnpByNis[b.dataset.kunci].Terkunci === 'YA' ? 'TIDAK' : 'YA' }]));
    on(root, 'click', '[data-pindah]', (e, b) => this.pindah(b.dataset.pindah));
    on(root, 'click', '[data-tukar]', (e, b) => this.tukar(b.dataset.tukar));
  },
  gambar() {
    const u = M.ujian, final = u.Penempatan_Final === 'YA';
    const kap = M.ruangAktif.reduce((a, r) => a + Number(r.Kapasitas || 0), 0);
    const belum = M.peserta.filter((s) => !M.pnpByNis[s.NIS]);
    const kunci = M.pnp.filter((x) => x.Terkunci === 'YA').length;
    if (!this.ruangPilih || !M.ruangById[this.ruangPilih]) this.ruangPilih = (M.ruangAktif[0] || {}).ID_Ruang;
    const r = M.ruangById[this.ruangPilih];
    const isiR = r ? M.pnp.filter((x) => x.ID_Ruang === r.ID_Ruang).sort((a, b) => Number(a.Nomor_Meja) - Number(b.Nomor_Meja)) : [];
    setHtml(this.root, html`${pageHead({ judul: 'Penempatan Peserta', sub: angka(M.pnp.length) + ' dari ' + angka(M.peserta.length) + ' peserta ditempatkan',
      alat: html`<button class="btn btn--secondary" data-riwayat>${ic('history')}Versi Sebelumnya</button>
        <label class="filter"><span class="filter__label">Urutan pengisian</span><select id="modeSusun" ${final ? raw('disabled') : ''}>${selectOpsi([{ v: 'KELAS_NAMA', l: 'Kelas lalu nama' }, { v: 'NIS', l: 'NIS' }, { v: 'SELANG', l: 'Selang-seling tingkat' }], 'KELAS_NAMA')}</select>${ic('expand_more')}</label>
        <button class="btn btn--primary" data-susun ${final ? raw('disabled') : ''}>${ic('auto_awesome')}Susun Otomatis</button>
        <button class="btn ${final ? 'btn--secondary' : 'btn--dark'}" data-final ${M.pnp.length ? '' : raw('disabled')}>${ic(final ? 'lock_open' : 'lock')}${final ? 'Buka Status Final' : 'Tetapkan Final'}</button>` })}
      <section class="summary">
        <div class="summary__item">${ic('groups')}<span><small>Peserta</small><b>${angka(M.peserta.length)}</b></span></div>
        <div class="summary__item">${ic('event_seat')}<span><small>Total kursi</small><b>${angka(kap)}</b></span></div>
        <div class="summary__item ${belum.length ? 'tone--warning' : 'tone--success'}">${ic(belum.length ? 'person_alert' : 'how_to_reg')}<span><small>Belum ditempatkan</small><b>${angka(belum.length)}</b></span></div>
        <div class="summary__item">${ic('lock')}<span><small>Terkunci</small><b>${angka(kunci)}</b></span></div>
        <div class="summary__item ${final ? 'tone--success' : ''}">${ic(final ? 'verified' : 'pending')}<span><small>Status</small><b>${final ? 'Final' : 'Draf'}</b></span></div>
      </section>
      ${kap < M.peserta.length ? html`<div class="banner banner--danger">${ic('error')}<span>Kursi kurang <b>${M.peserta.length - kap}</b>. <a href="#/ruang">Tambah ruang atau kapasitas</a>.</span></div>` : ''}
      ${final ? html`<div class="banner banner--info">${ic('lock')}<span>Penempatan sudah <b>final</b>. Buka status final untuk mengubah. Perubahan setelah kartu dicetak membuat kartu tersebut perlu dicetak ulang.</span></div>` : ''}
      ${M.ruangAktif.length ? html`<section class="rooms">${M.ruangAktif.map((rr) => {
        const isi = M.pnp.filter((x) => x.ID_Ruang === rr.ID_Ruang);
        const per = {};
        isi.forEach((x) => { const t = (M.siswaByNis[x.NIS] || {}).Tingkat; per[t] = (per[t] || 0) + 1; });
        const p = persen(isi.length, Number(rr.Kapasitas));
        return html`<button class="room ${rr.ID_Ruang === this.ruangPilih ? 'is-selected' : ''}" data-pilih-ruang="${rr.ID_Ruang}" aria-pressed="${rr.ID_Ruang === this.ruangPilih}">
          <span class="room__head"><span><span class="room__name">${rr.Nama_Ruang}</span><span class="room__loc">${ic('location_on')}${rr.Lokasi || 'Lokasi belum diisi'}</span></span>${isi.length >= Number(rr.Kapasitas) ? badge('success', 'Penuh') : isi.length ? badge('info', 'Terisi') : badge('neutral', 'Kosong')}</span>
          <span class="meter__fig"><b>${isi.length}</b> / ${rr.Kapasitas} kursi</span>
          <span class="meter__track"><span class="meter__fill" style="width:${p}%"></span></span>
          <span class="chips">${Object.keys(per).sort().map((t) => html`<span class="chip chip--sm chip--0">Kls ${t}: ${per[t]}</span>`)}</span></button>`;
      })}</section>` : html`<div class="card">${kosong({ ikon: 'meeting_room', judul: 'Belum ada ruang aktif', aksi: html`<a class="btn btn--primary" href="#/ruang">Tambah ruang</a>` })}</div>`}
      <section class="card card--flush" id="tabelMeja">
        <div class="card__head card__head--pad"><span class="card__icon tone--violet">${ic('table_restaurant')}</span><div><h2 class="card__title">${r ? r.Nama_Ruang : 'Pilih ruang'}</h2><p class="card__sub">${r ? isiR.length + ' peserta · kapasitas ' + r.Kapasitas : ''}</p></div>
          ${r ? html`<a class="btn btn--secondary btn--sm card__aside" href="#/cetak?jenis=KARTU_MEJA&ruang=${r.ID_Ruang}">${ic('print')}Cetak kartu meja ruang ini</a>` : ''}</div>
        ${isiR.length ? html`<div class="table-wrap table-wrap--flat"><table class="table"><thead><tr><th class="num">Meja</th><th>Nomor peserta</th><th>Nama</th><th>Kelas</th><th>Kartu</th><th>Kunci</th><th class="act">Aksi</th></tr></thead><tbody>
          ${isiR.map((x) => { const s = M.siswaByNis[x.NIS] || {}; return html`<tr><td class="num"><b>${x.Nomor_Meja}</b></td><td class="num-l">${x.Nomor_Peserta}</td><td class="cell-name">${s.Nama || x.NIS}</td><td>${s.Kelas}</td>
            <td>${x.Kartu_Dicetak_Pada ? badge('success', 'Dicetak', 'print') : badge('neutral', 'Belum')}</td>
            <td><button class="btn btn--ghost btn--icon btn--sm" data-kunci="${x.NIS}" ${final ? raw('disabled') : ''} aria-pressed="${x.Terkunci === 'YA'}" aria-label="${x.Terkunci === 'YA' ? 'Buka kunci' : 'Kunci'} ${s.Nama}">${ic(x.Terkunci === 'YA' ? 'lock' : 'lock_open')}</button></td>
            <td class="act"><div class="row row--end row--nowrap"><button class="btn btn--ghost btn--sm" data-pindah="${x.NIS}" ${final ? raw('disabled') : ''}>${ic('move_down')}Pindah</button><button class="btn btn--ghost btn--sm" data-tukar="${x.NIS}" ${final ? raw('disabled') : ''}>${ic('swap_horiz')}Tukar</button></div></td></tr>`; })}</tbody></table></div>`
          : html`<div class="pad">${kosong({ ikon: 'event_seat', judul: M.pnp.length ? 'Ruang ini belum berisi peserta' : 'Penempatan belum disusun', teks: M.pnp.length ? '' : 'Pilih urutan pengisian lalu klik Susun Otomatis.' })}</div>`}
      </section>
      ${belum.length && M.pnp.length ? html`<section class="card"><div class="card__head"><span class="card__icon tone--warning">${ic('person_alert')}</span><div><h2 class="card__title">Peserta belum mendapat ruang</h2><p class="card__sub">Misalnya siswa yang ditambahkan setelah penempatan disusun</p></div></div>
        <p class="muted">${belum.slice(0, 30).map((s) => s.Nama + ' (' + s.Kelas + ')').join(', ')}${belum.length > 30 ? ' …' : ''}</p><p class="hint">Klik <b>Susun Otomatis</b> lagi: peserta terkunci tetap di tempatnya, yang belum ditempatkan diisi ke kursi kosong.</p></section>` : ''}`);
  },
  async susun(b) {
    const mode = $('#modeSusun', this.root).value;
    const ada = M.pnp.length;
    if (ada && !(await konfirmasi({ judul: 'Susun ulang penempatan?', teks: 'Peserta yang tidak terkunci akan ditempatkan ulang. Versi sekarang disimpan otomatis dan bisa dipulihkan.', ya: 'Susun ulang', bahaya: true }))) return;
    await sibuk(b, async () => {
      const r = await apiPatch('penempatan.susun', { mode: mode }, { timeout: 180000 });
      toast('sukses', 'Penempatan disusun', r.ringkasan.jumlah + ' peserta ditempatkan.' + (r.ringkasan.perluCetakUlang ? ' ' + r.ringkasan.perluCetakUlang + ' kartu perlu dicetak ulang.' : ''));
      if (r.ringkasan.perluCetakUlang) toast('peringatan', r.ringkasan.perluCetakUlang + ' kartu perlu dicetak ulang', 'Ruang/meja/nomor peserta berubah setelah kartu dicetak.');
      this.gambar();
    });
  },
  async final(b) {
    const jadi = M.ujian.Penempatan_Final !== 'YA';
    if (!(await konfirmasi(jadi ? { judul: 'Tetapkan penempatan final?', teks: 'Seluruh penempatan dikunci. Kartu peserta siap dicetak.', ya: 'Tetapkan final' } : { judul: 'Buka status final?', teks: 'Penempatan bisa diubah lagi. Perubahan pada kartu yang sudah dicetak membuat kartu perlu dicetak ulang.', ya: 'Buka', bahaya: true }))) return;
    await sibuk(b, async () => { await apiPatch('penempatan.final', { final: jadi }); toast('sukses', jadi ? 'Penempatan ditetapkan final' : 'Status final dibuka'); Admin.perbaruiShell(); this.gambar(); });
  },
  async ubah(b, ops) {
    await sibuk(b, async () => {
      try {
        const r = await apiPatch('penempatan.ubah', { ops: ops, versi: (S.data.versi || {}).penempatan });
        if (r.cetakUlang) toast('peringatan', r.cetakUlang + ' kartu perlu dicetak ulang', 'Kartu peserta yang dipindah sudah pernah dicetak.');
        this.gambar();
      } catch (e) {
        if (/diubah admin lain/i.test(e.message)) { toast('peringatan', 'Data diubah admin lain', 'Memuat ulang data terbaru…'); await Admin.segarkan(true); return; }
        throw e;
      }
    });
  },
  pindah(nis) {
    const x = M.pnpByNis[nis], s = M.siswaByNis[nis] || {};
    const m = modal({
      judul: 'Pindahkan ' + (s.Nama || nis), sub: 'Sekarang di ' + ((M.ruangById[x.ID_Ruang] || {}).Nama_Ruang || '-') + ', meja ' + x.Nomor_Meja, lebar: 'sm',
      isi: field('Ruang tujuan', html`<select class="select" id="ruangTujuan">${selectOpsi(M.ruangAktif.filter((r) => r.ID_Ruang !== x.ID_Ruang).map((r) => { const n = M.pnp.filter((y) => y.ID_Ruang === r.ID_Ruang).length; return { v: r.ID_Ruang, l: r.Nama_Ruang + ' (' + n + '/' + r.Kapasitas + ')' + (n >= Number(r.Kapasitas) ? ' — penuh' : '') }; }), '')}</select>`, { hint: 'Peserta ditempatkan di meja kosong pertama dan otomatis dikunci.' }),
      aksi: html`<button class="btn btn--secondary" data-tutup>Batal</button><button class="btn btn--primary" data-ok>${ic('move_down')}Pindahkan</button>`
    });
    $('[data-ok]', m.el).onclick = (e) => { const tujuan = $('#ruangTujuan', m.el).value; m.tutup(); this.ubah(null, [{ jenis: 'pindah', nis: nis, ruang: tujuan }]); };
  },
  tukar(nis) {
    const s = M.siswaByNis[nis] || {};
    const m = modal({
      judul: 'Tukar meja ' + (s.Nama || nis), sub: 'Pilih peserta yang ditukar posisinya', lebar: 'md',
      isi: html`<div class="search">${ic('search')}<input class="input" id="cariTukar" placeholder="Cari nama atau nomor peserta…" autofocus></div><ul class="list list--pick" id="listTukar"></ul>`,
      aksi: html`<button class="btn btn--secondary" data-tutup>Batal</button>`
    });
    const isiList = () => {
      const q = $('#cariTukar', m.el).value.toLowerCase();
      const hasil = M.pnp.filter((x) => x.NIS !== nis).filter((x) => { const y = M.siswaByNis[x.NIS] || {}; return !q || String(y.Nama).toLowerCase().indexOf(q) > -1 || String(x.Nomor_Peserta).toLowerCase().indexOf(q) > -1; }).slice(0, 30);
      setHtml($('#listTukar', m.el), html`${hasil.map((x) => { const y = M.siswaByNis[x.NIS] || {}; return html`<li><button class="list__item list__item--btn" data-pilih="${x.NIS}"><span class="grow"><b>${y.Nama}</b><span class="cell-sub">${x.Nomor_Peserta} · ${y.Kelas}</span></span><span>${(M.ruangById[x.ID_Ruang] || {}).Nama_Ruang} · meja ${x.Nomor_Meja}</span></button></li>`; })}`);
    };
    $('#cariTukar', m.el).oninput = debounce(isiList, 150);
    isiList();
    on(m.el, 'click', '[data-pilih]', (e, b) => { m.tutup(); this.ubah(null, [{ jenis: 'tukar', a: nis, b: b.dataset.pilih }]); });
  }
};

// Riwayat versi (penempatan & jadwal pengawas)
const Riwayat = {
  async buka(jenis) {
    const m = modal({ judul: 'Versi sebelumnya', sub: jenis === 'TUGAS' ? 'Jadwal pengawas' : 'Penempatan peserta', lebar: 'md', isi: html`<div class="stack"><span class="skel" style="height:44px"></span><span class="skel" style="height:44px"></span></div>` });
    try {
      const r = await api('riwayat.list', { jenis: jenis });
      setHtml(m.body, r.data.length ? html`<p class="muted">Versi disimpan otomatis sebelum penyusunan ulang (maksimal 5). Memulihkan juga menyimpan versi saat ini.</p>
        <ul class="list">${r.data.map((v) => html`<li class="list__item"><span class="grow"><b>${v.Keterangan}</b><span class="cell-sub">${waktuLokal(v.Dibuat_Pada)} · ${v.Dibuat_Oleh}</span></span><button class="btn btn--soft btn--sm" data-pulih="${v.ID_Versi}">${ic('restore')}Pulihkan</button></li>`)}</ul>`
        : kosong({ ikon: 'history', judul: 'Belum ada versi tersimpan', teks: 'Versi dibuat otomatis saat menyusun ulang.' }));
      on(m.body, 'click', '[data-pulih]', async (e, b) => {
        if (!(await konfirmasi({ judul: 'Pulihkan versi ini?', teks: 'Data saat ini diganti dengan versi yang dipilih.', ya: 'Pulihkan', bahaya: true }))) return;
        await sibuk(b, async () => { await apiPatch('riwayat.pulihkan', { id: b.dataset.pulih }); m.tutup(); toast('sukses', 'Versi dipulihkan'); Admin.tampil(); });
      });
    } catch (e) { m.tutup(); galat(e); }
  }
};

// ============================================================
// REKAP & LAPORAN (F-15, F-18)
// ============================================================
Hal.rekap = {
  tab: 'guru', q: '',
  render(root, q) {
    this.root = root;
    if (q && q.tab) this.tab = q.tab;
    this.gambar();
    on(root, 'click', '[data-tab]', (e, b) => { this.tab = b.dataset.tab; this.gambar(); });
    on(root, 'input', '[data-q]', debounce((e) => { this.q = e.target.value; this.isi(); }, 200));
    on(root, 'click', '[data-xlsx]', () => this.xlsx());
    on(root, 'click', '[data-cetak-guru]', (e, b) => this.cetakGuru(b));
    on(root, 'click', '[data-cetak-mx]', (e, b) => this.cetakMatriks(b));
    on(root, 'click', '[data-xlsx-ruang]', () => this.xlsxRuang());
  },
  gambar() {
    const tabs = [['guru', 'person', 'Tugas pengawas'], ['matriks', 'grid_view', 'Matriks jadwal'], ['ruang', 'meeting_room', 'Rekap ruang'], ['beban', 'bar_chart', 'Grafik beban']];
    setHtml(this.root, html`${pageHead({ judul: 'Rekap & Laporan', sub: M.ujian ? M.ujian.Nama_Ujian : '' })}
      <div class="tabs" role="tablist">${tabs.map((t) => html`<button class="tab ${this.tab === t[0] ? 'is-active' : ''}" role="tab" aria-selected="${this.tab === t[0]}" data-tab="${t[0]}">${ic(t[1])}${t[2]}</button>`)}</div>
      <div id="isiRekap"></div>`);
    this.isi();
  },
  barisGuru() {
    const per = {};
    M.guru.forEach((g) => { per[g.ID_Guru] = []; });
    M.tugas.forEach((t) => {
      const s = M.sesiById[t.ID_Sesi], r = M.ruangById[t.ID_Ruang];
      if (!s) return;
      [t.ID_Pengawas_1, M.N === 2 ? t.ID_Pengawas_2 : ''].forEach((g) => { if (g && per[g]) per[g].push({ s: s, r: r }); });
    });
    return M.guru.filter((g) => per[g.ID_Guru].length || (g.Aktif !== 'TIDAK' && g.Bisa_Mengawas !== 'TIDAK')).map((g) => {
      const a = per[g.ID_Guru].sort((x, y) => urutSesi(x.s, y.s));
      return { id: g.ID_Guru, nama: g.Nama, nip: g.NIP || '', instansi: g.Asal_Instansi || '', jumlah: a.length,
        rincian: a.map((x) => tglPendek(x.s.Tanggal).replace(/ \d{4}$/, '') + ' S' + x.s.Sesi_Ke + ' ' + ((x.r || {}).Kode_Ruang || (x.r || {}).Nama_Ruang || '')).join('; ') };
    }).sort((a, b) => b.jumlah - a.jumlah || bandingAlami(a.nama, b.nama));
  },
  isi() {
    const el = $('#isiRekap', this.root);
    if (!M.ujian) { setHtml(el, html`<div class="card">${kosong({ ikon: 'event_busy', judul: 'Belum ada ujian aktif' })}</div>`); return; }
    if (this.tab === 'guru') {
      const q = this.q.toLowerCase();
      const data = this.barisGuru().filter((b) => !q || b.nama.toLowerCase().indexOf(q) > -1 || b.nip.indexOf(q) > -1);
      const total = data.reduce((a, b) => a + b.jumlah, 0);
      setHtml(el, html`<div class="card card--flush"><div class="toolbar pad"><div class="search grow">${ic('search')}<input class="input" type="search" data-q value="${this.q}" placeholder="Cari guru…" aria-label="Cari guru"></div>
        <span class="muted">${data.length} guru · ${total} tugas</span>
        <label class="filter filter--sm"><span class="filter__label">Kertas</span><select id="kertasRekap">${selectOpsi(['A4', 'F4'], 'A4')}</select>${ic('expand_more')}</label>
        <button class="btn btn--secondary" data-cetak-guru>${ic('print')}Cetak</button><button class="btn btn--primary" data-xlsx>${ic('download')}Unduh Excel</button></div>
        <div class="table-wrap table-wrap--flat"><table class="table"><thead><tr><th>No</th><th>Nama guru</th><th>NIP</th><th class="num">Jumlah sesi</th><th>Rincian (tanggal · sesi · ruang)</th></tr></thead><tbody>
        ${data.map((b, i) => html`<tr><td>${i + 1}</td><td class="cell-name">${b.nama}</td><td class="num-l">${b.nip || '—'}</td><td class="num"><b>${b.jumlah}</b></td><td class="cell-wrap">${b.rincian || html`<span class="muted">—</span>`}</td></tr>`)}
        </tbody></table></div><div class="card__foot pad-x">Jumlah tugas pada rekap sama dengan isi sheet Tugas_Pengawas untuk ujian aktif.</div></div>`);
    } else if (this.tab === 'matriks') {
      setHtml(el, html`<div class="card"><div class="card__head"><span class="card__icon">${ic('grid_view')}</span><div><h2 class="card__title">Matriks ruang × sesi per tanggal</h2><p class="card__sub">Dicetak landscape, satu tanggal per halaman</p></div></div>
        <fieldset class="field"><legend class="field__label">Tanggal</legend><div class="row">${M.tanggal.map((t) => html`<label class="check check--box"><input type="checkbox" name="mx" value="${t}" checked>${tglTab(t)}</label>`)}</div></fieldset>
        <div class="row mt"><label class="filter filter--sm"><span class="filter__label">Kertas</span><select id="kertasMx">${selectOpsi(['A4', 'F4'], 'A4')}</select>${ic('expand_more')}</label>
          <button class="btn btn--primary" data-cetak-mx ${M.tanggal.length ? '' : raw('disabled')}>${ic('print')}Cetak Matriks</button></div>
        <div class="prev prev--inline mt" id="prevMx"></div></div>`);
      if (M.tanggal.length) Dok.muatAset(Dok.asetDipakai(['DAFTAR_HADIR'])).then(() => { const p = Dok.matriksPengawas([M.tanggal[0]], 'A4'); Dok.pratinjau($('#prevMx', el), p, [297, 210], 0.55); }).catch(() => {});
    } else if (this.tab === 'ruang') {
      const ting = M.tingkat;
      const baris = M.ruangAktif.map((r) => { const isi = M.isiRuang[r.ID_Ruang] || {}; const per = ting.map((t) => (isi[t] || []).length); return { r: r, per: per, total: per.reduce((a, b) => a + b, 0) }; });
      setHtml(el, html`<div class="card card--flush"><div class="toolbar pad"><span class="muted grow">Jumlah peserta per ruang dan tingkat</span><button class="btn btn--primary" data-xlsx-ruang>${ic('download')}Unduh Excel</button></div>
        <div class="table-wrap table-wrap--flat"><table class="table"><thead><tr><th>Ruang</th>${ting.map((t) => html`<th class="num">Kelas ${t}</th>`)}<th class="num">Total</th><th class="num">Kapasitas</th><th>Nomor peserta</th></tr></thead><tbody>
          ${baris.map((b) => { const no = M.pnp.filter((x) => x.ID_Ruang === b.r.ID_Ruang).map((x) => x.Nomor_Peserta).sort(bandingAlami); return html`<tr><td class="cell-name">${b.r.Nama_Ruang}</td>${b.per.map((n) => html`<td class="num">${n || '—'}</td>`)}<td class="num"><b>${b.total}</b></td><td class="num">${b.r.Kapasitas}</td><td class="num-l">${no.length ? no[0] + ' – ' + no[no.length - 1] : '—'}</td></tr>`; })}
          <tr class="row-total"><td>Total</td>${ting.map((t, i) => html`<td class="num">${baris.reduce((a, b) => a + b.per[i], 0)}</td>`)}<td class="num"><b>${baris.reduce((a, b) => a + b.total, 0)}</b></td><td class="num">${baris.reduce((a, b) => a + Number(b.r.Kapasitas), 0)}</td><td></td></tr>
        </tbody></table></div></div>`);
    } else {
      setHtml(el, html`<div class="card" id="grafikRekap"></div>`);
      Hal.dashboard.grafik($('#grafikRekap', el), true);
    }
  },
  xlsx() {
    const data = this.barisGuru();
    unduh(buatXlsx([{ nama: 'Rekap Pengawas', kolom: ['No', 'Nama Guru', 'NIP', 'Asal Instansi', 'Jumlah Sesi', 'Rincian'], baris: data.map((b, i) => [i + 1, b.nama, b.nip, b.instansi, b.jumlah, b.rincian]) },
      { nama: 'Detail Tugas', kolom: ['Tanggal', 'Hari', 'Sesi', 'Jam', 'Ruang', 'Mata Ujian', 'Pengawas 1', 'NIP 1', 'Pengawas 2', 'NIP 2', 'Status'],
        baris: M.tugas.slice().sort((a, b) => urutSesi(M.sesiById[a.ID_Sesi] || {}, M.sesiById[b.ID_Sesi] || {})).map((t) => {
          const s = M.sesiById[t.ID_Sesi] || {}, r = M.ruangById[t.ID_Ruang] || {}, g1 = M.guruById[t.ID_Pengawas_1] || {}, g2 = M.guruById[t.ID_Pengawas_2] || {};
          const ms = M.mapelSesi[t.ID_Sesi] || {}, isi = M.isiRuang[t.ID_Ruang] || {};
          return [s.Tanggal, s.Tanggal ? HARI[tglObj(s.Tanggal).getDay()] : '', Number(s.Sesi_Ke) || '', jamTitik(s.Jam_Mulai) + '-' + jamTitik(s.Jam_Selesai), r.Nama_Ruang || '',
            unik(Object.keys(isi).filter((k) => ms[k]).map((k) => M.namaMapel(ms[k]))).join(', '), g1.Nama || '', g1.NIP || '', g2.Nama || '', g2.NIP || '', t.Status];
        }) }]), 'Rekap Tugas Pengawas.xlsx');
  },
  xlsxRuang() {
    const ting = M.tingkat;
    unduh(buatXlsx([{ nama: 'Rekap Ruang', kolom: ['Ruang', 'Lokasi'].concat(ting.map((t) => 'Kelas ' + t), ['Total', 'Kapasitas']),
      baris: M.ruangAktif.map((r) => { const isi = M.isiRuang[r.ID_Ruang] || {}; const per = ting.map((t) => (isi[t] || []).length); return [r.Nama_Ruang, r.Lokasi || ''].concat(per, [per.reduce((a, b) => a + b, 0), Number(r.Kapasitas)]); }) },
    { nama: 'Penempatan', kolom: ['Nomor Peserta', 'NIS', 'Nama', 'Kelas', 'Ruang', 'Meja', 'Terkunci', 'Kartu Dicetak'],
      baris: M.pnp.slice().sort((a, b) => urutRuang(M.ruangById[a.ID_Ruang] || {}, M.ruangById[b.ID_Ruang] || {}) || Number(a.Nomor_Meja) - Number(b.Nomor_Meja)).map((x) => { const s = M.siswaByNis[x.NIS] || {}; return [x.Nomor_Peserta, x.NIS, s.Nama || '', s.Kelas || '', (M.ruangById[x.ID_Ruang] || {}).Nama_Ruang || '', Number(x.Nomor_Meja), x.Terkunci, x.Kartu_Dicetak_Pada ? waktuLokal(x.Kartu_Dicetak_Pada) : '']; }) }]), 'Rekap Ruang & Penempatan.xlsx');
  },
  cetakGuru(b) {
    return sibuk(b, async () => {
      const k = $('#kertasRekap', this.root).value;
      await Dok.muatAset(Dok.asetDipakai(['DAFTAR_HADIR']));
      const pages = Dok.rekapGuru(this.barisGuru(), k);
      await Dok.cetak(pages, Dok.KERTAS[k]);
      api('cetak.log', { jenis: 'REKAP_GURU', jumlah: pages.length, keterangan: 'Rekap tugas pengawas' }).catch(() => {});
    });
  },
  cetakMatriks(b) {
    return sibuk(b, async () => {
      const tgl = $$('[name=mx]:checked', this.root).map((x) => x.value);
      if (!tgl.length) throw new Error('Pilih minimal satu tanggal.');
      const k = $('#kertasMx', this.root).value;
      await Dok.muatAset(Dok.asetDipakai(['DAFTAR_HADIR']));
      const pages = Dok.matriksPengawas(tgl, k);
      const u = Dok.KERTAS[k];
      await Dok.cetak(pages, [u[1], u[0]]);
      api('cetak.log', { jenis: 'MATRIKS_PENGAWAS', jumlah: pages.length, keterangan: tgl.join(', ') }).catch(() => {});
    });
  }
};

// ============================================================
// PENGGUNA (F-19)
// ============================================================
Hal.pengguna = {
  render(root) {
    this.root = root;
    this.gambar();
    on(root, 'click', '[data-baru]', () => this.form());
    on(root, 'click', '[data-ubah]', (e, b) => this.form((S.data.pengguna || []).find((p) => p.Email === b.dataset.ubah)));
    on(root, 'click', '[data-akun]', (e, b) => sibuk(b, async () => { const r = await apiPatch('guru.buatAkun', {}); toast('sukses', r.jumlah ? r.jumlah + ' akun pengawas dibuat' : 'Tidak ada akun baru', r.jumlah ? '' : 'Semua guru ber-email sudah punya akun.'); this.gambar(); }));
  },
  gambar() {
    const list = (S.data.pengguna || []).slice().sort((a, b) => (a.Peran === b.Peran ? bandingAlami(a.Nama, b.Nama) : a.Peran === 'ADMIN' ? -1 : 1));
    setHtml(this.root, html`${pageHead({ judul: 'Pengguna', sub: list.filter((p) => p.Aktif !== 'TIDAK').length + ' akun aktif',
      alat: html`<button class="btn btn--secondary" data-akun>${ic('group_add')}Buat akun dari data guru</button><button class="btn btn--primary" data-baru>${ic('person_add')}Tambah Pengguna</button>` })}
      <div class="note">${ic('info')}<span>Pengguna masuk dengan <b>akun Google</b> (Gmail pribadi atau akun sekolah) yang emailnya terdaftar di sini. <b>Admin</b> mengelola semua data dan mencetak; <b>Pengawas</b> hanya melihat jadwal dan peserta ruang yang ditugaskan.</span></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Pengguna</th><th>Peran</th><th>Data guru</th><th>Status</th><th>Login terakhir</th><th class="act"><span class="sr">Aksi</span></th></tr></thead><tbody>
        ${list.map((p) => html`<tr class="${p.Aktif === 'TIDAK' ? 'is-dim' : ''}"><td><span class="row row--nowrap">${avatar(p.Nama || p.Email, p.Peran === 'ADMIN' ? 'violet' : 'blue')}<span><span class="cell-name">${p.Nama}</span><span class="cell-sub">${p.Email}</span></span></span></td>
          <td>${p.Peran === 'ADMIN' ? badge('info', 'Admin', 'shield_person') : badge('neutral', 'Pengawas', 'visibility')}</td>
          <td>${p.ID_Guru ? (M.namaGuru(p.ID_Guru) || html`<span class="text-danger">Tidak ditemukan</span>`) : html`<span class="muted">—</span>`}</td>
          <td>${p.Aktif === 'TIDAK' ? badge('neutral', 'Nonaktif') : badge('success', 'Aktif')}</td><td>${p.Login_Terakhir ? waktuLokal(p.Login_Terakhir) : html`<span class="muted">Belum pernah</span>`}</td>
          <td class="act"><button class="btn btn--ghost btn--icon btn--sm" data-ubah="${p.Email}" aria-label="Ubah ${p.Email}">${ic('edit')}</button></td></tr>`)}
      </tbody></table></div>`);
  },
  form(p) {
    const baru = !p;
    p = p || { Peran: 'PENGAWAS', Aktif: 'YA' };
    const m = modal({
      judul: baru ? 'Tambah pengguna' : 'Ubah pengguna', sub: baru ? '' : p.Email, lebar: 'md',
      isi: html`<form class="form-grid" id="fUser">
        ${field('Email Google', html`<input class="input" type="email" name="Email" required value="${p.Email || ''}" ${baru ? '' : raw('readonly')} placeholder="nama@gmail.com">`, { wajib: true, kelas: 'span-2' })}
        ${field('Nama', html`<input class="input" name="Nama" maxlength="120" value="${p.Nama || ''}">`, { kelas: 'span-2' })}
        ${field('Peran', html`<select class="select" name="Peran">${selectOpsi([{ v: 'PENGAWAS', l: 'Pengawas (lihat saja)' }, { v: 'ADMIN', l: 'Admin panitia' }], p.Peran)}</select>`)}
        ${field('Tautkan ke data guru', html`<select class="select" name="ID_Guru">${selectOpsi(M.guru.map((g) => ({ v: g.ID_Guru, l: g.Nama })), p.ID_Guru || '', '— Tidak ditautkan —')}</select>`, { hint: 'Wajib untuk pengawas agar jadwalnya tampil' })}
        <label class="check span-2"><input type="checkbox" name="Aktif" ${p.Aktif !== 'TIDAK' ? raw('checked') : ''}>Akun aktif</label></form>
        <p class="hint">Mengubah peran, tautan guru, atau menonaktifkan akun langsung mengakhiri sesi login pengguna tersebut.</p>`,
      aksi: html`<button class="btn btn--secondary" data-tutup>Batal</button><button class="btn btn--primary" data-simpan>${ic('save')}Simpan</button>`
    });
    const f = $('#fUser', m.el);
    f.elements.ID_Guru.onchange = () => { const g = M.guruById[f.elements.ID_Guru.value]; if (g && !f.elements.Nama.value) f.elements.Nama.value = g.Nama; if (g && baru && !f.elements.Email.value && g.Email) f.elements.Email.value = g.Email; };
    $('[data-simpan]', m.el).onclick = (e) => sibuk(e.currentTarget, async () => {
      const v = nilaiForm(f);
      await apiPatch('pengguna.simpan', { pengguna: Object.assign(v, { Aktif: v.Aktif ? 'YA' : 'TIDAK', baru: baru }) });
      m.tutup(); toast('sukses', 'Pengguna disimpan'); this.gambar();
    });
  }
};

// ============================================================
// LOG AKTIVITAS (F-19)
// ============================================================
Hal.log = {
  data: null, q: '', jenis: '',
  render(root) {
    this.root = root;
    this.gambar();
    this.muat();
    on(root, 'click', '[data-muat]', (e, b) => sibuk(b, () => this.muat()));
    on(root, 'input', '[data-q]', debounce((e) => { this.q = e.target.value; this.isi(); }, 200));
    on(root, 'change', '[data-jenis]', (e, s) => { this.jenis = s.value; this.isi(); });
  },
  gambar() {
    setHtml(this.root, html`${pageHead({ judul: 'Log Aktivitas', sub: '300 aktivitas terakhir', alat: html`<button class="btn btn--secondary" data-muat>${ic('refresh')}Muat ulang</button>` })}
      <div class="card card--flush"><div class="toolbar pad"><div class="search grow">${ic('search')}<input class="input" type="search" data-q placeholder="Cari pengguna atau detail…" value="${this.q}" aria-label="Cari log"></div>
        <label class="filter filter--sm"><span class="filter__label">Jenis</span><select data-jenis>${selectOpsi([{ v: 'LOGIN', l: 'Login' }, { v: 'TUGAS', l: 'Jadwal pengawas' }, { v: 'PENEMPATAN', l: 'Penempatan' }, { v: 'CETAK', l: 'Cetak' }, { v: 'IMPOR', l: 'Impor data' }, { v: 'TEMPLATE', l: 'Template & kop' }], this.jenis, 'Semua')}</select>${ic('expand_more')}</label></div>
        <div id="isiLog">${[1, 2, 3, 4].map(() => html`<div class="pad-x"><span class="skel" style="height:36px;margin-bottom:8px"></span></div>`)}</div></div>`);
  },
  async muat() {
    const r = await api('log.list', { limit: 300 }, { ulang: true });
    this.data = r.data || [];
    this.isi();
  },
  isi() {
    const el = $('#isiLog', this.root);
    if (!el || !this.data) return;
    const q = this.q.toLowerCase(), j = this.jenis;
    const peta = { TEMPLATE: /TEMPLATE|KOP|ASET/, IMPOR: /IMPOR/ };
    const d = this.data.filter((x) => (!j || (peta[j] ? peta[j].test(x.Aksi) : String(x.Aksi).indexOf(j) > -1)) && (!q || (x.Email + ' ' + x.Detail + ' ' + x.Aksi).toLowerCase().indexOf(q) > -1));
    setHtml(el, d.length ? html`<div class="table-wrap table-wrap--flat"><table class="table"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Detail</th></tr></thead><tbody>
      ${d.map((x) => html`<tr><td class="num-l nowrap">${waktuLokal(x.Waktu)}</td><td>${x.Email}</td><td><code>${x.Aksi}</code></td><td class="cell-wrap">${x.Detail}</td></tr>`)}</tbody></table></div>`
      : kosong({ ikon: 'history', judul: 'Tidak ada aktivitas yang cocok' }));
  }
};
