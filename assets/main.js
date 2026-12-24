// Tombol "Dengarkan kisah ini": membacakan teks #narasi dengan Web Speech API.
(function () {
  'use strict';

  function siapkan() {
    var tombol = document.querySelector('[data-dengarkan]');
    var narasi = document.getElementById('narasi');
    if (!tombol || !narasi) return;

    var kotak = tombol.closest('.dengar');
    var status = kotak.querySelector('[data-status]');
    var synth = window.speechSynthesis;
    var bisa = Boolean(synth && window.SpeechSynthesisUtterance);

    // Dibacakan per kalimat, karena Chrome sering memutus ucapan yang panjang.
    var kalimat = narasi.textContent.match(/[^.?!]+[.?!]*\s*/g) || [];
    var antrean = []; // disimpan agar tidak dibuang sebelum onend terpanggil
    var sesi = 0;

    function tampilkan(diputar) {
      kotak.classList.toggle('diputar', diputar);
      tombol.setAttribute('aria-label', diputar ? 'Hentikan pembacaan' : 'Dengarkan kisah');
      status.textContent = diputar ? 'Sedang dibacakan…' : 'Dengarkan kisah ini';
    }

    function berhenti() {
      sesi += 1; // peristiwa dari pembacaan lama diabaikan
      antrean = [];
      synth.cancel();
      tampilkan(false);
    }

    function mulai() {
      synth.cancel();
      sesi += 1;
      var milikku = sesi;
      function selesai() {
        if (milikku === sesi) berhenti();
      }
      antrean = kalimat.map(function (teks) {
        var u = new SpeechSynthesisUtterance(teks.trim());
        u.lang = 'id-ID';
        u.rate = 0.85;
        u.onerror = selesai;
        return u;
      });
      antrean[antrean.length - 1].onend = selesai;
      antrean.forEach(function (u) { synth.speak(u); });
      tampilkan(true);
    }

    tombol.addEventListener('click', function () {
      if (!bisa) {
        status.textContent = 'Browser ini belum bisa membacakan';
        return;
      }
      if (kotak.classList.contains('diputar')) berhenti();
      else mulai();
    });

    if (bisa) {
      window.addEventListener('pagehide', berhenti);
      document.addEventListener('halaman:pergi', function () {
        window.removeEventListener('pagehide', berhenti);
        berhenti();
      }, { once: true });
    }
  }

  siapkan();
  // Dikirim oleh navigasi.js saat isi halaman diganti tanpa memuat ulang.
  document.addEventListener('halaman:tiba', siapkan);
})();
