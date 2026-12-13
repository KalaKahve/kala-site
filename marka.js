/* KALA — marka bölümleri: KALA Kahvesi serisi, Butik koleksiyonu, Kutunu oluştur, #NeyeKaçKala.
 * Fiyatlar burada YOK: satış fiyatları kesinleşince tabloya (urunler/paketler) eklenir. */
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var amblem = function (r) { return window.kalaAmblem ? window.kalaAmblem(r) : ""; };

  // ---- KALA Kahvesi serisi
  var SERI = [
    { ad: "KALA Türk Kahvesi", gr: ["100 g", "250 g", "500 g"], yer: "Günlük tüketim", not: "Her günün kahvesi; taze çekilir, KALA ambalajıyla." },
    { ad: "KALA Necmettin Dibek", gr: ["100 g", "250 g"], yer: "Geleneksel kahve", not: "Yumuşak içimli dibek kahvesi." },
    { ad: "KALA Damla Sakızlı Kahve", gr: ["100 g", "250 g"], yer: "Aromalı seri", not: "Damla sakızının kokusuyla." },
    { ad: "KALA Menengiç", gr: ["100 g", "250 g"], yer: "Geleneksel alternatif", not: "Kahve içmeyene, akşama." },
    { ad: "KALA Dolum Kutusu", gr: ["250 g"], yer: "Yeniden kullanılabilir kutu", not: "Bir kere al, hep doldur.", link: "#doldur" },
    { ad: "KALA Yedek", gr: ["250 g"], yer: "Kutunu yenile", not: "Dolum Kutun için yedek paket.", link: "#doldur" },
    { ad: "KALA Ofis Paketi", gr: ["1 kg"], yer: "Kurumsal tüketim", not: "Ofis mutfağına taze çekilmiş kahve.", link: "#kurumsal" },
    { ad: "KALA Hediye Kutusu", gr: ["Seçilebilir içerik"], yer: "Özel günler", not: "Kahveni ve yanındakileri sen seç.", link: "#kutu" }
  ];
  $("#kala-seri").innerHTML = SERI.map(function (p) {
    return '<article class="paket"><div class="ust-serit"></div><span class="kucuk">' + esc(p.yer) + "</span><h3>" + esc(p.ad) + '</h3><div class="gram">' +
      p.gr.map(function (g) { return "<span>" + esc(g) + "</span>"; }).join("") + '</div><p class="kucuk">' + esc(p.not) + "</p>" +
      '<p class="fiyat-not">' + (p.link ? '<a href="' + p.link + '">Ayrıntı</a> · ' : "") + "Fiyat yakında</p></article>";
  }).join("");

  // ---- Butik koleksiyonu
  var KOLEKSIYON = [
    { s: "k-sabah", zaman: "Sabaha kala", ad: "Sabah Kalası", icerik: "Dibek kahvesi", soz: "Güne başlamadan önce." },
    { s: "k-aksam", zaman: "Akşama kala", ad: "Akşam Kalası", icerik: "Menengiç", soz: "Günün telaşı geride kaldığında." },
    { s: "k-bayram", zaman: "Bayrama kala", ad: "Bayram Kalası", icerik: "Damla sakızlı kahve", soz: "Sevdiklerin kapını çalmadan önce." },
    { s: "k-yolda", zaman: "Yola kala", ad: "Yolda Kala", icerik: "12 × 7 g tek içimlik", soz: "Ofiste, yolculukta, dilediğin yerde." }
  ];
  $("#koleksiyon").innerHTML = KOLEKSIYON.map(function (k) {
    return '<article class="kala-kutu ' + k.s + '"><span class="zaman">' + esc(k.zaman) + "</span><h3>" + esc(k.ad) + '</h3><span class="icerik">' + esc(k.icerik) + "</span><p>" + esc(k.soz) + "</p></article>";
  }).join("");

  // ---- Kutunu oluştur
  var KAHVE = ["Sabah Kalası", "Akşam Kalası", "Bayram Kalası", "KALA Türk Kahvesi", "Billur Türk Kahvesi"];
  var YAN = ["Fıstıklı lokum", "Damla sakızlı macun", "Türk kahvesi fincanı", "Çikolata"];
  var TESLIM = ["Dükkândan teslim", "Kadıköy içi kurye talebi", "Kargo talebi"];
  function chipler(ad, tip, liste, secili) {
    return liste.map(function (x, i) {
      return '<label class="chip"><input type="' + tip + '" name="' + ad + '" value="' + esc(x) + '"' + (secili.indexOf(i) >= 0 ? " checked" : "") + "><span>" + esc(x) + "</span></label>";
    }).join("");
  }
  $("#kutu-kahve").innerHTML = chipler("kutu-kahve", "radio", KAHVE, [0]);
  $("#kutu-yan").innerHTML = chipler("kutu-yan", "checkbox", YAN, [0]);
  $("#kutu-teslim").innerHTML = chipler("kutu-teslim", "radio", TESLIM, [0]);
  var notAlan = $("#kutu-not");
  notAlan.value = "Hoş geldin komşu!";
  function secilen(ad) { return Array.prototype.slice.call(document.querySelectorAll('input[name="' + ad + '"]:checked')).map(function (i) { return i.value; }); }
  function kutuCiz() {
    var kahve = secilen("kutu-kahve")[0] || "", yan = secilen("kutu-yan"), teslim = secilen("kutu-teslim")[0] || "", not = notAlan.value.trim();
    $("#kutu-ozet").innerHTML = [["Kahve", kahve], ["Yanında", yan.length ? yan.join(", ") : "Yalnız kahve"], ["Teslimat", teslim]]
      .map(function (r) { return "<li><span>" + r[0] + "</span><span>" + esc(r[1]) + "</span></li>"; }).join("");
    $("#kutu-kart").textContent = not ? "“" + not + "”" : "Kart boş kalsın";
    var m = window.KALA_MODEL, i = m && m.isletme, b = $("#kutu-gonder"), d = $("#kutu-not-durum");
    var metin = "Merhaba KALA, hediye kutusu istiyorum:\nKahve: " + kahve + "\nYanında: " + (yan.join(", ") || "yok") + "\nKart: " + (not || "boş") + "\nTeslimat: " + teslim + "\nTeslim günü:\nKanal: site";
    if (i && i.whatsappGecerli) {
      b.href = "https://wa.me/" + i.whatsapp + "?text=" + encodeURIComponent(metin); b.removeAttribute("aria-disabled");
      d.textContent = "WhatsApp açılır, mesaj hazır gelir. Fiyatı ve teslim gününü yanıtımızda teyit ederiz. Bu form ödeme almaz.";
    } else {
      b.href = "#iletisim"; b.setAttribute("aria-disabled", "true");
      d.textContent = "Hediye kutusu siparişi açılışla birlikte başlıyor. Şimdilik dükkâna uğrayabilir ya da Instagram'dan yazabilirsin.";
    }
  }
  $("#kutu-form").addEventListener("change", kutuCiz);
  $("#kutu-form").addEventListener("submit", function (e) { e.preventDefault(); });
  notAlan.addEventListener("input", kutuCiz);
  $("#kutu-gonder").addEventListener("click", function (e) { if (this.getAttribute("aria-disabled") === "true") { e.preventDefault(); document.getElementById("iletisim").scrollIntoView(); } });
  document.addEventListener("kala:veri", kutuCiz);
  kutuCiz();

  // ---- #NeyeKaçKala
  var ORNEK = [["Trene", "3 dakika"], ["İşe", "10 dakika"], ["Eve", "1 durak"], ["Hafta sonuna", "1 kahve"], ["Yeni bir hayata", "1 adım"],
    ["Güzel bir habere", "Bir umut"], ["Bir buluşmaya", "5 dakika"], ["Yeni başlangıçlara", "Bir fincan"]];
  var neye = $("#kala-neye"), ne = $("#kala-ne");
  function hazirlar(kok, liste, alan) {
    kok.innerHTML = liste.map(function (x) { return '<button type="button" class="hazir" aria-pressed="false" data-d="' + esc(x) + '">' + esc(x) + "</button>"; }).join("");
    kok.addEventListener("click", function (e) { var t = e.target.closest("button"); if (!t) return; alan.value = t.getAttribute("data-d"); kartCiz(); });
  }
  hazirlar($("#kala-neye-secim"), ORNEK.map(function (o) { return o[0]; }), neye);
  hazirlar($("#kala-ne-secim"), ORNEK.map(function (o) { return o[1]; }).filter(function (x, i, a) { return a.indexOf(x) === i; }), ne);
  function kartCiz() {
    $("#kk-neye").textContent = neye.value.trim() || "Senin";
    $("#kk-ne").textContent = ne.value.trim() || "…";
    var acik = (document.querySelector('input[name="kala-renk"]:checked') || {}).value === "acik";
    $("#kala-kart").classList.toggle("acik", acik);
    document.querySelectorAll(".hazir").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-d") === neye.value.trim() || b.getAttribute("data-d") === ne.value.trim())); });
  }
  [neye, ne].forEach(function (a) { a.addEventListener("input", kartCiz); });
  document.querySelectorAll('input[name="kala-renk"]').forEach(function (r) { r.addEventListener("change", kartCiz); });
  kartCiz();
  $("#kala-galeri").innerHTML = ORNEK.concat([["Senin", "…"]]).map(function (o, i) {
    return '<div class="kalakart' + (i % 2 ? " acik" : "") + '"><span class="marka">KALA</span><span class="neye">' + esc(o[0]) + '</span><span class="ne-kadar">' + esc(o[1]) + '</span><span class="kala">' + (o[1] === "…" ? "kala?" : "kala.") + '</span><span class="etiket-h">#NeyeKaçKala</span></div>';
  }).join("");

  // Amblemleri (sonradan eklenenler dahil) çiz
  if (window.kalaLogoCiz) window.kalaLogoCiz();
})();

/* Instagram: ayarlar.js > instagramGonderileri dolu ise Instagram'ın resmî gömme kodu (embed.js) yüklenir. */
(function () {
  "use strict";
  var A = window.KALA_AYARLAR || {}, kok = document.getElementById("ig-akis");
  if (!kok) return;
  var hesap = (A.instagramHesabi || "kalakahvesi").replace(/^@/, "");
  var liste = (A.instagramGonderileri || []).filter(function (u) { return /^https:\/\/www\.instagram\.com\/(p|reel)\/[\w-]+\/?/.test(u); }).slice(0, 6);
  if (!liste.length) {
    var kartlar = ["Sabah Kalası", "Sofra günü", "#NeyeKaçKala"].map(function (t, i) {
      return '<a class="ig-kutu ig-' + i + '" href="https://www.instagram.com/' + hesap + '/" target="_blank" rel="noopener"><span>' + t + "</span></a>";
    }).join("");
    kok.innerHTML = '<div class="ig-bos">' + kartlar + "</div>";
    return;
  }
  kok.innerHTML = liste.map(function (u) {
    var temiz = u.split("?")[0];
    return '<blockquote class="instagram-media" data-instgrm-permalink="' + temiz + '" data-instgrm-version="14"><a href="' + temiz + '" target="_blank" rel="noopener">Bu gönderiyi Instagram\'da gör</a></blockquote>';
  }).join("");
  var s = document.createElement("script");
  s.async = true; s.src = "https://www.instagram.com/embed.js";
  document.body.appendChild(s);
})();
