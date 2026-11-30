/**
 * ============================================================
 *  SIMUS — tampilan pengawas (ponsel, F-17) dan layar hasil
 *  verifikasi QR kartu (F-16). Hanya melihat: tanpa ubah data
 *  dan tanpa menu cetak. Server memfilter data per pengawas.
 * ============================================================
 */
'use strict';

const Pengawas = {
  data: null, peserta: {}, foto: {}, q: '',
  async mulai() {
    setHtml($('#app'), html`<div class="mob">
      <header class="appbar"><span class="appbar__logo">${S.logo ? html`<img src="${S.logo}" alt="">` : ic('school')}</span>
        <span class="grow"><span class="appbar__title" id="mobJudul">SIMUS</span><span class="appbar__sub" id="mobSub">Memuat…</span></span>
        <button class="btn btn--ghost btn--icon" data-scan aria-label="Pindai QR kartu peserta">${ic('qr_code_scanner')}</button>
        <button class="btn btn--ghost btn--icon" data-keluar aria-label="Keluar">${ic('logout')}</button></header>
      <main class="mob__main" id="mobView" tabindex="-1"><div class="stack">${[1, 2, 3].map(() => html`<span class="skel" style="height:120px;border-radius:16px"></span>`)}</div></main>
      <nav class="bottomnav" aria-label="Navigasi pengawas">
        <a class="bottomnav__item" href="#/beranda" data-mnav="beranda"><span class="bottomnav__pill">${ic('home')}</span>Beranda</a>
        <a class="bottomnav__item" href="#/jadwal-saya" data-mnav="jadwal-saya"><span class="bottomnav__pill">${ic('event_note')}</span>Jadwal</a>
        <a class="bottomnav__item" href="#/peserta" data-mnav="peserta"><span class="bottomnav__pill">${ic('groups')}</span>Peserta</a>
      </nav></div>`);
    const box = $('.mob', $('#app'));
    on(box, 'click', '[data-keluar]', () => App.keluar());
    on(box, 'click', '[data-scan]', () => Verif.pindai());
    window.onhashchange = () => this.tampil();
    try {
      const r = await api('pengawas.boot', {}, { ulang: true });
      this.data = r.data;
      $('#mobJudul').textContent = this.data.sekolah || 'SIMUS';
      $('#mobSub').textContent = this.data.ujian ? (this.data.ujian.Singkatan || this.data.ujian.Nama_Ujian) + ' ' + (this.data.ujian.Tahun_Pelajaran || '') : 'Belum ada ujian aktif';
      if (!Router.baca().nama) history.replaceState(null, '', '#/beranda');
      this.tampil();
    } catch (e) {
      if (e.code === 'UNAUTHENTICATED') return;
      setHtml($('#mobView'), kosong({ ikon: 'cloud_off', judul: 'Data belum bisa dimuat', teks: e.message, aksi: html`<button class="btn btn--primary" data-ulang>${ic('refresh')}Coba lagi</button>` }));
      $('[data-ulang]').onclick = () => this.mulai();
    }
  },
  tampil() {
    if (!this.data) return;
    const r = Router.baca();
    const nama = ['beranda', 'jadwal-saya', 'peserta'].indexOf(r.nama) > -1 ? r.nama : 'beranda';
    $$('[data-mnav]').forEach((a) => { const on_ = a.dataset.mnav === nama; a.classList.toggle('is-active', on_); if (on_) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const v = $('#mobView');
    const root = document.createElement('div');
    root.className = 'stack';
    v.replaceChildren(root);
    window.scrollTo(0, 0);
    if (nama === 'beranda') this.beranda(root);
    else if (nama === 'jadwal-saya') this.jadwal(root);
    else this.halPeserta(root, r.q);
  },
  zona() { return (this.data && this.data.zonaWaktu) || 'WIB'; },
  tugasHariIni() {
    const t = hariIni();
    return (this.data.tugas || []).filter((x) => x.Tanggal === t);
  },
  berikut() {
    const t = hariIni();
    return (this.data.tugas || []).filter((x) => x.Tanggal > t);
  },
  // Tugas yang sedang/akan berlangsung (untuk pilihan bawaan halaman peserta)
  tugasUtama() {
    const now = new Date(), jam = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const hi = this.tugasHariIni();
    return hi.find((x) => x.Jam_Selesai >= jam) || hi[hi.length - 1] || this.berikut()[0] || (this.data.tugas || [])[0];
  },
  kartuTugas(t, label) {
    return html`<article class="task">
      <div class="task__eyebrow">${ic('assignment_ind')}${label} · Sesi ${t.Sesi_Ke}</div>
      <div class="task__time">${jamTitik(t.Jam_Mulai)}–${jamTitik(t.Jam_Selesai)} <small>${this.zona()}</small></div>
      <div class="task__room">${t.Nama_Ruang}${t.Lokasi ? html` <span class="task__loc">· ${t.Lokasi}</span>` : ''}</div>
      <div class="task__rows">
        <div class="task__row">${ic('menu_book')}${t.mapel.map((m) => m.nama + ' (Kelas ' + m.tingkat + ')').join(', ') || 'Mata ujian belum diatur'}</div>
        <div class="task__row">${ic('groups')}${t.jumlahPeserta} peserta</div>
        <div class="task__row">${ic('handshake')}Rekan: ${t.rekan || '—'}</div>
      </div>
      <a class="btn btn--light btn--block" href="#/peserta?sesi=${encodeURIComponent(t.ID_Sesi)}&ruang=${encodeURIComponent(t.ID_Ruang)}">${ic('photo_library')}Lihat peserta ruang</a>
    </article>`;
  },
  barisTugas(t) {
    return html`<a class="mtask" href="#/peserta?sesi=${encodeURIComponent(t.ID_Sesi)}&ruang=${encodeURIComponent(t.ID_Ruang)}">
      <span class="mtask__date"><b>${tglObj(t.Tanggal).getDate()}</b><small>${BULAN3[tglObj(t.Tanggal).getMonth()]}</small></span>
      <span class="grow"><span class="mtask__title">${t.Nama_Ruang} · Sesi ${t.Sesi_Ke}</span><span class="mtask__sub">${HARI[tglObj(t.Tanggal).getDay()]} · ${jamTitik(t.Jam_Mulai)}–${jamTitik(t.Jam_Selesai)} ${this.zona()}</span>
        <span class="mtask__sub">${t.mapel.map((m) => m.nama).join(', ')}${t.rekan ? ' · bersama ' + t.rekan : ''}</span></span>${ic('chevron_right')}</a>`;
  },
  beranda(root) {
    const p = S.profil || {};
    const hi = this.tugasHariIni(), br = this.berikut();
    const semua = this.data.tugas || [];
    setHtml(root, html`<div class="greet"><span class="greet__hi">Halo,</span><h1 class="greet__name">${p.nama || p.email}</h1><span class="muted">${tglPanjang(hariIni())}</span></div>
      ${!p.idGuru ? html`<div class="banner banner--warning">${ic('link_off')}<span>Akun Anda belum ditautkan ke data guru. Hubungi panitia agar jadwal mengawas tampil.</span></div>` : ''}
      ${!this.data.ujian ? kosong({ ikon: 'event_busy', judul: 'Belum ada ujian aktif', teks: 'Jadwal akan tampil setelah panitia mengaktifkan periode ujian.' })
        : hi.length ? html`<div class="section-label">Tugas hari ini (${hi.length})</div>${hi.map((t) => this.kartuTugas(t, 'Tugas hari ini'))}`
        : html`<div class="card card--soft">${kosong({ ikon: 'free_cancellation', judul: 'Tidak ada tugas hari ini', teks: br.length ? 'Tugas berikutnya tercantum di bawah.' : (semua.length ? 'Semua tugas Anda sudah lewat.' : 'Anda belum dijadwalkan mengawas.') })}</div>`}
      ${br.length ? html`<div class="section-label">Tugas berikutnya</div><div class="stack-sm">${br.slice(0, 3).map((t) => this.barisTugas(t))}</div>${br.length > 3 ? html`<a class="btn btn--secondary btn--block" href="#/jadwal-saya">Lihat semua (${semua.length} tugas)</a>` : ''}` : ''}
      <div class="card card--soft"><div class="row">${ic('qr_code_scanner')}<b>Cek kartu peserta</b></div><p class="muted">Pindai QR pada kartu peserta dengan kamera ponsel atau tombol pindai di kanan atas untuk memastikan kartu asli.</p></div>`);
  },
  jadwal(root) {
    const t = this.data.tugas || [];
    const perTgl = {};
    t.forEach((x) => { (perTgl[x.Tanggal] = perTgl[x.Tanggal] || []).push(x); });
    setHtml(root, html`<h1 class="mob__h1">Jadwal saya</h1><p class="muted">${t.length} tugas mengawas pada periode ini</p>
      ${t.length ? Object.keys(perTgl).sort().map((d) => html`<div class="section-label ${d === hariIni() ? 'section-label--now' : ''}">${tglPanjang(d)}${d === hariIni() ? ' · hari ini' : ''}</div><div class="stack-sm">${perTgl[d].map((x) => this.barisTugas(x))}</div>`)
        : kosong({ ikon: 'event_note', judul: 'Belum ada tugas', teks: 'Jadwal mengawas Anda belum disusun panitia.' })}`);
  },
  async halPeserta(root, q) {
    const tugas = this.data.tugas || [];
    if (!tugas.length) { setHtml(root, html`<h1 class="mob__h1">Peserta ruang</h1>${kosong({ ikon: 'groups', judul: 'Belum ada tugas', teks: 'Daftar peserta hanya tersedia untuk ruang yang ditugaskan kepada Anda.' })}`); return; }
    let t = tugas.find((x) => x.ID_Sesi === q.sesi && x.ID_Ruang === q.ruang) || this.tugasUtama();
    const key = t.ID_Sesi + '|' + t.ID_Ruang;
    setHtml(root, html`<h1 class="mob__h1">Peserta ruang</h1>
      <label class="field"><span class="field__label">Tugas</span><div class="select-wrap"><select class="select" data-pilih-tugas>${selectOpsi(tugas.map((x) => ({ v: x.ID_Sesi + '|' + x.ID_Ruang, l: tglTab(x.Tanggal) + ' · Sesi ' + x.Sesi_Ke + ' · ' + x.Nama_Ruang })), key)}</select>${ic('expand_more')}</div></label>
      <div class="search">${ic('search')}<input class="input" type="search" data-cari placeholder="Cari nama atau nomor peserta…" value="${this.q}" aria-label="Cari peserta"></div>
      <div id="infoPeserta" class="muted"></div>
      <div class="peserta-grid" id="gridPeserta">${[1, 2, 3, 4].map(() => html`<span class="skel" style="aspect-ratio:3/5;border-radius:12px"></span>`)}</div>`);
    $('[data-pilih-tugas]', root).onchange = (e) => { const [s, r] = e.target.value.split('|'); Router.ke('peserta', { sesi: s, ruang: r }); };
    $('[data-cari]', root).oninput = debounce((e) => { this.q = e.target.value; this.gridPeserta(key); }, 150);
    try {
      if (!this.peserta[key]) {
        const r = await api('pengawas.peserta', { idSesi: t.ID_Sesi, idRuang: t.ID_Ruang }, { ulang: true });
        this.peserta[key] = r.data || [];
      }
      this.gridPeserta(key);
      this.muatFoto(key, t);
    } catch (e) {
      if (e.code !== 'UNAUTHENTICATED') setHtml($('#gridPeserta'), kosong({ ikon: 'lock', judul: 'Tidak bisa memuat peserta', teks: e.message }));
    }
  },
  gridPeserta(key) {
    const el = $('#gridPeserta');
    if (!el) return;
    const q = this.q.toLowerCase().trim();
    const list = (this.peserta[key] || []).filter((p) => !q || String(p.Nama).toLowerCase().indexOf(q) > -1 || String(p.Nomor_Peserta).toLowerCase().indexOf(q) > -1);
    const total = (this.peserta[key] || []).length;
    $('#infoPeserta').textContent = (q ? list.length + ' dari ' : '') + total + ' peserta · ' + (this.peserta[key] || []).filter((p) => !p.adaFoto).length + ' tanpa foto';
    setHtml(el, list.length ? html`${list.map((p) => html`<article class="peserta">
        <div class="peserta__photo" data-foto-nis="${p.NIS}">${this.foto[p.NIS] ? html`<img src="${this.foto[p.NIS]}" alt="Foto ${p.Nama}">` : html`<span class="peserta__init">${inisial(p.Nama)}</span>`}
          <span class="peserta__meja" aria-label="Meja ${p.Nomor_Meja}">${String(p.Nomor_Meja).padStart(2, '0')}</span>
          ${!p.adaFoto ? html`<span class="peserta__missing">${badge('warning', 'Tanpa foto', 'no_photography')}</span>` : ''}</div>
        <div class="peserta__body"><span class="peserta__name">${p.Nama}</span><span class="peserta__no">${p.Nomor_Peserta}</span><span class="peserta__no">Kelas ${p.Kelas}</span></div></article>`)}`
      : kosong({ ikon: 'search_off', judul: 'Tidak ada peserta yang cocok' }));
  },
  async muatFoto(key, t) {
    const perlu = (this.peserta[key] || []).filter((p) => p.adaFoto && this.foto[p.NIS] === undefined).map((p) => p.NIS);
    for (let i = 0; i < perlu.length; i += 20) {
      const bag = perlu.slice(i, i + 20);
      try {
        const r = await api('pengawas.foto', { idSesi: t.ID_Sesi, idRuang: t.ID_Ruang, nis: bag }, { ulang: true });
        Object.assign(this.foto, r.data || {});
        bag.forEach((n) => {
          const box = $('[data-foto-nis="' + CSS.escape(n) + '"]');
          if (box && this.foto[n] && !$('img', box)) { const init = $('.peserta__init', box); const img = document.createElement('img'); img.src = this.foto[n]; img.alt = 'Foto peserta'; if (init) init.replaceWith(img); }
        });
      } catch (e) { if (e.code === 'UNAUTHENTICATED') return; }
    }
  }
};

// ============================================================
// VERIFIKASI QR KARTU (admin & pengawas)
// ============================================================
const Verif = {
  async tampil(kode, lanjut) {
    setHtml($('#app'), html`<div class="mob mob--solo"><header class="appbar"><span class="appbar__logo">${ic('verified_user')}</span><span class="grow"><span class="appbar__title">Verifikasi kartu peserta</span><span class="appbar__sub">${(S.profil || {}).email || ''}</span></span></header>
      <main class="mob__main"><div class="stack" id="hasilVerif"><span class="skel" style="height:72px;border-radius:16px"></span><span class="skel" style="height:160px;border-radius:16px"></span></div></main></div>`);
    const el = $('#hasilVerif');
    try {
      const r = await api('qr.verify', { kode: kode }, { ulang: true });
      const d = r.data;
      setHtml(el, d.valid ? html`<section class="verify verify--valid" aria-live="polite">
          <div class="verify__band">${ic('verified')}<div><div class="verify__status">VALID</div><div class="verify__note">Kartu asli · diperiksa pukul ${d.waktu}</div></div></div>
          <div class="verify__body"><div class="verify__photo">${d.foto ? html`<img src="${d.foto}" alt="Foto peserta">` : inisial(d.peserta.Nama)}</div>
            <dl class="dl"><dt>Nama</dt><dd>${d.peserta.Nama}</dd><dt>No. peserta</dt><dd class="num-l">${d.peserta.Nomor_Peserta}</dd><dt>Kelas</dt><dd>${d.peserta.Kelas}</dd><dt>Ruang</dt><dd>${d.peserta.Ruang}</dd><dt>Meja</dt><dd>${d.peserta.Meja}</dd></dl></div>
          <p class="verify__hint">Cocokkan wajah peserta dengan foto di atas.</p></section>`
        : html`<section class="verify verify--invalid" aria-live="assertive"><div class="verify__band">${ic('gpp_bad')}<div><div class="verify__status">TIDAK VALID</div><div class="verify__note">${d.alasan}</div></div></div>
          <p class="verify__hint">Jangan izinkan peserta memakai kartu ini. Laporkan ke panitia.</p></section>`);
    } catch (e) {
      if (e.code === 'UNAUTHENTICATED') return;
      setHtml(el, kosong({ ikon: 'error', judul: 'Verifikasi gagal', teks: e.message }));
    }
    el.insertAdjacentHTML('beforeend', isi_(html`<div class="row"><button class="btn btn--primary grow" data-pindai>${ic('qr_code_scanner')}Pindai kartu lain</button><button class="btn btn--secondary grow" data-lanjut>${ic('home')}Ke aplikasi</button></div>`));
    $('[data-pindai]', el).onclick = () => this.pindai();
    $('[data-lanjut]', el).onclick = () => { history.replaceState(null, '', location.pathname); if (lanjut) lanjut(); else App.masuk(); };
  },
  // Pindai QR dengan kamera (BarcodeDetector bila tersedia), selain itu ketik kode
  async pindai() {
    let stream = null, aktif = true;
    const bisa = 'BarcodeDetector' in window;
    const m = modal({
      judul: 'Pindai QR kartu peserta', lebar: 'sm',
      isi: html`${bisa ? html`<div class="scan"><video playsinline muted class="scan__video"></video><span class="scan__frame" aria-hidden="true"></span></div><p class="hint">Arahkan kamera ke QR di pojok kartu.</p>` : html`<p class="muted">Pemindai di aplikasi tidak didukung peramban ini. Pindai QR dengan aplikasi kamera ponsel, atau tempel tautan/kode di bawah.</p>`}
        ${field('Tautan atau kode kartu', html`<input class="input mono" id="kodeManual" placeholder="https://…?v=… atau kode">`)}`,
      aksi: html`<button class="btn btn--secondary" data-tutup>Tutup</button><button class="btn btn--primary" data-cek>${ic('verified')}Periksa</button>`,
      saatTutup: () => { aktif = false; if (stream) stream.getTracks().forEach((t) => t.stop()); }
    });
    const ambilKode = (s) => { s = String(s || '').trim(); try { const u = new URL(s); return u.searchParams.get('v') || ''; } catch (e) { return s; } };
    const periksa = (k) => { k = ambilKode(k); if (!k) return toast('peringatan', 'Kode kosong'); m.tutup(); this.tampil(k); };
    $('[data-cek]', m.el).onclick = () => periksa($('#kodeManual', m.el).value);
    if (!bisa) return;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      const v = $('video', m.el);
      v.srcObject = stream;
      await v.play();
      const det = new BarcodeDetector({ formats: ['qr_code'] });
      const loop = async () => {
        if (!aktif) return;
        try { const h = await det.detect(v); if (h.length && h[0].rawValue) return periksa(h[0].rawValue); } catch (e) { /* lanjut */ }
        setTimeout(loop, 250);
      };
      loop();
    } catch (e) { toast('peringatan', 'Kamera tidak bisa dibuka', 'Ketik atau tempel kode kartu.'); }
  }
};
