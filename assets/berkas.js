// Membuka dokumen (tautan dengan data-berkas) dalam jendela di atas halaman.
// Tanpa JavaScript, tautannya membuka gambar halaman pertama.
(function () {
  'use strict';

  function buka(tautan) {
    var jendela = document.createElement('dialog');
    jendela.className = 'berkas-jendela';
    jendela.setAttribute('aria-label', tautan.dataset.judul);
    jendela.innerHTML = '<div class="berkas-kepala"><span></span>' +
      '<button type="button" class="berkas-tutup" aria-label="Tutup">' +
      '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path></svg>' +
      '</button></div>';
    jendela.querySelector('span').textContent = tautan.dataset.judul;

    tautan.dataset.berkas.split(' ').forEach(function (alamat, i) {
      var gambar = document.createElement('img');
      gambar.className = 'berkas-halaman';
      gambar.src = alamat;
      gambar.alt = tautan.dataset.judul + ', halaman ' + (i + 1);
      jendela.appendChild(gambar);
    });

    jendela.addEventListener('click', function (e) {
      if (e.target === jendela || e.target.closest('.berkas-tutup')) jendela.close();
    });
    jendela.addEventListener('close', function () {
      jendela.remove();
      tautan.focus();
    });
    document.body.appendChild(jendela);
    jendela.showModal();
  }

  document.addEventListener('click', function (e) {
    var tautan = e.target.closest && e.target.closest('a[data-berkas]');
    if (!tautan || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!window.HTMLDialogElement) return;
    e.preventDefault();
    buka(tautan);
  });
})();
