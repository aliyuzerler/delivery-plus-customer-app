# Müşteri uygulaması — UI / E2E testleri (Maestro)

Gerçek UI otomasyonu: Maestro uygulamanın kendi ekranlarını kullanır; hiçbir şey taklit edilmez (mock'lanmaz). Backend, `delivery-plus` deposundan belirleyici veri yüklü izole E2E yığınıdır. Uygulamalar arası akışlar aynı tarayıcıda gerçek **sürücü uygulamasını** (`delivery-plus-driver-app`) ve iş akışında gerçek **restoran uygulamasını** (`delivery-plus-restaurant-app`) da kullanır.

```text
seed:e2e (belirleyici veri) → E2E yığını (gateway :3100, kendi DB/Redis/Kafka/S3 birimleri)
  → müşteri uygulaması web derlemesi (EXPO_PUBLIC_API_BASE_URL=http://localhost:3100), :8083'te sunulur
  → sürücü uygulaması web derlemesi (aynı API, sabit konum), :8084'te sunulur   [yalnızca uygulamalar arası akışlar]
  → restoran uygulaması web derlemesi (aynı API), :8085'te sunulur             [yalnızca iş akışı]
  → Maestro (Chromium) → UI eylemleri + doğrulamalar → e2e/.artifacts/ içinde JUnit + ekran görüntüleri
```

## Yerelde çalıştırma

Ön koşullar: Docker, Node 20.19+/22, Java 17+ ve Maestro CLI (`maestro --version`, 2.11+).
Uygulamalar arası akışlar için, sürücü ve restoran uygulamalarının bağımlılıkları kurulmuş olarak
bu deponun yanında klonlanmış olması (`../delivery-plus-driver-app`, `../delivery-plus-restaurant-app`,
`npm ci`) ya da onları gösteren `DRIVER_APP_DIR` / `RESTAURANT_APP_DIR` gerekir.

```bash
# 1. Backend E2E ortamı (../delivery-plus içinde)
npm run e2e:env:up        # docker compose -p delivery-plus-e2e … (taze, izole birimler)
npm run seed:e2e          # ../delivery-plus/e2e-seed-manifest.json yazar
# ya da üç adımı sıfırdan: npm run e2e:env:reset

# 2. UI testleri (bu depoda)
npm run e2e:smoke -- --build            # --build web uygulamasını :3100'a karşı yeniden dışa aktarır
npm run e2e:all -- --headless           # smoke + regression + business
```

`--build`, setin gerektirdiği web uygulamalarını yeniden dışa aktarır (sürücü uygulaması: herhangi bir
uygulamalar arası akış; restoran uygulaması: iş akışı).
Her zaman `--clear` ile dışa aktarır: ısınmış bir Metro önbelleği, daha önce gömülmüş bir
`EXPO_PUBLIC_API_BASE_URL`'i tutabilir ve derlemeyi sessizce geliştirme gateway'ine yönlendirebilir.

**Oturumlar (#34).** `session` seti, 60 saniyelik erişim belirteçleriyle altı dakika oturumda kalır, sonra çıkış yapar. Kısa belirteçlerle başlatılmış bir yığın ister, aksi halde çalışmayı reddeder:

```bash
JWT_EXPIRES_IN=60s npm run e2e:env:up   # ../delivery-plus içinde (veya auth-service'i yeniden başlatın)
npm run e2e:session -- --headless
```

**E-posta doğrulama (#66).** `verification` seti, e-posta kodu ekranı üzerinden kaydolur ve oturum açar. auth-service'in doğrulama istemesini gerektirir (backend #252), aksi halde çalışmayı reddeder. Çalıştırıcı her kodu test e-posta göndericisinden okur (Redis `test:email:<adres>`):

```bash
EMAIL_VERIFICATION_REQUIRED=true npm run e2e:env:up   # ../delivery-plus içinde (veya auth-service'i yeniden başlatın)
npm run e2e:verification -- --headless
```

Kapatmak için (teardown) `npm run e2e:env:down` (`delivery-plus` içinde; E2E birimlerini kaldırır).

## Setler

| Set | Akışlar | CI'da çalışır |
| --- | --- | --- |
| `smoke` | oturum aç → Ana sayfa (teslimat konumu: E2E derlemelerinde QA Kitchen sokağına sabitlenmiş aygıt konumu) · arama → restoran → menü · ekle → adet değiştir → toplam · sepet → ödeme → sipariş · uzak bir iğne restoran göstermez, geçerli konum QA Kitchen'ı uzaklığıyla geri getirir (#54) | her PR |
| `regression` | **uygulamalar arası:** sürücü, sürücü uygulamasında çevrimdışı olur, hazır bir sipariş bekler ("Sürücü aranıyor"), sürücü uygulamada çevrimiçi olur ve müşteri "Sürücü atandı" görür · reddedilen ödeme Başarısız gösterir · başka bir müşterinin siparişi reddedilir · gateway kesintisi çevrimdışı durumu gösterir ve oturumu kaybetmeden düzelir · şifre değiştirme (yanlış geçerli şifre oturumu korur) ve kodla SMS ile şifremi unuttum; her biri doğrulanmış telefonlu taze bir hesapta · sipariş almayan restoran (QA Night Cafe, CLOSED): menü gezinilebilir kalır, sepet ve ödeme durumu açıklar ve *Sipariş ver* devre dışıdır (#286) | gecelik / elle |
| `session` | **60 saniyelik erişim belirteçleri:** altı dakika oturumda kalır, API gerektiren ekranları her belirteç bitiminde yeniden yükler (beş yenileme) · çıkış → karşılama ekranı ve yeniden yükleme çıkış kalmaya devam eder | her PR ve gecelik, ana setten sonra, auth-service `JWT_EXPIRES_IN=60s` ile yeniden başlatılmış |
| `verification` | **e-posta doğrulama açık:** kaydol → yeniden gönderim geri sayımıyla kod ekranı → yanlış kod reddedilir → doğru kod → oturum aç → Ana sayfa · doğrulanmamış hesap oturum açar → kod ekranı → dakika içinde Yeniden gönder reddedilir (429, geri sayım yeniden başlar) → sonra yeni kod → doğrula → oturum aç → Ana sayfa | her PR ve gecelik, session setinden sonra, auth-service `EMAIL_VERIFICATION_REQUIRED=true` ile yeniden başlatılmış |
| `business` | **üç uygulama, API vekili yok:** müşteri, müşteri uygulamasında sipariş verir → sipariş **restoran uygulamasının** mutfak panosunda görünür → *Hazırlamaya başla* → restoran uygulamasında *Teslim almaya hazır* → otomatik görevlendirme sürücünün **sürücü uygulamasında** çevrimiçi olmasını bekler → sürücü uygulaması işi gösterir (teslim alma, teslim etme, ürünler) ve konumunu paylaşır → müşteri "Sürücü atandı" görür ve konum müşterinin takip görünümündedir → sürücü uygulaması: teslim alındı, başlat, teslim edildi; her biri müşteri uygulamasında görünür → Teslim edildi → bütünlük denetimi (tek teslimat, yeni dead letter yok) → onay bildirimi | gecelik / elle |

## Test verisi (`npm run seed:e2e` kaynaklı)

| Hesap | Rol | Kullanım |
| --- | --- | --- |
| `qa.customer@delivery-plus.test` | CUSTOMER | her akışta uygulamaya oturum açar |
| `qa.customer2@delivery-plus.test` | CUSTOMER | QA müşterisinin görmemesi gereken siparişin sahibi |
| `qa.restaurant@delivery-plus.test` | RESTAURANT_OWNER | iş akışında **restoran uygulamasına** oturum açar; QA Kitchen'ın (OPEN) sahibi |
| `qa.restaurant2@delivery-plus.test` | RESTAURANT_OWNER | QA Night Cafe'nin (CLOSED) sahibi; sahip başına bir restoran (backend #208) |
| `qa.driver@delivery-plus.test` | DRIVER | uygulamalar arası akışlarda **sürücü uygulamasına** oturum açar |

Şifre: `E2E_PASSWORD` (yalnızca-test varsayılanı `Qa-Only-Passw0rd!`; veri yükleyici, `E2E_ALLOW_REMOTE=1`
olmadıkça localhost olmayan hedefleri reddeder). Menü (QA Kitchen): QA Burger $10.00, QA Pasta $12.50,
QA Fries $4.00, QA Soup (tükendi), QA Lemonade $3.00. Yüklenmiş siparişler: S1 teslim edildi, S2 ödeme
reddedildi, S4 diğer müşteri için onaylandı. Yüklenmiş "sürücü bekleyen" sipariş yoktur: otomatik
görevlendirmede sürücü boş olur olmaz atanacağı için regression akışı onu çalışma zamanında oluşturur
(sürücü uygulaması: çevrimdışı ol → `scenario/order-ready` → sürücü uygulaması: çevrimiçi ol). E2E
yığınında ödemeler her zaman başarılıdır (`PAYMENT_SUCCESS_RATE=1`), böylece UI ödemesi belirleyicidir.

## Akışlar, uygulamanın yapamayacağı şeylerle nasıl etkileşir

### Sürücü: gerçek sürücü uygulaması

Uygulamalar arası akışlar `openLink` ile iki uygulama arasında geçer (`${APP_URL}` ↔ `${DRIVER_APP_URL}`);
her kaynak kendi oturumunu korur. Paylaşılan adımlar: `_shared/driver-app-sign-in.yaml`,
`driver-app-go-offline.yaml`, `driver-app-deliver.yaml`. Sürücü çevrimdışı/çevrimiçi olur, işi bulur
(`GET /api/deliveries/me/current`, uygulama tarafından yoklanır), konumunu paylaşır ve teslim almayı,
başlatmayı ve tamamlamayı **yalnızca sürücü uygulamasının düğmeleriyle** yapar. Hiçbir şey teslimat
oluşturmaz veya atamaz: delivery-service, `order.ready_for_pickup` üzerinde görevlendirme yapar.

Sürücü uygulamasının web derlemesi sabit bir konum bildirir (`EXPO_PUBLIC_FIXED_LOCATION=30.0444,31.2357`)
çünkü Maestro'nun web sürücüsü coğri konum izni veremez veya taklit edemez.

### Mutfak: gerçek restoran uygulaması

İş akışı `${RESTAURANT_APP_URL}`'yi açar (`_shared/restaurant-app-sign-in.yaml`), QA sahibi olarak oturum
açar, QA Kitchen'ı seçer ve siparişi restoran uygulamasının kendi düğmeleriyle ilerletir
(`order-<id>-start-preparing`, `order-<id>-ready-for-pickup`). Hazır işaretlemek, otomatik görevlendirmeyi
tetikleyendir.

### Kontrol sunucusu

`e2e/scripts/run.mjs` `:8090` üzerinde küçük bir kontrol sunucusu çalıştırır. Akışlar ona
`runScript: ../../scripts/control.js` ile şunlar için çağrı yapar:

- müşteri uygulamasında yeni verilen siparişin kimliğini okuma (`order/placed`, müşteri olarak salt-okunur);
  böylece restoran ve sürücü uygulamalarının kartları ona göre adreslenebilir.
- yalnızca regression kurulumu: müşteri + restoran olarak API üzerinden hazır bir sipariş
  (`scenario/order-ready`); kapalı QA Night Cafe'den bir sepet (`cart/closed-restaurant`) ve sonra
  boş sepet (`cart/clear`). İş akışının API vekili yoktur.
- sunucu tarafı durumunu **doğrulama**, salt-okunur: `tracking/assert-location` (müşterinin
  `GET /api/tracking/delivery/:id` çağrısı sürücü uygulamasının konumunu döner; müşteri uygulamasının
  henüz haritası yok) ve `verify/order-integrity` (sipariş ve teslimat DELIVERED, sipariş için tam
  bir teslimat satırı, set başladığından beri herhangi bir `*.dlq` konusunda yeni mesaj yok).
- E2E gateway konteynerini durdurma/başlatma (çevrimdışı kurtarma akışı).

Sabit veriler (çalıştırıcı, akış adımları değil): uygulamalar arası akış içeren bir setten önce ve sonra,
çalıştırıcı QA sürücüsünü verinin orijinal durumuna geri koyar (başarısız bir çalışmanın bıraktığı
teslimatı bitirir, sonra çevrimiçi), böylece bir başarısız çalışma sonrakini bozmaz. İş akışından önce,
sahip olarak, CONFIRMED/PREPARING durumunda kalan yüklenmemiş QA Kitchen siparişlerini iptal eder
(ör. checkout smoke'tan), böylece akışın siparişi mutfak panosunda asla alta itilmez. Akışlar arasında
yalnızca E2E Redis'indeki `ratelimit:*` anahtarlarını temizler; böylece tekrarlanan oturum açmalar
dakikada 5 oturum sınırına takılmaz.

### CI

Sürücü ve restoran uygulamaları herkese açık depolar olduğundan, iş akışı onları (`dev` veya
`DRIVER_APP_REF` / `RESTAURANT_APP_REF`) smoke dışındaki her set için belirteçsiz checkout eder.
PR'ler yalnızca smoke çalıştırır; gecelik ve elle çalıştırmalar uygulamalar arası akışları içerir.
`E2E_SKIP_CROSS_APP=1` onları, diğer uygulamalar olmayan bir makinede hâlâ atlar.

## Seçiciler

Kontroller aynı değerle `testID` ve `nativeID` taşır (paylaşılan UI bileşenlerine bakın). Maestro'nun
`id:` eşlemesi Android/iOS'ta `testID`'ye, web'de HTML `id`'ye yapılır (react-native-web `nativeID`'yi
`id` olarak oluşturur; `testID` ise `data-testid` olur ve Maestro'nun web sürücüsü onu `aria-label`ın
altında sıralar). Metin seçicileri düzenli ifadedir: `$`, `.`, `?` karakterlerini kaçırın.

## Akış ekleme

1. `flows/<suite>/` altına koyun; `runFlow: ../_shared/login.yaml` ile başlayın.
2. `id:` seçicilerini tercih edin; gerekirse bileşene bir `testID` (+ `nativeID`) ekleyin.
3. Kat altındaki herhangi bir şeyi doğrulamadan önce `scrollUntilVisible` ile kaydırın (test görünümü
   ~1000×616); özellikle `assertNotVisible` öncesi.
4. `SUITES` içine `scripts/run.mjs`'de kaydedin.

## Henüz kapsanmayan

- Android emülatörü / iOS simülatörü çalıştırmaları: akışlar platform-nötr `id:` seçicileri kullanır ama
  çalıştırıcı, CI işi ve derin bağlantı işlemi (`customermobile://…` adresine `openLink`) bugün yalnızca web'dir.
- Müşteri UI'sında sürücü konumu: müşteri uygulamasının henüz haritası yok (Faz 7); konum, müşterinin
  takip ucu üzerinden denetlenir.
