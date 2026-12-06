# Karakterler: Teyfik (ana) ve Bakımcı Ayten Usta

Teyfik: `pagoda/karakter/` içindeki aynı iskelet ve model kullanıldı (teyfik.js, rig.js, rig2.js, anim.js). Referans görsel `teyfik.png` bu klasörde. Renk, oran, kemik hiyerarşisi ve poz kütüphanesi `pagoda/karakter/KARAKTER.md`'de: değişmedi. Sol el = Teyfik'in solu (solak). Bu videoda Teyfik kabin içinde süzülür (ağırlıksız an), düşer, çömelir, zıplar: bu pozlar `film.js` içinde fk/IK ile kuruldu.

## Ayten Usta (yeni bilen karakter, `ayten.js`)
Asansör bakımcısı, orta yaşlı kadın. Teyfik ile aynı iskelet (`Biped`), IK ve poz alanları; farklı oran (kısa ama sağlam): `KY = 0.88`, `KX = 1.2`.
- Turuncu tulum (kol ve paçalar turuncu, manşetli), alet kemeri (tokalı, cepli, çekiç sapı), sarı baret (kubbe, siperlik, sırt), kısa siyah saç, kalın kaşlar, ciddi ifade tabanı (hafif alaycı gülümseme).
- Sağ elinde büyük İngiliz anahtarı (`this.wrench`, el kemiğine bağlı, dönerek hareket eder).
- Eklemler gömülü, tek hiyerarşi, eklem sınırlı. Ses: "ciddi, kısa, net, hafif alaycı" (aşağıda ses notu).

## Otomatik bağlantı testi
Filmdeki gerçek karelerde (her 5. kare) iki karakterin kol/bacak segment boyu, eklem birleşimi, omuz gömülmesi ve boyun tabanı kontrol edildi: `BAGLANTI_TESTI_FILM.txt`. Çalıştırma: `python tools/conn_film.py` (statik sunucu `python3 pagoda/tools/serve.py . --port 8765` açık olmalı). Sonuç satırı "film bağlantı testi: 220 kare, 0 ihlal (3916 kontrol)" biçimindedir; uzun render öncesi 0 olmalıdır.

## Sınırlar (dürüst not)
Pixar düzeyi yüz ve kas simülasyonu bu hatta mümkün değil: karakterler düşük poligon toon, el ve yüz basit. Karakter kontrol sayfası `kontrol/karakterler.png`, sahne kareleri `kontrol/sahne_kareleri.png`. Animasyon kütüphanesi: yürüme (Ayten girişi), şaşırma/korku, işaret etme, kavrama, omuz silkme, zıplama, ter damlası.
