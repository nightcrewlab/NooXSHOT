# NooXSHOT

[English](README.md) · **Türkçe**

<img src="docs/screenshots/annotate.png" alt="NooXSHOT ile işaretlenmiş ekran görüntüsü" width="900">

Sistem tepsisinde çalışan, **Lightshot tarzı** hızlı ekran görüntüsü aracı. `Print Screen` tuşuna bas, ekran donsun, bir alan seç; üzerine yaz, çiz, görseldeki yazıyı kopyala, kaydet ya da yükle.

Node.js + Electron ile yazıldı. Modern koyu tema, kompakt ve sade arayüz.

## Özellikler

- **Sistem tepsisinde çalışır**, pencere açmaz. Tepsi simgesine tıklamak da ekran görüntüsü başlatır.
- **Her zaman dinlenen kısayol:** varsayılan `Print Screen`. Başka bir uygulama odakta olsa bile çalışır. Tepsi menüsü > **Ayarlar** bölümünden istediğin tuşa değiştirilebilir.
- **Bilgisayar açıldığında otomatik başlar** (kurulu sürümde; ayarlardan kapatılabilir).
- **Lightshot gibi alan seçimi:** ekran o anda donar, sürükleyerek alan seçersin. Seçimi taşıyabilir, 8 tutamaçtan yeniden boyutlandırabilirsin.
- **Çoklu monitör:** tüm monitörler birlikte dondurulur. Seçimi istediğin monitörde ya da iki monitöre yayarak yapabilirsin. Ayarlardan yalnızca imlecin olduğu monitöre geçilebilir.
- **Düzenleme araçları:** serbest çizim, fosforlu kalem, çizgi, ok, dikdörtgen, elips ve **birden fazla metin kutusu**. Renk (8 hazır renk + özel renk), kalınlık ve yazı boyutu ayarlanır. Geri al / yinele desteklenir.
- **Bulanıklaştır / sansür aracı:** şifre, kullanıcı adı gibi alanları yüklemeden önce pikselleştirir. Piksellenen alan geri döndürülemez; kalınlık ayarı blok boyutunu belirler.
- **Renk seçici:** ekranın herhangi bir yerinde büyüteçle pikseli gösterir, tıklayınca HEX kodunu (`#2B6CFF`) panoya kopyalar.
- **Google'da görselle ara:** seçimi geçici olarak yükler ve Google Lens'te açar.
- **OCR'da çeviri:** okunan metni (seçili kısmı ya da tamamını) Google Çeviri'de açar. Hedef dil ayarlardan seçilir; çok uzun metin panoya kopyalanır, çeviri kutusuna yapıştırman istenir.
- **Ücretsiz görsel sitesine yükle:** bağlantı otomatik panoya kopyalanır.
- **OCR (metin okuma):** seçili alandaki yazıyı okur. Bulunan her satır, iPhone'daki Canlı Metin gibi hafifçe vurgulanır. Ya **Tümünü kopyala** ya da görsel üzerinden normal metin seçer gibi **sürükleyerek seç**. **Satırları birleştir** açıksa satır sonları kaldırılarak tek parça kopyalanır, kapalıysa satırlar korunur. Türkçe + İngilizce dil verisi uygulamayla birlikte gelir (çevrimdışı çalışır).
- **Kaydet** butonu klasör/dosya seçim penceresi açar (PNG veya JPEG). **Kopyala** butonu görüntüyü yalnızca panoya alır, dosya oluşturmaz.
- **Türkçe ve İngilizce arayüz:** varsayılan olarak sistem diline uyar, ayarlardan anında değiştirilebilir.
- **Sessiz otomatik güncelleme:** yeni sürüm GitHub Releases'tan arka planda iner, uygulama boştayken kurulum penceresi göstermeden kurulur ve NooXSHOT kendiliğinden yeniden açılır.

## Kurulum

Gereksinim: [Node.js](https://nodejs.org) 20 veya üzeri.

```bash
npm install
npm start
```

Uygulama tepsiye yerleşir. `Print Screen` tuşuna basarak dene.

## Windows için kurulum paketi

**`Paketle.bat`** dosyasına çift tıkla ya da:

```bash
npm run dist
```

`dist/` klasöründe `NooXSHOT-Setup-x.y.z.exe`, `NooXSHOT-Setup-x.y.z.exe.blockmap` ve `latest.yml` oluşur. Hiçbir şey internete yüklenmez. Kurduktan sonra uygulama **bilgisayar açıldığında otomatik başlar**. Geliştirme modunda (`npm start`) otomatik başlatma devreye girmez, çünkü yalnızca kurulu uygulamada anlamlıdır.

## Kullanım

| İşlem | Nasıl |
| --- | --- |
| Ekran görüntüsü başlat | `Print Screen` (ya da ayarladığın tuş), tepsi simgesine tıklama |
| Alan seç | Sürükle. Çift tıklama tüm ekranı seçer |
| Seçimi taşı / boyutlandır | İçinden sürükle / tutamaçlardan sürükle. Ok tuşları 1 px, `Shift` + ok 10 px kaydırır |
| Araç değiştir | `V` taşı, `P` kalem, `M` fosforlu, `L` çizgi, `A` ok, `R` dikdörtgen, `E` elips, `T` metin |
| Düz çizgi / kare / daire | Çizerken `Shift` basılı tut |
| Metin kutusu ekle | `T` ile boş bir yere tıkla, yaz. Başka yere tıklayınca yenisi açılır. `Ctrl+Enter` veya `Esc` bitirir |
| Metni düzenle / taşı | Metin aracıyla metne tıkla (düzenle) ya da sürükle (taşı). Metni silince kutu kalkar |
| Bulanıklaştır | `B`, sansürlenecek alanı sürükleyerek çiz |
| Renk seçici | `I`, ekranda gez, tıklayınca HEX kopyalanır. `Esc` aracı bırakır |
| Geri al / yinele | `Ctrl+Z` / `Ctrl+Y` |
| Panoya kopyala | `Ctrl+C` veya **Kopyala** |
| Kaydet | `Ctrl+S` veya **Kaydet** |
| OCR | **OCR** butonu. Metin üzerinden sürükleyerek seç, `Ctrl+C` ile kopyala; `Ctrl+A` hepsini seçer |
| İptal | `Esc` (ya da kısayola tekrar bas) |

## Ayarlar

Tepsi simgesine sağ tıkla > **Ayarlar**:

- **Dil:** Otomatik (sistem dili), Türkçe veya English. Anında uygulanır.
- **Otomatik ve sessiz güncelle:** varsayılan olarak açık. **Şimdi denetle** elle denetler; tepsi menüsünde de **Güncellemeleri denetle** var.
- **Kısayol:** butona tıkla, yeni tuşa (veya kombinasyona) bas. Tek başına harf/rakam atanamaz; `Ctrl`, `Alt` veya `Shift` eklemelisin. `F1`–`F24`, `Print Screen`, `Insert` tek başına kullanılabilir.
- **Başlangıçta çalıştır:** aç / kapat.
- **Bildirimleri göster:** kapalıyken "kopyalandı", "kaydedildi" gibi bildirimler gelmez. Hatalar ve yapman gereken adımlar (örneğin panodan yapıştırma) yine gösterilir.
- **OCR dili:** Türkçe + İngilizce varsayılandır. Diğer diller ilk kullanımda internetten indirilir.
- **Satırları birleştir:** OCR'da varsayılan davranış (seçim ekranında da değiştirilebilir).
- **Yükleme bitince bağlantıyı aç:** açıkken yüklenen görselin bağlantısı otomatik tarayıcıda açılır (bağlantı her durumda panoya da kopyalanır).
- **Çeviri hedef dili:** OCR'daki **Çevir** düğmesinin kullanacağı dil.
- **Windows açılışında yönetici olarak başlat:** oyun ya da başlatıcısı yönetici olarak çalıştığı için Print Screen çalışmıyorsa kullan. Bir kez Windows onayı (UAC) ister, sonra Görev Zamanlayıcı ile her açılışta onay sormadan yönetici yetkisiyle başlar. **Şimdi yönetici olarak yeniden başlat** bağlantısı bunu hemen denemeni sağlar. Yalnızca Windows'ta kurulu (`npm run dist`) uygulamada çalışır. Güvenlik notu: yönetici yetkili uygulamanın kurulu olduğu klasöre yazabilen bir program bu yetkiyi kötüye kullanabilir; yalnızca gerekiyorsa aç.
- **Yükleme servisi:** Catbox (kalıcı), Litterbox (24 saat) veya Uguu. Biri çalışmazsa diğerleri otomatik denenir; süreli bir servis seçiliyken kalıcı Catbox'a geçilmez.

Ayarlar kullanıcı klasöründe `settings.json` olarak saklanır (Windows: `%APPDATA%\NooXSHOT`).

## Otomatik güncelleme ve sürüm yayınlama

Uygulama açıldıktan yaklaşık 45 saniye sonra, sonra da 4 saatte bir GitHub Releases'ı denetler. Yeni sürüm varsa arka planda indirir; seçim ekranı ve ayarlar kapalıyken (son ekran görüntüsünden en az bir dakika sonra) onay sormadan kurar ve yeniden açılır. Uygulamadan çıkarken de indirilmiş güncelleme kurulur.

Yeni sürüm yayınlamak için:

1. `package.json` içindeki `version` değerini artır (örnek `1.2.0` → `1.3.0`).
2. `Paketle.bat` çalıştır.
3. GitHub'da `v` + sürüm etiketiyle (örnek `v1.3.0`) bir release aç ve `dist/` içindeki **üç dosyayı da** yükle: `NooXSHOT-Setup-x.y.z.exe`, `.blockmap` ve `latest.yml`.

1.2.0'dan eski sürümlerde güncelleyici yok; onların bir kez elle 1.2.0 veya üstünü kurması gerekir.

## Proje yapısı

```
noox-shot/
├── assets/                 İkonlar (SVG kaynak + PNG/ICO) ve OCR dil verisi (tessdata)
├── docs/screenshots/       README görselleri
├── scripts/make-icons.js   SVG'lerden PNG/ICO üretir (npm run icons)
├── scripts/readme-shots.js README ekran görüntülerini yeniden üretir
├── src/
│   ├── i18n/               Türkçe ve İngilizce metinler
│   ├── main/               Ana süreç: tepsi, kısayol, yakalama, OCR, yükleme, ayarlar, güncelleme
│   ├── preload/            Güvenli köprüler (contextIsolation)
│   └── renderer/
│       ├── overlay/        Seçim ve düzenleme ekranı
│       └── settings/       Ayarlar penceresi
├── test/                   Başsız testler: smoke.js (tüm akış), multimonitor.js, features.js, updater.js
└── Paketle.bat             Tek tıkla Windows paketi (yayınlamaz)
```

## Sorun giderme

- **Print Screen çalışmıyor / "kısayol kaydedilemedi" bildirimi:** Windows 11'de Ekran Alıntısı Aracı bu tuşu üstlenebilir. *Ayarlar > Erişilebilirlik > Klavye > "Ekran alıntısını açmak için Print Screen tuşunu kullan"* seçeneğini kapat, sonra NooXSHOT'u yeniden başlat. Alternatif olarak ayarlardan farklı bir tuş seç.
- **Oyunlarda Print Screen çalışmıyor:** Kısayol iki yöntemle dinlenir (Windows kısayol kaydı + klavye kancası); ayarlardaki **Gelişmiş tuş dinleme** seçeneği varsayılan olarak açıktır. Yine de tetiklenmiyorsa:
  1. Oyun ya da başlatıcısı **yönetici olarak** çalışıyorsa Windows, normal yetkili uygulamalara tuşları iletmez. Ayarlar > **Yönetici yetkisi** bölümünden NooXSHOT'u da yönetici olarak başlat (ya da `NooXSHOT.exe`'ye sağ tık > *Yönetici olarak çalıştır*).
  2. Anti-hile yazılımı olan oyunlarda klavye kancası engellenebilir; bu durumda ayarlardan **Gelişmiş tuş dinleme**yi kapat ve farklı bir kısayol dene.
  3. Tuşa basınca ne olduğunu görmek için tepsi menüsü > **Günlük dosyasını göster**. `kısayol tetiklendi` satırı yoksa tuş uygulamaya hiç ulaşmıyordur; satır var ama pencere görünmüyorsa günlükteki `seçim ekranı gösterildi` satırı pencerenin boyutunu ve odağını gösterir.
- **Özel (exclusive) tam ekran oyunlar:** oyun ekranı bu modda dışarıdan alınamayabilir ve seçim penceresi oyunun üstüne çıkamayabilir; oyunu pencereli/çerçevesiz tam ekran moduna al.
- **Seçim ekranı geç açılıyor:** NooXSHOT seçim penceresini arka planda hazır bekletir (yaklaşık 100 MB ek bellek) ve ekran görüntüsünü sıkıştırmadan aktarır. Yine de yavaşsa tepsi menüsü > **Günlük dosyasını göster** içindeki son `seçim ekranı gösterildi` satırına bak: `yakalama` (Windows'tan ekranı alma), `ekranaGonderme` (veriyi pencereye aktarma), `renderer` (çizim) ve `toplam` sürelerini milisaniye olarak verir. En büyük pay genellikle `yakalama`dadır; oyun ekran kartını doldururken Windows ekranı geç verir.
- **Birden fazla monitör:** varsayılan olarak hepsi yakalanır. Farklı ölçekli (DPI) monitörlerde seçim ekranı kayarsa ayarlardan "Tüm monitörleri yakala" seçeneğini kapat.
- **OCR yavaş:** çok büyük alanlarda birkaç saniye sürebilir. Küçük alan seçmek hızlandırır.
- **Google'da ara / yükle çalışmıyor:** bu özellikler üçüncü taraf ücretsiz servislere bağlıdır. Servis kapalıysa arama için görsel panoya kopyalanır ve Lens sayfası açılır; `Ctrl+V` ile yapıştırabilirsin.

## Gizlilik

Ekran görüntüsü yalnızca sen **Yükle** ya da **Google'da ara** butonuna bastığında internete gönderilir. Yüklenen görseller bağlantıyı bilen herkese açıktır. OCR tamamen bilgisayarında çalışır.

## Lisans

MIT
