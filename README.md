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
- `functions/`: ruang admin (`/admin`), pencatatan kunjungan, penyembunyian laman, dan dokumen portofolio
- `_routes.json`: berkas yang tidak perlu melewati fungsi
- `design/`: rancangan asli

Naskah untuk voice over ada di `<script id="narasi">` di bagian bawah tiap halaman kisah. Kalau teks kisah berubah, ubah juga bagian itu.

## Mengaktifkan ruang admin

Sebelum langkah ini selesai, situs tampil biasa dan `/admin` belum bisa dipakai.

1. Di dashboard Cloudflare, buat database **D1**, misalnya bernama `laman-farrel`.
2. Buka proyek Pages `farrel`, lalu **Settings** > **Bindings**. Tambahkan **D1 database** dengan nama variabel `DB` dan pilih database tadi.
3. Di **Settings** > **Variables and Secrets**, tambahkan `ADMIN_PASSWORD` dengan jenis **Secret**. Isinya kata sandi paling sedikit 12 huruf. Jangan pernah menulisnya di repo ini.
4. Buka **Deployments**, lalu pilih **Retry deployment** pada deployment terbaru.
5. Buka `/admin` dan masuk. Tabelnya dibuat otomatis, dan pencatatan dimulai saat itu.

Mengganti `ADMIN_PASSWORD` mengakhiri semua sesi yang masih masuk. Alamat IP pengunjung tidak disimpan, dan catatan dihapus setelah 90 hari. Laman yang dimatikan tetap terbaca di repo ini selama repo publik.

Bagian baru bisa diberi sakelar dengan menambahkan `data-bagian="nama"` di HTML dan namanya di `functions/_bersama.js`.

## Dokumen portofolio

Gambar sertifikat dan dokumen lain disimpan di database D1, bukan di repo ini. Unggah dan atur lewat bagian **Dokumen** di `/admin`. Dokumen baru tersembunyi sampai sakelarnya dinyalakan, lalu muncul di bagian Sertifikasi & pelatihan. Jangan menaruh dokumen pribadi di repo ini, karena riwayatnya bisa dibaca siapa saja.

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
- Isi konten Instagram dan video pilihan lain di `portofolio.html` (bagian `id="media"`)
- Status sertifikat BNSP di `portofolio.html` (bagian `id="sertifikasi"`), setelah sertifikatnya terbit
- Judul Bagian 7 di `kisah/6.html`
- Tombol unduh CV, setelah file PDF-nya tersedia
