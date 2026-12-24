// Pemutar playlist YouTube di beranda. Dimuat hanya setelah tombol putar
// ditekan; setelah itu lagu berikutnya berjalan otomatis.
(function () {
  'use strict';

  var layar = document.querySelector('[data-layar]');
  if (!layar) return;

  var mulai = layar.querySelector('[data-putar-playlist]');
  var judul = document.querySelector('[data-judul-playlist]');
  var tautan = document.querySelector('[data-tautan-playlist]');
  var pilihan = Array.from(document.querySelectorAll('button[data-playlist]'));
  var aktif = pilihan.find(function (p) { return p.getAttribute('aria-pressed') === 'true'; });

  function putar() {
    var nama = aktif.textContent.trim();
    var bingkai = document.createElement('iframe');
    bingkai.title = 'Pemutar YouTube: ' + nama;
    bingkai.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    // YouTube menolak memutar bila asal halaman tidak dikirim.
    bingkai.referrerPolicy = 'strict-origin-when-cross-origin';
    bingkai.src = 'https://www.youtube-nocookie.com/embed/videoseries?list=' +
      encodeURIComponent(aktif.dataset.playlist) + '&autoplay=1&playsinline=1';
    layar.replaceChildren(bingkai);
    bingkai.focus();
  }

  function pilih(tombol) {
    if (tombol === aktif) return;
    aktif = tombol;
    pilihan.forEach(function (p) { p.setAttribute('aria-pressed', String(p === aktif)); });
    var nama = aktif.textContent.trim();
    judul.textContent = nama;
    tautan.href = 'https://www.youtube.com/playlist?list=' + encodeURIComponent(aktif.dataset.playlist);
    mulai.setAttribute('aria-label', 'Putar playlist ' + nama);
    if (layar.querySelector('iframe')) putar();
  }

  mulai.addEventListener('click', putar);
  pilihan.forEach(function (p) {
    p.addEventListener('click', function () { pilih(p); });
  });
})();
