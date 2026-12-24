# farrel.pages.dev

Situs pribadi Farrel: beranda, portofolio, dan seri kisah "Bulan dan Matahari". Dibuat dengan HTML, CSS, dan JavaScript biasa, tanpa framework dan tanpa langkah build.

## Isi

- `index.html`: beranda
- `portofolio.html`: portofolio
- `kisah/1.html` sampai `kisah/6.html`: enam bagian kisah
- `assets/style.css`: gaya semua halaman
- `assets/main.js`: tombol "Dengarkan kisah ini", untuk sementara menampilkan "Dalam pengembangan" sampai voice over dibuat
- `assets/playlist.js`: pemutar playlist YouTube di beranda
- Layar pembuka di `index.html` (`#pembuka`): muncul sekali tiap kunjungan, dengan pilihan masuk dengan atau tanpa musik
- `assets/navigasi.js`: berpindah halaman tanpa memutus lagu yang sedang diputar
- `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`: ikon di tab browser dan layar utama HP
- `assets/berkas.js`: membuka gambar dokumen di portofolio
- `_redirects`: mengalihkan folder rancangan ke beranda supaya tidak tampil di situs
- `design/`: rancangan asli

Naskah untuk voice over ada di `<script id="narasi">` di bagian bawah tiap halaman kisah. Kalau teks kisah berubah, ubah juga bagian itu.

## Mengganti playlist

Tombol playlist ada di bagian `id="playlist"` pada `index.html`. Isi `data-playlist` dengan ID setelah `list=` di tautan YouTube, lalu hapus `disabled` kalau tombolnya belum aktif. Untuk playlist pertama, ubah juga tautan "Buka di YouTube" di bawahnya.

Playlist harus **Publik** atau **Tidak publik**, bukan **Pribadi**. Lagu yang ditambah atau dihapus di YouTube otomatis ikut terputar di situs, tetapi daftar judulnya tidak. Perbarui juga `<div class="kotak-lagu">` di `index.html`: `data-lagu` berisi ID playlist, dan `data-video` berisi ID video tiap lagu. Jumlah lagu dihitung otomatis.

## Melihat di komputer sendiri

```bash
python3 -m http.server 8000
```

Lalu buka http://localhost:8000.

## Deploy ke Cloudflare Pages

1. Di dashboard Cloudflare, buka **Workers & Pages**, buat proyek Pages, lalu hubungkan repositori ini.
2. Framework preset: **None**.
3. Build command: kosongkan.
4. Build output directory: `/`.
5. Simpan dan deploy. Setelah itu, setiap push ke `main` otomatis diterbitkan.

## Yang masih perlu diisi

- Playlist "Teman menulis" dan "Malam yang panjang" di `index.html`
- Gambar proyek di `portofolio.html`
- Status sertifikat BNSP di `portofolio.html` (bagian `id="sertifikasi"`), setelah sertifikatnya terbit
- Judul Bagian 7 di `kisah/6.html`
- Tombol unduh CV, setelah file PDF-nya tersedia
