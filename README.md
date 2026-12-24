# TaskBoard

Fikirden tamamlanana. Ekibin için sade bir Kanban çalışma alanı.

**Angular 22 + TypeScript · Java 17 · Spring Boot 3.5 · Spring Data JPA · Flyway · PostgreSQL 17**

![Masaüstü görünümü](docs/desktop.png)

[Telefon görünümü](docs/mobile.png)

## Arayüz

**Spartan UI** · Taş ve kiremit tonları, koyu proje şeridi, tek araç çubuğu (pano, arama, öncelik süzgeci, ilerleme) ve Kanban sütunları. Tema sınırları ve doğrulama notları: [Arayüz sistemi](docs/ui.md).

## Özellikler

- Birden fazla pano ve özel sütunlar
- Kart oluşturma, düzenleme ve silme
- Sürükle bırak: sütuna bırakılan kart sona, bir kartın üstüne bırakılan kart onun önüne geçer
- Kart sırası veritabanında tutulur; taşıma pano satır kilidi altında tek transaction'da yapılır
- Klavye ile sütun seçimi, etiket, görevli, öncelik ve son tarih
- Arama, öncelik filtresi ve ilerleme özeti
- Farklı panolar arasında yanlış kart taşımaya karşı kontrol

## Çalıştırma

Gereksinimler: Node.js 22.22.3+, Java 17+ (JAVA_HOME tanımlı), Docker Compose.

```sh
git clone https://github.com/hassanbera/taskboard-spring.git
cd taskboard-spring
docker compose up -d --wait
```

API için bir terminal:

```sh
cd backend
./mvnw spring-boot:run
```

Windows PowerShell üzerinde `./mvnw` yerine `.\mvnw.cmd` kullan.

Arayüz için ikinci terminal (repo kökünden):

```sh
cd frontend
npm ci
npm start
```

- Arayüz: http://localhost:5201
- API: http://127.0.0.1:4201/api
- Veritabanı: localhost:55501
- Sağlık: http://127.0.0.1:4201/api/health

API ilk açılışta sürümlenmiş Flyway migrationlarını uygular. İkinci migration yalnızca ilk kurulumda kurgusal demo verilerini ekler; sonraki açılışlarda mevcut kayıtlar korunur. `docker compose down` servisi durdurur ve verileri volume içinde korur.

## Mimari

```text
frontend/src/             Angular standalone bileşeni, tipler ve HTTP istemcisi
backend/src/main/java/dev/bera/app/
  model/                 Veri modelleri
  repository/            JPA ve PostgreSQL erişimi
  service/               İş kuralları ve transactionlar
  controller/            HTTP giriş / çıkış
  common/                Doğrulama ve hata yanıtları
database/                 Okunabilir sürümlenmiş SQL
tests/api.test.mjs         Gerçek HTTP + PostgreSQL testleri
scripts/test.mjs           İzole test veritabanı ve API süreç yönetimi
```

Controller → Service → Repository → JPA → PostgreSQL. Controller veritabanına erişmez. İlişkiler SQL içinde foreign key ve indekslerle, JPA içinde model eşlemeleriyle korunur. İş kuralları service katmanındadır.

## API

Başarılı yanıtlar `{"data": ...}`; iş kuralı hataları `{"error": "..."}` biçimindedir. Geçersiz girdi 400, eksik kayıt 404, çakışma 409 döndürür. Framework seviyesindeki bozuk istekler standart HTTP hata yanıtı kullanabilir.

| Yöntem | Yol | Açıklama |
| --- | --- | --- |
| GET | /api/health | Veritabanı bağlantısı |
| GET | /api/boards | Panolar |
| POST | /api/boards | Pano ve üç varsayılan sütun |
| GET | /api/boards/{id} | Sütunlar ve sıralı kartlar |
| POST | /api/boards/{id}/stages | Sütun ekle |
| POST | /api/cards | Kartı sütunun sonuna ekle |
| PUT | /api/cards/{id} | Kart düzenle |
| PATCH | /api/cards/{id}/move | `stageId` ve isteğe bağlı `position` |
| DELETE | /api/cards/{id} | Kart sil |

Başka panodaki sütuna taşıma 409 ile reddedilir. Örnek istekler [tests/api.test.mjs](tests/api.test.mjs) içindedir: kart ekleme, düzenleme ve silme, istenen sıraya taşıma, yirmi eşzamanlı taşımada kart kaybı ya da sıra boşluğu olmaması, eşzamanlı eklenen kartların ayrı sıra alması ve panolar arası taşımanın reddi.

## Doğrulama

Repo kökünde:

```sh
npm test
```

Test scripti kendi rastgele isimli veritabanını oluşturur, backend'i derler, ayrı bir portta başlatır ve HTTP testlerini çalıştırır. Sonunda yalnızca kendi oluşturduğu test veritabanını kaldırır. Geliştirme kayıtlarına dokunmaz. Docker çalışıyor olmalıdır. Sunucu çıktısı `test-results/server.log` dosyasına yazılır. Aynı adımlar her push'ta `.github/workflows/ci.yml` ile çalışır.

Üretim derlemeleri:

```sh
cd backend
./mvnw -q package
```

```sh
cd frontend
npm run build
```

## Yapılandırma

`DB_URL` (varsayılan `jdbc:postgresql://localhost:55501/taskboard`), `DB_USER`, `DB_PASSWORD`, `PORT`, `HOST`. Yerel Compose hesabı `app`, parolası `local-development-only` değeridir; bunlar sadece yerel geliştirme içindir. Dağıtımda environment secret kullan.

Taşıma isteğindeki `position`, kart çıkarıldıktan sonra hedef sütundaki sıfır tabanlı sıradır; verilmezse kart sona eklenir. Aynı panodaki kart yazmaları (ekleme, düzenleme, taşıma, silme) pano satırı kilitlenerek sıraya sokulur ve `(stage_id, position)` çifti veritabanında tekildir. Eşzamanlı iki taşımada son işlenen istek geçerli olur; kartlarda sürüm numarası yoktur. Sütunların sırası değiştirilemez. İlerleme, son sütundaki kartların tüm kartlara oranıdır. Görevli alanı serbest metindir.

Bu sürüm tek çalışma alanlıdır; giriş ve kullanıcı bazında yetkilendirme içermez. API ve geliştirme arayüzü varsayılan olarak localhost üzerinde dinler. Üretim için kimlik doğrulama ve yetkilendirme ekle, Angular `frontend/dist/browser` çıktısını statik sun, aynı origin altındaki `/api` isteklerini backend'e yönlendir. Backend'in ağ dinleme adresini dağıtım ortamında açıkça yapılandır.