// Gambar dokumen dari database, di /dokumen/<id>/<halaman>. Hanya terbuka kalau
// dokumennya sedang ditampilkan di portofolio, atau bagi admin yang sudah masuk.
import { bacaTersembunyi, dariBase64, sudahMasuk } from '../_bersama.js';

const kosong = () => new Response('Dokumen tidak ditemukan.', {
  status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
});

export async function onRequestGet({ request, env, params }) {
  const [id, nomor, lebih] = params.alamat || [];
  if (!env.DB || lebih !== undefined || !/^[0-9a-f]{32}$/.test(id || '') || !/^[1-9][0-9]?$/.test(nomor || '')) return kosong();
  try {
    const dokumen = await env.DB.prepare('SELECT tampil FROM dokumen WHERE id = ?').bind(id).first();
    if (!dokumen) return kosong();
    const mati = await bacaTersembunyi(env.DB);
    const terbuka = dokumen.tampil && !mati.has('portofolio') && !mati.has('sertifikasi');
    if (!terbuka && !await sudahMasuk(request, env)) return kosong();
    const h = await env.DB.prepare('SELECT jenis, isi FROM dokumen_halaman WHERE dokumen = ? AND nomor = ?').bind(id, Number(nomor)).first();
    if (!h) return kosong();
    return new Response(dariBase64(h.isi), {
      headers: { 'content-type': h.jenis, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' },
    });
  } catch (e) {
    if (!/no such table/.test(e.message)) console.error('Dokumen tidak terbaca:', e.message);
    return kosong();
  }
}
