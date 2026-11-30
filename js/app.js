/**
 * ============================================================
 *  SIMUS — boot aplikasi: login Google (Google Identity Services,
 *  ID token diverifikasi di server), akses ditolak, login darurat,
 *  keluar, dan pembukaan tautan QR (?v=kode).
 *  Token sesi disimpan di sessionStorage (hilang saat tab ditutup).
 * ============================================================
 */
'use strict';

const App = {
  konfig: null,

  mulai() {
    // Tautan QR kartu: simpan kodenya dulu, bersihkan URL
    const u = new URL(location.href);
    const v = u.searchParams.get('v');
    if (v) {
      try { sessionStorage.setItem(KUNCI.qr, v); } catch (e) { /* abaikan */ }
      u.searchParams.delete('v');
      history.replaceState(null, '', u.pathname + (u.search || '') + u.hash);
    }
    _saatSesiHabis = () => this.sesiHabis();
    if (Sesi.muat()) this.masuk();
    else this.layarLogin();
  },

  masuk() {
    let qr = '';
    try { qr = sessionStorage.getItem(KUNCI.qr) || ''; sessionStorage.removeItem(KUNCI.qr); } catch (e) { /* abaikan */ }
    document.body.classList.toggle('is-admin', Sesi.admin());
    if (qr) return Verif.tampil(qr, () => this.masuk());
    if (Sesi.admin()) Admin.mulai();
    else Pengawas.mulai();
  },

  async muatKonfig() {
    if (this.konfig) return this.konfig;
    try {
      const r = await api('authConfig', {}, { tanpaToken: true, ulang: true, timeout: 30000 });
      this.konfig = r.data;
      if (r.data.logo) S.logo = r.data.logo;
      if (r.data.namaAplikasi) document.title = r.data.namaAplikasi + (r.data.namaSekolah ? ' · ' + r.data.namaSekolah : '');
    } catch (e) {
      this.konfig = { gagal: e.message };
    }
    return this.konfig;
  },

  async layarLogin(pesan) {
    window.onhashchange = null;
    setHtml($('#app'), html`<div class="login">
      <section class="login__side" aria-hidden="true">
        <div class="login__brand"><span class="brand__logo" id="loginLogoSide">${ic('school')}</span><span><span class="brand__name" id="loginSekolah">SIMUS</span><span class="brand__sub">Sistem Administrasi Ujian Sekolah</span></span></div>
        <div class="login__hero"><h2>Ujian sekolah tertata, tanpa kertas yang tercecer.</h2>
          <ul class="login__points"><li>${ic('event_seat')}Penempatan peserta & nomor meja otomatis</li><li>${ic('assignment_ind')}Jadwal pengawas adil, tanpa bentrok</li><li>${ic('badge')}Kartu peserta berfoto dengan QR verifikasi</li><li>${ic('fact_check')}Daftar hadir & berita acara siap cetak</li></ul></div>
        <div class="login__foot">Data tersimpan di Google Sheets & Drive milik sekolah.</div>
      </section>
      <section class="login__main">
        <div class="login__card card">
          <span class="login__logo" id="loginLogo">${ic('school')}</span>
          <h1 class="login__title" id="loginJudul">Masuk ke SIMUS</h1>
          <p class="login__sub" id="loginSub">Gunakan akun Google yang terdaftar sebagai panitia atau pengawas.</p>
          ${pesan ? html`<div class="banner banner--warning">${ic('info')}<span>${pesan}</span></div>` : ''}
          <div id="gisWrap" class="login__gis"><span class="skel" style="height:44px;width:280px;border-radius:999px"></span></div>
          <div id="loginStatus" class="login__status" role="status"></div>
          <p class="login__note">${ic('lock', 'ms--xs')} Aplikasi hanya membaca nama & email akun Google Anda.</p>
          <button class="link" data-darurat>Masuk darurat (khusus panitia)</button>
        </div>
      </section></div>`);
    on($('.login'), 'click', '[data-darurat]', () => this.loginDarurat());
    const k = await this.muatKonfig();
    if (k.namaSekolah) $('#loginSekolah').textContent = k.namaSekolah;
    if (k.namaAplikasi) $('#loginJudul').textContent = 'Masuk ke ' + k.namaAplikasi;
    if (S.logo) ['#loginLogo', '#loginLogoSide'].forEach((s) => setHtml($(s), html`<img src="${S.logo}" alt="">`));
    const wrap = $('#gisWrap'), st = $('#loginStatus');
    if (k.gagal) {
      setHtml(wrap, '');
      setHtml(st, html`<div class="banner banner--danger">${ic('cloud_off')}<span>${k.gagal}</span></div><button class="btn btn--secondary" data-ulang>${ic('refresh')}Coba lagi</button>`);
      $('[data-ulang]', st).onclick = () => { this.konfig = null; this.layarLogin(); };
      return;
    }
    if (!k.siap || !k.clientId) {
      setHtml(wrap, '');
      setHtml(st, html`<div class="banner banner--warning">${ic('construction')}<span>Server belum siap: isi <b>GOOGLE_CLIENT_ID</b> di Script Properties dan jalankan <b>setupAppEnvironment()</b>. Panitia tetap bisa memakai masuk darurat.</span></div>`);
      return;
    }
    try {
      await this.tungguGis();
      const adaQr = (() => { try { return !!sessionStorage.getItem(KUNCI.qr); } catch (e) { return false; } })();
      google.accounts.id.initialize({
        client_id: k.clientId,
        callback: (resp) => this.saatKredensial(resp && resp.credential),
        auto_select: adaQr,
        cancel_on_tap_outside: true,
        context: 'signin',
        ux_mode: 'popup',
        itp_support: true,
        use_fedcm_for_prompt: true
      });
      setHtml(wrap, '');
      google.accounts.id.renderButton(wrap, { type: 'standard', theme: 'filled_blue', size: 'large', shape: 'pill', text: 'signin_with', logo_alignment: 'left', locale: 'id', width: 300 });
      if (adaQr) google.accounts.id.prompt();
    } catch (e) {
      setHtml(wrap, '');
      setHtml(st, html`<div class="banner banner--danger">${ic('error')}<span>Layanan login Google tidak termuat. Periksa koneksi, nonaktifkan pemblokir iklan untuk situs ini, lalu muat ulang.</span></div>`);
    }
  },

  tungguGis() {
    return new Promise((res, rej) => {
      let n = 0;
      const cek = () => {
        if (window.google && google.accounts && google.accounts.id) return res();
        if (++n > 100) return rej(new Error('GIS tidak termuat'));
        setTimeout(cek, 100);
      };
      cek();
    });
  },

  async saatKredensial(idToken) {
    const st = $('#loginStatus');
    if (!idToken) return;
    if (st) setHtml(st, html`<div class="row row--center"><span class="spin spin--dark"></span>Memeriksa akun…</div>`);
    try {
      const r = await api('login', { idToken: idToken }, { tanpaToken: true, timeout: 45000 });
      Sesi.simpan(r.data.token, r.data.profil);
      this.masuk();
    } catch (e) {
      if (e.code === 'DENIED') return this.layarDitolak(e.res && e.res.email);
      if (st) setHtml(st, html`<div class="banner banner--danger">${ic('error')}<span>${e.message}</span></div>`);
    }
  },

  layarDitolak(email) {
    setHtml($('#app'), html`<div class="denied">
      <div class="denied__card card">
        <span class="denied__art">${ic('no_accounts')}</span>
        <h1 class="denied__title">Akses ditolak</h1>
        <p class="denied__text">Akun <b>${email || 'ini'}</b> belum terdaftar sebagai pengguna SIMUS. Hubungi panitia ujian agar email Anda ditambahkan, atau masuk dengan akun Google lain.</p>
        <div class="row row--center"><button class="btn btn--primary" data-ganti>${ic('switch_account')}Ganti akun Google</button></div>
      </div></div>`);
    $('[data-ganti]').onclick = () => {
      try { google.accounts.id.disableAutoSelect(); } catch (e) { /* abaikan */ }
      this.layarLogin();
    };
  },

  loginDarurat() {
    const m = modal({
      judul: 'Masuk darurat', sub: 'Hanya untuk panitia saat login Google bermasalah', ikon: 'key', nada: 'warning', lebar: 'sm',
      isi: html`<form class="form-grid form-grid--1" id="fDarurat" autocomplete="off">
        ${field('Nama pengguna', html`<input class="input" name="username" required autocomplete="username" autocapitalize="off">`)}
        ${field('Sandi darurat', html`<input class="input" type="password" name="password" required autocomplete="current-password">`)}
        <p class="hint">Setelah 5 kali salah, akses darurat dikunci 15 menit. Sandi dibuat oleh pemilik spreadsheet lewat <code>resetAksesDarurat()</code>.</p></form>`,
      aksi: html`<button class="btn btn--secondary" data-tutup>Batal</button><button class="btn btn--primary" data-masuk>${ic('login')}Masuk</button>`
    });
    const kirim = (e) => sibuk($('[data-masuk]', m.el), async () => {
      const v = nilaiForm($('#fDarurat', m.el));
      if (!v.username || !v.password) throw new Error('Isi nama pengguna dan sandi.');
      const r = await api('loginDarurat', v, { tanpaToken: true });
      Sesi.simpan(r.data.token, r.data.profil);
      m.tutup();
      this.masuk();
    });
    $('[data-masuk]', m.el).onclick = kirim;
    $('#fDarurat', m.el).addEventListener('submit', (e) => { e.preventDefault(); kirim(); });
  },

  keluar() {
    Sesi.hapus();
    try { sessionStorage.removeItem(KUNCI.qr); } catch (e) { /* abaikan */ }
    try { if (window.google && google.accounts) google.accounts.id.disableAutoSelect(); } catch (e) { /* abaikan */ }
    document.body.classList.remove('is-admin');
    history.replaceState(null, '', location.pathname);
    this.layarLogin();
  },

  sesiHabis() {
    if (!S.token) return;
    Sesi.hapus();
    history.replaceState(null, '', location.pathname);
    this.layarLogin('Sesi berakhir. Silakan masuk lagi.');
  }
};

window.addEventListener('DOMContentLoaded', () => App.mulai());
