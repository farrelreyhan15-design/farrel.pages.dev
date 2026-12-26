// Ruang admin di /admin. Butuh database D1 bernama DB dan rahasia
// ADMIN_PASSWORD (paling sedikit 12 huruf) di pengaturan Cloudflare Pages.
import { BAGIAN, KUKI, aman, bacaDokumen, bacaTersembunyi, bacaToken, hapusLama, keBase64, kurang, siap, siapkanTabel, sidik, sudahMasuk } from './_bersama.js';

const HARI = 24 * 60 * 60 * 1000;
const WIB = 7 * 60 * 60 * 1000;
const LAMA_SESI = 7 * HARI;
const JEDA = 15 * 60 * 1000;
const BATAS_COBA = 8;
const SEHALAMAN = 50;

const MAKS_DOKUMEN = 30;
const MAKS_HALAMAN = 10;
const MAKS_UKURAN = 1000 * 1000;

function halaman(isi, status = 200, tambahan = {}) {
  return new Response('<!doctype html><html lang="id"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">' +
    '<title>Ruang admin</title><link rel="icon" href="/favicon.svg" type="image/svg+xml">' +
    '<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@700&amp;family=Inter:wght@400;600&amp;display=swap" rel="stylesheet">' +
    '<link rel="stylesheet" href="/assets/admin.css"><script src="/assets/admin.js" defer></script></head><body>' + isi + '</body></html>', {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
      'referrer-policy': 'same-origin',
      'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; " +
        "img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      ...tambahan,
    },
  });
}

function layarMasuk(pesan = '', status = 200) {
  return halaman('<main class="masuk"><h1 class="logo">farrel.</h1><p class="abu">Ruang admin</p>' +
    '<form method="post" action="/admin"><input type="hidden" name="aksi" value="masuk">' +
    '<label class="sembunyi" for="sandi">Kata sandi</label>' +
    '<input class="kolom" id="sandi" name="sandi" type="password" placeholder="Kata sandi" autocomplete="current-password" required autofocus>' +
    (pesan ? '<p class="pesan" role="alert">' + aman(pesan) + '</p>' : '') +
    '<button class="utama">Masuk</button></form></main>', status);
}

function ke(tujuan, kuki) {
  const headers = { location: tujuan, 'cache-control': 'no-store' };
  if (kuki !== undefined) headers['set-cookie'] = kuki;
  return new Response(null, { status: 303, headers });
}

const kuki = (nilai, detik) => `${KUKI}=${nilai}; Path=/; Max-Age=${detik}; HttpOnly; Secure; SameSite=Lax`;

// Awal hari ini menurut waktu Indonesia bagian barat.
const awalHari = () => Math.floor((Date.now() + WIB) / HARI) * HARI - WIB;

function tulisWaktu(waktu) {
  const d = new Date(waktu + WIB);
  const jam = String(d.getUTCHours()).padStart(2, '0') + '.' + String(d.getUTCMinutes()).padStart(2, '0');
  const awal = awalHari();
  if (waktu >= awal) return 'Hari ini ' + jam;
  if (waktu >= awal - HARI) return 'Kemarin ' + jam;
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][d.getUTCMonth()];
  return d.getUTCDate() + ' ' + bulan + ' ' + jam;
}

function daftar(baris) {
  if (!baris.length) return '<p class="abu garis">Belum ada kunjungan yang tercatat.</p>';
  return '<table><thead><tr><th>Waktu</th><th>Laman dibuka</th><th>Lokasi dan jaringan</th><th>Perangkat dan asal</th></tr></thead><tbody>' +
    baris.map((b) => (b.robot ? '<tr class="redup">' : '<tr>') + '<td>' + tulisWaktu(b.waktu) + '</td><td>' + aman(b.laman) +
      (b.robot ? '<span class="robot">Robot?</span>' : '') + '</td><td>' + aman(b.lokasi) +
      (b.jaringan ? '<span class="jaringan">' + aman(b.jaringan) + '</span>' : '') + '</td><td>' + aman(b.perangkat) + ' · ' + aman(b.asal) + '</td></tr>').join('') + '</tbody></table>';
}

const angka = (banyak, nama, robot) => `<div><b>${banyak}</b><span>${nama}</span>` + (robot ? `<small>${robot} kemungkinan robot</small>` : '') + '</div>';

const kepala = '<header><div><a class="logo" href="/admin">farrel.</a> <span class="abu">Ruang admin</span></div>' +
  '<form method="post" action="/admin"><input type="hidden" name="aksi" value="keluar"><button class="garisan">Keluar</button></form></header>';

const ambil = (db, banyak, lewati) => db.prepare('SELECT waktu, laman, lokasi, perangkat, asal, jaringan, robot FROM kunjungan ORDER BY waktu DESC, id DESC LIMIT ? OFFSET ?').bind(banyak, lewati);

async function semua(db, nomor) {
  const total = (await db.prepare('SELECT COUNT(*) AS n FROM kunjungan').first()).n;
  const akhir = Math.max(1, Math.ceil(total / SEHALAMAN));
  const h = Math.min(Math.max(1, Math.floor(nomor) || 1), akhir);
  const { results } = await ambil(db, SEHALAMAN, (h - 1) * SEHALAMAN).all();
  return halaman('<div class="lebar">' + kepala + '<main><h1>Semua kunjungan</h1>' + daftar(results) + '<nav class="halaman">' +
    (h > 1 ? `<a href="/admin?semua=${h - 1}">← Lebih baru</a>` : '') +
    `<span class="abu">Halaman ${h} dari ${akhir}</span>` +
    (h < akhir ? `<a href="/admin?semua=${h + 1}">Lebih lama →</a>` : '') +
    '</nav><p><a href="/admin">Kembali</a></p></main></div>');
}

/* ---------- Dokumen ---------- */

const PESAN_DOKUMEN = {
  tersimpan: 'Dokumen tersimpan, tetapi belum ditampilkan. Nyalakan sakelarnya kalau sudah siap.',
  terhapus: 'Dokumen dihapus.',
  isian: 'Nama dokumen dan gambarnya perlu diisi.',
  halaman: `Paling banyak ${MAKS_HALAMAN} halaman untuk satu dokumen.`,
  penuh: `Paling banyak ${MAKS_DOKUMEN} dokumen. Hapus yang tidak dipakai dulu.`,
  jenis: 'Dokumen harus berupa gambar JPG, PNG, atau WebP.',
  ukuran: 'Ukuran gambarnya terlalu besar.',
};

function bagianDokumen(dokumen, pesan) {
  return '<section id="dokumen" class="dokumen"><h1>Dokumen</h1><p class="abu">Tersimpan di database pribadi, bukan di GitHub.</p>' +
    (Object.hasOwn(PESAN_DOKUMEN, pesan || '') ? '<p class="pesan" role="status">' + PESAN_DOKUMEN[pesan] + '</p>' : '') +
    dokumen.map((d) => `<div class="dok"><a href="/dokumen/${d.id}/1"><img src="/dokumen/${d.id}/1" alt="Lihat ${aman(d.judul)}"></a>` +
      `<div class="dok-isi"><b>${aman(d.judul)}</b><span class="abu">${d.halaman} halaman · ${d.tampil ? 'ditampilkan' : 'disembunyikan'}</span></div>` +
      `<a class="abu" href="/admin?hapus=${d.id}">Hapus</a>` +
      `<form method="post" action="/admin"><input type="hidden" name="aksi" value="dokumen-tampil"><input type="hidden" name="id" value="${d.id}">` +
      `<input type="hidden" name="tampil" value="${d.tampil ? '' : '1'}"><button class="saklar" role="switch" aria-checked="${Boolean(d.tampil)}" aria-label="Tampilkan ${aman(d.judul)}"></button></form></div>`).join('') +
    '<details class="tambah"><summary>+ Tambah dokumen<span class="abu">Gambar JPG, PNG, atau WebP</span></summary>' +
    '<form method="post" action="/admin" enctype="multipart/form-data" data-unggah><input type="hidden" name="aksi" value="dokumen-tambah"><input type="hidden" name="mendatar" value="">' +
    '<label>Nama dokumen<input class="kolom" name="judul" maxlength="80" required></label>' +
    '<label>Keterangan singkat (boleh kosong)<input class="kolom" name="ket" maxlength="120"></label>' +
    '<label>Gambar (halamannya diurutkan menurut nama file)<input class="kolom" name="halaman" type="file" accept="image/jpeg,image/png,image/webp" multiple required></label>' +
    '<button class="utama">Unggah</button><p class="pesan" role="status"></p></form></details></section>';
}

async function tanyaHapus(db, id) {
  const d = await db.prepare('SELECT id, judul FROM dokumen WHERE id = ?').bind(id).first();
  if (!d) return ke('/admin#dokumen');
  return halaman('<main class="masuk"><h1>Hapus dokumen ini?</h1><p class="abu">' + aman(d.judul) + ' dihapus dari database dan tidak bisa dikembalikan.</p>' +
    `<form method="post" action="/admin"><input type="hidden" name="aksi" value="dokumen-hapus"><input type="hidden" name="id" value="${d.id}">` +
    '<button class="utama">Ya, hapus</button></form><p class="pesan"><a href="/admin#dokumen">Batal</a></p></main>');
}

function jenisGambar(d) {
  const huruf = (a, b) => String.fromCharCode(...d.subarray(a, b));
  if (d[0] === 0xFF && d[1] === 0xD8 && d[2] === 0xFF) return 'image/jpeg';
  if (d[0] === 0x89 && huruf(1, 4) === 'PNG') return 'image/png';
  return huruf(0, 4) === 'RIFF' && huruf(8, 12) === 'WEBP' ? 'image/webp' : null;
}

async function tambahDokumen(db, isi) {
  const judul = String(isi.get('judul') || '').trim().slice(0, 80);
  const berkas = isi.getAll('halaman').filter((b) => typeof b === 'object' && b.size);
  if (!judul || !berkas.length) return 'isian';
  if (berkas.length > MAKS_HALAMAN) return 'halaman';
  if (berkas.some((b) => b.size > MAKS_UKURAN)) return 'ukuran';
  if ((await db.prepare('SELECT COUNT(*) AS n FROM dokumen').first()).n >= MAKS_DOKUMEN) return 'penuh';
  const data = await Promise.all(berkas.map(async (b) => new Uint8Array(await b.arrayBuffer())));
  const jenis = data.map(jenisGambar);
  if (jenis.includes(null)) return 'jenis';
  const id = crypto.randomUUID().replace(/-/g, '');
  await db.batch([
    db.prepare('INSERT INTO dokumen (id, judul, ket, mendatar, tampil, dibuat) VALUES (?, ?, ?, ?, 0, ?)')
      .bind(id, judul, String(isi.get('ket') || '').trim().slice(0, 120), isi.get('mendatar') ? 1 : 0, Date.now()),
    ...data.map((d, i) => db.prepare('INSERT INTO dokumen_halaman (dokumen, nomor, jenis, isi) VALUES (?, ?, ?, ?)').bind(id, i + 1, jenis[i], keBase64(d))),
  ]);
  return 'tersimpan';
}

async function utama(db, tersimpan, pesan) {
  const awal = awalHari();
  const [, hitung, baris] = await db.batch([
    hapusLama(db),
    db.prepare('SELECT COUNT(*) AS semua, COALESCE(SUM(waktu >= ?1), 0) AS hari, COALESCE(SUM(waktu >= ?2), 0) AS minggu, COALESCE(SUM(waktu >= ?3), 0) AS bulan, ' +
      'COALESCE(SUM(robot AND waktu >= ?1), 0) AS robotHari, COALESCE(SUM(robot AND waktu >= ?2), 0) AS robotMinggu, COALESCE(SUM(robot AND waktu >= ?3), 0) AS robotBulan FROM kunjungan')
      .bind(awal, awal - 6 * HARI, awal - 29 * HARI),
    ambil(db, 10, 0),
  ]);
  const n = hitung.results[0];
  const mati = await bacaTersembunyi(db);
  const dokumen = await bacaDokumen(db);
  return halaman('<div class="lebar">' + kepala + '<main class="dua"><section><h1>Pengunjung</h1><div class="angka">' +
    angka(n.hari, 'hari ini', n.robotHari) + angka(n.minggu, '7 hari terakhir', n.robotMinggu) + angka(n.bulan, '30 hari terakhir', n.robotBulan) + '</div>' +
    daftar(baris.results) +
    (n.semua > baris.results.length ? `<p class="abu">Menampilkan ${baris.results.length} dari ${n.semua} · <a href="/admin?semua=1">Lihat semua</a></p>` : '') +
    '<p class="abu">Dihitung tiap kali laman dibuka, jadi satu orang bisa tercatat beberapa kali. Tanda "Robot?" adalah perkiraan dari jaringannya. Kunjungan Anda tidak dicatat selama Anda masuk di sini.</p>' +
    '</section><div><section><h1>Yang ditampilkan</h1><form method="post" action="/admin"><input type="hidden" name="aksi" value="simpan">' +
    BAGIAN.map((b) => `<label class="sakelar${b.sub ? ' sub' : ''}"><span>${aman(b.nama)}</span><input type="checkbox" name="${b.kunci}"${mati.has(b.kunci) ? '' : ' checked'}></label>`).join('') +
    '<button class="utama">Simpan perubahan</button>' +
    (tersimpan ? '<p class="pesan" role="status">Tersimpan. Perubahannya langsung berlaku.</p>' : '') +
    '</form></section>' + bagianDokumen(dokumen, pesan) + '</div></main></div>');
}

async function masuk(request, env, sandi) {
  // Jaringan disimpan sebagai sidik selama 15 menit, hanya untuk membatasi tebakan.
  const ip = request.headers.get('cf-connecting-ip') || '';
  const jaringan = await sidik(env.ADMIN_PASSWORD, 'jaringan:' + (ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip));
  const sekarang = Date.now();
  const hasil = await env.DB.batch([
    env.DB.prepare('DELETE FROM percobaan WHERE waktu < ?').bind(sekarang - JEDA),
    env.DB.prepare('INSERT INTO percobaan (asal, waktu) VALUES (?, ?)').bind(jaringan, sekarang),
    env.DB.prepare('SELECT COUNT(*) AS n FROM percobaan WHERE asal = ?').bind(jaringan),
  ]);
  if (hasil[2].results[0].n > BATAS_COBA) return layarMasuk('Terlalu banyak percobaan. Coba lagi dalam 15 menit.', 429);

  // Yang dibandingkan sidiknya, supaya lamanya tidak membocorkan isi kata sandi.
  const acak = crypto.randomUUID();
  if (await sidik(acak, sandi) !== await sidik(acak, env.ADMIN_PASSWORD)) return layarMasuk('Kata sandi salah.', 401);

  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM percobaan WHERE asal = ?').bind(jaringan),
    env.DB.prepare('DELETE FROM sesi WHERE habis < ?').bind(sekarang),
    env.DB.prepare('INSERT INTO sesi (token, habis) VALUES (?, ?)').bind(await sidik(env.ADMIN_PASSWORD, token), sekarang + LAMA_SESI),
  ]);
  return ke('/admin', kuki(token, LAMA_SESI / 1000));
}

export async function onRequestGet({ request, env }) {
  if (!siap(env)) return halaman('<main class="masuk"><h1 class="logo">farrel.</h1><p class="abu">Ruang admin belum diatur.</p>' +
    kurang(env).map((k) => '<p class="pesan">' + aman(k) + '</p>').join('') +
    '<p class="pesan abu">Setelah diperbaiki di Cloudflare, situs perlu diterbitkan ulang.</p></main>', 503);
  await siapkanTabel(env.DB);
  if (!await sudahMasuk(request, env)) return layarMasuk();
  const cari = new URL(request.url).searchParams;
  if (cari.has('hapus')) return tanyaHapus(env.DB, cari.get('hapus'));
  return cari.has('semua') ? semua(env.DB, Number(cari.get('semua'))) : utama(env.DB, cari.has('tersimpan'), cari.get('dokumen'));
}

export async function onRequestPost({ request, env }) {
  if (!siap(env)) return ke('/admin');
  if (request.headers.get('origin') !== new URL(request.url).origin) return layarMasuk('Permintaan ditolak. Coba lagi dari laman ini.', 403);
  await siapkanTabel(env.DB);
  // Unggahan baru dibaca setelah dipastikan dari Anda.
  if (/multipart/i.test(request.headers.get('content-type') || '') && !await sudahMasuk(request, env)) return layarMasuk('Sesi Anda sudah berakhir. Masuk lagi, ya.', 401);
  const isi = await request.formData();
  const aksi = isi.get('aksi');
  if (aksi === 'masuk') return masuk(request, env, String(isi.get('sandi') || ''));
  if (!await sudahMasuk(request, env)) return layarMasuk('Sesi Anda sudah berakhir. Masuk lagi, ya.', 401);

  if (aksi === 'keluar') {
    await env.DB.prepare('DELETE FROM sesi WHERE token = ?').bind(await sidik(env.ADMIN_PASSWORD, bacaToken(request))).run();
    return ke('/admin', kuki('', 0));
  }
  if (aksi === 'simpan') {
    await env.DB.batch(BAGIAN.map((b) => env.DB.prepare('INSERT INTO pengaturan (kunci, tampil) VALUES (?, ?) ON CONFLICT (kunci) DO UPDATE SET tampil = excluded.tampil')
      .bind(b.kunci, isi.has(b.kunci) ? 1 : 0)));
    return ke('/admin?tersimpan=1');
  }
  if (aksi === 'dokumen-tambah') return ke('/admin?dokumen=' + await tambahDokumen(env.DB, isi) + '#dokumen');
  const id = String(isi.get('id') || '');
  if (aksi === 'dokumen-tampil') {
    await env.DB.prepare('UPDATE dokumen SET tampil = ? WHERE id = ?').bind(isi.get('tampil') ? 1 : 0, id).run();
    return ke('/admin#dokumen');
  }
  if (aksi === 'dokumen-hapus') {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM dokumen_halaman WHERE dokumen = ?').bind(id),
      env.DB.prepare('DELETE FROM dokumen WHERE id = ?').bind(id),
    ]);
    return ke('/admin?dokumen=terhapus#dokumen');
  }
  return ke('/admin');
}
