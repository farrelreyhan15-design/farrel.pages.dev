// Mengecilkan gambar dokumen di perangkat Anda sebelum diunggah. Lokasi foto
// dan data lain yang menempel pada berkasnya ikut hilang.
(function () {
  'use strict';
  var SISI = 1600;

  function kecilkan(berkas) {
    return createImageBitmap(berkas).then(function (g) {
      var skala = Math.min(1, SISI / Math.max(g.width, g.height));
      var kanvas = document.createElement('canvas');
      kanvas.width = Math.round(g.width * skala);
      kanvas.height = Math.round(g.height * skala);
      var k = kanvas.getContext('2d');
      k.fillStyle = '#FFFFFF';
      k.fillRect(0, 0, kanvas.width, kanvas.height);
      k.drawImage(g, 0, 0, kanvas.width, kanvas.height);
      return new Promise(function (selesai, gagal) {
        kanvas.toBlob(function (b) {
          if (b) selesai({ isi: b, mendatar: kanvas.width > kanvas.height });
          else gagal(new Error('gambar kosong'));
        }, 'image/jpeg', 0.85);
      });
    });
  }

  document.querySelectorAll('form[data-unggah]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var kolom = form.elements.halaman;
      var tombol = form.querySelector('button');
      var pesan = form.querySelector('.pesan');
      if (tombol.disabled) return;
      tombol.disabled = true;
      pesan.textContent = 'Mengunggah…';
      var urut = Array.from(kolom.files).sort(function (a, b) {
        return a.name.localeCompare(b.name, 'id', { numeric: true });
      });
      Promise.all(urut.map(kecilkan)).then(function (hasil) {
        var baru = new DataTransfer();
        hasil.forEach(function (h, i) { baru.items.add(new File([h.isi], (i + 1) + '.jpg', { type: 'image/jpeg' })); });
        kolom.files = baru.files;
        form.elements.mendatar.value = hasil[0].mendatar ? '1' : '';
        form.submit();
      }).catch(function () {
        tombol.disabled = false;
        pesan.textContent = 'Gambarnya tidak bisa dibaca. Pakai JPG, PNG, atau WebP.';
      });
    });
  });

  // Tombol kembali di browser menampilkan lagi halaman lama apa adanya.
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
})();
