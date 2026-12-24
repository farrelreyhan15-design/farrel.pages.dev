// Dipakai bersama oleh _middleware.js dan admin.js.

export const KISAH = ['kisah1', 'kisah2', 'kisah3', 'kisah4', 'kisah5', 'kisah6'];

// Urutan sakelar di ruang admin. "sub" adalah bagian di dalam portofolio.
export const BAGIAN = [
  { kunci: 'portofolio', nama: 'Portofolio' },
  { kunci: 'sertifikasi', nama: 'Sertifikasi & pelatihan', sub: true },
  { kunci: 'pekerjaan', nama: 'Pengalaman kerja', sub: true },
  { kunci: 'playlist', nama: 'Playlist' },
  { kunci: 'pembuka', nama: 'Layar pembuka' },
  ...KISAH.map((kunci, i) => ({ kunci, nama: 'Kisah ' + (i + 1) })),
];

export const SIMPAN_HARI = 90;
const HARI = 24 * 60 * 60 * 1000;

export async function siapkanTabel(db) {
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS pengaturan (kunci TEXT PRIMARY KEY, tampil INTEGER NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS kunjungan (id INTEGER PRIMARY KEY, waktu INTEGER NOT NULL, laman TEXT NOT NULL, lokasi TEXT, perangkat TEXT, asal TEXT)'),
    db.prepare('CREATE INDEX IF NOT EXISTS kunjungan_waktu ON kunjungan (waktu)'),
    db.prepare('CREATE TABLE IF NOT EXISTS sesi (token TEXT PRIMARY KEY, habis INTEGER NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS percobaan (asal TEXT NOT NULL, waktu INTEGER NOT NULL)'),
  ]);
}

export function hapusLama(db) {
  return db.prepare('DELETE FROM kunjungan WHERE waktu < ?').bind(Date.now() - SIMPAN_HARI * HARI);
}

// Kunci bagian yang sedang dimatikan.
export async function bacaTersembunyi(db) {
  const { results } = await db.prepare('SELECT kunci FROM pengaturan WHERE tampil = 0').all();
  return new Set(results.map((r) => r.kunci));
}

/* ---------- Sesi admin ---------- */

export const KUKI = '__Host-admin';

export async function sidik(rahasia, teks) {
  const e = new TextEncoder();
  const kunci = await crypto.subtle.importKey('raw', e.encode(rahasia), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const hasil = new Uint8Array(await crypto.subtle.sign('HMAC', kunci, e.encode(teks)));
  return Array.from(hasil, (b) => b.toString(16).padStart(2, '0')).join('');
}

// Pengaturan Cloudflare yang masih kurang; kosong berarti ruang admin siap.
export function kurang(env) {
  const daftar = [];
  if (!env.DB) daftar.push('Database DB belum terhubung.');
  if (!env.ADMIN_PASSWORD) daftar.push('ADMIN_PASSWORD belum ada.');
  else if (env.ADMIN_PASSWORD.length < 12) daftar.push('ADMIN_PASSWORD kurang dari 12 karakter.');
  return daftar;
}

export const siap = (env) => kurang(env).length === 0;

export function bacaToken(request) {
  const cocok = (request.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-admin=([0-9a-f]{64})(?:;|$)/);
  return cocok && cocok[1];
}

export async function sudahMasuk(request, env) {
  const token = bacaToken(request);
  if (!token || !siap(env)) return false;
  // Sidiknya memakai kata sandi, jadi mengganti kata sandi mengakhiri semua sesi.
  const baris = await env.DB.prepare('SELECT 1 FROM sesi WHERE token = ? AND habis > ?')
    .bind(await sidik(env.ADMIN_PASSWORD, token), Date.now()).first();
  return Boolean(baris);
}
