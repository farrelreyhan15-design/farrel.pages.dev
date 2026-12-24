# Panduan membangun situs pribadi Farrel

Folder `design/` berisi rancangan situs yang dibuat di kanvas desain Claude. File `.dc.html` itu bukan halaman jadi: di dalamnya ada sintaks templat (`{{...}}`, `<sc-for>`, `<sc-if>`, `<x-dc>`, `<helmet>`) dan kelas `DCLogic`. Tugasnya adalah mengubah rancangan ini menjadi situs statis biasa yang bisa di-host di Cloudflare Pages.

## Yang harus dibuat

- HTML, CSS dan JavaScript biasa, tanpa framework dan tanpa langkah build.
- Struktur yang disarankan:
  - `index.html` (dari `beranda.dc.html`)
  - `portofolio.html`
  - `kisah/1.html` sampai `kisah/6.html`
  - `assets/style.css` (gaya bersama)
  - `assets/main.js` (tombol Dengarkan dan hal kecil lain)
- Halaman `contoh-review-buku.dc.html` hanya contoh tata letak. Jangan diterbitkan dulu, dan arahkan tautan "Lihat semua tulisan" ke bagian Tulisan di beranda.
- Teks semua kisah wajib sama persis dengan yang ada di rancangan, termasuk letak pergantian baris (`<br>`). Jangan mengubah kata apa pun.

## Hal yang harus dipertahankan

- Tema hitam, putih dan abu-abu saja. Tidak ada warna lain dan tidak ada emoji.
- Font Google: Space Grotesk (judul), Inter (teks antarmuka), Newsreader (teks kisah).
- Tagline kecil "Men With His Black" di samping logo "farrel.".
- Animasi Matahari dan Bulan di halaman kisah, digerakkan oleh scroll lewat CSS `animation-timeline: view()` dengan `view-timeline-name: --sec` dan `animation-range: contain 0% contain 100%`:
  - Matahari berupa bulatan putih bertekstur dengan garis melengkung yang terus berputar. Matahari mulai tinggi lalu turun dan meredup sampai melewati garis ufuk.
  - Bulan berupa bulatan abu-abu berkawah. Bulan naik dan makin terang, lalu berada di atas Matahari di akhir halaman.
  - Kisah 2 (Gerhana): keduanya bertemu di tengah, Bulan menggelap menutupi Matahari, lalu berpisah lagi. Posisi memakai variabel CSS `--gl`, `--sh`, `--mh` supaya juga benar di HP.
  - Kisah 3 (Fase-Fase Bulan): Bulan berganti fase dari sabit, separuh, purnama, sampai bulan baru.
  - Lapisan animasi memakai `position: sticky`, dengan tinggi `min(100vh, 1100px)` dan margin bawah negatif yang nilainya sama.
  - Hormati `prefers-reduced-motion`.
- Tombol "Dengarkan kisah ini" memakai Web Speech API (`speechSynthesis`, `lang = 'id-ID'`). Teks yang dibacakan ada di kelas `Component` tiap kisah.
- Tampilan HP (`@media (max-width: 640px)`) sudah dirancang. Pertahankan ukuran huruf, jarak dan susunan satu kolomnya.
- Kontak: hanya email dan LinkedIn. Jangan menambahkan nomor HP atau alamat rumah.

## Selesai jika

- Semua halaman terbuka tanpa error di Chrome desktop dan di layar selebar 375 px.
- Semua tautan antarhalaman berfungsi, termasuk navigasi Bagian sebelumnya dan berikutnya.
- Ada `README.md` singkat yang menjelaskan proyek dan cara deploy ke Cloudflare Pages: tanpa build command, output directory `/`.
