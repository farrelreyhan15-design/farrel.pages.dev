// Ruang admin di /admin. Butuh database D1 bernama DB dan rahasia
// ADMIN_PASSWORD (paling sedikit 12 huruf) di pengaturan Cloudflare Pages.
import { BAGIAN, KUKI, bacaTersembunyi, bacaToken, hapusLama, kurang, siap, siapkanTabel, sidik, sudahMasuk } from './_bersama.js';

const HARI = 24 * 60 * 60 * 1000;
const WIB = 7 * 60 * 60 * 1000;
const LAMA_SESI = 7 * HARI;
const JEDA = 15 * 60 * 1000;
const BATAS_COBA = 8;
const SEHALAMAN = 50;

const aman = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

function halaman(isi, status = 200, tambahan = {}) {
  return new Response('<!doctype html><html lang="id"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">' +
    '<title>Ruang admin</title><link rel="icon" href="/favicon.svg" type="image/svg+xml">' +
    '<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@700&amp;family=Inter:wght@400;600&amp;display=swap" rel="stylesheet">' +
    '<link rel="stylesheet" href="/assets/admin.css"></head><body>' + isi + '</body></html>', {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
      'referrer-policy': 'same-origin',
      'content-security-policy': "default-src 'none'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; " +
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

async function utama(db, tersimpan) {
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
  return halaman('<div class="lebar">' + kepala + '<main class="dua"><section><h1>Pengunjung</h1><div class="angka">' +
    angka(n.hari, 'hari ini', n.robotHari) + angka(n.minggu, '7 hari terakhir', n.robotMinggu) + angka(n.bulan, '30 hari terakhir', n.robotBulan) + '</div>' +
    daftar(baris.results) +
    (n.semua > baris.results.length ? `<p class="abu">Menampilkan ${baris.results.length} dari ${n.semua} · <a href="/admin?semua=1">Lihat semua</a></p>` : '') +
    '<p class="abu">Dihitung tiap kali laman dibuka, jadi satu orang bisa tercatat beberapa kali. Tanda "Robot?" adalah perkiraan dari jaringannya. Kunjungan Anda tidak dicatat selama Anda masuk di sini.</p>' +
    '</section><section><h1>Yang ditampilkan</h1><form method="post" action="/admin"><input type="hidden" name="aksi" value="simpan">' +
    BAGIAN.map((b) => `<label class="sakelar${b.sub ? ' sub' : ''}"><span>${aman(b.nama)}</span><input type="checkbox" name="${b.kunci}"${mati.has(b.kunci) ? '' : ' checked'}></label>`).join('') +
    '<button class="utama">Simpan perubahan</button>' +
    (tersimpan ? '<p class="pesan" role="status">Tersimpan. Perubahannya langsung berlaku.</p>' : '') +
    '</form></section></main></div>');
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
  return cari.has('semua') ? semua(env.DB, Number(cari.get('semua'))) : utama(env.DB, cari.has('tersimpan'));
}

export async function onRequestPost({ request, env }) {
  if (!siap(env)) return ke('/admin');
  if (request.headers.get('origin') !== new URL(request.url).origin) return layarMasuk('Permintaan ditolak. Coba lagi dari laman ini.', 403);
  await siapkanTabel(env.DB);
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
  return ke('/admin');
}
