<p align="center">
  <img src="./identity/app-icon.png" alt="Delivery Plus uygulama simgesi" width="72">
  &nbsp;&nbsp;
  <img src="./identity/delivery-plus-logo.png" alt="Delivery Plus" width="300">
</p>

<h1 align="center">Delivery Plus Müşteri Uygulaması</h1>

<p align="center">Restoranlara göz atın, sepet oluşturun, ödeyin ve her siparişinizi teslimata kadar izleyin.</p>

<p align="center">
  <strong>DELIVERY PLUS</strong>
  &nbsp; × &nbsp;
  <a href="https://expo.dev"><img src="https://img.shields.io/badge/Expo-57-000020?logo=expo&logoColor=white" alt="Expo 57 ile yapıldı"></a>
</p>

<p align="center">
  <a href="https://github.com/Delivery-Plus0/delivery-plus-customer-app"><img src="https://img.shields.io/badge/GitHub-Customer%20App-181717?logo=github&logoColor=white" alt="GitHub'da müşteri uygulaması"></a>
  <img src="https://img.shields.io/badge/React%20Native-0.86-20232A?logo=react&logoColor=61DAFB" alt="React Native 0.86">
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/platforms-Android%20%7C%20iOS%20%7C%20Web-2E7D32" alt="Platformlar: Android, iOS ve web">
</p>

**Expo 57 / React Native 0.86 / Expo Router / TypeScript** ile yapıldı; Android, iOS ve web'de çalışır. Uygulama yalnızca Delivery Plus API gateway'ine konuşur. Backend (12 NestJS servisi, PostgreSQL, Redis, Kafka) [Delivery-Plus0/delivery-plus](https://github.com/Delivery-Plus0/delivery-plus) deposundadır.

## Ekranlar

<!-- Uygulamanın web derlemesinden üretilmiştir (ekranlar docs/screens içinde); elle düzenlemek yerine yeniden üretin. -->
<table>
<tr>
<td align="center"><b>English</b></td>
<td align="center"><b>العربية</b></td>
</tr>
<tr>
<td align="center"><img src="docs/screens/tour-en.webp" width="260" alt="Uygulamanın tüm ekranları sırayla, İngilizce"></td>
<td align="center"><img src="docs/screens/tour-ar.webp" width="260" alt="كل شاشات التطبيق بالترتيب، بالعربية"></td>
</tr>
<tr>
<td align="center"><a href="docs/screens/en/01-welcome.md">▶ Ekran ekran gezin</a></td>
<td align="center"><a href="docs/screens/ar/01-welcome.md">▶ جولة شاشة بشاشة</a></td>
</tr>
</table>

Örnek veriyle web derlemesinden, telefon çerçevesinde 13 ekran — İngilizce ve Arapça (sağdan sola). Her birinin **Önceki / Sonraki** düğmeleri olan kendi sayfası vardır; hepsi [galeride](docs/screens/README.md). Fotoğraflar: [Unsplash](https://unsplash.com/license).

## Özellikler

| Alan | Ne çalışıyor |
| --- | --- |
| Hesap | Kayıt olma, oturum açma (her gönderimde tek istek, eyleme dönük hatalar), avatar ve teslimat adresli profil |
| Gezinme | Restoran listesi ve arama, menülü restoran sayfası |
| Sepet ve ödeme | Tek restoranlı sepet, adet değiştirme, sipariş + ödeme ile ödeme adımı (eşgüçlü anahtarlar; yeniden denemeler asla iki kez ödeme almaz) |
| Siparişler | Sipariş geçmişi ve mevcut aşamanın öncülük ettiği **canlı sipariş ekranı**: verildi → hazırlanıyor → **sürücü aranıyor** (ne zamandır arandığıyla) → sürücü atandı (sürücü kartı: ad, fotoğraf, araç, plaka) → teslim alındı → yolda → teslim edildi. İzin verildiği sürece iptal; kural ekranda gösterilir |
| Haritada sürücü | Bir teslimat sürerken sipariş ekranı, sürücünün işaretçisiyle bir sokak haritası gösterir; **Canlı** ya da **Bilinen son konum** etiketlidir ve yedek olarak yoklamayla gerçek zamanlı güncellenir (aşağıya bakın) |
| Bildirimler | Okunmamış sayacı olan uygulama içi bildirimler; her sipariş aşaması için biri |

Teslimat adresi ödeme adımında müşterinin profilinden gelir (backend onu siparişin üzerine kopyalar). Görevlendirme backend'de otomatiktir; teslimat kartı kendiliğinden "Sürücü aranıyor"dan "Sürücü atandı"ya geçer.

### Sipariş ekranında sürücü takibi

"Sürücü konumu" kartı backend'in takip durumunu izler (`GET /api/tracking/delivery/:id`; bkz. backend `docs/services/tracking-service.md`). Durum tek girdidir; uygulama eksik bir konumdan asla tahmin yürümez:

| Backend `tracking` | Kartın gösterdiği |
| --- | --- |
| `NO_DRIVER` | "Sürücü aranıyor", harita yok |
| `AWAITING_LOCATION` | "Sürücü atandı · Konum bekleniyor…", harita yok |
| `LIVE` | "Canlı · 8 sn önce güncellendi", bildirilen konumda kırmızı **Sürücü** işaretçili harita |
| `STALE` (60 sn'den uzun rapor yok) | "Bilinen son konum · 4 dk önce güncellendi", soluk harita ve gri işaretçi |
| `ENDED` (teslim edildi veya iptal) | hiçbir şey: kart ve sürücünün konumu kaybolur |

- **Bozuk veri:** geçersiz veya eksik koordinatlar "konum kullanılamıyor" gösterir, işaretçi olmaz.
- **Bağlantı koptu:** son konum ekranda **Bilinen son konum · yeniden bağlanıyor…** olarak kalır, asla "Canlı" olarak değil. Bu, başarısız bir yenilemeyi (çevrimdışı, zaman aşımı, sunucu hatası) ve başarılı bir yenileme olmadan düşen gerçek zamanlı akışı kapsar.
- **Harita:** `expo-image` ile çizilen OpenStreetMap karo görselleri, sürücüye ortalanır; böylece yerli harita SDK'sı, API anahtarı gerekmez ve her platformda aynı davranış olur.
  - Karolar yüklenemezse işaretçi ve durum yine de görünür.
  - Üretimde `EXPO_PUBLIC_MAP_TILE_URL` ile düzgün bir karo sağlayıcısı ayarlayın.
  - Rota, tahmini varım veya animasyonlu hareket yoktur: işaretçi tam olarak sürücünün en son bildirdiği yerdedir.
- **Gerçek zamanlı, yedek olarak yoklama (Faz 7 Adım 3, #136):**
  - **Akış:** sipariş ekranı odaktayken `useDeliveryTracking`, `GET /api/tracking/delivery/:id/stream`'e abone olur (Server-Sent Events; yerli ve web'de `expo/fetch` akışıyla okunur, oturum belirteciyle yetkilendirilir). İtilen her anlık görüntü, kartın okuduğu aynı önbellek girdisine birleşir; böylece harita sürücü bildirir bildirmez hareket eder.
  - **Başlıklar:** durumun altında:
    - **Canlı güncellemeler**: akış açık.
    - **Yeniden bağlanıyor…**: akış düştü ve o zamandan beri taze veri gelmedi.
    - **Her 10 sn'de güncelleniyor**: yedek yoklama veriyi taze tutuyor.
  - **Yedek:** mevcut 10 saniyelik yoklama **yalnızca akış açık değilken** çalışır ve akış yeniden bağlanır bağlanmaz durur.
  - **Yeniden bağlanma:** bir ağ hatası, sunucunun kapatması, bir `error` olayı ya da 10 sn'ye varan 40 sn boyunca tek bayt gelmemesi (sunucu her 15 sn'de bir ping atar) akışın düştüğü anlamına gelir. Yeniden denemeler 1, 2, 5, 10, 20, sonra 30 sn bekler (tavan), aynı anda tek bağlantıyla, ekrandan ayrılana kadar.
  - **Ne zaman durur:** `ENDED`'de, 401/403/404'te (yoklama sürer), odak kaybında veya sökülmede.
  - **Sıralama:** itilen ve yoklanan anlık görüntülerin ikisi de `mergeTracking`'den geçer. Aynı sürücü için eski bir konum asla yenisiyle değiştirilmez ve `ENDED` nihaidir. "… önce güncellendi" yaşı iter arasında yerel olarak sayılır.
  - **Katmanlar:** `services/tracking-stream.ts` (taşıma) → `state/tracking-realtime.ts` (bağlantı durum makinesi) → `state/tracking.ts` (veri kaynağı) → `utils/tracking.ts` (`describeTracking`, tek durum → UI eşlemesi) → `components/driver-location-card.tsx` / `tracking-map.tsx`.
  - **Kapsam:** yalnızca bu takip kartı gerçek zamanlıdır; uygulamanın geri kalanı yoklamayla çalışmaya devam eder.

## Başlarken

Gereksinimler: Node.js 22 ve yerelde çalışan backend geliştirme yığını (backend README'sine bakın; gateway `http://localhost:3000` dinler).

```bash
cp .env.example .env.local     # EXPO_PUBLIC_API_BASE_URL=http://localhost:3000
npm ci
npm run web                    # veya: npm start  (Expo Go / emülatör)
```

Android emülatöründe `http://10.0.2.2:3000` kullanın; fiziksel aygıtta makinenizin yerel ağ IP'sini. Geliştirme derlemeleri oturum açma ekranında API adresini gösterir.

Demo hesap (backend'de `npm run seed:demo` çalıştırdıktan sonra): `demo.customer@example.com` / `password123`.

## Proje yapısı

```text
src/
├── app/            Expo Router ekranları: (auth) welcome·sign-in·sign-up, (app)/(tabs) home·orders·notifications·profile, checkout, order/[id], restaurant/[id]
├── components/     UI yapı taşları (kartlar, teslimat kartı, form girdileri, uyarılar)
├── services/       API istemcisi (api.ts: zaman aşımları, kimlik başlığı, hata eşlemesi) ve backend kaynağı başına bir modül
├── state/          useResource üzerinde veri kancaları (cart, orders, deliveries, notifications, catalog, profile)
├── hooks/          useResource (önbellek, yoklama, uçuş içi yinelenme engelleme), tema ve debounce kancaları
├── config/         API temel adresi
├── utils/          Biçimlendirme ve küçük saf yardımcılar (birim testli)
└── test/           Test kurulumu
e2e/                Maestro akışları (smoke, regression, business) ve çalıştırıcı
.project-context/   Katkıcılar ve yapay zekâ ajanları için mimari ve sözleşme notları
planning.md         Uygulamanın ve bağımlı olduğu backend'in durumu, güncel sprint ve yol haritası
```

## Test

| Düzey | Komut |
| --- | --- |
| Tip kontrolü | `npm run typecheck` |
| Lint (sıfır uyarı) | `npm run lint` |
| Birim testleri (vitest) | `npm test` |
| UI / E2E (Maestro, web) | `node e2e/scripts/run.mjs --suite smoke --build --headless` — backend'in izole E2E yığınına karşı (backend deposunda `npm run e2e:env:reset`) |

E2E setleri müşteri yolculuğunu (smoke), hata yollarını, yetkilendirme ve çevrimdışı kurtarmayı (regression) ve tam sipariş → teslimat döngüsünü (business) kapsar. Bkz. [e2e/README.md](e2e/README.md).

## CI

| İş akışı | Ne kanıtlar |
| --- | --- |
| CI | `npm ci`, tip kontrolü, lint, birim testleri, web dışa aktarma (bozuk içe aktarmaları ve render anı hatalarını yakalar) |
| E2E (Maestro) | Pull request'ler: backend E2E yığınına karşı smoke seti. Gecelik ve elle: her set |
| Güvenlik | CodeQL, `npm audit` (kritikte engeller) ve Trivy dosya sistemi/sır taraması |

## Dallar ve katkı

`dev` varsayılan daldır; `testing` korunur; `main` sürümleri tutar. Bkz. [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) ve [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Lisans

Bkz. [LICENSE](LICENSE).
