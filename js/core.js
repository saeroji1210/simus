/**
 * ============================================================
 *  SIMUS — inti frontend: HTML aman, format Indonesia, API,
 *  state + model turunan, router, dialog/toast, gambar, Excel.
 *  Semua data dirender lewat html`` yang otomatis meng-escape.
 * ============================================================
 */
'use strict';

const APP_VERSI = '1.0.0';

// ============================================================
// HTML AMAN — setiap nilai di-escape kecuali dibungkus raw()
// ============================================================
class Aman { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = (s) => new Aman(String(s == null ? '' : s));
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function isi_(v) {
  if (v instanceof Aman) return v.s;
  if (Array.isArray(v)) return v.map(isi_).join('');
  if (v === null || v === undefined || v === false) return '';
  return esc(v);
}
function html(str, ...vals) {
  let out = str[0];
  for (let i = 0; i < vals.length; i++) out += isi_(vals[i]) + str[i + 1];
  return new Aman(out);
}

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
function on(root, ev, sel, fn) {
  root.addEventListener(ev, (e) => {
    const t = e.target.closest(sel);
    if (t && root.contains(t)) fn(e, t);
  });
}
function setHtml(el, h) { el.innerHTML = isi_(h); return el; }
const ic = (nama, cls) => raw('<span class="ms' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + nama + '</span>');
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms || 250); }; };
const peta = (arr, key) => { const o = {}; (arr || []).forEach((x) => { o[x[key]] = x; }); return o; };
const unik = (arr) => Array.from(new Set(arr));
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
const bandingAlami = (a, b) => String(a || '').localeCompare(String(b || ''), 'id', { numeric: true, sensitivity: 'base' });

// ============================================================
// FORMAT INDONESIA
// ============================================================
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BULAN3 = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function tglObj(ymd) {
  const m = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}
function ymd(d) {
  d = d || new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
const hariIni = () => ymd(new Date());
function tglPanjang(s) { const d = tglObj(s); return d ? HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear() : ''; }
function tglSaja(s) { const d = tglObj(s); return d ? d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear() : ''; }
function tglPendek(s) { const d = tglObj(s); return d ? d.getDate() + ' ' + BULAN3[d.getMonth()] + ' ' + d.getFullYear() : ''; }
function tglTab(s) { const d = tglObj(s); return d ? HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN3[d.getMonth()] : ''; }
function rentangTgl(a, b) {
  const x = tglObj(a), y = tglObj(b);
  if (!x) return '';
  if (!y || a === b) return tglPendek(a);
  if (x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth()) return x.getDate() + '–' + y.getDate() + ' ' + BULAN3[y.getMonth()] + ' ' + y.getFullYear();
  return tglPendek(a) + ' – ' + tglPendek(b);
}
const jamTitik = (j) => String(j || '').replace(':', '.');
const angka = (n) => Number(n || 0).toLocaleString('id-ID');
const persen = (a, b) => (b ? Math.round((a / b) * 100) : 0);
function waktuLokal(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return String(iso);
  return d.getDate() + ' ' + BULAN3[d.getMonth()] + ' ' + d.getFullYear() + ', ' + String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0');
}
function terbilang(n) {
  n = Math.floor(Math.abs(Number(n) || 0));
  const s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  const f = (x) => {
    if (x < 12) return s[x];
    if (x < 20) return f(x - 10) + ' belas';
    if (x < 100) return f(Math.floor(x / 10)) + ' puluh' + (x % 10 ? ' ' + f(x % 10) : '');
    if (x < 200) return 'seratus' + (x - 100 ? ' ' + f(x - 100) : '');
    if (x < 1000) return f(Math.floor(x / 100)) + ' ratus' + (x % 100 ? ' ' + f(x % 100) : '');
    if (x < 2000) return 'seribu' + (x - 1000 ? ' ' + f(x - 1000) : '');
    if (x < 1e6) return f(Math.floor(x / 1000)) + ' ribu' + (x % 1000 ? ' ' + f(x % 1000) : '');
    if (x < 1e9) return f(Math.floor(x / 1e6)) + ' juta' + (x % 1e6 ? ' ' + f(x % 1e6) : '');
    return String(x);
  };
  return n === 0 ? 'nol' : f(n).replace(/\s+/g, ' ').trim();
}
// Inisial nama tanpa gelar (Drs., S.Pd, M.Pd, dll.)
function inisial(nama) {
  const kata = String(nama || '').split(/[\s,]+/).filter((w) => w && !/\./.test(w) && /^[A-Za-z]/.test(w));
  return ((kata[0] || '?')[0] + ((kata[1] || '')[0] || '')).toUpperCase();
}
function namaSingkat(nama) {
  const n = String(nama || '').split(',')[0].trim();
  return n.length > 26 ? n.slice(0, 25) + '…' : n;
}
// "12 Mei 2012", "12/05/2012", "2012-05-12" → yyyy-mm-dd (selain itu dikembalikan apa adanya)
function normTanggal(v) {
  const s = String(v || '').trim();
  if (!s || /^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (m) {
    const b = BULAN.findIndex((x) => x.toLowerCase().startsWith(m[2].toLowerCase().slice(0, 3)));
    if (b > -1) return m[3] + '-' + String(b + 1).padStart(2, '0') + '-' + m[1].padStart(2, '0');
  }
  return s;
}

// ============================================================
// SESI LOGIN & STATE
// ============================================================
const KUNCI = { token: 'simus_token', profil: 'simus_profil', data: 'simus_data', qr: 'simus_qr' };
const S = { token: '', profil: null, data: {}, foto: {}, aset: {}, siap: false };

const Sesi = {
  muat() {
    try {
      S.token = sessionStorage.getItem(KUNCI.token) || '';
      S.profil = JSON.parse(sessionStorage.getItem(KUNCI.profil) || 'null');
    } catch (e) { S.token = ''; S.profil = null; }
    if (S.profil && S.profil.exp && S.profil.exp < Date.now()) this.hapus();
    return !!(S.token && S.profil);
  },
  simpan(token, profil) {
    S.token = token; S.profil = profil;
    try { sessionStorage.setItem(KUNCI.token, token); sessionStorage.setItem(KUNCI.profil, JSON.stringify(profil)); } catch (e) { /* mode privat */ }
  },
  hapus() {
    S.token = ''; S.profil = null; S.data = {}; S.foto = {}; S.aset = {};
    try { [KUNCI.token, KUNCI.profil, KUNCI.data].forEach((k) => sessionStorage.removeItem(k)); } catch (e) { /* abaikan */ }
  },
  admin() { return !!(S.profil && S.profil.role === 'ADMIN'); }
};

// Cache data admin per tab (sessionStorage, bukan localStorage, karena berisi data pribadi siswa)
const Cache = {
  simpan() {
    try { sessionStorage.setItem(KUNCI.data, JSON.stringify({ t: Date.now(), d: S.data })); } catch (e) { /* kuota penuh: abaikan */ }
  },
  muat() {
    try {
      const c = JSON.parse(sessionStorage.getItem(KUNCI.data) || 'null');
      return c && c.d ? c : null;
    } catch (e) { return null; }
  }
};

// ============================================================
// API — fetch POST text/plain (tanpa preflight CORS)
// ============================================================
let _saatSesiHabis = null;
async function api(action, body, opt) {
  opt = opt || {};
  if (typeof GAS_URL === 'undefined' || !GAS_URL || /GANTI_DENGAN/.test(GAS_URL)) {
    throw new Error('Alamat server belum diatur. Isi GAS_URL di js/config.js.');
  }
  const payload = Object.assign({ action: action }, body || {});
  if (S.token && !opt.tanpaToken) payload.token = S.token;
  let percobaan = 0, res;
  while (true) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), opt.timeout || 90000);
    try {
      const r = await fetch(GAS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
        redirect: 'follow'
      });
      const teks = await r.text();
      try { res = JSON.parse(teks); } catch (e) { throw new Error('Respons server tidak dikenali. Periksa deployment Apps Script (akses: Anyone).'); }
      break;
    } catch (e) {
      clearTimeout(t);
      const putus = e.name === 'AbortError' || e instanceof TypeError;
      // Aksi baca boleh dicoba ulang sekali (jaringan ponsel sering putus sesaat)
      if (putus && opt.ulang && percobaan++ < 1) { await tunggu(800); continue; }
      if (e.name === 'AbortError') throw new Error('Server terlalu lama merespons. Coba lagi.');
      if (e instanceof TypeError) throw new Error('Koneksi gagal. Periksa internet Anda lalu coba lagi.');
      throw e;
    } finally { clearTimeout(t); }
  }
  if (!res.success) {
    if (res.code === 'UNAUTHENTICATED' && _saatSesiHabis) _saatSesiHabis();
    const err = new Error(res.message || 'Permintaan gagal.');
    err.code = res.code; err.res = res;
    throw err;
  }
  return res;
}
// Aksi tulis admin: server mengembalikan koleksi yang berubah → gabungkan ke state
async function apiPatch(action, body, opt) {
  const res = await api(action, body, opt);
  if (res.data && typeof res.data === 'object' && !Array.isArray(res.data)) {
    Object.keys(res.data).forEach((k) => { if (KUNCI_DATA.indexOf(k) > -1) S.data[k] = res.data[k]; });
    M.bangun();
    Cache.simpan();
  }
  return res;
}
const KUNCI_DATA = ['pengaturan', 'ujianList', 'ujianAktif', 'siswa', 'guru', 'ruang', 'mapel', 'sesi', 'jadwalMapel',
  'penempatan', 'tugas', 'ketidaksediaan', 'kop', 'template', 'pengguna', 'versi'];

// ============================================================
// MODEL TURUNAN (indeks & aturan yang sama dengan server)
// ============================================================
const urutSesi = (a, b) => String(a.Tanggal).localeCompare(String(b.Tanggal)) || (Number(a.Sesi_Ke) - Number(b.Sesi_Ke));
const urutRuang = (a, b) => (Number(a.Urutan) || 0) - (Number(b.Urutan) || 0);

const M = {
  bangun() {
    const d = S.data;
    this.p = d.pengaturan || {};
    this.ujian = d.ujianAktif || null;
    this.tingkat = this.ujian ? String(this.ujian.Tingkat_Peserta || '').split(',').filter(Boolean) : [];
    this.N = Number(this.p.JUMLAH_PENGAWAS_PER_RUANG) === 1 ? 1 : 2;
    this.larang = this.p.LARANG_MAPEL_SENDIRI !== 'TIDAK';
    this.maksHari = Number(this.p.MAKS_TUGAS_PER_HARI) || 2;
    this.siswa = d.siswa || [];
    this.siswaByNis = peta(this.siswa, 'NIS');
    this.guru = (d.guru || []).slice().sort((a, b) => bandingAlami(a.Nama, b.Nama));
    this.guruById = peta(this.guru, 'ID_Guru');
    this.ruang = (d.ruang || []).slice().sort(urutRuang);
    this.ruangById = peta(this.ruang, 'ID_Ruang');
    this.ruangAktif = this.ruang.filter((r) => r.Aktif !== 'TIDAK');
    this.mapel = d.mapel || [];
    this.mapelByKode = peta(this.mapel, 'Kode_Mapel');
    this.mapelSlot = {};
    this.mapel.forEach((m, i) => { this.mapelSlot[m.Kode_Mapel] = i < 6 ? i + 1 : 0; });
    this.sesi = (d.sesi || []).slice().sort(urutSesi);
    this.sesiById = peta(this.sesi, 'ID_Sesi');
    this.tanggal = unik(this.sesi.map((s) => s.Tanggal));
    this.mapelSesi = {};
    (d.jadwalMapel || []).forEach((j) => { (this.mapelSesi[j.ID_Sesi] = this.mapelSesi[j.ID_Sesi] || {})[String(j.Tingkat)] = j.Kode_Mapel; });
    this.pnp = d.penempatan || [];
    this.pnpByNis = peta(this.pnp, 'NIS');
    // isiRuang[ID_Ruang][tingkat] = [penempatan urut meja]
    this.isiRuang = {};
    this.pnp.slice().sort((a, b) => Number(a.Nomor_Meja) - Number(b.Nomor_Meja)).forEach((x) => {
      const s = this.siswaByNis[x.NIS];
      if (!s) return;
      const o = this.isiRuang[x.ID_Ruang] = this.isiRuang[x.ID_Ruang] || {};
      (o[String(s.Tingkat)] = o[String(s.Tingkat)] || []).push(x);
    });
    this.tugas = d.tugas || [];
    this.tugasByKey = {};
    this.tugas.forEach((t) => { this.tugasByKey[t.ID_Sesi + '|' + t.ID_Ruang] = t; });
    this.tdk = indeksTidakSedia(d.ketidaksediaan || []);
    this.peserta = this.siswa.filter((s) => s.Aktif !== 'TIDAK' && this.tingkat.indexOf(String(s.Tingkat)) > -1);
    this.ver = (this.ver || 0) + 1;
  },
  namaMapel(k) { const m = this.mapelByKode[k]; return m ? m.Nama_Mapel : k; },
  chipMapel(k, tingkat, kecil) {
    const slot = this.mapelSlot[k];
    const label = (this.mapelByKode[k] ? (this.mapelByKode[k].Singkatan || this.mapelByKode[k].Nama_Mapel) : k) + (tingkat ? ' · Kls ' + tingkat : '');
    return html`<span class="chip chip--${slot || 0}${kecil ? ' chip--sm' : ''}" title="${this.namaMapel(k)}">${label}</span>`;
  },
  namaGuru(id) { const g = this.guruById[id]; return g ? g.Nama : ''; },
  // Ruang–sesi yang butuh pengawas (sama dengan kebutuhanPengawas_ di server)
  kebutuhan() {
    const out = [];
    this.sesi.forEach((s) => {
      const ms = this.mapelSesi[s.ID_Sesi] || {};
      this.ruangAktif.forEach((r) => {
        const ts = Object.keys(this.isiRuang[r.ID_Ruang] || {}).filter((t) => ms[t]).sort();
        if (!ts.length) return;
        const mapel = [];
        ts.forEach((t) => { if (mapel.indexOf(ms[t]) === -1) mapel.push(ms[t]); });
        out.push({ sesi: s, ruang: r, mapel: mapel, tingkat: ts });
      });
    });
    return out;
  },
  // Peserta di ruang pada sesi (hanya tingkat yang ujian di sesi itu)
  pesertaRuangSesi(idRuang, idSesi, tingkat) {
    const ms = this.mapelSesi[idSesi] || {};
    const isi = this.isiRuang[idRuang] || {};
    let out = [];
    Object.keys(isi).forEach((t) => { if (ms[t] && (!tingkat || String(tingkat) === t)) out = out.concat(isi[t]); });
    return out.sort((a, b) => Number(a.Nomor_Meja) - Number(b.Nomor_Meja));
  }
};

function indeksTidakSedia(list) {
  const o = {};
  (list || []).forEach((x) => {
    const s = x.Sesi_Ke === '' || x.Sesi_Ke === null || x.Sesi_Ke === undefined ? '*' : String(Number(x.Sesi_Ke));
    o[x.ID_Guru + '|' + x.Tanggal + '|' + s] = x.Alasan || 'Tidak bersedia';
  });
  return o;
}
function tidakSedia(idx, idGuru, sesi) {
  return idx[idGuru + '|' + sesi.Tanggal + '|*'] || idx[idGuru + '|' + sesi.Tanggal + '|' + String(Number(sesi.Sesi_Ke))] || '';
}
function ampuGuru(g) {
  const o = {};
  String((g && g.Mapel_Diampu) || '').split(',').forEach((m) => { m = m.trim().toUpperCase(); if (m) o[m] = true; });
  return o;
}
// Periksa daftar tugas (sama dengan periksaTugas_ di server)
function periksaTugas(list) {
  const N = M.N;
  const needs = {};
  M.kebutuhan().forEach((n) => { needs[n.sesi.ID_Sesi + '|' + n.ruang.ID_Ruang] = n; });
  const perSesi = {}, total = {}, hari = {};
  const bentrok = [], peringatan = [];
  list.forEach((t) => {
    const s = M.sesiById[t.ID_Sesi];
    if (!s) return;
    [t.ID_Pengawas_1, N === 2 ? t.ID_Pengawas_2 : ''].forEach((g) => {
      if (!g) return;
      const k = t.ID_Sesi + '|' + g;
      (perSesi[k] = perSesi[k] || []).push(t.ID_Ruang);
      total[g] = (total[g] || 0) + 1;
      hari[g + '|' + s.Tanggal] = (hari[g + '|' + s.Tanggal] || 0) + 1;
    });
  });
  Object.keys(perSesi).forEach((k) => {
    if (perSesi[k].length > 1) { const p = k.split('|'); bentrok.push({ ID_Sesi: p[0], ID_Guru: p[1], ruang: perSesi[k] }); }
  });
  list.forEach((t) => {
    const s = M.sesiById[t.ID_Sesi];
    if (!s) return;
    const n = needs[t.ID_Sesi + '|' + t.ID_Ruang];
    [t.ID_Pengawas_1, N === 2 ? t.ID_Pengawas_2 : ''].forEach((g) => {
      if (!g) return;
      const gr = M.guruById[g];
      if (!gr) return;
      if (M.larang && n) {
        const a = ampuGuru(gr);
        const m = n.mapel.filter((x) => a[x]);
        if (m.length) peringatan.push({ ID_Sesi: t.ID_Sesi, ID_Ruang: t.ID_Ruang, ID_Guru: g, jenis: 'MAPEL', pesan: gr.Nama + ' mengampu ' + m.join(', ') });
      }
      const al = tidakSedia(M.tdk, g, s);
      if (al) peringatan.push({ ID_Sesi: t.ID_Sesi, ID_Ruang: t.ID_Ruang, ID_Guru: g, jenis: 'TIDAK_BERSEDIA', pesan: gr.Nama + ' tidak bersedia (' + al + ')' });
      if ((hari[g + '|' + s.Tanggal] || 0) > M.maksHari) peringatan.push({ ID_Sesi: t.ID_Sesi, ID_Ruang: t.ID_Ruang, ID_Guru: g, jenis: 'BATAS_HARI', pesan: gr.Nama + ' melebihi ' + M.maksHari + ' tugas per hari' });
      if (gr.Maks_Tugas && total[g] > Number(gr.Maks_Tugas)) peringatan.push({ ID_Sesi: t.ID_Sesi, ID_Ruang: t.ID_Ruang, ID_Guru: g, jenis: 'BATAS_TOTAL', pesan: gr.Nama + ' melebihi batas ' + gr.Maks_Tugas + ' tugas' });
    });
  });
  return { bentrok: bentrok, peringatan: peringatan, total: total, hari: hari };
}
// Beban per guru pengawas (yang bisa mengawas) dari daftar tugas
function hitungBeban(list) {
  const b = {};
  M.guru.filter((g) => g.Aktif !== 'TIDAK' && g.Bisa_Mengawas !== 'TIDAK').forEach((g) => { b[g.ID_Guru] = 0; });
  (list || M.tugas).forEach((t) => {
    [t.ID_Pengawas_1, M.N === 2 ? t.ID_Pengawas_2 : ''].forEach((g) => { if (g) b[g] = (b[g] || 0) + 1; });
  });
  return b;
}

// ============================================================
// ROUTER (hash): #/halaman?kunci=nilai
// ============================================================
const Router = {
  rute: {},
  daftar(nama, def) { this.rute[nama] = def; },
  baca() {
    const h = location.hash.replace(/^#\/?/, '');
    const [nama, qs] = h.split('?');
    const q = {};
    new URLSearchParams(qs || '').forEach((v, k) => { q[k] = v; });
    return { nama: nama || '', q: q };
  },
  ke(nama, q) {
    const qs = q ? new URLSearchParams(q).toString() : '';
    const target = '#/' + nama + (qs ? '?' + qs : '');
    if (location.hash === target) this.saatBerubah && this.saatBerubah();
    else location.hash = target;
  },
  saatBerubah: null
};

// ============================================================
// UI: toast, dialog, drawer, progres, tombol sibuk
// ============================================================
const NADA_TOAST = { sukses: ['check_circle', 'success'], galat: ['error', 'danger'], info: ['info', 'info'], peringatan: ['warning', 'warning'] };
function toast(jenis, judul, teks, ms) {
  const box = $('#toasts');
  if (!box) return;
  const n = NADA_TOAST[jenis] || NADA_TOAST.info;
  const el = document.createElement('div');
  el.className = 'toast tone--' + n[1];
  el.setAttribute('role', jenis === 'galat' ? 'alert' : 'status');
  setHtml(el, html`<span class="toast__icon">${ic(n[0])}</span>
    <div class="toast__body"><div class="toast__title">${judul}</div>${teks ? html`<div class="toast__text">${teks}</div>` : ''}</div>
    <button class="btn btn--ghost btn--icon btn--sm" aria-label="Tutup notifikasi">${ic('close')}</button>`);
  const tutup = () => { el.classList.add('is-out'); setTimeout(() => el.remove(), 200); };
  el.querySelector('button').onclick = tutup;
  box.appendChild(el);
  const semua = box.querySelectorAll('.toast:not(.is-out)');
  if (semua.length > 3) semua[0].remove();
  setTimeout(tutup, ms || (jenis === 'galat' ? 7000 : 4500));
}
function galat(e, judul) {
  console.error(e);
  toast('galat', judul || 'Gagal', (e && e.message) || String(e));
}

function modal(o) {
  const d = document.createElement('dialog');
  d.className = 'dlg dlg--' + (o.lebar || 'md') + (o.kelas ? ' ' + o.kelas : '');
  setHtml(d, html`<div class="dlg__head">
      ${o.ikon ? html`<span class="dlg__icon tone--${o.nada || 'info'}">${ic(o.ikon)}</span>` : ''}
      <div class="dlg__titles"><h2 class="dlg__title">${o.judul || ''}</h2>${o.sub ? html`<p class="dlg__sub">${o.sub}</p>` : ''}</div>
      ${o.tanpaTutup ? '' : html`<button type="button" class="btn btn--ghost btn--icon" data-tutup aria-label="Tutup">${ic('close')}</button>`}
    </div>
    <div class="dlg__body">${o.isi || ''}</div>
    ${o.aksi ? html`<div class="dlg__foot">${o.aksi}</div>` : ''}`);
  document.body.appendChild(d);
  const api_ = {
    el: d,
    body: d.querySelector('.dlg__body'),
    tutup(nilai) { if (d.open) d.close(); d.remove(); if (o.saatTutup) o.saatTutup(nilai); }
  };
  d.addEventListener('cancel', (e) => { if (o.tanpaTutup) e.preventDefault(); else { e.preventDefault(); api_.tutup(); } });
  on(d, 'click', '[data-tutup]', () => api_.tutup());
  d.showModal();
  const f = d.querySelector('[autofocus], .dlg__body input, .dlg__body select, .dlg__body textarea');
  if (f) f.focus();
  return api_;
}
function konfirmasi(o) {
  return new Promise((resolve) => {
    let hasil = false;
    const m = modal({
      judul: o.judul, ikon: o.ikon || (o.bahaya ? 'warning' : 'help'), nada: o.bahaya ? 'danger' : 'info', lebar: 'sm',
      isi: html`<div class="dlg__text">${o.teks || ''}</div>${o.isi || ''}`,
      aksi: html`<button type="button" class="btn btn--secondary" data-tutup>${o.tidak || 'Batal'}</button>
        <button type="button" class="btn ${o.bahaya ? 'btn--danger' : 'btn--primary'}" data-ya>${o.ya || 'Ya, lanjutkan'}</button>`,
      saatTutup: () => resolve(hasil)
    });
    m.el.querySelector('[data-ya]').onclick = () => { hasil = true; m.tutup(); };
  });
}
function drawer(o) {
  const m = modal(Object.assign({}, o, { kelas: 'dlg--drawer', lebar: o.lebar || 'drawer' }));
  return m;
}
function progres(judul, teks) {
  const m = modal({
    judul: judul, lebar: 'sm', tanpaTutup: true,
    isi: html`<div class="prog"><div class="prog__bar"><div class="prog__fill" style="width:0%"></div></div>
      <div class="prog__text" aria-live="polite">${teks || 'Memproses…'}</div></div>`
  });
  return {
    set(p, t) {
      m.body.querySelector('.prog__fill').style.width = Math.max(0, Math.min(100, p)) + '%';
      if (t !== undefined) m.body.querySelector('.prog__text').textContent = t;
    },
    tutup() { m.tutup(); }
  };
}
// Jalankan aksi dengan tombol nonaktif + spinner (mencegah klik ganda)
async function sibuk(btn, fn) {
  if (btn && btn.disabled) return;
  const isi = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.classList.add('is-loading'); btn.insertAdjacentHTML('afterbegin', '<span class="spin" aria-hidden="true"></span>'); }
  try { return await fn(); }
  catch (e) { galat(e); return undefined; }
  finally { if (btn && btn.isConnected) { btn.disabled = false; btn.classList.remove('is-loading'); btn.innerHTML = isi; } }
}

// ============================================================
// KOMPONEN KECIL
// ============================================================
function pageHead(o) {
  return html`<header class="pagehead">
    <div class="pagehead__titles">
      <div class="eyebrow">${o.eyebrow || 'SIMUS'}${o.sorot ? html` <span class="eyebrow__dot">•</span> <b>${o.sorot}</b>` : ''}</div>
      <div class="pagehead__title"><h1 class="pagehead__h1">${o.judul}</h1>${o.sub ? html`<span class="pagehead__sub">${o.sub}</span>` : ''}</div>
    </div>
    <div class="pagehead__tools">${o.alat || ''}</div>
  </header>`;
}
const badge = (nada, teks, ikon) => html`<span class="badge badge--${nada}">${ikon ? ic(ikon) : ''}${teks}</span>`;
const avatar = (nama, nada, ukuran) => html`<span class="avatar tone--${nada || 'blue'}${ukuran ? ' avatar--' + ukuran : ''}" aria-hidden="true">${inisial(nama)}</span>`;
function kosong(o) {
  return html`<div class="empty">
    <span class="empty__art">${ic(o.ikon || 'inbox')}</span>
    <div class="empty__title">${o.judul}</div>
    ${o.teks ? html`<p class="empty__text">${o.teks}</p>` : ''}
    ${o.aksi || ''}
  </div>`;
}
function skeletonHalaman() {
  return html`<div class="skel-page">
    <span class="skel" style="width:240px;height:36px"></span>
    <div class="kpis">${[1, 2, 3, 4, 5].map(() => html`<span class="skel" style="height:104px;border-radius:16px"></span>`)}</div>
    <span class="skel" style="height:220px;border-radius:16px"></span>
    <span class="skel" style="height:320px;border-radius:16px"></span>
  </div>`;
}
function selectOpsi(list, nilai, kosongLabel) {
  return html`${kosongLabel !== undefined ? html`<option value="">${kosongLabel}</option>` : ''}${list.map((o) => {
    const v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o;
    return html`<option value="${v}" ${String(v) === String(nilai) ? raw('selected') : ''}>${l}</option>`;
  })}`;
}
function pager(hal, total, perHal) {
  const jml = Math.max(1, Math.ceil(total / perHal));
  const a = total ? (hal - 1) * perHal + 1 : 0, b = Math.min(total, hal * perHal);
  return html`<div class="pager">
    <span>Menampilkan <b>${angka(a)}–${angka(b)}</b> dari <b>${angka(total)}</b></span>
    <div class="pager__btns">
      <button class="btn btn--secondary btn--sm" data-hal="${hal - 1}" ${hal <= 1 ? raw('disabled') : ''}>${ic('chevron_left')}Sebelumnya</button>
      <span class="pager__pos">Halaman ${hal} dari ${jml}</span>
      <button class="btn btn--secondary btn--sm" data-hal="${hal + 1}" ${hal >= jml ? raw('disabled') : ''}>Berikutnya${ic('chevron_right')}</button>
    </div>
  </div>`;
}
// Baca nilai form ke objek berdasarkan atribut name
function nilaiForm(root) {
  const o = {};
  $$('[name]', root).forEach((el) => {
    if (el.type === 'checkbox') o[el.name] = el.checked;
    else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
    else o[el.name] = el.value;
  });
  return o;
}
function field(label, input, o) {
  o = o || {};
  return html`<label class="field${o.kelas ? ' ' + o.kelas : ''}"><span class="field__label">${label}${o.wajib ? html`<span class="req" aria-hidden="true">*</span>` : ''}</span>${input}${o.hint ? html`<span class="hint">${o.hint}</span>` : ''}</label>`;
}

// ============================================================
// GAMBAR: baca berkas, kompres foto 3:4, kecilkan logo
// ============================================================
function bacaDataUrl(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(new Error('Gagal membaca berkas ' + file.name));
    r.readAsDataURL(file);
  });
}
function muatGambar(src) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('Berkas bukan gambar yang valid.'));
    i.src = src;
  });
}
// crop: {x,y,w,h} dalam piksel sumber; tanpa crop → potong tengah rasio 3:4
async function kompresFoto(src, crop, opt) {
  opt = Object.assign({ w: 300, h: 400, maks: 50 * 1024 }, opt || {});
  const img = typeof src === 'string' ? await muatGambar(src) : src;
  const sw = img.naturalWidth || img.videoWidth || img.width, sh = img.naturalHeight || img.videoHeight || img.height;
  let c = crop;
  if (!c) {
    const r = opt.w / opt.h;
    if (sw / sh > r) { const w = sh * r; c = { x: (sw - w) / 2, y: 0, w: w, h: sh }; }
    else { const h = sw / r; c = { x: 0, y: (sh - h) / 2, w: sw, h: h }; }
  }
  const cv = document.createElement('canvas');
  cv.width = opt.w; cv.height = opt.h;
  const g = cv.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, opt.w, opt.h);
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, c.x, c.y, c.w, c.h, 0, 0, opt.w, opt.h);
  let q = 0.86, out = cv.toDataURL('image/jpeg', q);
  while (out.length * 0.75 > opt.maks && q > 0.35) { q -= 0.08; out = cv.toDataURL('image/jpeg', q); }
  return out;
}
// Logo/ttd/stempel: PNG tetap PNG (transparan), sisi terpanjang ≤ maksPx
async function kecilkanGambar(file, maksPx) {
  if (!/^image\/(png|jpeg)$/.test(file.type)) throw new Error('Gunakan berkas PNG atau JPG (SVG tidak didukung).');
  if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran berkas maksimal 5 MB.');
  const src = await bacaDataUrl(file);
  const img = await muatGambar(src);
  const s = Math.min(1, (maksPx || 600) / Math.max(img.naturalWidth, img.naturalHeight));
  const cv = document.createElement('canvas');
  cv.width = Math.round(img.naturalWidth * s); cv.height = Math.round(img.naturalHeight * s);
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  const png = file.type === 'image/png';
  const out = png ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', 0.9);
  if (out.length > 1450000) throw new Error('Gambar masih terlalu besar setelah diperkecil. Gunakan berkas yang lebih kecil.');
  return out;
}

// ============================================================
// TEMPEL DARI EXCEL (TSV, sadar tanda kutip)
// ============================================================
function uraiTempel(teks) {
  const rows = [];
  let row = [], sel = '', kutip = false;
  const s = String(teks || '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (kutip) {
      if (c === '"' && s[i + 1] === '"') { sel += '"'; i++; }
      else if (c === '"') kutip = false;
      else sel += c;
    } else if (c === '"' && sel === '') kutip = true;
    else if (c === '\t') { row.push(sel.trim()); sel = ''; }
    else if (c === '\n') { row.push(sel.trim()); rows.push(row); row = []; sel = ''; }
    else sel += c;
  }
  if (sel !== '' || row.length) { row.push(sel.trim()); rows.push(row); }
  return rows.filter((r) => r.some((x) => x !== ''));
}
const normKepala = (h) => String(h || '').toLowerCase().replace(/[^a-z0-9/]+/g, ' ').trim();
function petakanKolom(rows, kamus, urutanBawaan) {
  if (!rows.length) return { data: [], kolom: [] };
  const kepala = rows[0].map(normKepala);
  const kolom = kepala.map((h) => { for (const k in kamus) { if (kamus[k].indexOf(h) > -1) return k; } return null; });
  const adaKepala = kolom.filter(Boolean).length >= 2;
  const pakai = adaKepala ? kolom : urutanBawaan;
  const isi = adaKepala ? rows.slice(1) : rows;
  return {
    kolom: pakai,
    adaKepala: adaKepala,
    data: isi.map((r) => { const o = {}; pakai.forEach((k, i) => { if (k) o[k] = r[i] || ''; }); return o; })
  };
}

// ============================================================
// EXCEL (.xlsx) DIBUAT DI BROWSER — zip "stored" + XML minimal
// ============================================================
const _crcTab = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = _crcTab[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipStore(files) {
  const enc = new TextEncoder();
  const parts = [], central = [];
  let offset = 0;
  files.forEach((f) => {
    const nama = enc.encode(f.nama);
    const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    const crc = crc32(data), sz = data.length;
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
    lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true); lh.setUint32(14, crc, true); lh.setUint32(18, sz, true);
    lh.setUint32(22, sz, true); lh.setUint16(26, nama.length, true); lh.setUint16(28, 0, true);
    parts.push(new Uint8Array(lh.buffer), nama, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
    ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true); ch.setUint32(16, crc, true);
    ch.setUint32(20, sz, true); ch.setUint32(24, sz, true); ch.setUint16(28, nama.length, true);
    ch.setUint32(42, offset, true);
    central.push(new Uint8Array(ch.buffer), nama);
    offset += 30 + nama.length + sz;
  });
  const cd = central.reduce((a, b) => a + b.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, cd, true); end.setUint32(16, offset, true);
  return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const xmlEsc = (v) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function kolomHuruf(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
// lembar: [{ nama, kolom:[..], baris:[[..]] }] — angka tetap angka, teks (NIP, nomor peserta) tetap teks
function buatXlsx(lembar) {
  const sheets = lembar.map((l, si) => {
    const lebar = l.kolom.map((k, c) => Math.min(60, Math.max(String(k).length, ...l.baris.slice(0, 300).map((r) => String(r[c] == null ? '' : r[c]).length)) + 2));
    const sel = (v, r, c, s) => {
      const ref = kolomHuruf(c) + (r + 1);
      if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + (s ? ' s="' + s + '"' : '') + '><v>' + v + '</v></c>';
      return '<c r="' + ref + '" t="inlineStr" s="' + (s || 2) + '"><is><t xml:space="preserve">' + xmlEsc(v) + '</t></is></c>';
    };
    const rows = ['<row r="1">' + l.kolom.map((k, c) => sel(String(k), 0, c, 1)).join('') + '</row>']
      .concat(l.baris.map((b, r) => '<row r="' + (r + 2) + '">' + l.kolom.map((k, c) => sel(b[c] == null ? '' : b[c], r + 1, c, 0)).join('') + '</row>'));
    const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      '<cols>' + lebar.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols>' +
      '<sheetData>' + rows.join('') + '</sheetData></worksheet>';
    return { nama: 'xl/worksheets/sheet' + (si + 1) + '.xml', data: xml };
  });
  const namaLembar = lembar.map((l, i) => xmlEsc(String(l.nama || 'Lembar ' + (i + 1)).replace(/[\\\/?*\[\]:]/g, '-').slice(0, 31)));
  const files = [
    { nama: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>' },
    { nama: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { nama: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + namaLembar.map((n, i) => '<sheet name="' + n + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>' },
    { nama: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((s, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
    { nama: 'xl/styles.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF12204A"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="49" fontId="1" fillId="2" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' }
  ].concat(sheets);
  return zipStore(files);
}
function unduh(blob, nama) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nama;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
