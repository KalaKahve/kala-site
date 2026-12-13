/*
 * Kala — CSV ayrıştırıcı (Google E-Tablo "Web'de yayınla → CSV" çıktısı için).
 * RFC 4180: tırnaklı alan, tırnak içinde virgül ve satır sonu, "" kaçışı, CRLF/LF/CR,
 * UTF-8 BOM, boş satırlar. Tarayıcıda window.KalaCSV, Node'da module.exports.
 */
(function (kok) {
  "use strict";

  function ayristir(metin) {
    if (typeof metin !== "string") return [];
    if (metin.charCodeAt(0) === 0xfeff) metin = metin.slice(1); // BOM
    var satirlar = [], satir = [], alan = "", tirnakta = false, i = 0, n = metin.length, c;
    while (i < n) {
      c = metin[i];
      if (tirnakta) {
        if (c === '"') {
          if (metin[i + 1] === '"') { alan += '"'; i += 2; continue; }
          tirnakta = false; i++; continue;
        }
        alan += c; i++; continue;
      }
      if (c === '"') { tirnakta = true; i++; continue; }
      if (c === ",") { satir.push(alan); alan = ""; i++; continue; }
      if (c === "\r" || c === "\n") {
        satir.push(alan); alan = "";
        satirlar.push(satir); satir = [];
        if (c === "\r" && metin[i + 1] === "\n") i++;
        i++; continue;
      }
      alan += c; i++;
    }
    if (alan !== "" || satir.length) { satir.push(alan); satirlar.push(satir); }
    // Tamamen boş satırları at ("" veya ",,,")
    return satirlar.filter(function (s) { return s.some(function (h) { return h.trim() !== ""; }); });
  }

  // Başlık ve anahtar normalleştirme: "Onaylandı " -> "onaylandi", "Fiyat Al-götür" -> "fiyat_al_gotur"
  var TR = { "ç": "c", "ğ": "g", "ı": "i", "i̇": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u" };
  function anahtar(s) {
    return String(s == null ? "" : s)
      .replace(/İ/g, "i").replace(/I/g, "ı").toLocaleLowerCase("tr-TR")
      .replace(/i̇|[çğıöşüâîû]/g, function (h) { return TR[h] || h; })
      .trim().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  }

  function nesneler(metin) {
    var s = ayristir(metin);
    if (!s.length) return [];
    var basliklar = s[0].map(anahtar);
    return s.slice(1).map(function (satir) {
      var o = {};
      basliklar.forEach(function (b, i) { if (b) o[b] = (satir[i] == null ? "" : String(satir[i])).trim(); });
      return o;
    });
  }

  // "evet", "Evet", "E", "x", "✓", "1", "doğru", "true" -> true
  function evetMi(d) {
    var a = anahtar(d);
    return a === "evet" || a === "e" || a === "x" || a === "1" || a === "dogru" || a === "true" || String(d).trim() === "✓";
  }

  // "110", "110 TL", "1.038", "1.038,50", "1038,5", "₺96" -> sayı; boş/geçersiz -> null
  function sayi(d) {
    var s = String(d == null ? "" : d).replace(/[^0-9.,-]/g, "");
    if (!s || !/[0-9]/.test(s)) return null;
    if (s.indexOf(",") >= 0) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    var n = parseFloat(s);
    return isFinite(n) ? n : null;
  }

  // "07:00", "7.00", "07.30", "7" -> dakika; geçersiz -> null
  function saat(d) {
    var m = String(d == null ? "" : d).trim().match(/^(\d{1,2})(?:[:.](\d{2}))?$/);
    if (!m) return null;
    var h = +m[1], dk = m[2] ? +m[2] : 0;
    return h < 24 && dk < 60 ? h * 60 + dk : null;
  }

  var api = { ayristir: ayristir, nesneler: nesneler, anahtar: anahtar, evetMi: evetMi, sayi: sayi, saat: saat };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else kok.KalaCSV = api;
})(this);
