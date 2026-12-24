# Arayüz sistemi

Spartan UI kullanılır. Taş ve kiremit tonları, koyu proje şeridi ve Kanban sütunları.

## Tema sınırı

Tailwind semantic CSS variables; src/ui içindeki Helm bileşenleri ve Spartan Brain.

- Bileşen renkleri, tipografisi ve durumları kütüphanenin açık tema API’sinden yönetilir.
- `src/styles.css` yalnızca yerleşimi ve Kanban sütunları ile kartlarının geometrisini tanımlar.
- Kütüphanenin ürettiği iç sınıflara bağlanan seçiciler, `::ng-deep` ve `!important` kullanılmaz.
- Sürüklenen kart kendi başına bir düğmedir; yüksekliği içeriğine göre değişir.

## Kontrol

- Masaüstü: 1440 × 1000; telefon: 390 × 844.
- Gerçek API ve PostgreSQL ile arayüzden kayıt oluşturma doğrulandı.
- Form açma/kapatma ve dar ekran taşmaları kontrol edildi.

[Bileşen kütüphanesi belgeleri](https://spartan.ng)
