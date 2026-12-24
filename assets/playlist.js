// Pemutar playlist YouTube di beranda. Dimuat hanya setelah tombol putar atau
// salah satu lagu ditekan; setelah itu lagu berikutnya berjalan otomatis.
(function () {
  'use strict';

  var layar = document.querySelector('[data-layar]');
  if (!layar) return;

  var mulai = layar.querySelector('[data-putar-playlist]');
  var judul = document.querySelector('[data-judul-playlist]');
  var tautan = document.querySelector('[data-tautan-playlist]');
  var jumlah = document.querySelector('[data-jumlah-lagu]');
  var pilihan = Array.from(document.querySelectorAll('button[data-playlist]'));
  var daftar = Array.from(document.querySelectorAll('[data-lagu]'));
  var aktif = pilihan.find(function (p) { return p.getAttribute('aria-pressed') === 'true'; });
  var apiSiap = null;

  function tandai(video) {
    document.querySelectorAll('.lagu').forEach(function (l) {
      if (l.dataset.video !== video) {
        l.removeAttribute('aria-current');
        return;
      }
      l.setAttribute('aria-current', 'true');
      // Gulir daftarnya saja, bukan halamannya, sampai lagu ini terlihat.
      var kotak = l.closest('.daftar-lagu');
      var atas = l.parentNode.offsetTop;
      var bawah = atas + l.offsetHeight;
      if (atas < kotak.scrollTop) kotak.scrollTop = atas;
      else if (bawah > kotak.scrollTop + kotak.clientHeight) kotak.scrollTop = bawah - kotak.clientHeight;
    });
  }

  // API resmi YouTube, dipakai untuk mengetahui lagu yang sedang diputar.
  function muatApi() {
    if (!apiSiap) {
      apiSiap = new Promise(function (siap) {
        window.onYouTubeIframeAPIReady = siap;
        var skrip = document.createElement('script');
        skrip.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(skrip);
      });
    }
    return apiSiap;
  }

  function putar(video) {
    var bingkai = document.createElement('iframe');
    bingkai.title = 'Pemutar YouTube: ' + aktif.textContent.trim();
    bingkai.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    // YouTube menolak memutar bila asal halaman tidak dikirim.
    bingkai.referrerPolicy = 'strict-origin-when-cross-origin';
    bingkai.src = 'https://www.youtube.com/embed/' + (video || 'videoseries') +
      '?list=' + encodeURIComponent(aktif.dataset.playlist) +
      '&autoplay=1&playsinline=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
    layar.replaceChildren(bingkai);
    tandai(video);

    muatApi().then(function () {
      if (!bingkai.isConnected) return; // sudah diganti lagu lain
      function perbarui(e) {
        var isi = e.target.getPlaylist();
        var sekarang = isi && isi[e.target.getPlaylistIndex()];
        if (sekarang && bingkai.isConnected) tandai(sekarang);
      }
      new window.YT.Player(bingkai, { events: { onReady: perbarui, onStateChange: perbarui } });
    });
  }

  function tampilkanDaftar() {
    var total = 0;
    daftar.forEach(function (d) {
      d.hidden = d.dataset.lagu !== aktif.dataset.playlist;
      if (!d.hidden) total = d.querySelectorAll('.lagu').length;
    });
    jumlah.textContent = total ? total + ' lagu · ' : '';
  }

  function pilih(tombol) {
    if (tombol === aktif) return;
    aktif = tombol;
    pilihan.forEach(function (p) { p.setAttribute('aria-pressed', String(p === aktif)); });
    var nama = aktif.textContent.trim();
    judul.textContent = nama;
    tautan.href = 'https://www.youtube.com/playlist?list=' + encodeURIComponent(aktif.dataset.playlist);
    mulai.setAttribute('aria-label', 'Putar playlist ' + nama);
    tampilkanDaftar();
    if (layar.querySelector('iframe')) putar();
  }

  mulai.addEventListener('click', function () { putar(); });
  pilihan.forEach(function (p) {
    p.addEventListener('click', function () { pilih(p); });
  });
  document.querySelectorAll('.lagu').forEach(function (l) {
    l.addEventListener('click', function () {
      putar(l.dataset.video);
      layar.scrollIntoView({ block: 'nearest' });
    });
  });
  tampilkanDaftar();
})();
