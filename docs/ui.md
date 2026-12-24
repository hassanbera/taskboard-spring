# Arayüz sistemi

Spartan UI kullanılır. Taş ve kiremit tonları, koyu proje şeridi ve Kanban sütunları.

Ekran tek araç çubuğu ve panodan oluşur: pano seçimi, görev sayısı, ilerleme, arama, öncelik süzgeci, yeni pano ve yeni görev araç çubuğundadır. Kartta başlık, etiket, Normal dışındaki öncelik, varsa son tarih ve görevlinin baş harfleri görünür. Sütun, sıranın sonundaki satır içi formla eklenir.

## Tema sınırı

Tailwind semantic CSS variables; src/ui içindeki Helm bileşenleri ve Spartan Brain.

- Bileşen renkleri, tipografisi ve durumları kütüphanenin açık tema API’sinden yönetilir.
- `src/styles.css` yerleşimi, sütun ve kart geometrisini, etiket tonlarını ve sürükleme durumlarını tanımlar.
- Kütüphanenin ürettiği iç sınıflara bağlanan seçiciler, `::ng-deep` ve `!important` kullanılmaz.
- Sürüklenen kart kendi başına bir düğmedir; yüksekliği içeriğine göre değişir.

## Kontrol

- Masaüstü: 1440 × 1000; telefon: 390 × 844.
- Gerçek API ve PostgreSQL ile arayüzden kayıt oluşturma doğrulandı.
- Kart ve pano pencereleri, sonuçsuz arama, sürükleme vurgusu ve dar ekran taşmaları kontrol edildi.

[Bileşen kütüphanesi belgeleri](https://spartan.ng)
