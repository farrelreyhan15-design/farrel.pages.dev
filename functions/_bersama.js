// Dipakai bersama oleh semua fungsi.

export const aman = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

export const KISAH = ['kisah1', 'kisah2', 'kisah3', 'kisah4', 'kisah5', 'kisah6'];

// Urutan sakelar di ruang admin. "sub" adalah bagian di dalam portofolio.
export const BAGIAN = [
  { kunci: 'portofolio', nama: 'Portofolio' },
  { kunci: 'sertifikasi', nama: 'Sertifikasi & pelatihan', sub: true },
  { kunci: 'pekerjaan', nama: 'Pengalaman kerja', sub: true },
  { kunci: 'media', nama: 'YouTube & Instagram', sub: true },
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
    db.prepare('CREATE TABLE IF NOT EXISTS dokumen (id TEXT PRIMARY KEY, judul TEXT NOT NULL, ket TEXT NOT NULL, mendatar INTEGER NOT NULL, tampil INTEGER NOT NULL, dibuat INTEGER NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS dokumen_halaman (dokumen TEXT NOT NULL, nomor INTEGER NOT NULL, jenis TEXT NOT NULL, isi TEXT NOT NULL, PRIMARY KEY (dokumen, nomor))'),
  ]);

  // Kolom yang ditambahkan belakangan, untuk database yang sudah telanjur ada.
  const { results } = await db.prepare("SELECT name FROM pragma_table_info('kunjungan')").all();
  const ada = results.map((r) => r.name);
  if (ada.includes('jaringan') && ada.includes('robot')) return;
  try {
    await db.batch([
      db.prepare('ALTER TABLE kunjungan ADD COLUMN jaringan TEXT'),
      db.prepare('ALTER TABLE kunjungan ADD COLUMN robot INTEGER NOT NULL DEFAULT 0'),
      // Kota pusat data Amazon; kunjungan lama tidak punya nama jaringan.
      db.prepare("UPDATE kunjungan SET robot = 1 WHERE lokasi LIKE 'Boardman,%'"),
    ]);
  } catch (e) {
    if (!/duplicate column/i.test(e.message)) throw e; // permintaan lain sudah menambahkannya
  }
}

/* ---------- Jaringan pengunjung ---------- */

const PENYEDIA = [
  [/telekomunikasi selular|telkomsel/i, 'Telkomsel'], [/telekomunikasi indonesia|telkom indonesia|telkomnet/i, 'Telkom Indonesia'],
  [/indosat/i, 'Indosat'], [/xl axiata|xlsmart|excelcom/i, 'XL'], [/hutchison/i, 'Tri'], [/smartfren/i, 'Smartfren'],
  [/biznet/i, 'Biznet'], [/link ?net|first ?media/i, 'First Media'], [/amazon|\baws\b/i, 'Amazon'], [/google/i, 'Google'],
  [/microsoft/i, 'Microsoft'], [/facebook|meta platforms/i, 'Meta'],
];

// Cloudflare, Fastly, dan Akamai Technologies sengaja tidak termasuk, karena
// pengguna iPhone dengan iCloud Private Relay datang dari sana.
const PUSAT_DATA = /amazon|\baws\b|google|microsoft|facebook|meta platforms|digital ?ocean|\bovh|hetzner|linode|akamai connected cloud|oracle|vultr|choopa|constant company|alibaba|tencent|contabo|leaseweb|m247|datacamp|scaleway|ionos|hostinger|hosting|data ?cent(er|re)|\bcloud(?!flare)/i;

export function jaringan(organisasi) {
  const nama = String(organisasi || '').trim();
  if (!nama) return { nama: null, robot: 0 };
  const dikenal = PENYEDIA.find(([pola]) => pola.test(nama));
  return { nama: dikenal ? dikenal[1] : nama.slice(0, 60), robot: PUSAT_DATA.test(nama) ? 1 : 0 };
}

export function hapusLama(db) {
  return db.prepare('DELETE FROM kunjungan WHERE waktu < ?').bind(Date.now() - SIMPAN_HARI * HARI);
}

// Kunci bagian yang sedang dimatikan.
export async function bacaTersembunyi(db) {
  const { results } = await db.prepare('SELECT kunci FROM pengaturan WHERE tampil = 0').all();
  return new Set(results.map((r) => r.kunci));
}

/* ---------- Dokumen ---------- */

export async function bacaDokumen(db, hanyaTampil) {
  const { results } = await db.prepare('SELECT id, judul, ket, mendatar, tampil, (SELECT COUNT(*) FROM dokumen_halaman h WHERE h.dokumen = d.id) AS halaman ' +
    'FROM dokumen d' + (hanyaTampil ? ' WHERE tampil = 1' : '') + ' ORDER BY dibuat, id').all();
  return results;
}

// Isi gambar disimpan sebagai teks, karena D1 mengirim data biner sebagai daftar angka.
export function keBase64(data) {
  let teks = '';
  for (let i = 0; i < data.length; i += 32768) teks += String.fromCharCode.apply(null, data.subarray(i, i + 32768));
  return btoa(teks);
}

export function dariBase64(teks) {
  const biner = atob(teks);
  const data = new Uint8Array(biner.length);
  for (let i = 0; i < biner.length; i++) data[i] = biner.charCodeAt(i);
  return data;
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
