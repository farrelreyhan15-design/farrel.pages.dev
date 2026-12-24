// Pemutar playlist YouTube. Dimuat hanya setelah tombol putar atau salah satu
// lagu ditekan; setelah itu lagu berikutnya berjalan otomatis. Pemutarnya
// tetap hidup saat navigasi.js mengganti isi halaman.
(function () {
  'use strict';

  var apiSiap = null;
  var pemutar = null;    // elemen .pemutar-tetap, ada selama musik diputar
  var playlist = null;   // ID playlist yang dipilih
  var lagu = null;       // ID video yang sedang diputar
  var judulLagu = {};
  var layar = null;      // tempat video di beranda, null di halaman lain
  var pengamat = new ResizeObserver(letakkan);

  // Musik dari layar pembuka dimulai di pojok, karena tempat videonya belum
  // terlihat. Begitu tempat itu tampak di layar, videonya pindah ke sana.
  var melayang = false;
  var penglihat = new IntersectionObserver(function (catatan) {
    if (!catatan[catatan.length - 1].isIntersecting) return;
    melayang = false;
    letakkan();
  }, { threshold: 0.5 });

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

  // Di beranda pemutar menutupi .pemutar-layar, di halaman lain di pojok.
  function letakkan() {
    if (!pemutar) return;
    var mini = !layar || melayang;
    pemutar.classList.toggle('mini', mini);
    var gaya = pemutar.style;
    if (mini) {
      gaya.top = gaya.left = gaya.width = gaya.height = '';
      return;
    }
    var k = layar.getBoundingClientRect();
    gaya.top = k.top + window.scrollY + 'px';
    gaya.left = k.left + window.scrollX + 'px';
    gaya.width = k.width + 'px';
    gaya.height = k.height + 'px';
  }

  function tandai(video) {
    lagu = video || null;
    if (pemutar) pemutar.querySelector('.pemutar-lagu').textContent = judulLagu[lagu] || 'Sedang diputar';
    document.querySelectorAll('.lagu').forEach(function (l) {
      if (l.dataset.video !== lagu) {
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

  function tutup() {
    pemutar.remove();
    pemutar = null;
    tandai(null);
  }

  function buatPemutar() {
    pemutar = document.createElement('aside');
    pemutar.className = 'pemutar-tetap';
    pemutar.setAttribute('aria-label', 'Pemutar musik');
    pemutar.innerHTML = '<div class="pemutar-bilah"><span class="pemutar-lagu"></span>' +
      '<button type="button" class="pemutar-tutup" aria-label="Hentikan musik">' +
      '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path></svg>' +
      '</button></div>';
    pemutar.querySelector('.pemutar-tutup').addEventListener('click', tutup);
    document.body.appendChild(pemutar);
  }

  function putar(video) {
    if (!pemutar) buatPemutar();
    var lama = pemutar.querySelector('iframe');
    if (lama) lama.remove();

    var bingkai = document.createElement('iframe');
    bingkai.title = 'Pemutar YouTube';
    bingkai.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    // YouTube menolak memutar bila asal halaman tidak dikirim.
    bingkai.referrerPolicy = 'strict-origin-when-cross-origin';
    bingkai.src = 'https://www.youtube.com/embed/' + (video || 'videoseries') +
      '?list=' + encodeURIComponent(playlist) +
      '&autoplay=1&playsinline=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
    pemutar.appendChild(bingkai);
    letakkan();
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

  // Menghubungkan bagian playlist di beranda dengan pemutar.
  function siapkan() {
    pengamat.disconnect();
    penglihat.disconnect();
    layar = document.querySelector('[data-layar]');
    letakkan();
    if (!layar) return;

    var mulai = layar.querySelector('[data-putar-playlist]');
    var pilihan = Array.from(document.querySelectorAll('button[data-playlist]'));

    function tampilkan(tombol) {
      var nama = tombol.textContent.trim();
      var total = 0;
      playlist = tombol.dataset.playlist;
      pilihan.forEach(function (p) { p.setAttribute('aria-pressed', String(p === tombol)); });
      document.querySelector('[data-judul-playlist]').textContent = nama;
      document.querySelector('[data-tautan-playlist]').href = 'https://www.youtube.com/playlist?list=' + encodeURIComponent(playlist);
      mulai.setAttribute('aria-label', 'Putar playlist ' + nama);
      document.querySelectorAll('[data-lagu]').forEach(function (d) {
        d.hidden = d.dataset.lagu !== playlist;
        if (!d.hidden) total = d.querySelectorAll('.lagu').length;
      });
      document.querySelector('[data-jumlah-lagu]').textContent = total ? total + ' lagu · ' : '';
    }

    pilihan.forEach(function (p) {
      p.addEventListener('click', function () {
        if (p.dataset.playlist === playlist) return;
        tampilkan(p);
        if (pemutar) putar();
      });
    });
    mulai.addEventListener('click', function () { putar(); });
    document.querySelectorAll('.lagu').forEach(function (l) {
      judulLagu[l.dataset.video] = l.querySelector('.lagu-judul').textContent;
      l.addEventListener('click', function () {
        putar(l.dataset.video);
        layar.scrollIntoView({ block: 'nearest' });
      });
    });

    tampilkan(pilihan.find(function (p) {
      return playlist ? p.dataset.playlist === playlist : p.getAttribute('aria-pressed') === 'true';
    }));
    tandai(lagu);
    pengamat.observe(layar);
    pengamat.observe(document.body);
    penglihat.observe(layar);
    letakkan();
  }

  function masuk() {
    if (pembuka.returnValue !== 'musik') return;
    melayang = true;
    penglihat.disconnect();
    penglihat.observe(layar);
    putar();
  }

  siapkan();
  document.addEventListener('halaman:tiba', siapkan);

  var pembuka = document.getElementById('pembuka');
  if (pembuka && pembuka.open) pembuka.addEventListener('close', masuk);
  else if (pembuka) masuk(); // tombolnya ditekan sebelum skrip ini siap
})();
