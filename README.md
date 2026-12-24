# farrel.pages.dev

Situs pribadi Farrel: beranda, portofolio, dan seri kisah "Bulan dan Matahari". Dibuat dengan HTML, CSS, dan JavaScript biasa, tanpa framework dan tanpa langkah build.

## Isi

- `index.html`: beranda
- `portofolio.html`: portofolio
- `kisah/1.html` sampai `kisah/6.html`: enam bagian kisah
- `assets/style.css`: gaya semua halaman
- `assets/main.js`: tombol "Dengarkan kisah ini"
- `_redirects`: mengalihkan folder rancangan ke beranda supaya tidak tampil di situs
- `design/`: rancangan asli

Teks yang dibacakan tombol "Dengarkan" ada di `<script id="narasi">` di bagian bawah tiap halaman kisah. Kalau teks kisah berubah, ubah juga bagian itu.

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

- Daftar lagu dan sampul playlist di `index.html`
- Gambar proyek dan ringkasan sertifikasi BNSP di `portofolio.html`
- Judul Bagian 7 di `kisah/6.html`
- Tombol unduh CV, setelah file PDF-nya tersedia
