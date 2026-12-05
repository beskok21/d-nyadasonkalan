# Karakterler: Teyfik (ana) ve Bekir

Teyfik: bu videoda `pagoda/karakter/` içindeki aynı iskelet, aynı model kullanıldı (teyfik.js, rig.js, rig2.js, anim.js). Referans görsel `teyfik.png` bu klasörde. Renk, oran, kemik hiyerarşisi ve poz kütüphanesi için `pagoda/karakter/KARAKTER.md`'ye bakın: değişmedi. Sol el = Teyfik'in solu (solak).

## Bekir (yeni yan karakter, `bekir.js`)
AVM güvenlikçisi. Teyfik ile aynı iskelet ve IK, farklı oran:
- Uzun, ince, hafif kambur; bilek, dirsek, omuz birleşimleri gömülü (tek hiyerarşi, eklem sınırlı).
- Lacivert üniforma, göğüste kırmızı-beyaz yaka bandı, boyunda düdük (ip kutu parçaları), belde telsiz, rozet ve cep.
- Uzun yüz, kalın kaş, göz altı torbası, kısa gri saç, bıyık yok.
- İfade tabanı yorgun/ciddi; `face(e, talk, blink)` ile konuşma ve göz kırpma. Düdük `extras` ile sallanır.
- Ölçü: omuz 0.108, kol 0.28 + 0.238, bacak 0.30 + 0.255, ölçek `k = 1.5` (bağlantı testi gömülme hesabı bunu kullanır).

## Otomatik bağlantı testi
Filmdeki gerçek karelerde (her 5. kare, 209 kare) her iki karakterin kol/bacak segment boyu, eklem birleşimi, omuz gömülmesi ve boyun tabanı kontrol edildi: `BAGLANTI_TESTI_FILM.txt` -> "film bağlantı testi: 209 kare, 0 ihlal (3993 kontrol)". Çalıştırma: `python3 merdiven/tools/conn_film.py`.

## Sınırlar (dürüst not)
Pixar düzeyi yüz ve kas simülasyonu bu hatta mümkün değil: karakterler düşük poligon toon, el ve yüz basit. Animasyon kütüphanesi: yürüme, şaşırma, işaret etme, kol kaldırma/bükme, düşünme, omuz silkme, geri sıçrama (Teyfik: `ANIMS`; Bekir aynı alanları kullanır).
