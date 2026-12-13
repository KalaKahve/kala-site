/* Kala Göztepe — site uygulaması (Aşama 1: WhatsApp ile yolda sipariş). Çerçevesiz, düz JavaScript. */
(function () {
  "use strict";
  var A = window.KALA_AYARLAR, KV = window.KalaVeri;
  var $ = function (s, k) { return (k || document).querySelector(s); };
  var $$ = function (s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  function oku(dep, k, v) { try { var s = dep.getItem(k); return s ? JSON.parse(s) : v; } catch (e) { return v; } }
  function yaz(dep, k, v) { try { dep.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function sil(dep, k) { try { dep.removeItem(k); } catch (e) {} }
  var LS = (function () { try { return window.localStorage; } catch (e) { return null; } })();
  var SS = (function () { try { return window.sessionStorage; } catch (e) { return null; } })();
  var bos = { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} };
  LS = LS || bos; SS = SS || bos;

  var SEPET_K = "kala_sepet", HZ_K = "kala_her_zamanki", SIP_K = "kala_siparis", KANAL_K = "kala_kanal", ONIZ_K = "kala_onizleme";
  var AKIS = ["sepet", "varis", "ad", "ozet", "tamam"];

  // ---- Parametreler: kanal kodu ve önizleme
  var param = new URLSearchParams(location.search);
  (function () {
    var k = (param.get("k") || param.get("utm_source") || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24);
    if (k) yaz(SS, KANAL_K, k);
    if (param.get("onizleme") === "1") yaz(SS, ONIZ_K, true);
    if (param.get("onizleme") === "0") sil(SS, ONIZ_K);
    if (k && !location.hash) history.replaceState(null, "", location.pathname + location.search + "#siparis");
  })();
  var onizleme = !!oku(SS, ONIZ_K, false); /* ?onizleme=1 ile onaysız bilgiler "örnek" etiketiyle görünür; ?onizleme=0 kapatır */
  function kanal() { return oku(SS, KANAL_K, "") || "site"; }

  // ---- Zaman yardımcıları
  var simdi = KV.simdi;
  function dkSimdi() { var t = simdi(); return t.getHours() * 60 + t.getMinutes(); }
  function saatYaz(dk) { var h = Math.floor(dk / 60) % 24, m = dk % 60; return (h < 10 ? "0" : "") + h + "." + (m < 10 ? "0" : "") + m; }
  function tl(n) { return n.toLocaleString("tr-TR") + " TL"; }
  function tarihStr(d) { return KV.bugunMetni(d); }
  function tarihDate(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2], 12, 0); }
  function tarihYaz(d) { return d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" }); }
  var AY_EKI = ["'ta", "'ta", "'ta", "'da", "'ta", "'da", "'da", "'ta", "'de", "'de", "'da", "'ta"]; // Ocak'ta … Aralık'ta
  function gunAyEki(s) { var d = tarihDate(s); return d.toLocaleDateString("tr-TR", { day: "numeric", month: "long" }) + AY_EKI[d.getMonth()]; }
  function gunEkle(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }

  // ---- Durum
  var V = null;                                   // veri modeli
  var sepet = oku(LS, SEPET_K, []) || [];
  var sip = oku(SS, SIP_K, null) || { mod: "yolda", dk: null, saat: null, tarih: null, ad: "", hatirla: false, iys: false };
  var hz = oku(LS, HZ_K, null);
  if (hz && hz.ad && !sip.ad) { sip.ad = hz.ad; sip.hatirla = true; }
  function sipKaydet() { yaz(SS, SIP_K, sip); }

  // ---- Onay mantığı
  function goster(onay) { return onay || onizleme; }
  function gizlenir(onay) { return !onay && !onizleme && A.onaysizBilgi === "gizle"; }
  function ornek(onay) { return !onay && onizleme ? ' <span class="etiket">örnek</span>' : ""; }

  function saatler(t) {
    var s = V.isletme.saatler, gun = t.getDay(), ar = (gun === 0 || gun === 6) ? s.haftaSonu : s.haftaIci;
    var bilinir = goster(s.onay) && ar[0] != null && ar[1] != null;
    return { bilinir: bilinir, acilis: ar[0], kapanis: ar[1] };
  }
  function acilisOncesi() {
    var a = V.isletme.acilisTarihi;
    return !!a && /^\d{4}-\d{2}-\d{2}$/.test(a) && tarihStr(simdi()) < a;
  }
  function dukkan() {
    var t = simdi(), s = saatler(t), su = dkSimdi(), d = V.isletme.dukkanDurumu;
    if (d === "kapali") return { durum: "kapali", elle: true, s: s };
    if (d === "acik") return { durum: "acik", elle: true, s: s };
    if (!s.bilinir) return { durum: "bilinmiyor", s: s };
    return { durum: su >= s.acilis && su < s.kapanis ? "acik" : "kapali", s: s, once: su < s.acilis };
  }
  function siparisAcik() { return onizleme || (!acilisOncesi() && V.isletme.whatsappGecerli); }
  function sabahKisitli(sec) {
    var b = V.isletme.sabahBitis;
    return !sec.sabah && b != null && goster(V.isletme.sabahOnay) && dkSimdi() < b && dukkan().durum !== "kapali";
  }

  // ---- Yemek günleri
  function bugununYemegi(y) {
    var t = simdi(); if (y.gunNo !== t.getDay()) return null;
    var tazeDegil = y.tarih && y.tarih !== tarihStr(t);
    var kalan = tazeDegil ? y.porsiyon : (y.kalanHam != null ? y.kalanHam : y.porsiyon);
    var durum = tazeDegil ? "var" : y.durumHam;
    if (durum === "yok" || durum === "yapilmiyor") durum = "yok";
    if (kalan != null && kalan <= 0) durum = "bitti";
    var gecti = y.bit != null && dkSimdi() >= y.bit;
    return { kalan: kalan, durum: durum, gecti: gecti };
  }
  function sonrakiGun(gunNo, bugunHaric) {
    var t = simdi(), fark = (gunNo - t.getDay() + 7) % 7;
    if (fark === 0 && bugunHaric) fark = 7;
    return gunEkle(t, fark);
  }
  function yemekErisim(y) {
    var b = bugununYemegi(y);
    if (b && !b.gecti && b.durum === "var") return { tip: "bugun", kalan: b.kalan, b: b };
    if (y.onSiparis) return { tip: "onsiparis", tarih: sonrakiGun(y.gunNo, !!b), b: b };
    return { tip: "kapali", b: b };
  }

  // ---- Bulma
  function bul(anahtar) {
    if (!V) return null;
    if (anahtar.indexOf("y:") === 0) {
      var y = V.yemekler.filter(function (x) { return x.anahtar === anahtar; })[0];
      return y ? { grup: y, sec: { anahtar: y.anahtar, miktar: "", fiyat: y.fiyat, onay: y.onay, tukendi: false, sabah: true }, yemek: y } : null;
    }
    var gruplar = V.urunler.concat(V.paketler);
    for (var i = 0; i < gruplar.length; i++) for (var j = 0; j < gruplar[i].secenekler.length; j++)
      if (gruplar[i].secenekler[j].anahtar === anahtar) return { grup: gruplar[i], sec: gruplar[i].secenekler[j] };
    return null;
  }
  function satirAd(s, b) { return b.grup.ad + (b.sec.miktar ? " " + b.sec.miktar : ""); }
  function satirGecerli(s, b) {
    if (!b || !goster(b.sec.onay) || b.sec.tukendi) return false;
    if (b.yemek) return s.tarih ? true : yemekErisim(b.yemek).tip === "bugun";
    return b.sec.fiyat != null;
  }
  function toplam() {
    var t = 0, belirsiz = false;
    sepet.forEach(function (s) { var b = bul(s.anahtar); if (b && b.sec.fiyat != null) t += b.sec.fiyat * s.adet; else belirsiz = true; });
    return { tutar: t, belirsiz: belirsiz };
  }
  function adet() { return sepet.reduce(function (t, s) { return t + s.adet; }, 0); }
  function sepetKaydet() { yaz(LS, SEPET_K, sepet); $("#sepet-adet").textContent = adet(); altCubuk(); }
  function ekle(anahtar, n, seker, tarih) {
    var k = anahtar + "|" + (seker || "") + "|" + (tarih || "");
    var var_ = sepet.filter(function (s) { return s.k === k; })[0];
    if (var_) var_.adet += n; else sepet.push({ k: k, anahtar: anahtar, adet: n, seker: seker || null, tarih: tarih || null });
    sepetKaydet();
  }

  // ================= SİTE ÇİZİMİ =================
  function fiyatMetni(g, sec) {
    if (!goster(sec.onay)) return "Fiyat yakında";
    var parca = [];
    if (sec.fiyat != null) parca.push(tl(sec.fiyat));
    if (sec.fincan != null && sec.fincan !== sec.fiyat) parca.push((sec.fiyat != null ? "fincanda " : "Fincanda ") + tl(sec.fincan));
    if (!parca.length) parca.push("Fiyat tezgâhta");
    return parca.join(" · ") + ornek(sec.onay);
  }
  function dugme(g) {
    var acik = siparisAcik();
    var secs = g.secenekler.filter(function (s) { return goster(s.onay); });
    if (!secs.length) return "";
    if (g.tukendi) return '<span class="durum-etiket">Tükendi</span>';
    if (!acik) return "";
    var alinabilir = secs.filter(function (s) { return s.fiyat != null && !s.tukendi; });
    if (!alinabilir.length) return secs.some(function (s) { return s.fincan != null; }) ? '<span class="kucuk">Yalnız fincanda</span>' : "";
    if (alinabilir.every(sabahKisitli)) return '<span class="kucuk">' + saatYaz(V.isletme.sabahBitis) + "'dan<br>sonra</span>";
    return '<button class="btn btn-kucuk" type="button" data-ekle="' + esc(g.anahtar) + '" aria-label="' + esc(g.ad) + ' ekle">Ekle</button>';
  }
  function urunSatiri(g) {
    var secs = g.secenekler.filter(function (s) { return !gizlenir(s.onay); });
    var fiyat;
    if (secs.length > 1) fiyat = secs.map(function (s) { return esc(s.miktar) + " " + (goster(s.onay) ? (s.fiyat != null ? tl(s.fiyat) : "tezgâhta") : "yakında") + (s.tukendi ? " (tükendi)" : ""); }).join(" · ") + ornek(g.onay);
    else fiyat = (secs[0].miktar ? esc(secs[0].miktar) + " · " : "") + fiyatMetni(g, secs[0]);
    return '<div class="urun' + (g.tukendi ? " pasif" : "") + '"><div><div class="ad">' + esc(g.ad) + '</div><div class="fiyat">' + fiyat + "</div></div>" +
      '<div class="sag">' + dugme(g) + '</div><div class="aciklama">' + esc(g.aciklama) + "</div></div>";
  }
  function slug(s) { return window.KalaCSV.anahtar(s).replace(/_/g, "-"); }

  function cizMenu() {
    var tum = V.urunler.concat(V.paketler.filter(function (p) { return !p.kurumsal; })).filter(function (g) { return g.secenekler.some(function (s) { return !gizlenir(s.onay); }); });
    var kategoriler = [];
    (A.kategoriSirasi || []).concat(tum.map(function (g) { return g.kategori; })).forEach(function (k) { if (kategoriler.indexOf(k) < 0 && tum.some(function (g) { return g.kategori === k; })) kategoriler.push(k); });
    $("#sekme").innerHTML = kategoriler.map(function (k, i) { return '<a href="#' + slug(k) + '" data-kategori="' + slug(k) + '"' + (i === 0 ? ' aria-current="true"' : "") + ">" + esc(k) + "</a>"; }).join("");
    $("#menu-liste").innerHTML = kategoriler.map(function (k) {
      var raf = (A.rafKategorileri || []).indexOf(k) >= 0;
      var baslik = raf ? '<div class="raf-bant"><h3>' + esc(k) + "</h3><p>" + (k === "Billur Köşesi" ? "KALA × Billur Kurukahvecisi iş birliğiyle: seçili kahveler ve tamamlayıcı lezzetler. Kahve tezgâhta çekilir, tartıda tartılır." : "Hazır kutular; özel gün ve ofis için.") + "</p></div>" : "<h3>" + esc(k) + "</h3>";
      return '<section class="kategori" id="' + slug(k) + '" aria-label="' + esc(k) + '">' + baslik +
        '<div class="urunler">' + tum.filter(function (g) { return g.kategori === k; }).map(urunSatiri).join("") + "</div></section>";
    }).join("") || '<p class="kucuk">Menü şu an gösterilemiyor.</p>';
    $("#kurumsal-liste").innerHTML = V.paketler.filter(function (p) { return p.kurumsal && p.secenekler.some(function (s) { return !gizlenir(s.onay); }); }).map(urunSatiri).join("");
  }

  function cizDurum() {
    var d = dukkan(), el = $("#durum"), not = d.elle ? " (bugün için)" : "";
    var html;
    if (acilisOncesi() && !onizleme) html = '<span class="rozet rozet-bilgi">' + esc(gunAyEki(V.isletme.acilisTarihi)) + " açılıyoruz</span>";
    else if (d.durum === "bilinmiyor") html = '<span class="rozet rozet-bilgi">Çalışma saatleri yakında açıklanacak</span>';
    else if (d.durum === "acik") html = '<span class="rozet rozet-acik">Şu an açık</span><span>' + (d.s.bilinir ? "Bugün " + saatYaz(d.s.acilis) + "–" + saatYaz(d.s.kapanis) : "") + esc(not) + "</span>" + ornek(V.isletme.saatler.onay);
    else html = '<span class="rozet rozet-kapali">Şu an kapalı</span><span>' + (d.elle ? "Bugün kapalıyız." : d.once ? saatYaz(d.s.acilis) + "'de açılıyor" : d.s.bilinir ? "Yarın görüşürüz." : "") + "</span>" + (d.elle ? "" : ornek(V.isletme.saatler.onay));
    el.innerHTML = html;

    var by = $("#bugun-yemek"), parcalar = [];
    V.yemekler.forEach(function (y) {
      if (!goster(y.onay)) return;
      var b = bugununYemegi(y), e = yemekErisim(y);
      if (!b || b.durum === "yok") return;
      if (b.gecti) parcalar.push("<p><strong>" + esc(y.ad) + ": bugünkü servis bitti.</strong> " + (y.onSiparis ? 'Haftaya <a href="#yemek-gunleri">ön sipariş</a> açık.' : "") + "</p>");
      else if (b.durum === "bitti") parcalar.push("<p><strong>" + esc(y.ad) + ": bugün bitti.</strong> Haftaya yine.</p>");
      else parcalar.push('<p class="baslik">Bugün: ' + esc(y.ad) + "</p><p>" + (b.kalan != null ? "<strong>Kalan " + b.kalan + " porsiyon</strong> · " : "") + (y.bas != null ? saatYaz(y.bas) + "–" + saatYaz(y.bit) : "") + ornek(y.onay) + "</p>" +
        (siparisAcik() && e.tip === "bugun" ? '<button class="btn btn-kucuk" type="button" data-ekle="' + esc(y.anahtar) + '" aria-label="' + esc(y.ad) + ' ayır">Porsiyon ayır</button>' : ""));
    });
    if (!parcalar.length) {
      var gosterilen = V.yemekler.filter(function (y) { return goster(y.onay); });
      if (gosterilen.length) parcalar.push('<p class="kucuk">Yemek günleri: ' + gosterilen.map(function (y) { return esc(y.gunAdi) + " " + esc(y.ad.replace(/^Kayseri\s+/i, "").toLocaleLowerCase("tr-TR")); }).join(" · ") + ornek(gosterilen.every(function (y) { return y.onay; })) + ' · <a href="#yemek-gunleri">ayrıntı</a></p>');
    }
    by.innerHTML = parcalar.join("");
    by.hidden = !parcalar.length;
  }

  function cizYemek() {
    var l = $("#yemek-liste"), ys = V.yemekler.filter(function (y) { return goster(y.onay); });
    if (!ys.length) { l.innerHTML = '<p class="kucuk">Yemek günleri ve porsiyon fiyatları yakında açıklanacak.</p>'; return; }
    l.innerHTML = '<div class="iki-sutun">' + ys.map(function (y) {
      var e = yemekErisim(y), b = e.b, durum = "", btn = "";
      if (b && !b.gecti && b.durum === "var") durum = "<p><strong>Bugün var" + (b.kalan != null ? " · kalan " + b.kalan + " porsiyon" : "") + "</strong></p>";
      else if (b && b.durum === "bitti") durum = "<p><strong>Bugün bitti.</strong></p>";
      if (siparisAcik()) {
        if (e.tip === "bugun") btn = '<button class="btn btn-kucuk" type="button" data-ekle="' + esc(y.anahtar) + '">Ekle</button>';
        else if (e.tip === "onsiparis") btn = '<button class="btn btn-kucuk btn-ikincil" type="button" data-ekle="' + esc(y.anahtar) + '">Ön sipariş: ' + esc(tarihYaz(e.tarih)) + "</button>";
      }
      return '<div class="kart"><h3>' + esc(y.ad) + ornek(y.onay) + "</h3><p>" + esc(y.gunAdi) + (y.bas != null ? ", " + saatYaz(y.bas) + "–" + saatYaz(y.bit) : "") + " · " + (y.fiyat != null ? tl(y.fiyat) : "fiyat tezgâhta") + "</p>" +
        (y.aciklama ? '<p class="kucuk">' + esc(y.aciklama) + "</p>" : "") + (y.onSiparis && y.onSiparisSon ? '<p class="kucuk">Ön sipariş: ' + esc(y.onSiparisSon) + "'e kadar.</p>" : "") + durum + btn + "</div>";
    }).join("") + "</div>";
  }

  function cizSiparisBolumu() {
    var hzk = $("#her-zamanki"), h = $("#hizli");
    hz = oku(LS, HZ_K, null);
    var hzSatirlar = hz && hz.sepet ? hz.sepet.map(function (s) { var b = bul(s.anahtar); return b && satirGecerli(s, b) ? s.adet + " " + satirAd(s, b) + (s.seker ? " (" + s.seker.toLocaleLowerCase("tr-TR") + ")" : "") : null; }).filter(Boolean) : [];
    hzk.hidden = !(siparisAcik() && hzSatirlar.length);
    if (!hzk.hidden) $("#her-zamanki-metin").textContent = hzSatirlar.join(", ") + " · " + hz.ad;

    var hizlilar = V.urunler.concat(V.paketler).filter(function (g) { return g.hizli && goster(g.onay); }).slice(0, 3);
    if (!siparisAcik()) {
      var neden = acilisOncesi() ? "Yolda sipariş " + gunAyEki(V.isletme.acilisTarihi) + " başlıyor." : "Yolda sipariş çok yakında burada.";
      h.innerHTML = '<p class="kart">' + esc(neden) + " O zamana kadar menüye göz atabilirsin.</p>";
      return;
    }
    h.innerHTML = hizlilar.map(function (g) {
      var s = g.secenekler[0], kisit = sabahKisitli(s), pasif = g.tukendi || s.fiyat == null || kisit;
      return '<button type="button" class="hizli" data-hizli="' + esc(s.anahtar) + '"' + (pasif ? " disabled" : "") + '><span><span class="ad">' + esc(g.ad) + '</span><span class="kucuk">' +
        (g.sekerSor ? "orta şekerli · " : "") + "al-götür</span></span><span class=\"fiyat\">" + (g.tukendi ? "Tükendi" : kisit ? saatYaz(V.isletme.sabahBitis) + "'dan sonra" : tl(s.fiyat) + ' <span aria-hidden="true">›</span>') + "</span></button>";
    }).join("") || "";
  }

  function cizIletisim() {
    var i = V.isletme;
    $("#adres").textContent = i.adres;
    $("#harita").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(i.adres);
    var yt = $("#yol-tarifi");
    yt.hidden = !(i.yolTarifi.metin && goster(i.yolTarifi.onay));
    if (!yt.hidden) yt.innerHTML = esc(i.yolTarifi.metin) + ornek(i.yolTarifi.onay);
    var wa = $("#wa-genel");
    wa.hidden = !(i.whatsappGecerli || (onizleme && i.whatsappBicimGecerli));
    if (!wa.hidden) wa.href = "https://wa.me/" + i.whatsapp;
    var tel = $("#tel"); tel.hidden = !i.telefon; if (i.telefon) tel.href = "tel:" + i.telefon.replace(/[^\d+]/g, "");
    var s = i.saatler;
    $("#saatler").innerHTML = goster(s.onay) && s.haftaIci[0] != null
      ? "Hafta içi " + saatYaz(s.haftaIci[0]) + "–" + saatYaz(s.haftaIci[1]) + "<br>Hafta sonu " + saatYaz(s.haftaSonu[0]) + "–" + saatYaz(s.haftaSonu[1]) + ornek(s.onay)
      : "Yakında açıklanacak.";
    var kwa = $("#kurumsal-wa");
    if (i.whatsappGecerli || onizleme) { kwa.href = "https://wa.me/" + i.whatsapp + "?text=" + encodeURIComponent("Merhaba KALA, ofis/kurumsal sipariş için yazıyorum.\nKurum adı:\nKişi sayısı:\nGün ve saat:\nFatura bilgisi gerekli mi:\nKanal: " + kanal()); kwa.target = "_blank"; }
  }

  function cizDuyuru() {
    var bugun = tarihStr(simdi());
    var d = V.duyurular.filter(function (x) { return (!x.bas || x.bas <= bugun) && (!x.bit || x.bit >= bugun); })[0];
    $("#duyuru").hidden = !d;
    if (d) $("#duyuru-metin").textContent = d.metin;
  }

  function cizJsonLd() {
    var el = $("#jsonld"); if (!el) return;
    try {
      var j = JSON.parse(el.textContent), i = V.isletme, s = i.saatler;
      j.name = i.ad;
      if (i.telefon) j.telephone = i.telefon; else delete j.telephone;
      if (s.onay && s.haftaIci[0] != null && s.haftaSonu[0] != null) { // yalnız onaylı saatler (önizleme sayılmaz)
        j.openingHoursSpecification = [
          { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: saatYaz(s.haftaIci[0]).replace(".", ":"), closes: saatYaz(s.haftaIci[1]).replace(".", ":") },
          { "@type": "OpeningHoursSpecification", dayOfWeek: ["Saturday", "Sunday"], opens: saatYaz(s.haftaSonu[0]).replace(".", ":"), closes: saatYaz(s.haftaSonu[1]).replace(".", ":") }
        ];
      } else delete j.openingHoursSpecification;
      el.textContent = JSON.stringify(j, null, 2);
    } catch (e) {}
  }

  function cizVeriDurumu(bilgi) {
    var k = V.kaynak, t = new Date(V.zaman);
    var metin = k === "tablo" ? "Menü bilgisi güncel." : k === "son-kayit" ? "Menü bilgisi son kayıttan." : "Menü bilgisi yedekten; fiyatı tezgâhta teyit edebilirsin.";
    if (onizleme) metin += " (Önizleme · kaynaklar: " + Object.keys(V.kaynaklar).map(function (s) { return s + "=" + V.kaynaklar[s]; }).join(", ") + " · " + t.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) + ")";
    $("#veri-durumu").textContent = metin;
  }

  function cizSite() {
    $("#onizleme-band").hidden = !onizleme;
    cizDuyuru(); cizDurum(); cizSiparisBolumu(); cizMenu(); cizYemek(); cizIletisim(); cizJsonLd(); cizVeriDurumu();
    $("#sepet-adet").textContent = adet();
  }

  // ================= SİPARİŞ AKIŞI =================
  function ekranAc(ad) {
    var akisMi = AKIS.indexOf(ad) >= 0;
    if (akisMi && ad !== "tamam" && !sepet.length) ad = "sepet";
    $("#site").hidden = akisMi; $("#akis").hidden = !akisMi;
    if (!akisMi) { altCubuk(); return false; }
    $$("[data-ekran]").forEach(function (s) { s.hidden = s.getAttribute("data-ekran") !== ad; });
    var i = AKIS.indexOf(ad);
    $$(".adimlar li").forEach(function (li, j) { li.removeAttribute("aria-current"); li.classList.toggle("bitti", j < i); if (j === i) li.setAttribute("aria-current", "step"); });
    $(".adimlar").hidden = ad === "tamam";
    var cizici = { sepet: cizSepet, varis: cizVaris, ad: cizAd, ozet: cizOzet }[ad];
    if (V && cizici) cizici();
    window.scrollTo(0, 0);
    var h = $("[data-ekran='" + ad + "'] h1"); if (h) h.focus({ preventScroll: true });
    altCubuk(ad);
    return true;
  }
  function git(ad) { if (location.hash === "#" + ad) ekranAc(ad); else location.hash = ad; }
  function aktif() { var h = location.hash.slice(1); return AKIS.indexOf(h) >= 0 ? h : "site"; }

  function altCubuk(ad) {
    ad = ad || aktif();
    var c = $("#alt-cubuk"), i = $("#alt-cubuk-icerik"), n = adet();
    if (!V || !n) { c.hidden = true; return; }
    var t = toplam(), tutar = tl(t.tutar) + (t.belirsiz ? " +" : "");
    if (ad === "site") { i.innerHTML = '<a class="btn btn-tam" href="#sepet">Sepete git · ' + n + " ürün · " + tutar + "</a>"; c.hidden = false; }
    else if (ad === "sepet") { i.innerHTML = '<a class="btn btn-tam" href="#varis">Devam: ne zaman alırsın?</a>'; c.hidden = !sepet.every(function (s) { return satirGecerli(s, bul(s.anahtar)); }); }
    else c.hidden = true;
  }

  function cizSepet() {
    var l = $("#sepet-liste");
    if (!sepet.length) { l.innerHTML = '<p>Sepetin boş.</p><a class="btn btn-tam" href="#menu">Menüye bak</a>'; return; }
    var t = toplam(), sorun = false;
    l.innerHTML = sepet.map(function (s, i) {
      var b = bul(s.anahtar);
      if (!b) { sorun = true; return '<div class="sepet-satir"><div><div class="ad">Menüden kalkmış ürün</div></div><div class="tutar"><button class="sil" type="button" data-s-sil="' + i + '">Çıkar</button></div></div>'; }
      var gecerli = satirGecerli(s, b); if (!gecerli) sorun = true;
      var detay = [s.seker, s.tarih ? "Alış günü: " + tarihYaz(tarihDate(s.tarih)) : null, !gecerli ? "Şu an alınamıyor" : null].filter(Boolean).join(" · ");
      return '<div class="sepet-satir"><div><div class="ad">' + esc(satirAd(s, b)) + '</div><div class="detay">' + esc(detay) + "</div>" +
        '<span class="adet-kontrol"><button type="button" data-s-adet="' + i + '|-1" aria-label="' + esc(b.grup.ad) + ' azalt">−</button><output>' + s.adet + '</output><button type="button" data-s-adet="' + i + '|1" aria-label="' + esc(b.grup.ad) + ' artır">+</button></span></div>' +
        '<div class="tutar">' + (b.sec.fiyat != null ? tl(b.sec.fiyat * s.adet) : "tezgâhta") + '<br><button class="sil" type="button" data-s-sil="' + i + '">Çıkar</button></div></div>';
    }).join("") +
      '<div class="toplam"><span>Toplam<small>Ödeme tezgâhta (nakit veya kart)</small></span><span>' + tl(t.tutar) + (t.belirsiz ? " + yemek" : "") + "</span></div>" +
      (t.belirsiz ? '<p class="kucuk">Yemek porsiyon fiyatı tezgâhta ödenir.</p>' : "") +
      (sorun ? '<p class="uyari">Sepette şu an alınamayan ürün var; çıkarıp devam et.</p>' : "") +
      '<a class="btn btn-ikincil btn-tam" href="#menu">Bir şey daha ekle</a>';
  }

  function zorunluTarih() {
    var t = null; sepet.forEach(function (s) { if (s.tarih && (!t || s.tarih > t)) t = s.tarih; }); return t;
  }
  function yemekPenceresi() {
    var y = null; sepet.forEach(function (s) { var b = bul(s.anahtar); if (b && b.yemek) y = b.yemek; }); return y;
  }
  function dilimler(bas, bit) {
    var d = V.isletme.dilim, out = [];
    for (var m = Math.ceil(bas / d) * d; m <= bit; m += d) out.push(m);
    return out;
  }
  function cizVaris() {
    $("#varis-ozet").innerHTML = esc(sepet.map(function (s) { var b = bul(s.anahtar); return b ? s.adet + " × " + satirAd(s, b) + (s.seker ? " (" + s.seker.toLocaleLowerCase("tr-TR") + ")" : "") : ""; }).join(", ")) + ' · <a href="#sepet">değiştir</a>';
    var d = dukkan(), su = dkSimdi(), zt = zorunluTarih(), yp = yemekPenceresi();
    var yoldaOlur = !zt && d.durum !== "kapali";
    if (yp && !zt) yoldaOlur = yoldaOlur && yp.bas != null && su >= yp.bas && su < yp.bit;
    if (!yoldaOlur) sip.mod = "sonra";
    $$("#mod button").forEach(function (b) { var m = b.getAttribute("data-mod"); b.setAttribute("aria-pressed", m === sip.mod ? "true" : "false"); b.disabled = m === "yolda" && !yoldaOlur; });
    var ic = $("#varis-icerik");
    if (sip.mod === "yolda") {
      ic.innerHTML = '<p>Kaç dakikaya buradasın?</p><div class="varis-grid">' + V.isletme.varis.map(function (n) {
        return '<button type="button" class="varis" data-dk="' + n + '"><span class="dk">' + n + '</span><span class="birim">dakika</span><span class="kucuk">≈ ' + saatYaz(su + n) + "</span></button>";
      }).join("") + '</div><p class="kucuk" style="margin-top:12px">Varışına göre hazırlarız; adınla rafta bekler.</p>';
      sipKaydet(); return;
    }
    var tarih, bas = null, bit = null, baslik;
    var aralik = function (t) { var s = saatler(t); return s.bilinir ? [s.acilis, s.kapanis - V.isletme.dilim] : null; };
    if (zt) {
      tarih = tarihDate(zt); baslik = "Alış günü: " + tarihYaz(tarih);
      var a = yp ? (yp.bas != null ? [yp.bas, yp.bit - V.isletme.dilim] : null) : aralik(tarih);
      if (a) { bas = a[0]; bit = a[1]; }
    } else {
      tarih = simdi(); baslik = "Bugün";
      var a2 = aralik(tarih);
      if (yp && yp.bas != null) a2 = [yp.bas, yp.bit - V.isletme.dilim];
      if (a2) { bas = Math.max(a2[0], su + V.isletme.dilim); bit = a2[1]; }
      if (a2 && bas > bit && !yp) {
        tarih = gunEkle(tarih, 1); var a3 = aralik(tarih);
        if (a3) { bas = a3[0]; bit = a3[1]; baslik = "Yarın, " + tarihYaz(tarih); }
      }
    }
    sip.tarih = tarihStr(tarih);
    var dl = bas != null && bit != null ? dilimler(bas, bit) : [];
    ic.innerHTML = "<p><strong>" + esc(baslik) + "</strong> · kaçta alırsın?</p>" +
      (dl.length ? '<div class="saat-grid">' + dl.map(function (m) { return '<button type="button" data-saat="' + saatYaz(m) + '">' + saatYaz(m) + "</button>"; }).join("") + "</div>"
        : '<p class="kucuk">Saat seçenekleri şu an gösterilemiyor.</p><button class="btn btn-ikincil btn-tam" type="button" data-saat="mesajda yazacağım">Saati mesajda yazacağım</button>');
    sipKaydet();
  }
  function varisSonrasi() { sipKaydet(); git(sip.ad && sip.hatirla ? "ozet" : "ad"); }

  function cizAd() {
    $("#ad").value = sip.ad || ""; $("#hatirla").checked = !!sip.hatirla; $("#iys").checked = !!sip.iys; $("#ad-hata").textContent = "";
  }

  function zamanMetni() {
    if (sip.mod === "yolda") return "~" + sip.dk + " dk sonra (≈ " + saatYaz(dkSimdi() + sip.dk) + ")";
    var bugun = tarihStr(simdi());
    return (sip.tarih === bugun ? "Bugün" : tarihYaz(tarihDate(sip.tarih))) + ", " + sip.saat;
  }
  function mesaj() {
    var t = toplam();
    return [
      "Merhaba KALA, " + (sip.mod === "yolda" ? "yolda sipariş:" : "gel-al sipariş:"),
      sepet.map(function (s) { var b = bul(s.anahtar); return "• " + s.adet + " × " + satirAd(s, b) + (s.seker ? " (" + s.seker.toLocaleLowerCase("tr-TR") + ")" : "") + " — " + (b.sec.fiyat != null ? tl(b.sec.fiyat * s.adet) : "fiyat tezgâhta"); }).join("\n"),
      (sip.mod === "yolda" ? "Varış: " : "Alış: ") + zamanMetni(),
      "Ad: " + sip.ad,
      "Toplam: " + tl(t.tutar) + (t.belirsiz ? " + yemek" : "") + " (ödeme tezgâhta)",
      "Kampanya duyurusu: " + (sip.iys ? "evet, almak istiyorum" : "hayır"),
      "Kanal: " + kanal()
    ].join("\n");
  }
  function cizOzet() {
    if ((sip.mod === "yolda" && !sip.dk) || (sip.mod === "sonra" && !sip.saat)) { git("varis"); return; }
    if (!sip.ad) { git("ad"); return; }
    if (!sepet.every(function (s) { return satirGecerli(s, bul(s.anahtar)); })) { git("sepet"); return; }
    var t = toplam();
    $("#ozet-kart").innerHTML = '<table class="ozet-tablo"><caption class="sr">Sipariş kalemleri</caption><thead><tr><th scope="col">Ürün</th><th scope="col">Tutar</th></tr></thead><tbody>' +
      sepet.map(function (s) { var b = bul(s.anahtar); return "<tr><td>" + s.adet + " × " + esc(satirAd(s, b)) + (s.seker ? '<br><span class="kucuk">' + esc(s.seker) + "</span>" : "") + "</td><td>" + (b.sec.fiyat != null ? tl(b.sec.fiyat * s.adet) : "tezgâhta") + "</td></tr>"; }).join("") +
      '</tbody></table><div class="toplam"><span>Toplam<small>Ödeme tezgâhta</small></span><span>' + tl(t.tutar) + (t.belirsiz ? " + yemek" : "") + "</span></div>" +
      "<p><strong>" + (sip.mod === "yolda" ? "Varış" : "Alış") + ":</strong> " + esc(zamanMetni()) + ' · <a href="#varis">değiştir</a></p>' +
      "<p><strong>Bardaktaki ad:</strong> " + esc(sip.ad) + ' · <a href="#ad">değiştir</a></p>';
    var m = mesaj(), b = $("#wa-gonder"), u = $("#gonder-uyari"), i = V.isletme;
    $("#mesaj").textContent = m;
    var gonderilebilir = i.whatsappGecerli || (onizleme && i.whatsappBicimGecerli);
    var neden = !i.whatsappBicimGecerli ? "WhatsApp numarası henüz girilmedi (E-Tablo › ayarlar › whatsapp)." : !gonderilebilir ? "WhatsApp numarası onaylanmadı (E-Tablo › ayarlar › onaylandi)." : acilisOncesi() && !onizleme ? "Siparişler açılış günü başlıyor." : "";
    if (neden || (acilisOncesi() && !onizleme)) { b.setAttribute("aria-disabled", "true"); b.removeAttribute("href"); u.textContent = neden || "Siparişler açılış günü başlıyor."; u.hidden = false; }
    else { b.removeAttribute("aria-disabled"); b.href = "https://wa.me/" + i.whatsapp + "?text=" + encodeURIComponent(m); u.hidden = true; }
  }
  function gonderildi() {
    if (sip.hatirla) yaz(LS, HZ_K, { sepet: sepet.filter(function (s) { return !s.tarih && !(bul(s.anahtar) || {}).yemek; }).map(function (s) { return { anahtar: s.anahtar, adet: s.adet, seker: s.seker }; }), ad: sip.ad });
    else sil(LS, HZ_K);
    $("#etiket-isim").textContent = sip.ad;
    $("#etiket-detay").textContent = zamanMetni();
    sepet = []; sepetKaydet();
    sip.dk = null; sip.saat = null; sip.mod = "yolda"; sip.tarih = null; sipKaydet();
    git("tamam");
  }

  // ---- Ürün ekleme penceresi
  var sonOdak = null;
  function sheetAc(anahtar) {
    var b = bul(anahtar); if (!b) return;
    var g = b.grup, y = b.yemek, e = y ? yemekErisim(y) : null;
    var secs = y ? [b.sec] : g.secenekler.filter(function (s) { return goster(s.onay) && s.fiyat != null && !s.tukendi && !sabahKisitli(s); });
    if (!secs.length) return;
    var max = e && e.tip === "bugun" && e.kalan != null ? e.kalan : 20;
    var ileri = !y && g.onGun ? gunEkle(simdi(), g.onGun) : null;
    var tarih = e && e.tip === "onsiparis" ? e.tarih : ileri;
    sonOdak = document.activeElement;
    var html = '<div class="perde" data-kapat></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-baslik"><h2 id="sheet-baslik">' + esc(g.ad) + "</h2>";
    if (g.aciklama) html += '<p class="kucuk">' + esc(g.aciklama) + "</p>";
    if (secs.length > 1) html += '<fieldset class="secim"><legend>Miktar</legend>' + secs.map(function (s, i) { return '<label class="chip"><input type="radio" name="sec" value="' + esc(s.anahtar) + '"' + (i === 0 ? " checked" : "") + "><span>" + esc(s.miktar) + " · " + tl(s.fiyat) + "</span></label>"; }).join("") + "</fieldset>";
    else html += "<p><strong>" + (secs[0].fiyat != null ? tl(secs[0].fiyat) : "Fiyat tezgâhta") + "</strong>" + ornek(secs[0].onay) + "</p>";
    if (g.sekerSor) html += '<fieldset class="secim"><legend>Şeker</legend>' + ["Sade", "Az şekerli", "Orta", "Şekerli"].map(function (s, i) { return '<label class="chip"><input type="radio" name="seker" value="' + s + '"' + (i === 2 ? " checked" : "") + "><span>" + s + "</span></label>"; }).join("") + "</fieldset>";
    if (tarih) html += '<p class="kucuk">Alış günü: <strong>' + esc(tarihYaz(tarih)) + "</strong>" + (y && y.onSiparisSon ? ". Ön sipariş " + esc(y.onSiparisSon) + "'e kadar." : ileri ? " (en az " + g.onGun + " gün önce)" : "") + "</p>";
    html += '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin:8px 0 16px"><span style="font-weight:600">Adet</span><span class="adet-kontrol"><button type="button" data-adet="-1" aria-label="Azalt">−</button><output id="sheet-adet" aria-live="polite">1</output><button type="button" data-adet="1" aria-label="Artır">+</button></span></div>' +
      '<button class="btn btn-tam" type="button" id="sheet-ekle">Sepete ekle</button><button class="btn btn-ikincil btn-tam" type="button" data-kapat style="margin-top:8px">Vazgeç</button></div>';
    var kok = $("#sheet-kok"); kok.innerHTML = html;
    var n = 1;
    kok.onclick = function (ev) {
      var t = ev.target;
      if (t.hasAttribute("data-kapat")) return sheetKapat();
      if (t.hasAttribute("data-adet")) { n = Math.max(1, Math.min(max, n + (+t.getAttribute("data-adet")))); $("#sheet-adet").textContent = n; }
      if (t.id === "sheet-ekle") {
        var sc = $("input[name=sec]:checked", kok), sk = $("input[name=seker]:checked", kok);
        ekle(sc ? sc.value : secs[0].anahtar, n, sk ? sk.value : null, tarih ? tarihStr(tarih) : null);
        sheetKapat();
      }
    };
    kok.onkeydown = function (ev) { if (ev.key === "Escape") sheetKapat(); };
    $("#sheet-ekle").focus();
  }
  function sheetKapat() { $("#sheet-kok").innerHTML = ""; if (sonOdak && sonOdak.focus) sonOdak.focus(); }

  // ================= OLAYLAR =================
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest("button, a"); if (!t) return;
    if (t.hasAttribute("data-kategori")) {
      $$("#sekme a").forEach(function (a) { a.setAttribute("aria-current", a === t ? "true" : "false"); });
      return;
    }
    if (t.hasAttribute("data-hizli")) { var b = bul(t.getAttribute("data-hizli")); ekle(b.sec.anahtar, 1, b.grup.sekerSor ? "Orta" : null, null); sip.mod = "yolda"; git("varis"); return; }
    if (t.hasAttribute("data-ekle")) {
      var a = t.getAttribute("data-ekle");
      if (a.indexOf("y:") === 0) { sheetAc(bul(a).sec.anahtar); return; }
      var g = V.urunler.concat(V.paketler).filter(function (x) { return x.anahtar === a; })[0];
      var secs = g.secenekler.filter(function (s) { return goster(s.onay) && s.fiyat != null && !s.tukendi; });
      if (secs.length === 1 && !g.sekerSor && !g.onGun) { ekle(secs[0].anahtar, 1, null, null); t.textContent = "Eklendi ✓"; setTimeout(function () { t.textContent = "Ekle"; }, 1200); }
      else sheetAc(secs[0].anahtar);
      return;
    }
    if (t.hasAttribute("data-s-adet")) { var p = t.getAttribute("data-s-adet").split("|"), s = sepet[+p[0]]; s.adet += +p[1]; if (s.adet < 1) sepet.splice(+p[0], 1); sepetKaydet(); cizSepet(); altCubuk(); return; }
    if (t.hasAttribute("data-s-sil")) { sepet.splice(+t.getAttribute("data-s-sil"), 1); sepetKaydet(); cizSepet(); altCubuk(); return; }
    if (t.hasAttribute("data-mod")) { sip.mod = t.getAttribute("data-mod"); cizVaris(); return; }
    if (t.hasAttribute("data-dk")) { sip.mod = "yolda"; sip.dk = +t.getAttribute("data-dk"); varisSonrasi(); return; }
    if (t.hasAttribute("data-saat")) { sip.mod = "sonra"; sip.saat = t.getAttribute("data-saat"); varisSonrasi(); return; }
    if (t.id === "her-zamanki-btn") {
      sepet = []; hz.sepet.forEach(function (s) { var b2 = bul(s.anahtar); if (b2 && satirGecerli(s, b2) && !sabahKisitli(b2.sec)) ekle(s.anahtar, s.adet, s.seker, null); });
      sip.ad = hz.ad; sip.hatirla = true; sip.mod = "yolda"; git("varis"); return;
    }
    if (t.id === "wa-gonder") { if (t.getAttribute("aria-disabled") === "true") { ev.preventDefault(); return; } setTimeout(gonderildi, 60); }
  });
  $("#ad-form").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var v = $("#ad").value.trim();
    if (!v) { $("#ad-hata").textContent = "Bardağa yazacağımız bir ad lazım."; $("#ad").focus(); return; }
    sip.ad = v.slice(0, 20); sip.hatirla = $("#hatirla").checked; sip.iys = $("#iys").checked;
    if (!sip.hatirla) sil(LS, HZ_K);
    sipKaydet(); git("ozet");
  });
  window.addEventListener("hashchange", function () {
    var h = location.hash.slice(1);
    if (!ekranAc(h) && h) { var el = document.getElementById(h); if (el) el.scrollIntoView(); }
  });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) KV.belkiTazele(veriGeldi); });

  // ---- Başlat
  function veriGeldi(model, bilgi) {
    if (!model) { $("#veri-durumu").textContent = "Menü şu an yüklenemedi. Adres ve iletişim bilgileri yukarıda."; $("#durum").innerHTML = '<span class="rozet rozet-bilgi">Bilgiler şu an yüklenemedi</span>'; $("#menu-liste").innerHTML = '<p class="kucuk">Menü şu an yüklenemedi. Lütfen biraz sonra yeniden dene.</p>'; return; }
    var ilk = !V; V = model; window.KALA_MODEL = model; try { document.dispatchEvent(new CustomEvent("kala:veri", { detail: model })); } catch (e) {}
    cizSite();
    var h = aktif();
    if (h !== "site") { if (h !== "ad") ekranAc(h); }
    else if (ilk && location.hash) { var el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }
    altCubuk();
  }
  // Yapışkan menü sekmesi başlığın altında kalsın (mobilde başlık iki satır)
  function ustYukseklik() { var h = $(".ust"); if (h) document.documentElement.style.setProperty("--ust", h.offsetHeight + "px"); }
  window.addEventListener("resize", ustYukseklik); ustYukseklik();
  sepetKaydet();
  if (AKIS.indexOf(location.hash.slice(1)) >= 0) ekranAc(location.hash.slice(1));
  KV.yukle(veriGeldi);
})();
