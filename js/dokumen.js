/**
 * ============================================================
 *  SIMUS — mesin dokumen cetak: placeholder {{...}}, kop surat,
 *  kartu peserta, kartu meja, daftar hadir, berita acara,
 *  lembar ruang, matriks pengawas, QR, dan pencetakan @page.
 *  Satuan mm/pt agar pratinjau = hasil cetak.
 * ============================================================
 */
'use strict';

const Dok = {
  JENIS: {
    KARTU_PESERTA: { nama: 'Kartu Peserta', ikon: 'badge', ket: '2×4 per A4, foto & QR verifikasi' },
    KARTU_MEJA: { nama: 'Kartu Nomor Meja', ikon: 'table_restaurant', ket: 'Ditempel di meja, per ruang' },
    DAFTAR_HADIR: { nama: 'Daftar Hadir', ikon: 'fact_check', ket: 'Per ruang–sesi–mata ujian' },
    BERITA_ACARA: { nama: 'Berita Acara', ikon: 'description', ket: 'Per ruang–sesi–mata ujian' },
    LEMBAR_RUANG: { nama: 'Lembar Ruang', ikon: 'door_front', ket: 'Ditempel di pintu ruang' }
  },
  KERTAS: { A4: [210, 297], F4: [215, 330] },
  FONT: {
    'Arial': 'Arial, "Liberation Sans", "Helvetica Neue", Helvetica, sans-serif',
    'Times New Roman': '"Times New Roman", "Liberation Serif", Times, serif',
    'Bookman Old Style': '"Bookman Old Style", Bookman, "URW Bookman", "TeX Gyre Bonum", Georgia, serif',
    'Tahoma': 'Tahoma, Verdana, "DejaVu Sans", sans-serif'
  },
  BIDANG_KARTU: [
    ['nomor_peserta', 'No. Peserta'], ['nama', 'Nama'], ['ttl', 'Tempat, Tgl Lahir'], ['kelas', 'Kelas'],
    ['nis', 'NIS / NISN'], ['sekolah_asal', 'Sekolah Asal'], ['username', 'Username']
  ],
  BIDANG_MEJA: [['nomor_peserta', 'No. Peserta'], ['nama', 'Nama'], ['kelas', 'Kelas'], ['ruang', 'Ruang'], ['nis', 'NIS']],
  // Placeholder data yang bisa dikosongkan untuk ditulis tangan (berita acara)
  DATA_BA: ['hari', 'tanggal', 'bulan', 'tahun', 'jam_mulai', 'jam_selesai', 'nama_ruang', 'tingkat', 'mata_ujian', 'jumlah_peserta'],
  PLACEHOLDER: [
    ['Sekolah', ['nama_sekolah', 'npsn', 'kode_sekolah', 'alamat_sekolah', 'kecamatan', 'kabupaten_kota', 'kode_kabkota', 'provinsi', 'kepala_sekolah', 'nip_kepala_sekolah']],
    ['Ujian', ['nama_ujian', 'nama_ujian_kapital', 'singkatan_ujian', 'tahun_pelajaran', 'semester', 'tempat_terbit', 'tanggal_terbit']],
    ['Waktu', ['hari', 'tanggal', 'tanggal_angka', 'tanggal_terbilang', 'bulan', 'tahun', 'tahun_terbilang', 'sesi', 'jam_mulai', 'jam_selesai', 'zona_waktu']],
    ['Ruang & mapel', ['nama_ruang', 'kode_ruang', 'jumlah_peserta', 'mata_ujian', 'tingkat', 'tingkat_terbilang']],
    ['Peserta', ['nomor_peserta', 'username', 'nomor_meja', 'nama', 'nis', 'nisn', 'kelas', 'ttl', 'sekolah_asal']],
    ['Pengawas', ['pengawas1_nama', 'pengawas1_nip', 'pengawas1_instansi', 'pengawas2_nama', 'pengawas2_nip', 'pengawas2_instansi']],
    ['Isian tulis tangan', ['isian', 'isian_panjang', 'isian_3_baris']]
  ],

  // ---------- Template & kop ----------
  OPSI_BAWAAN: {
    KARTU_PESERTA: { perHalaman: 8, modeSalinan: 'GANDA', labelSalinan: ['PANITIA', 'PESERTA'], bidang: ['nomor_peserta', 'nama', 'ttl', 'kelas', 'sekolah_asal'], ukuranFoto: '3x4', qr: true,
      penandaTangan: { tempat: '{{tempat_terbit}}', tanggal: '{{tanggal_terbit}}', jabatan: 'Kepala Sekolah', nama: '{{kepala_sekolah}}', nip: '{{nip_kepala_sekolah}}', gambarTtd: '', stempel: '', tampilGambar: false } },
    KARTU_MEJA: { perHalaman: 6, tampilFoto: false, bidang: ['nomor_peserta', 'nama', 'kelas', 'ruang'] },
    DAFTAR_HADIR: { info: '', labelNomor: 'Nomor Peserta', tampilKelas: true, warnaHeader: '#D8CFB0', keterangan: '', rekap: true, rekapOtomatis: true,
      ttd: [{ label: 'Pengawas I' }, { label: 'Pengawas II' }], ttdOtomatis: true, footer: '', barisA4: 20, barisF4: 25 },
    BERITA_ACARA: { isi: '', ttd: [{ label: 'PENGAWAS I' }, { label: 'PENGAWAS II' }], ttdOtomatis: true, catatanKaki: '*) Coret yang tidak perlu', footer: '', kosongkan: [] },
    LEMBAR_RUANG: { tampilJadwal: true, tampilKelas: true }
  },
  template(jenis) {
    const t = Object.assign({}, (S.data.template || []).find((x) => x.Jenis_Dokumen === jenis) || { Jenis_Dokumen: jenis, Mode_Kop: 'LOGO_JUDUL', Kertas: 'A4', Orientasi: 'PORTRAIT', Font: 'Arial', Ukuran_Font: 10, Judul: '' });
    let o = {};
    try { o = typeof t.Opsi === 'string' ? JSON.parse(t.Opsi || '{}') : (t.Opsi || {}); } catch (e) { o = {}; }
    t.opsi = Object.assign({}, JSON.parse(JSON.stringify(this.OPSI_BAWAAN[jenis] || {})), o);
    if (jenis === 'KARTU_PESERTA') t.opsi.penandaTangan = Object.assign({}, this.OPSI_BAWAAN.KARTU_PESERTA.penandaTangan, o.penandaTangan || {});
    return t;
  },
  kop(idKop) {
    const list = S.data.kop || [];
    const k = Object.assign({}, list.find((x) => x.ID_Kop === idKop) || list[0] || { Baris_Teks: '[]', Garis_Bawah: 'GANDA', Tinggi_Logo_mm: 25 });
    try { k.baris = typeof k.Baris_Teks === 'string' ? JSON.parse(k.Baris_Teks || '[]') : (k.Baris_Teks || []); } catch (e) { k.baris = []; }
    return k;
  },
  ukuran(tpl) {
    const k = this.KERTAS[tpl.Kertas] || this.KERTAS.A4;
    return tpl.Orientasi === 'LANDSCAPE' ? [k[1], k[0]] : [k[0], k[1]];
  },
  // Logo/ttd/stempel yang dipakai template → muat sekali (data URL, privat lewat API)
  asetDipakai(jenisList) {
    const ids = [];
    jenisList.forEach((j) => {
      const t = this.template(j);
      const k = this.kop(t.ID_Kop);
      [k.Logo_Kiri_ID, k.Logo_Kanan_ID].forEach((x) => x && ids.push(x));
      if (j === 'KARTU_PESERTA') { const p = t.opsi.penandaTangan; [p.gambarTtd, p.stempel].forEach((x) => x && ids.push(x)); }
    });
    (S.data.kop || []).forEach((k) => [k.Logo_Kiri_ID, k.Logo_Kanan_ID].forEach((x) => x && ids.push(x)));
    return unik(ids).filter((id) => !S.aset[id]);
  },
  async muatAset(ids) {
    ids = unik(ids || []).filter((id) => id && !S.aset[id]);
    for (let i = 0; i < ids.length; i += 30) {
      const r = await api('aset.batch', { ids: ids.slice(i, i + 30) }, { ulang: true });
      Object.assign(S.aset, r.data || {});
    }
  },

  // ---------- Konteks placeholder ----------
  ctxDasar() {
    const p = M.p || {}, u = M.ujian || {};
    return {
      nama_sekolah: p.NAMA_SEKOLAH || '', npsn: p.NPSN || '', kode_sekolah: p.KODE_SEKOLAH || '',
      alamat_sekolah: p.ALAMAT_SEKOLAH || '', kecamatan: p.KECAMATAN || '', kabupaten_kota: p.KABUPATEN_KOTA || '',
      kode_kabkota: p.KODE_KABKOTA || '', provinsi: p.PROVINSI || '', kepala_sekolah: p.KEPALA_SEKOLAH || '',
      nip_kepala_sekolah: p.NIP_KEPALA_SEKOLAH || '', zona_waktu: p.ZONA_WAKTU || 'WIB',
      nama_ujian: u.Nama_Ujian || '', singkatan_ujian: u.Singkatan || '', tahun_pelajaran: u.Tahun_Pelajaran || '',
      semester: u.Semester || '', tempat_terbit: u.Tempat_Terbit || p.KABUPATEN_KOTA || '',
      tanggal_terbit: u.Tanggal_Terbit ? tglSaja(u.Tanggal_Terbit) : ''
    };
  },
  ctxSesi(s) {
    const d = tglObj(s && s.Tanggal);
    if (!d) return {};
    return {
      hari: HARI[d.getDay()], tanggal: tglSaja(s.Tanggal), tanggal_angka: d.getDate(), bulan: BULAN[d.getMonth()],
      tahun: d.getFullYear(), sesi: s.Sesi_Ke, jam_mulai: jamTitik(s.Jam_Mulai), jam_selesai: jamTitik(s.Jam_Selesai)
    };
  },
  ctxRuang(r) { return r ? { nama_ruang: r.Nama_Ruang || '', kode_ruang: r.Kode_Ruang || '' } : {}; },
  ctxPeserta(x) {
    const s = M.siswaByNis[x.NIS] || {};
    const ttl = [s.Tempat_Lahir, s.Tanggal_Lahir ? tglSaja(s.Tanggal_Lahir) : ''].filter(Boolean).join(', ');
    return {
      nomor_peserta: x.Nomor_Peserta || '', username: x.Username_Ujian || '', nomor_meja: x.Nomor_Meja || '',
      nama: s.Nama || '', nis: s.NIS || x.NIS, nisn: s.NISN || '', kelas: s.Kelas || '', ttl: ttl, sekolah_asal: s.Sekolah_Asal || ''
    };
  },
  ctxPengawas(t) {
    const o = {};
    [1, 2].forEach((i) => {
      const g = t ? M.guruById[t['ID_Pengawas_' + i]] : null;
      o['pengawas' + i + '_nama'] = g ? g.Nama : '';
      o['pengawas' + i + '_nip'] = g ? (g.NIP || '-') : '';
      o['pengawas' + i + '_instansi'] = g ? (g.Asal_Instansi || (M.p.NAMA_SEKOLAH || '')) : '';
    });
    return o;
  },

  // ---------- Teks dengan placeholder & format sederhana ----------
  nilai(k, ctx, opt) {
    if (k === 'isian') return '<span class="isian"></span>';
    if (k === 'isian_panjang') return '<span class="isian isian--panjang"></span>';
    if (k === 'isian_3_baris') return '<span class="isian3"><span></span><span></span><span></span></span>';
    let base = k, mode = '';
    if (/_kapital$/.test(k)) { base = k.slice(0, -8); mode = 'K'; }
    else if (/_terbilang$/.test(k)) { base = k.slice(0, -10); mode = 'T'; }
    if (opt.kosongkan && (opt.kosongkan.indexOf(base) > -1 || opt.kosongkan.indexOf(k) > -1)) return '<span class="isian"></span>';
    let v = ctx[base];
    if (mode === 'T') {
      const n = ctx[base + '_angka'] !== undefined ? ctx[base + '_angka'] : v;
      if (n === undefined || n === '') return '';
      v = String(n).split(/\s*,\s*/).map((x) => (/^\d+$/.test(x) ? terbilang(x) : x)).join(', ');
    }
    if (v === undefined || v === null) return opt.pratinjau ? '<span class="ph-x">{{' + esc(k) + '}}</span>' : '';
    v = String(v);
    if (mode === 'K') v = v.toUpperCase();
    return esc(v);
  },
  teks(t, ctx, opt) {
    opt = opt || {};
    const vals = [];
    let s = String(t || '').replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (m, k) => { vals.push(k.toLowerCase()); return '\u0001' + (vals.length - 1) + '\u0002'; });
    s = esc(s);
    s = s.replace(/\*\*([^*\n]+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(>])_([^_\n]+?)_(?=[\s.,;:)!?<]|$)/gm, '$1<i>$2</i>');
    s = s.replace(/\u0001(\d+)\u0002/g, (m, i) => this.nilai(vals[Number(i)], ctx, opt));
    if (!opt.satuBaris) s = s.replace(/\n/g, '<br>');
    return raw(s);
  },

  // ---------- Bagian umum ----------
  img(id, cls, gaya) {
    const src = id ? S.aset[id] : '';
    return src ? html`<img class="${cls}" src="${src}" style="${gaya || ''}" alt="">` : '';
  },
  kopHtml(tpl, ctx, skala) {
    skala = skala || 1;
    const k = this.kop(tpl.ID_Kop);
    const tinggi = (Number(k.Tinggi_Logo_mm) || 25) * skala;
    const garis = k.Garis_Bawah === 'TIDAK' ? '' : (k.Garis_Bawah === 'TUNGGAL' ? ' kop--tunggal' : ' kop--ganda');
    const judul = tpl.Judul ? html`<div class="doc-judul">${this.teks(tpl.Judul, ctx)}</div>` : '';
    const logo = (id) => (id && S.aset[id] ? this.img(id, 'kop__logo', 'height:' + tinggi + 'mm') : html`<span class="kop__logo-kosong" style="width:${tinggi * 0.85}mm"></span>`);
    if (tpl.Mode_Kop === 'TANPA') return judul;
    if (tpl.Mode_Kop === 'LENGKAP') {
      return html`<div class="kop${garis}">
        <div class="kop__sisi">${logo(k.Logo_Kiri_ID)}</div>
        <div class="kop__teks">${k.baris.map((b) => html`<div style="font-size:${(Number(b.ukuran) || 12) * skala}pt;font-weight:${b.tebal ? 700 : 400}">${this.teks(b.teks, ctx, { satuBaris: true })}</div>`)}</div>
        <div class="kop__sisi">${logo(k.Logo_Kanan_ID)}</div>
      </div>${judul}`;
    }
    // LOGO_JUDUL
    const t2 = Math.min(tinggi, 20 * skala);
    return html`<div class="kop kop--judul${garis}">
      <div class="kop__sisi">${k.Logo_Kiri_ID && S.aset[k.Logo_Kiri_ID] ? this.img(k.Logo_Kiri_ID, 'kop__logo', 'height:' + t2 + 'mm') : ''}</div>
      <div class="kop__teks doc-judul">${this.teks(tpl.Judul, ctx)}</div>
      <div class="kop__sisi">${k.Logo_Kanan_ID && S.aset[k.Logo_Kanan_ID] ? this.img(k.Logo_Kanan_ID, 'kop__logo', 'height:' + t2 + 'mm') : ''}</div>
    </div>`;
  },
  halaman(tpl, isi, o) {
    o = o || {};
    const [w, h] = o.ukuran || this.ukuran(tpl);
    const pad = o.pad || '12mm 14mm';
    return '<section class="pg ' + (o.kelas || '') + '" style="width:' + w + 'mm;height:' + h + 'mm;padding:' + pad +
      ';font-family:' + esc(this.FONT[tpl.Font] || this.FONT.Arial) + ';font-size:' + (Number(tpl.Ukuran_Font) || 10) + 'pt">' + isi_(isi) + '</section>';
  },
  qrSvg(teks, mm) {
    if (typeof qrcode !== 'function') return html`<span class="qr-kosong" style="width:${mm}mm;height:${mm}mm">QR</span>`;
    const q = qrcode(0, 'M');
    q.addData(teks);
    q.make();
    const n = q.getModuleCount();
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
    return raw('<svg class="qr" viewBox="-1 -1 ' + (n + 2) + ' ' + (n + 2) + '" style="width:' + mm + 'mm;height:' + mm + 'mm" shape-rendering="crispEdges" aria-hidden="true"><rect x="-1" y="-1" width="' + (n + 2) + '" height="' + (n + 2) + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>');
  },
  urlVerifikasi(kode) { return location.origin + location.pathname + '?v=' + encodeURIComponent(kode); },
  labelRuang(r) {
    const n = String((r && (r.Nama_Ruang || r.Kode_Ruang)) || '-').toUpperCase();
    return /^RUANG/.test(n) ? n : 'RUANG ' + n;
  },

  // ============================================================
  // KARTU PESERTA
  // items: [{ pnp }] urut ruang → meja · ekstra: { qr: {nis: kode} }
  // ============================================================
  kartuPeserta(items, tpl, ekstra) {
    ekstra = ekstra || {};
    const o = tpl.opsi;
    const [W, H] = this.ukuran(Object.assign({}, tpl, { Orientasi: 'PORTRAIT' }));
    const per = tpl.Kertas === 'F4' && Number(o.perHalaman) === 10 ? 10 : 8;
    const baris = per / 2;
    const cw = (W - 20) / 2, ch = (H - 24) / baris;
    const padY = (H - ch * baris) / 2;
    const dasar = this.ctxDasar();
    const ganda = o.modeSalinan === 'GANDA';
    const kartu = [];
    items.forEach((it) => {
      const ctx = Object.assign({}, dasar, this.ctxRuang(M.ruangById[it.pnp.ID_Ruang]), this.ctxPeserta(it.pnp));
      if (ganda) { kartu.push(this.satuKartu(it, ctx, tpl, cw, ch, o.labelSalinan[0] || 'PANITIA', ekstra)); kartu.push(this.satuKartu(it, ctx, tpl, cw, ch, o.labelSalinan[1] || 'PESERTA', ekstra)); }
      else kartu.push(this.satuKartu(it, ctx, tpl, cw, ch, '', ekstra));
    });
    const pages = [];
    for (let i = 0; i < kartu.length; i += per) {
      pages.push(this.halaman(tpl, html`<div class="kp-grid" style="grid-template-columns:repeat(2,${cw}mm);grid-auto-rows:${ch}mm">${kartu.slice(i, i + per)}</div>`,
        { ukuran: [W, H], pad: padY + 'mm 10mm', kelas: 'pg--kartu' }));
    }
    return pages;
  },
  satuKartu(it, ctx, tpl, cw, ch, label, ekstra) {
    const o = tpl.opsi;
    const s = M.siswaByNis[it.pnp.NIS] || {};
    const r = M.ruangById[it.pnp.ID_Ruang];
    const besar = o.ukuranFoto !== '2x3';
    const fw = besar ? 30 : 20, fh = besar ? 40 : 30;
    const foto = S.foto[it.pnp.NIS];
    const p = o.penandaTangan || {};
    const k = this.kop(tpl.ID_Kop);
    const logo = k.Logo_Kiri_ID && S.aset[k.Logo_Kiri_ID] ? this.img(k.Logo_Kiri_ID, 'kp__logo', '') : '';
    const kepala = tpl.Mode_Kop === 'TANPA'
      ? html`<div class="kp__judul kp__judul--penuh">${this.teks(tpl.Judul, ctx)}</div>`
      : tpl.Mode_Kop === 'LENGKAP'
        ? html`<div class="kp__head">${logo}<div class="kp__judul">${k.baris.slice(0, 3).map((b) => html`<div style="font-weight:${b.tebal ? 700 : 400}">${this.teks(b.teks, ctx, { satuBaris: true })}</div>`)}<div class="kp__sub">${this.teks(tpl.Judul, ctx)}</div></div></div>`
        : html`<div class="kp__head">${logo}<div class="kp__judul">${this.teks(tpl.Judul, ctx)}</div></div>`;
    const bidang = (o.bidang || []).map((b) => {
      const def = this.BIDANG_KARTU.find((x) => x[0] === b);
      if (!def) return '';
      let v = ctx[b];
      if (b === 'nis') v = [ctx.nis, ctx.nisn].filter(Boolean).join(' / ');
      return html`<tr><td>${def[1]}</td><td>:</td><td>${b === 'nomor_peserta' || b === 'nama' ? html`<b>${v}</b>` : v}</td></tr>`;
    });
    const kode = ekstra.qr && ekstra.qr[it.pnp.NIS];
    const gbr = p.tampilGambar;
    return html`<div class="kp" style="width:${cw}mm;height:${ch}mm">
      ${kepala}
      <div class="kp__tags">${label ? html`<span class="kp__tag">${label}</span>` : html`<span></span>`}<span class="kp__tag">${this.labelRuang(r)}</span></div>
      <div class="kp__body" style="grid-template-columns:${fw}mm minmax(0,1fr)">
        <div class="kp__foto" style="width:${fw}mm;height:${fh}mm">${foto ? html`<img src="${foto}" alt="">` : html`<span>Tempel pas foto ${besar ? '3×4' : '2×3'}</span>`}</div>
        <div class="kp__kanan">
          <table class="kp__f">${bidang}</table>
          <div class="kp__foot">
            ${o.qr && kode ? html`<div class="kp__qr">${this.qrSvg(this.urlVerifikasi(kode), 15)}</div>` : html`<span></span>`}
            <div class="kp__ttd">
              <div>${this.teks(p.tempat, ctx, { satuBaris: true })}${p.tempat && p.tanggal ? ', ' : ''}${this.teks(p.tanggal, ctx, { satuBaris: true })}</div>
              <div>${this.teks(p.jabatan, ctx, { satuBaris: true })},</div>
              <div class="kp__ttd-ruang">${gbr && p.stempel && S.aset[p.stempel] ? this.img(p.stempel, 'kp__stempel', '') : ''}${gbr && p.gambarTtd && S.aset[p.gambarTtd] ? this.img(p.gambarTtd, 'kp__ttdimg', '') : ''}</div>
              <div class="kp__ttd-nama">${this.teks(p.nama, ctx, { satuBaris: true })}</div>
              ${p.nip ? html`<div>NIP. ${this.teks(p.nip, ctx, { satuBaris: true })}</div>` : ''}
            </div>
          </div>
        </div>
      </div>
    </div>`;
  },

  // ============================================================
  // KARTU NOMOR MEJA — tiap ruang mulai di halaman baru
  // grup: [{ ruang, pnp:[...] }]
  // ============================================================
  kartuMeja(grup, tpl) {
    const o = tpl.opsi;
    const [W, H] = this.ukuran(Object.assign({}, tpl, { Orientasi: 'PORTRAIT' }));
    const per = [4, 6, 8].indexOf(Number(o.perHalaman)) > -1 ? Number(o.perHalaman) : 6;
    const baris = per / 2;
    const cw = (W - 20) / 2, ch = (H - 24) / baris;
    const padY = (H - ch * baris) / 2;
    const dasar = this.ctxDasar();
    const k = this.kop(tpl.ID_Kop);
    const pages = [];
    const angkaBesar = per === 8 ? 40 : (per === 6 ? 54 : 72);
    grup.forEach((g) => {
      const kartu = g.pnp.map((x) => {
        const ctx = Object.assign({}, dasar, this.ctxRuang(g.ruang), this.ctxPeserta(x));
        const foto = o.tampilFoto ? S.foto[x.NIS] : '';
        const bidang = (o.bidang || []).map((b) => {
          const def = this.BIDANG_MEJA.find((d) => d[0] === b);
          if (!def) return '';
          const v = b === 'ruang' ? (g.ruang.Nama_Ruang || '') : ctx[b];
          return html`<tr><td>${def[1]}</td><td>:</td><td>${b === 'nama' || b === 'nomor_peserta' ? html`<b>${v}</b>` : v}</td></tr>`;
        });
        return html`<div class="km" style="width:${cw}mm;height:${ch}mm">
          ${tpl.Mode_Kop === 'TANPA' ? html`<div class="km__judul km__judul--penuh">${this.teks(tpl.Judul, ctx)}</div>` : html`<div class="km__head">${k.Logo_Kiri_ID && S.aset[k.Logo_Kiri_ID] ? this.img(k.Logo_Kiri_ID, 'km__logo', '') : ''}<div class="km__judul">${this.teks(tpl.Judul, ctx)}</div></div>`}
          <div class="km__isi">
            <div class="km__meja"><span>NOMOR MEJA</span><b style="font-size:${angkaBesar}pt">${String(x.Nomor_Meja).padStart(2, '0')}</b></div>
            ${o.tampilFoto ? html`<div class="km__foto">${foto ? html`<img src="${foto}" alt="">` : ''}</div>` : ''}
          </div>
          <table class="km__f">${bidang}</table>
        </div>`;
      });
      for (let i = 0; i < kartu.length; i += per) {
        pages.push(this.halaman(tpl, html`<div class="kp-grid" style="grid-template-columns:repeat(2,${cw}mm);grid-auto-rows:${ch}mm">${kartu.slice(i, i + per)}</div>`,
          { ukuran: [W, H], pad: padY + 'mm 10mm', kelas: 'pg--kartu' }));
      }
    });
    return pages;
  },

  // ============================================================
  // Dokumen per ruang–sesi–mata ujian (daftar hadir & berita acara)
  // → [{ sesi, ruang, mapel, tingkat:[..], peserta:[pnp], tugas }]
  // ============================================================
  kombinasi(sesiIds, ruangIds, urutan) {
    const out = [];
    const sesiList = M.sesi.filter((s) => sesiIds.indexOf(s.ID_Sesi) > -1);
    const ruangList = M.ruangAktif.filter((r) => ruangIds.indexOf(r.ID_Ruang) > -1);
    const tambah = (s, r) => {
      const ms = M.mapelSesi[s.ID_Sesi] || {};
      const isi = M.isiRuang[r.ID_Ruang] || {};
      const perMapel = {};
      Object.keys(isi).sort((a, b) => Number(a) - Number(b)).forEach((t) => {
        if (!ms[t]) return;
        const g = perMapel[ms[t]] = perMapel[ms[t]] || { tingkat: [], peserta: [] };
        g.tingkat.push(t);
        g.peserta = g.peserta.concat(isi[t]);
      });
      Object.keys(perMapel).forEach((kode) => {
        const g = perMapel[kode];
        out.push({ sesi: s, ruang: r, mapel: kode, tingkat: g.tingkat, peserta: g.peserta.sort((a, b) => Number(a.Nomor_Meja) - Number(b.Nomor_Meja)), tugas: M.tugasByKey[s.ID_Sesi + '|' + r.ID_Ruang] });
      });
    };
    if (urutan === 'RUANG') ruangList.forEach((r) => sesiList.forEach((s) => tambah(s, r)));
    else sesiList.forEach((s) => ruangList.forEach((r) => tambah(s, r)));
    return out;
  },
  ctxDokumen(d) {
    return Object.assign({}, this.ctxDasar(), this.ctxSesi(d.sesi), this.ctxRuang(d.ruang), this.ctxPengawas(d.tugas), {
      mata_ujian: M.namaMapel(d.mapel), tingkat: d.tingkat.join(', '), jumlah_peserta: d.peserta.length
    });
  },
  blokTtd(daftar, ctx, otomatis, opsiExtra) {
    return html`<div class="ttd2">${daftar.slice(0, 2).map((t, i) => {
      const n = i + 1;
      const nama = otomatis ? ctx['pengawas' + n + '_nama'] : '';
      const nip = otomatis ? ctx['pengawas' + n + '_nip'] : '';
      const inst = otomatis ? ctx['pengawas' + n + '_instansi'] : '';
      return html`<div class="ttd2__kol">
        <div class="ttd2__label">${this.teks(t.label || '', ctx, { satuBaris: true })}</div>
        <div class="ttd2__ruang">${opsiExtra && opsiExtra.nomor ? html`<span>${n}.</span>` : ''}</div>
        <div class="ttd2__baris">Nama : ${nama ? html`<b>${nama}</b>` : raw('<span class="isian isian--panjang"></span>')}</div>
        <div class="ttd2__baris">NIP : ${nip || raw('<span class="isian isian--panjang"></span>')}</div>
        ${opsiExtra && opsiExtra.instansi ? html`<div class="ttd2__baris">Asal Sekolah : ${inst || raw('<span class="isian isian--panjang"></span>')}</div>` : ''}
      </div>`;
    })}</div>`;
  },

  // ---------- DAFTAR HADIR ----------
  daftarHadir(docs, tpl) {
    const o = tpl.opsi;
    const baris = Math.max(5, Number(tpl.Kertas === 'F4' ? o.barisF4 : o.barisA4) || (tpl.Kertas === 'F4' ? 25 : 20));
    const pages = [];
    docs.forEach((d) => {
      const ctx = this.ctxDokumen(d);
      const info = String(o.info || '').split('\n').filter((x) => x.trim()).map((l) => {
        const i = l.indexOf('=');
        return i > -1 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : [l.trim(), ''];
      });
      const blokInfo = html`<div class="dh-info">${info.map((p) => html`<div class="dh-info__i"><span>${p[0]}</span><span>:</span><b>${this.teks(p[1], ctx, { satuBaris: true })}</b></div>`)}</div>`;
      const kepalaTabel = html`<thead><tr style="background:${o.warnaHeader || '#D8CFB0'}">
          <th style="width:9mm">No</th><th style="width:30mm">${o.labelNomor || 'Nomor Peserta'}</th><th>Nama Peserta</th>
          ${o.tampilKelas ? html`<th style="width:14mm">Kelas</th>` : ''}<th colspan="2" style="width:46mm">Tanda Tangan</th><th style="width:20mm">Ket.</th></tr></thead>`;
      const potong = [];
      for (let i = 0; i < Math.max(1, d.peserta.length); i += baris) potong.push(d.peserta.slice(i, i + baris));
      potong.forEach((bagian, pi) => {
        const awal = pi * baris;
        const rows = bagian.map((x, j) => {
          const no = awal + j + 1;
          const s = M.siswaByNis[x.NIS] || {};
          const kiri = no % 2 === 1;
          return html`<tr><td class="c">${no}</td><td class="c">${x.Nomor_Peserta}</td><td>${s.Nama || ''}</td>${o.tampilKelas ? html`<td class="c">${s.Kelas || ''}</td>` : ''}
            <td class="dh-ttd">${kiri ? no + '.' : ''}</td><td class="dh-ttd">${kiri ? '' : no + '.'}</td><td></td></tr>`;
        });
        const terakhir = pi === potong.length - 1;
        const jumlah = d.peserta.length;
        const ket = String(o.keterangan || '').split('\n').filter((x) => x.trim());
        const akhir = terakhir ? html`
          <div class="dh-bawah">
            <div class="dh-ket">${ket.length ? html`<b>Keterangan:</b><ol>${ket.map((k) => html`<li>${this.teks(k, ctx, { satuBaris: true })}</li>`)}</ol>` : ''}</div>
            ${o.rekap ? html`<table class="dh-rekap">
              <tr><td>Jumlah peserta seharusnya hadir</td><td>:</td><td class="dh-rekap__v">${o.rekapOtomatis ? jumlah : ''}</td><td>orang</td></tr>
              <tr><td>Jumlah peserta tidak hadir</td><td>:</td><td class="dh-rekap__v"></td><td>orang</td></tr>
              <tr><td>Jumlah peserta hadir</td><td>:</td><td class="dh-rekap__v"></td><td>orang</td></tr></table>` : ''}
          </div>
          ${this.blokTtd(o.ttd || [], ctx, o.ttdOtomatis, { nomor: true })}
          ${o.footer ? html`<div class="doc-footer">${this.teks(o.footer, ctx)}</div>` : ''}` : '';
        pages.push(this.halaman(tpl, html`${pi === 0 ? html`${this.kopHtml(tpl, ctx)}${blokInfo}` : html`<div class="dh-lanjut">${this.teks('Daftar hadir {{nama_ruang}} · Sesi {{sesi}} · {{mata_ujian}} (lanjutan)', ctx)}</div>`}
          <table class="dh-tabel">${kepalaTabel}<tbody>${rows}</tbody></table>${akhir}`, { kelas: 'pg--dh' }));
      });
    });
    return pages;
  },

  // ---------- BERITA ACARA ----------
  beritaAcara(docs, tpl) {
    const o = tpl.opsi;
    const pages = [];
    docs.forEach((d) => {
      const ctx = this.ctxDokumen(d);
      const opt = { kosongkan: o.kosongkan || [] };
      const baris = String(o.isi || '').split('\n');
      const blok = [];
      let tabel = [];
      const tutupTabel = () => { if (tabel.length) { blok.push(html`<table class="ba-isian">${tabel}</table>`); tabel = []; } };
      baris.forEach((l) => {
        const m = l.match(/^\s*([^:{}]{2,48}?)\s+:\s*(.*)$/);
        if (m) { tabel.push(html`<tr><td>${this.teks(m[1], ctx, opt)}</td><td>:</td><td>${this.teks(m[2], ctx, opt)}</td></tr>`); return; }
        tutupTabel();
        if (!l.trim()) blok.push(raw('<div class="ba-jeda"></div>'));
        else blok.push(html`<p class="ba-p">${this.teks(l, ctx, opt)}</p>`);
      });
      tutupTabel();
      pages.push(this.halaman(tpl, html`${this.kopHtml(tpl, ctx)}<div class="ba-isi">${blok}</div>
        ${this.blokTtd(o.ttd || [], ctx, o.ttdOtomatis, { instansi: true })}
        ${o.catatanKaki ? html`<div class="ba-kaki">${this.teks(o.catatanKaki, ctx)}</div>` : ''}
        ${o.footer ? html`<div class="doc-footer">${this.teks(o.footer, ctx)}</div>` : ''}`, { kelas: 'pg--ba', pad: '12mm 18mm' }));
    });
    return pages;
  },

  // ---------- LEMBAR RUANG ----------
  lembarRuang(ruangList, tpl) {
    const o = tpl.opsi;
    const dasar = this.ctxDasar();
    const pages = [];
    const perHal = tpl.Kertas === 'F4' ? 36 : 30;
    ruangList.forEach((r) => {
      const isi = M.isiRuang[r.ID_Ruang] || {};
      let peserta = [];
      Object.keys(isi).forEach((t) => { peserta = peserta.concat(isi[t]); });
      peserta.sort((a, b) => Number(a.Nomor_Meja) - Number(b.Nomor_Meja));
      if (!peserta.length) return;
      const ctx = Object.assign({}, dasar, this.ctxRuang(r), { jumlah_peserta: peserta.length });
      const nomor = peserta.map((x) => x.Nomor_Peserta).filter(Boolean).sort(bandingAlami);
      const jadwal = o.tampilJadwal ? M.sesi.map((s) => {
        const ms = M.mapelSesi[s.ID_Sesi] || {};
        const m = Object.keys(isi).filter((t) => ms[t]).map((t) => M.namaMapel(ms[t]) + ' (' + t + ')');
        return m.length ? { s: s, m: m } : null;
      }).filter(Boolean) : [];
      const potong = [];
      for (let i = 0; i < peserta.length; i += perHal) potong.push(peserta.slice(i, i + perHal));
      potong.forEach((bag, pi) => {
        pages.push(this.halaman(tpl, html`${pi === 0 ? html`${this.kopHtml(tpl, ctx)}
          <div class="lr-nama">${String(r.Nama_Ruang || '').toUpperCase()}</div>
          <div class="lr-sub">${r.Lokasi ? r.Lokasi + ' · ' : ''}${peserta.length} peserta${nomor.length ? html` · Nomor <b>${nomor[0]}</b> s.d. <b>${nomor[nomor.length - 1]}</b>` : ''}</div>` : html`<div class="dh-lanjut">${r.Nama_Ruang} (lanjutan)</div>`}
          <table class="dh-tabel lr-tabel"><thead><tr><th style="width:14mm">Meja</th><th style="width:34mm">No. Peserta</th><th>Nama Peserta</th>${o.tampilKelas ? html`<th style="width:16mm">Kelas</th>` : ''}</tr></thead>
          <tbody>${bag.map((x) => { const s = M.siswaByNis[x.NIS] || {}; return html`<tr><td class="c"><b>${x.Nomor_Meja}</b></td><td class="c">${x.Nomor_Peserta}</td><td>${s.Nama || ''}</td>${o.tampilKelas ? html`<td class="c">${s.Kelas || ''}</td>` : ''}</tr>`; })}</tbody></table>
          ${pi === potong.length - 1 && jadwal.length ? html`<div class="lr-jadwal-judul">JADWAL UJIAN RUANG INI</div>
            <table class="dh-tabel lr-jadwal"><thead><tr><th>Hari, Tanggal</th><th style="width:12mm">Sesi</th><th style="width:28mm">Pukul</th><th>Mata Ujian (Kelas)</th></tr></thead>
            <tbody>${jadwal.map((j) => html`<tr><td>${tglPanjang(j.s.Tanggal)}</td><td class="c">${j.s.Sesi_Ke}</td><td class="c">${jamTitik(j.s.Jam_Mulai)}–${jamTitik(j.s.Jam_Selesai)}</td><td>${j.m.join('; ')}</td></tr>`)}</tbody></table>` : ''}`, { kelas: 'pg--lr' }));
      });
    });
    return pages;
  },

  // ---------- MATRIKS JADWAL PENGAWAS (landscape per tanggal) ----------
  matriksPengawas(tanggalList, kertas) {
    const tpl = Object.assign({}, this.template('DAFTAR_HADIR'), {
      Kertas: kertas || 'A4', Orientasi: 'LANDSCAPE', Ukuran_Font: 9,
      Judul: 'REKAP JADWAL PENGAWAS RUANG\n{{nama_ujian_kapital}}\nTAHUN PELAJARAN {{tahun_pelajaran}}'
    });
    const dasar = this.ctxDasar();
    const needs = M.kebutuhan();
    return tanggalList.map((tg) => {
      const sesi = M.sesi.filter((s) => s.Tanggal === tg);
      const ruang = M.ruangAktif.filter((r) => needs.some((n) => n.ruang.ID_Ruang === r.ID_Ruang && n.sesi.Tanggal === tg));
      return this.halaman(tpl, html`${this.kopHtml(tpl, dasar)}
        <div class="mx-tgl">${tglPanjang(tg)}</div>
        <table class="dh-tabel mx-tabel"><thead><tr><th style="width:32mm">Ruang</th>${sesi.map((s) => html`<th>Sesi ${s.Sesi_Ke} · ${jamTitik(s.Jam_Mulai)}–${jamTitik(s.Jam_Selesai)}<br><span class="mx-mapel">${unik(Object.values(M.mapelSesi[s.ID_Sesi] || {})).map((k) => M.namaMapel(k)).join(', ')}</span></th>`)}</tr></thead>
        <tbody>${ruang.map((r) => html`<tr><td><b>${r.Nama_Ruang}</b></td>${sesi.map((s) => {
          const t = M.tugasByKey[s.ID_Sesi + '|' + r.ID_Ruang];
          const ada = needs.some((n) => n.sesi.ID_Sesi === s.ID_Sesi && n.ruang.ID_Ruang === r.ID_Ruang);
          if (!ada) return html`<td class="c">–</td>`;
          return html`<td>${[1, 2].slice(0, M.N).map((i) => html`<div>${i}. ${t && t['ID_Pengawas_' + i] ? M.namaGuru(t['ID_Pengawas_' + i]) : '…………………'}</div>`)}</td>`;
        })}</tr>`)}</tbody></table>`, { kelas: 'pg--mx', pad: '10mm 12mm' });
    });
  },

  // ---------- REKAP TUGAS PER GURU (portrait) ----------
  rekapGuru(baris, kertas) {
    const tpl = Object.assign({}, this.template('DAFTAR_HADIR'), {
      Kertas: kertas || 'A4', Orientasi: 'PORTRAIT', Ukuran_Font: 9,
      Judul: 'REKAP TUGAS PENGAWAS RUANG\n{{nama_ujian_kapital}}\nTAHUN PELAJARAN {{tahun_pelajaran}}'
    });
    const dasar = this.ctxDasar();
    const per = tpl.Kertas === 'F4' ? 30 : 26;
    const pages = [];
    for (let i = 0; i < Math.max(1, baris.length); i += per) {
      const bag = baris.slice(i, i + per);
      pages.push(this.halaman(tpl, html`${i === 0 ? this.kopHtml(tpl, dasar) : html`<div class="dh-lanjut">Rekap tugas pengawas (lanjutan)</div>`}
        <table class="dh-tabel"><thead><tr><th style="width:9mm">No</th><th>Nama Guru</th><th style="width:36mm">NIP</th><th style="width:14mm">Jml</th><th>Rincian (tanggal · sesi · ruang)</th></tr></thead>
        <tbody>${bag.map((b, j) => html`<tr><td class="c">${i + j + 1}</td><td>${b.nama}</td><td>${b.nip}</td><td class="c"><b>${b.jumlah}</b></td><td class="mx-rinci">${b.rincian}</td></tr>`)}</tbody></table>`, { kelas: 'pg--dh' }));
    }
    return pages;
  },

  // ============================================================
  // CETAK — @page sesuai kertas, margin 0 (padding ada di .pg)
  // ============================================================
  async cetak(pages, ukuranMm) {
    const root = $('#print-root');
    root.innerHTML = pages.join('');
    let st = $('#page-style');
    if (!st) { st = document.createElement('style'); st.id = 'page-style'; document.head.appendChild(st); }
    st.textContent = '@page { size: ' + ukuranMm[0] + 'mm ' + ukuranMm[1] + 'mm; margin: 0; }';
    await Promise.all($$('img', root).map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))));
    document.body.classList.add('is-printing');
    await tunggu(60);
    window.print();
    document.body.classList.remove('is-printing');
    root.innerHTML = '';
  },
  // Pratinjau berskala: halaman asli dibungkus agar ukuran tampilan sesuai skala
  pratinjau(wadah, pages, ukuranMm, skala) {
    const pxPerMm = 96 / 25.4;
    const w = ukuranMm[0] * pxPerMm * skala, h = ukuranMm[1] * pxPerMm * skala;
    wadah.innerHTML = pages.map((p, i) => '<div class="prev__pg" style="width:' + w + 'px;height:' + h + 'px"><div class="prev__in" style="transform:scale(' + skala + ')">' + p +
      '</div><span class="prev__no">' + (i + 1) + ' / ' + pages.length + '</span></div>').join('');
  },
  // Muat foto peserta (admin) ≤40 per panggilan, dengan progres
  async muatFoto(nisList, saatProgres) {
    const perlu = unik(nisList).filter((n) => S.foto[n] === undefined && (M.siswaByNis[n] || {}).ID_Foto);
    nisList.forEach((n) => { if (!(M.siswaByNis[n] || {}).ID_Foto) S.foto[n] = ''; });
    let selesai = 0;
    for (let i = 0; i < perlu.length; i += 40) {
      const bag = perlu.slice(i, i + 40);
      const r = await api('foto.batch', { nis: bag }, { ulang: true });
      Object.assign(S.foto, r.data || {});
      selesai += bag.length;
      if (saatProgres) saatProgres(selesai, perlu.length);
    }
  }
};
