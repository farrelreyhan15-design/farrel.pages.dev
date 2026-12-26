// Berjalan sebelum setiap laman: menyembunyikan bagian yang dimatikan di
// ruang admin dan mencatat kunjungan. Tanpa database, situs tampil biasa.
import { KISAH, aman, bacaDokumen, bacaTersembunyi, bacaToken, hapusLama, jaringan, siapkanTabel, sudahMasuk } from './_bersama.js';

const NAMA = { beranda: 'Beranda', portofolio: 'Portofolio' };
KISAH.forEach((k, i) => { NAMA[k] = 'Kisah ' + (i + 1); });

const PRIVASI = '<p class="privasi">Laman ini mencatat waktu kunjungan, laman yang dibuka, perkiraan kota, nama penyedia internet, jenis perangkat, dan asal tautan. ' +
  'Alamat IP tidak disimpan, dan catatan dihapus setelah 90 hari.</p>';

function rapikan(path) {
  try { path = decodeURIComponent(path); } catch (e) { /* pakai apa adanya */ }
  return path.toLowerCase().replace(/\/{2,}/g, '/').replace(/(.)\/$/, '$1').replace(/\.html$/, '');
}

function lamanDari(path) {
  const p = rapikan(path);
  if (p === '/' || p === '/index') return 'beranda';
  if (p === '/portofolio') return 'portofolio';
  const k = p.match(/^\/kisah\/([1-6])$/);
  return k ? 'kisah' + k[1] : null;
}

function tidakAda() {
  return new Response('<!doctype html><html lang="id"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><title>Tidak ditampilkan</title>' +
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/style.css"></head>' +
    '<body><main class="bagian-ajakan"><p class="footer-judul">Laman ini sedang tidak ditampilkan.</p>' +
    '<p><a href="/" class="tombol-garis" style="display: inline-block">Kembali ke beranda</a></p></main></body></html>', {
    status: 404,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function tulisDokumen(d) {
  const alamat = Array.from({ length: d.halaman }, (_, i) => `/dokumen/${d.id}/${i + 1}`);
  return `<a class="berkas" href="${alamat[0]}" data-berkas="${alamat.join(' ')}" data-judul="${aman(d.judul)}">` +
    `<img class="berkas-gambar" src="${alamat[0]}" loading="lazy" alt="Halaman pertama ${aman(d.judul)}">` +
    `<span class="berkas-isi"><span class="berkas-judul">${aman(d.judul)}</span>` + (d.ket ? `<span class="berkas-ket">${aman(d.ket)}</span>` : '') + '</span></a>';
}

function saring(respons, url, mati, dokumen) {
  const sampul = dokumen.find((d) => d.mendatar) || dokumen[0];
  return new HTMLRewriter()
    .on('[data-dokumen]', {
      element(el) { el.setInnerContent(dokumen.map(tulisDokumen).join(''), { html: true }); },
    })
    .on('[data-sampul]', {
      element(el) { if (sampul) el.replace(`<img class="karya-gambar" src="/dokumen/${sampul.id}/1" loading="lazy" alt="${aman(sampul.judul)}">`, { html: true }); },
    })
    .on('[data-bagian]', {
      element(el) { if (mati.has(el.getAttribute('data-bagian'))) el.remove(); },
    })
    .on('a[href]', {
      element(el) {
        let tujuan;
        try { tujuan = new URL(el.getAttribute('href'), url); } catch (e) { return; }
        if (tujuan.origin !== url.origin) return;
        const hash = tujuan.hash.slice(1);
        if (mati.has(lamanDari(tujuan.pathname)) || mati.has(hash)) el.remove();
      },
    })
    .on('[data-jumlah-kisah]', {
      element(el) { el.setInnerContent(String(KISAH.filter((k) => !mati.has(k)).length)); },
    })
    .on('.footer', { element(el) { el.append(PRIVASI, { html: true }); } })
    .on('.kisah-nav', { element(el) { el.after(PRIVASI, { html: true }); } })
    .transform(respons);
}

function perangkat(ua) {
  if (/ipad|tablet|android(?!.*mobile)/i.test(ua)) return 'Tablet';
  return /mobi|iphone|android/i.test(ua) ? 'HP' : 'Laptop';
}

// Aplikasi sering tidak mengirim alamat asal, tetapi browser bawaannya
// menyebut nama aplikasinya. Instagram juga menandai tautan di bio.
function aplikasi(request, url) {
  const ua = request.headers.get('user-agent') || '';
  if (/\bInstagram\b/.test(ua) || /^(ig|instagram)$/i.test(url.searchParams.get('utm_source') || '')) return 'dari Instagram';
  if (/LinkedInApp/.test(ua)) return 'dari LinkedIn';
  if (/\bFB(AN|AV)\b/.test(ua)) return 'dari Facebook';
  return null;
}

function asal(request, url) {
  let dari = null;
  try { dari = new URL(request.headers.get('referer')); } catch (e) { /* tidak dikirim */ }
  if (!dari || dari.origin !== url.origin) {
    const app = aplikasi(request, url);
    if (app) return app;
  }
  if (!dari) return 'langsung';
  if (dari.origin === url.origin) return 'dari ' + (NAMA[lamanDari(dari.pathname)] || 'laman ini');
  const h = dari.hostname.toLowerCase().replace(/^www\./, '');
  const dikenal = [[/(^|\.)linkedin\.|^lnkd\.in$/, 'LinkedIn'], [/(^|\.)google\./, 'Google'], [/(^|\.)instagram\./, 'Instagram'],
    [/(^|\.)whatsapp\.|^wa\.me$/, 'WhatsApp'], [/(^|\.)facebook\./, 'Facebook'], [/^t\.co$|(^|\.)twitter\.|^x\.com$/, 'X'], [/(^|\.)github\./, 'GitHub']]
    .find(([pola]) => pola.test(h));
  return 'dari ' + (dikenal ? dikenal[1] : h.slice(0, 60));
}

function lokasi(cf) {
  if (!cf || !cf.country) return 'Tidak diketahui';
  let negara = cf.country;
  try { negara = new Intl.DisplayNames(['id'], { type: 'region' }).of(cf.country); } catch (e) { /* pakai kodenya */ }
  return cf.city && cf.city !== negara ? cf.city + ', ' + negara : negara;
}

async function catat(request, env, url, laman) {
  try {
    if (bacaToken(request) && await sudahMasuk(request, env)) return; // kunjungan Anda sendiri
    const { nama, robot } = jaringan(request.cf && request.cf.asOrganization);
    const simpan = () => env.DB.batch([
      env.DB.prepare('INSERT INTO kunjungan (waktu, laman, lokasi, perangkat, asal, jaringan, robot) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(Date.now(), NAMA[laman], lokasi(request.cf), perangkat(request.headers.get('user-agent') || ''), asal(request, url), nama, robot),
      hapusLama(env.DB),
    ]);
    try {
      await simpan();
    } catch (e) {
      if (!/no column/i.test(e.message)) throw e;
      await siapkanTabel(env.DB); // tabel dari versi sebelumnya
      await simpan();
    }
  } catch (e) {
    console.error('Kunjungan tidak tercatat:', e.message);
  }
}

export async function onRequest({ request, env, next, waitUntil }) {
  const url = new URL(request.url);
  const path = rapikan(url.pathname);

  // Sama dengan _redirects, yang tidak berlaku untuk permintaan lewat fungsi.
  if (/^\/design(\/|$)/.test(path) || path === '/panduan-untuk-claude-code.md' || path === '/panduan-untuk-claude-code') {
    return Response.redirect(url.origin + '/', 302);
  }
  if (path === '/admin' || !env.DB || !['GET', 'HEAD'].includes(request.method)) return next();

  let mati;
  try {
    mati = await bacaTersembunyi(env.DB);
  } catch (e) {
    // Tabelnya baru dibuat saat ruang admin pertama kali dibuka.
    if (!/no such table/.test(e.message)) console.error('Pengaturan tidak terbaca:', e.message);
    return next();
  }
  if (KISAH.every((k) => mati.has(k))) mati.add('tulisan');
  if (mati.has('playlist')) mati.add('pembuka');

  const laman = lamanDari(url.pathname);
  if (mati.has(laman)) return tidakAda();

  // Isi laman bergantung pada pengaturan, jadi salinan lama tidak boleh dipakai.
  const kepala = new Headers(request.headers);
  kepala.delete('if-none-match');
  kepala.delete('if-modified-since');
  const respons = await next(new Request(request, { headers: kepala }));
  if (!/text\/html/.test(respons.headers.get('content-type') || '')) return respons;

  const robot = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp\/|curl|wget|python|headless|monitor/i;
  const pramuat = /prefetch|prerender/.test((request.headers.get('sec-purpose') || '') + (request.headers.get('purpose') || ''));
  if (laman && respons.status === 200 && request.method === 'GET' && !pramuat && !robot.test(request.headers.get('user-agent') || 'bot')) {
    waitUntil(catat(request, env, url, laman));
  }

  const baru = new Response(respons.body, respons);
  baru.headers.delete('etag');
  baru.headers.delete('last-modified');
  baru.headers.set('cache-control', 'no-cache');
  let dokumen = [];
  if (laman === 'portofolio' && !mati.has('sertifikasi')) {
    try {
      dokumen = (await bacaDokumen(env.DB, true)).filter((d) => d.halaman);
    } catch (e) {
      if (!/no such table/.test(e.message)) console.error('Dokumen tidak terbaca:', e.message);
    }
  }
  return saring(baru, url, mati, dokumen);
}
