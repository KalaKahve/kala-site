# KALA sitesi: Vercel'e yükleme

Bu klasör hazır, derleme gerektirmeyen statik bir sitedir. Vercel'de "Framework: Other", build komutu boş, çıktı klasörü kök (`.`) olarak kalır.

## A) En hızlı yol: sürükle bırak (GitHub gerekmez)
1. https://vercel.com adresinde giriş yap.
2. **Add New… → Project**. Açılan sayfada en alttaki kısmı kullanarak bu klasörü (zip'ten çıkarılmış `kala-site`) sürükleyip bırak.
3. Framework Preset: **Other**. Build Command ve Output Directory boş kalsın. **Deploy**'a bas.
4. Birkaç saniye sonra `kala-site-xxxx.vercel.app` adresinde site açılır.

## B) Önerilen yol: GitHub üzerinden (her değişiklik otomatik yayınlanır)
1. GitHub'da yeni, gizli bir depo aç (ör. `kala-site`) ve bu klasörün içeriğini yükle ("Add file → Upload files").
2. Vercel'de **Add New… → Project → Import** ile bu depoyu seç, Framework: **Other**, **Deploy**.
3. Bundan sonra GitHub'da yaptığın her değişiklik siteye kendiliğinden gelir.

## Alan adını bağlama (kalakahve.com, Squarespace)
**1. Vercel tarafı**
1. Vercel'de projeyi aç → **Settings → Domains** → `kalakahve.com` yaz → **Add**.
2. Vercel `www.kalakahve.com`'u da eklemeyi ve birini diğerine yönlendirmeyi önerir; öneriyi kabul et (kök `kalakahve.com` ana adres olsun, `www` ona yönlensin).
3. Her iki adresin yanında "Invalid Configuration" ve girilecek DNS kayıtları görünür. Bu değerleri bir kenara not et. Genelde şöyledir:
   - Kök (`@`): **A** kaydı → `216.198.79.1` (eski projelerde `76.76.21.21`)
   - `www`: **CNAME** kaydı → `xxxx.vercel-dns-017.com.` gibi projeye özel bir adres (ya da `cname.vercel-dns.com`)
   **Vercel ekranında ne yazıyorsa onu kullan.**

**2. Squarespace tarafı**
1. Squarespace'te **Alan Adları → kalakahve.com → DNS** menüsünü aç (gerekirse **DNS Ayarları**).
2. **Squarespace Varsayılanları** (Squarespace Defaults) başlıklı kayıt grubunu bul ve çöp kutusu simgesiyle **sil**. Bu grup alan adını Squarespace'in "yapım aşamasında" sayfasına yönlendiren A kayıtlarını (`198.185.159.x`, `198.49.23.x`) ve `www` CNAME'ini (`ext-cust.squarespace.com`) içerir; silinmezse Vercel'le çakışır.
   - **E-posta kayıtlarına (MX, Google Workspace) dokunma.** Sadece Squarespace Varsayılanları grubunu sil.
3. **Kayıt Ekle** (Add record) ile şu iki kaydı ekle:
   | Host | Tür | Değer |
   |---|---|---|
   | `@` | A | Vercel'in gösterdiği IP (ör. `216.198.79.1`) |
   | `www` | CNAME | Vercel'in gösterdiği adres |
   TTL varsayılan kalabilir. Her kayıttan sonra **Kaydet**.
4. Vercel'deki Domains sayfasına dön. Birkaç dakika (en fazla birkaç saat) içinde iki adres de yeşil "Valid Configuration" olur ve Vercel https sertifikasını kendisi kurar.

İpucu: Squarespace'teki "Web Sitesi" sekmesinde alan adı bir Squarespace sitesine bağlı görünüyorsa oradan bağlantıyı kaldır; bağlıyken varsayılan kayıtlar geri gelebilir.

## Alan adı kesinleşince değiştirilecek yerler
Alan adı `kalakahve.com` olarak ayarlandı. Değişirse şunlarda değiştir:
- `index.html`: `canonical`, `og:url`, `og:image` ve JSON-LD içindeki adresler
- `kvkk/index.html`: `canonical`
- `veri-yedek/ayarlar.csv`: `alan_adi` satırı

## Yayından önce doldurulacaklar
- `veri-yedek/ayarlar.csv` → `whatsapp`: WhatsApp Business numarası (905xxxxxxxxx) ve `onaylandi` = `evet`. Numara girilmeden yolda sipariş ve hediye kutusu siparişi kapalı kalır.
- Çalışma saatleri, fiyatlar ve yemek günleri: ilgili CSV'de `onaylandi` = `evet` yapılınca görünür. Onaylanmayanlar ziyaretçiye "yakında" olarak görünür.
- `kvkk/index.html`: köşeli parantezli alanlar doldurulup hukukçuya kontrol ettirilmeli.
- İstersen Google E-Tablo bağlantıları `ayarlar.js` içine yapıştırılır; o zaman fiyatları tablodan, siteye dokunmadan güncellersin.

## Instagram (@kalakahvesi)
Sitede üst menüde Instagram simgesi, sayfa sonunda "Instagram'da KALA" bölümü ve altbilgide bağlantı var.
Seçtiğin gönderileri sitede göstermek için: Instagram'da gönderiyi aç → ··· → **Bağlantıyı kopyala**, sonra `ayarlar.js` içindeki `instagramGonderileri` listesine ekle (en fazla 6):

```js
instagramGonderileri: [
  "https://www.instagram.com/p/XXXXXXXXXXX/",
  "https://www.instagram.com/reel/YYYYYYYYYYY/"
],
```
Liste boşken bölümde üç marka kutusu ve "Instagram'da takip et" düğmesi görünür. Gönderiler Instagram'ın resmî gömme koduyla gösterilir; hesap herkese açık olmalı.
Otomatik akan (her yeni gönderiyi kendiliğinden gösteren) akış istersen bu, Instagram'ın Meta geliştirici izni ya da ücretli bir akış aracı (ör. Behold, LightWidget) gerektirir; Aşama 2'de eklenebilir.

## Kendi telefonunda önizleme
Adresin sonuna `?onizleme=1` eklersen onaylanmamış bilgileri "örnek" etiketiyle görürsün. `?onizleme=0` kapatır.
