/*
 * KALA — site ayarları (TEK YAPILANDIRMA DOSYASI)
 * --------------------------------------------------------
 * Mirac'ın değiştirmesi gerekebilecek tek kod dosyası budur. Ayrıntı: web/kurulum-rehberi.md
 *
 * 1) veriKaynaklari: Google E-Tablo > Dosya > Paylaş > Web'de yayınla > ilgili sekme > "Virgülle ayrılmış
 *    değerler (.csv)" seçilince verilen bağlantılar. Her sekme için ayrı bağlantı yapıştırılır.
 *    Boş bırakılan sekme için site "veri-yedek/" klasöründeki CSV'yi kullanır.
 * 2) Tablo okunamazsa sıra: son başarılı veri (bu telefonda) → veri-yedek/*.csv. Sayfa boş kalmaz.
 */
window.KALA_AYARLAR = {
  veriKaynaklari: {
    urunler: "",   // örnek biçim: "https://docs.google.com/spreadsheets/d/e/2PACX-.../pub?gid=0&single=true&output=csv"
    paketler: "",
    bugun: "",
    duyurular: "",
    ayarlar: ""
  },
  yedekKlasoru: "veri-yedek/",

  // Marka planı (13 Aralık): kemer içinde kum saati ana amblem. Tescil kontrolü sürüyorsa true yapın (rozet kaybolur). Logo çizimi: js/logo.js
  logoTaslakRozeti: false,

  // Tabloda onaylandi = hayır olan bilgiler: "yakinda" (görünür, fiyat/saat yerine "yakında") veya "gizle".
  // Mirac kendi telefonunda adres sonuna ?onizleme=1 ekleyerek onaysız bilgileri "örnek" etiketiyle görebilir.
  onaysizBilgi: "yakinda",

  istekZamanAsimiMs: 8000,   // tablo bu sürede gelmezse yedek kullanılır
  yenilemeDakika: 2,         // sayfa yeniden öne gelince en fazla bu sıklıkla tablo tazelenir

  // Kategori sırası ve "raf" görünümü (Billur Köşesi: KALA × Billur Kurukahvecisi iş birliği ürünleri)
  kategoriSirasi: ["Kahveler", "Sıcak içecekler", "Paketler", "Billur Köşesi", "Hediye kutuları"],
  // Instagram: sitede gösterilecek gönderiler. Instagram'da gönderi > ··· > "Bağlantıyı kopyala" ile alınan
  // adresleri buraya ekleyin (en fazla 6, en yenisi en üstte). Boş kalırsa takip kutusu görünür.
  // Örnek: "https://www.instagram.com/p/XXXXXXXXXXX/"
  instagramHesabi: "kalakahvesi",
  instagramGonderileri: [],

  rafKategorileri: ["Billur Köşesi", "Hediye kutuları"]
};
