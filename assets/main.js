// Tombol "Dengarkan kisah ini". Voice over belum ada, jadi untuk sementara
// tombolnya hanya memberi tahu bahwa fitur ini masih dalam pengembangan.
(function () {
  'use strict';

  document.addEventListener('click', function (e) {
    var tombol = e.target.closest && e.target.closest('[data-dengarkan]');
    if (!tombol) return;
    var kotak = tombol.closest('.dengar');
    kotak.querySelector('[data-status]').textContent = 'Dalam pengembangan';
    kotak.querySelector('.dengar-ket').textContent = 'Voice over kisah ini belum tersedia';
  });
})();
