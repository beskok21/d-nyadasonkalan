# Karakterler: Teyfik (ana) ve Terzi Şükran Teyze

Teyfik: bu videoda `pagoda/karakter/` içindeki aynı iskelet ve model kullanıldı (teyfik.js, rig.js, rig2.js, anim.js). Referans görsel `teyfik.png` bu klasörde. Renk, oran, kemik hiyerarşisi ve poz kütüphanesi `pagoda/karakter/KARAKTER.md`'de: değişmedi. Sol el = Teyfik'in solu (solak). Bu videoda yeni olan: sıfırdan yazılmış masa/çalışma düzeni, pense ve düz diş dizisi için el pozları (kavrama, yumruk, işaret).

## Şükran Teyze (yeni bilen karakter, `sukran.js`)
Terzi. Teyfik ile aynı iskelet (`Biped`), IK ve poz alanları; farklı oran (kısa, yuvarlak): `KY = 0.86`, `KX = 1.12`, omuz 0.172, kol 0.196 + 0.167.
- Yuvarlak yüz, gri topuz (iğneli), kalın çerçeveli gözlük (yarı saydam cam), sıcak yanaklar, hafif gülümseme tabanı.
- Boynunda sarı terzi mezuras (bant halkası + iki sarkan ucu, `extras` ile sallanır).
- Mor önlük (göğüs ve cep, cepte renkli iğneler), krem bluz, mor etek-pelvis, kahverengi ayakkabı.
- Parmaklarda yüksük (`hd.idx.k2`, `hd.mid.k2`).
- İfade tabanı sakin; `face(e, talk, blink)` ile konuşma ve göz kırpma. Eklemler gömülü, tek hiyerarşi, eklem sınırlı.

## Otomatik bağlantı testi
Filmdeki gerçek karelerde (her 5. kare) iki karakterin kol/bacak segment boyu, eklem birleşimi, omuz gömülmesi ve boyun tabanı kontrol edildi: `BAGLANTI_TESTI_FILM.txt`. Çalıştırma: `python3 fermuar/tools/conn_film.py` (statik sunucu `pagoda/tools/serve.py . --port 8765` açık olmalı). Sonuç satırı "film bağlantı testi: 189 kare, 0 ihlal" biçimindedir; uzun render öncesi 0 olmalıdır.

## Sınırlar (dürüst not)
Pixar düzeyi yüz ve kas simülasyonu bu hatta mümkün değil: karakterler düşük poligon toon, el ve yüz basit. Yakın plan eklem kontrol sayfası ve karakter-referans karşılaştırması `kontrol/` altında. Animasyon kütüphanesi: yürüme, şaşırma, işaret etme, kavrama, geri sıçrama, ter damlası (Teyfik: `ANIMS`; Şükran aynı pose alanlarını kullanır).
