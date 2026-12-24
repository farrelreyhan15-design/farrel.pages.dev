// Selama musik diputar, tautan antarhalaman hanya mengganti isi halaman,
// sehingga pemutar (.pemutar-tetap) tidak ikut dimuat ulang.
// Kalau tidak ada musik, tautan bekerja seperti biasa.
(function () {
  'use strict';

  var posisi = {};       // posisi gulir tiap riwayat
  var nomor = 0;         // riwayat yang sedang dibuka
  var terakhir = 0;
  var dimuat = alamat(location);
  var permintaan = null;

  function alamat(u) { return u.pathname + u.search; }

  function muatFont(dokumen) {
    var ada = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(function (l) { return l.href; });
    return Promise.all(Array.from(dokumen.querySelectorAll('link[rel="stylesheet"][href^="https://fonts."]'))
      .filter(function (l) { return ada.indexOf(l.href) < 0; })
      .map(function (l) {
        return new Promise(function (selesai) {
          var baru = document.createElement('link');
          baru.rel = 'stylesheet';
          baru.onload = baru.onerror = selesai;
          baru.href = l.href;
          document.head.appendChild(baru);
          setTimeout(selesai, 1500);
        });
      }));
  }

  function pasang(dokumen) {
    var pemutar = document.querySelector('.pemutar-tetap');
    document.dispatchEvent(new Event('halaman:pergi'));
    Array.from(document.body.childNodes).forEach(function (n) {
      if (n !== pemutar) n.remove();
    });
    dokumen.querySelectorAll('body script[src]').forEach(function (s) { s.remove(); });
    Array.from(dokumen.body.childNodes).forEach(function (n) {
      document.body.insertBefore(document.adoptNode(n), pemutar);
    });
    document.body.className = dokumen.body.className;
    document.title = dokumen.title;
    var lama = document.querySelector('meta[name="description"]');
    var baru = dokumen.querySelector('meta[name="description"]');
    if (lama && baru) lama.content = baru.content;
    document.dispatchEvent(new Event('halaman:tiba'));
  }

  function gulir(hash, y) {
    var tujuan = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (typeof y === 'number') window.scrollTo(0, y);
    else if (tujuan) tujuan.scrollIntoView();
    else window.scrollTo(0, 0);
  }

  // Beri tahu pembaca layar bahwa halaman sudah berganti.
  function fokus() {
    var utama = document.querySelector('main');
    if (!utama) return;
    utama.tabIndex = -1;
    utama.focus({ preventScroll: true });
  }

  function buka(url, sebelumPasang, y) {
    if (permintaan) permintaan.abort();
    var ini = permintaan = new AbortController();
    var akhir;
    return fetch(url.href, { signal: ini.signal }).then(function (r) {
      if (!r.ok || !/text\/html/.test(r.headers.get('content-type'))) throw new Error('bukan halaman');
      akhir = new URL(r.url);
      akhir.hash = url.hash;
      return r.text();
    }).then(function (teks) {
      var dokumen = new DOMParser().parseFromString(teks, 'text/html');
      return muatFont(dokumen).then(function () {
        if (ini.signal.aborted) return;
        sebelumPasang(akhir);
        dimuat = alamat(location);
        pasang(dokumen);
        gulir(akhir.hash, y);
        fokus();
      });
    }).catch(function (e) {
      if (e.name !== 'AbortError') location.assign(url.href);
    });
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target || a.hasAttribute('download') || a.origin !== location.origin) return;
    if (!document.querySelector('.pemutar-tetap')) return;
    if (a.hash && alamat(a) === alamat(location)) return; // tautan di halaman yang sama
    e.preventDefault();
    buka(new URL(a.href), function (akhir) {
      posisi[nomor] = window.scrollY;
      history.scrollRestoration = 'manual';
      history.replaceState({ nomor: nomor }, '');
      nomor = terakhir += 1;
      history.pushState({ nomor: nomor }, '', akhir.href);
    });
  });

  window.addEventListener('popstate', function (e) {
    var tuju = e.state && typeof e.state.nomor === 'number' ? e.state.nomor : null;
    if (alamat(location) === dimuat) {
      if (permintaan) permintaan.abort();
      if (tuju !== null && tuju !== nomor) {
        posisi[nomor] = window.scrollY;
        nomor = tuju;
        gulir(location.hash, posisi[nomor]);
      }
      return;
    }
    posisi[nomor] = window.scrollY;
    if (tuju !== null) nomor = tuju;
    buka(new URL(location.href), function () {}, tuju === null ? undefined : posisi[tuju]);
  });
})();
