/*
 * Kala — veri katmanı: Google E-Tablo CSV → site modeli.
 * Sıra: (1) bu telefondaki son başarılı veri hemen gösterilir, (2) tablo okunur,
 * (3) tablo okunamazsa son başarılı veri, o da yoksa veri-yedek/*.csv kullanılır.
 */
(function () {
  "use strict";
  var A = window.KALA_AYARLAR, C = window.KalaCSV;
  var SEKMELER = ["urunler", "paketler", "bugun", "duyurular", "ayarlar"];
  var ZORUNLU = { urunler: "ad", paketler: "ad", bugun: "yemek", duyurular: "metin", ayarlar: "ayar" };
  var ONBELLEK = "kala_veri_v1";
  var GUNLER = ["pazar", "pazartesi", "sali", "carsamba", "persembe", "cuma", "cumartesi"];

  function oku(k) { try { var s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function yaz(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function simdi() {
    var p = new URLSearchParams(location.search).get("simdi");
    if (p) { var d = new Date(p); if (!isNaN(d)) return d; }
    return new Date();
  }
  function bugunMetni(t) { var p = function (n) { return (n < 10 ? "0" : "") + n; }; return t.getFullYear() + "-" + p(t.getMonth() + 1) + "-" + p(t.getDate()); }

  function gecerli(sekme, metin) {
    if (typeof metin !== "string" || /^\s*</.test(metin)) return false; // HTML (yayınlanmamış tablo, giriş sayfası)
    var s = C.ayristir(metin);
    return s.length > 0 && s[0].map(C.anahtar).indexOf(ZORUNLU[sekme]) >= 0;
  }

  function zamanAsimliGetir(url, ms) {
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var zaman = setTimeout(function () { if (ctrl) ctrl.abort(); }, ms);
    return fetch(url, { cache: "no-store", signal: ctrl ? ctrl.signal : undefined, credentials: "omit" })
      .then(function (r) { clearTimeout(zaman); if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
      .catch(function (e) { clearTimeout(zaman); throw e; });
  }

  function getir(sekme, onbellek) {
    var url = (A.veriKaynaklari || {})[sekme];
    var yedek = function () {
      return zamanAsimliGetir(A.yedekKlasoru + sekme + ".csv", A.istekZamanAsimiMs)
        .then(function (m) { if (!gecerli(sekme, m)) throw new Error("yedek geçersiz"); return { metin: m, kaynak: "yedek" }; });
    };
    var sonKayit = function () {
      var m = onbellek && onbellek.tablolar && onbellek.tablolar[sekme];
      if (m && gecerli(sekme, m)) return { metin: m, kaynak: "son-kayit" };
      return null;
    };
    if (url) {
      return zamanAsimliGetir(url, A.istekZamanAsimiMs)
        .then(function (m) { if (!gecerli(sekme, m)) throw new Error("tablo geçersiz"); return { metin: m, kaynak: "tablo" }; })
        .catch(function () { return sonKayit() || yedek(); })
        .catch(function () { return { metin: "", kaynak: "yok" }; });
    }
    return yedek().catch(function () { return sonKayit() || { metin: "", kaynak: "yok" }; });
  }

  function slug(s) { return C.anahtar(s).replace(/_/g, "-"); }
  function onay(s) { return C.evetMi(s); }

  // ---- Modeli kur
  function olustur(tablolar, kaynaklar) {
    var o = {};
    SEKMELER.forEach(function (s) { o[s] = C.nesneler(tablolar[s] || ""); });

    // Ayarlar
    var ay = {};
    o.ayarlar.forEach(function (r) { if (r.ayar) ay[C.anahtar(r.ayar)] = { deger: r.deger || "", onay: onay(r.onaylandi) }; });
    var d = function (k) { return ay[k] ? ay[k].deger : ""; };
    var on = function (k) { return ay[k] ? ay[k].onay : false; };
    var wa = d("whatsapp").replace(/\D/g, "");
    var saatOnay = ["hafta_ici_acilis", "hafta_ici_kapanis", "hafta_sonu_acilis", "hafta_sonu_kapanis"].every(on);
    var isletme = {
      ad: d("isletme_adi") || "KALA",
      adres: d("adres") || "Göztepe, Çimenzar Sk. No:6-6A, 34730 Kadıköy/İstanbul",
      whatsapp: wa, whatsappGecerli: /^90\d{10}$/.test(wa) && on("whatsapp"), whatsappBicimGecerli: /^90\d{10}$/.test(wa),
      telefon: on("telefon") ? d("telefon") : "",
      instagram: d("instagram").replace(/^@/, ""),
      acilisTarihi: d("acilis_tarihi"),
      saatler: {
        onay: saatOnay,
        haftaIci: [C.saat(d("hafta_ici_acilis")), C.saat(d("hafta_ici_kapanis"))],
        haftaSonu: [C.saat(d("hafta_sonu_acilis")), C.saat(d("hafta_sonu_kapanis"))]
      },
      dukkanDurumu: C.anahtar(d("dukkan_durumu")) || "otomatik",
      sabahBitis: C.saat(d("sabah_menusu_bitis")), sabahOnay: on("sabah_menusu_bitis"),
      varis: (d("varis_secenekleri") || "5,10,15").split(/[,;\s]+/).map(Number).filter(function (n) { return n > 0 && n < 120; }).slice(0, 4),
      dilim: Math.max(10, Math.min(120, C.sayi(d("siparis_dilim_dk")) || 30)),
      yolTarifi: { metin: d("yol_tarifi"), onay: on("yol_tarifi") },
      alanAdi: d("alan_adi") || "kalakahve.com"
    };
    if (!isletme.varis.length) isletme.varis = [5, 10, 15];

    // Ürünler ve paketler: aynı ad + farklı miktar = tek ürün, çok seçenek
    function grupla(satirlar, tip) {
      var gruplar = {}, sira = [];
      satirlar.forEach(function (r, i) {
        if (!r.ad) return;
        var kategori = tip === "p" ? "Paketler" : (r.kategori || "Diğer");
        var gAnahtar = tip + ":" + slug(kategori) + ":" + slug(r.ad);
        var g = gruplar[gAnahtar];
        if (!g) {
          g = gruplar[gAnahtar] = {
            anahtar: gAnahtar, tip: tip, kategori: kategori, ad: r.ad,
            aciklama: r.aciklama || r.icerik || "", sekerSor: onay(r.seker_sor), hizli: onay(r.hizli_siparis),
            kurumsal: onay(r.kurumsal), onGun: Math.max(0, C.sayi(r.on_siparis_gun) || 0),
            sira: C.sayi(r.sira) != null ? C.sayi(r.sira) : 1000 + i, secenekler: []
          };
          sira.push(gAnahtar);
        } else if (!g.aciklama && (r.aciklama || r.icerik)) g.aciklama = r.aciklama || r.icerik;
        var algotur = tip === "p" ? C.sayi(r.fiyat) : C.sayi(r.fiyat_algotur);
        g.secenekler.push({
          anahtar: gAnahtar + ":" + (slug(r.miktar) || "tek"), miktar: r.miktar || "",
          fiyat: algotur, fincan: tip === "p" ? null : C.sayi(r.fiyat_fincan),
          aciklama: r.icerik || r.aciklama || "",
          tukendi: onay(r.tukendi), sabah: r.sabah_menusu == null || r.sabah_menusu === "" ? true : onay(r.sabah_menusu),
          onay: onay(r.onaylandi)
        });
      });
      return sira.map(function (k) {
        var g = gruplar[k];
        g.onay = g.secenekler.every(function (s) { return s.onay; });
        g.tukendi = g.secenekler.every(function (s) { return s.tukendi; });
        g.sabah = g.secenekler.some(function (s) { return s.sabah; });
        return g;
      }).sort(function (a, b) { return a.sira - b.sira; });
    }

    var yemekler = o.bugun.filter(function (r) { return r.yemek; }).map(function (r) {
      var porsiyon = C.sayi(r.porsiyon);
      return {
        anahtar: "y:" + slug(r.yemek), tip: "y", ad: r.yemek, gunNo: GUNLER.indexOf(C.anahtar(r.gun)), gunAdi: r.gun,
        bas: C.saat(r.saat_baslangic), bit: C.saat(r.saat_bitis), fiyat: C.sayi(r.fiyat), porsiyon: porsiyon,
        kalanHam: C.sayi(r.kalan_porsiyon), durumHam: C.anahtar(r.durum) || "var", tarih: (r.tarih || "").trim(),
        onSiparis: onay(r.on_siparis), onSiparisSon: r.on_siparis_son || "", aciklama: r.aciklama || "", onay: onay(r.onaylandi)
      };
    }).filter(function (y) { return y.gunNo >= 0; });

    var duyurular = o.duyurular.filter(function (r) { return r.metin && onay(r.aktif); }).map(function (r, i) {
      return { metin: r.metin, bas: (r.baslangic || "").trim(), bit: (r.bitis || "").trim(), sira: C.sayi(r.sira) || i };
    }).sort(function (a, b) { return a.sira - b.sira; });

    var kaynakDegerleri = SEKMELER.map(function (s) { return kaynaklar[s]; });
    var genel = kaynakDegerleri.every(function (k) { return k === kaynakDegerleri[0]; }) ? kaynakDegerleri[0] : "karisik";

    return {
      isletme: isletme, urunler: grupla(o.urunler, "u"), paketler: grupla(o.paketler, "p"),
      yemekler: yemekler, duyurular: duyurular, kaynak: genel, kaynaklar: kaynaklar, zaman: Date.now()
    };
  }

  var sonGetirme = 0, yukleniyor = false;
  function yukle(cb) {
    var onbellek = oku(ONBELLEK);
    if (onbellek && onbellek.tablolar) {
      var k = {}; SEKMELER.forEach(function (s) { k[s] = "son-kayit"; });
      try { cb(olustur(onbellek.tablolar, k), { onbellekten: true, zaman: onbellek.zaman }); } catch (e) {}
    }
    tazele(cb, onbellek);
  }
  function tazele(cb, onbellek) {
    if (yukleniyor) return;
    yukleniyor = true; sonGetirme = Date.now();
    onbellek = onbellek || oku(ONBELLEK);
    Promise.all(SEKMELER.map(function (s) { return getir(s, onbellek); })).then(function (sonuclar) {
      yukleniyor = false;
      var tablolar = {}, kaynaklar = {}, tablodan = false;
      SEKMELER.forEach(function (s, i) { tablolar[s] = sonuclar[i].metin; kaynaklar[s] = sonuclar[i].kaynak; if (sonuclar[i].kaynak === "tablo") tablodan = true; });
      if (SEKMELER.every(function (s) { return kaynaklar[s] === "yok"; })) { cb(null, { hata: true }); return; }
      if (tablodan) {
        var kayit = { zaman: Date.now(), tablolar: {} };
        SEKMELER.forEach(function (s) {
          kayit.tablolar[s] = kaynaklar[s] === "tablo" ? tablolar[s] : (onbellek && onbellek.tablolar && onbellek.tablolar[s]) || tablolar[s];
        });
        yaz(ONBELLEK, kayit);
      }
      cb(olustur(tablolar, kaynaklar), { onbellekten: false });
    });
  }
  function belkiTazele(cb) {
    if (Date.now() - sonGetirme > (A.yenilemeDakika || 2) * 60000) tazele(cb);
  }

  window.KalaVeri = { yukle: yukle, belkiTazele: belkiTazele, simdi: simdi, bugunMetni: bugunMetni, GUNLER: GUNLER, olustur: olustur, SEKMELER: SEKMELER };
})();
