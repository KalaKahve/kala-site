/*
 * KALA logo bileşeni: TEK YER. Ana amblem: kemer içinde kum saati (marka planı, 13 Aralık 2026).
 * Kum saati çizimi kurumsal kimlik dosyasındaki çizimdir; kemer onu çevreler.
 * Logo değişirse yalnız bu dosya ve favicon.svg değişir.
 * "logo taslak" rozeti: ayarlar.js > logoTaslakRozeti = true ile açılır.
 */
(function () {
  function amblem(renk, cizgi) {
    var r = renk || "#4A0F18", k = cizgi || 1;
    return '<path d="M12 116 V52 A38 38 0 0 1 88 52 V116" fill="none" stroke="' + r + '" stroke-width="' + (3 * k) + '"/>' +
      '<path d="M6 116 H94" stroke="' + r + '" stroke-width="' + (3.4 * k) + '" stroke-linecap="round"/>' +
      '<g transform="translate(27 34) scale(.58)">' +
      '<path d="M12 6 H68 M12 94 H68" fill="none" stroke="' + r + '" stroke-width="' + (6.4 * k) + '" stroke-linecap="round"/>' +
      '<path d="M20 6 C20 34 37 42 38.5 50 C37 58 20 66 20 94 M60 6 C60 34 43 42 41.5 50 C43 58 60 66 60 94" fill="none" stroke="' + r + '" stroke-width="' + (4.4 * k) + '"/>' +
      '<path d="M29 30 H51 C47 39 42 44 40 49 C38 44 33 39 29 30 Z M24 91 C27 79 35 74 40 72 C45 74 53 79 56 91 Z" fill="' + r + '"/>' +
      '<path d="M40 50 V72" stroke="' + r + '" stroke-width="1.4"/></g>';
  }
  window.kalaAmblem = function (renk, etiket) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" ' + (etiket ? 'role="img" aria-label="' + etiket + '"' : 'aria-hidden="true"') + ' focusable="false">' + amblem(renk) + "</svg>";
  };
  var SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 96" role="img" aria-label="KALA" focusable="false">' +
    '<g transform="translate(4 4) scale(.74)">' + amblem("#4A0F18") + "</g>" +
    '<text x="92" y="60" font-family="\'Cormorant Garamond\', Georgia, serif" font-weight="600" font-size="60" letter-spacing="12" fill="#4A0F18">KALA</text>' +
    '<text x="94" y="84" font-family="\'Urbanist\', system-ui, sans-serif" font-weight="600" font-size="12.5" letter-spacing="3.2" fill="#741B26">KAHVE · ZAMAN · YAŞAM</text>' +
    "</svg>";
  function ciz() {
    var rozet = window.KALA_AYARLAR && window.KALA_AYARLAR.logoTaslakRozeti === true;
    var els = document.querySelectorAll("[data-logo]");
    for (var i = 0; i < els.length; i++) {
      els[i].innerHTML = '<span class="logo-svg">' + SVG + "</span>" +
        (rozet ? '<span class="logo-not" title="Logo tescil kontrolü sürüyor.">logo taslak</span>' : "");
    }
    var am = document.querySelectorAll("[data-amblem]");
    for (var j = 0; j < am.length; j++) am[j].innerHTML = window.kalaAmblem(am[j].getAttribute("data-amblem"));
  }
  window.kalaLogoCiz = ciz;
  ciz();
})();
