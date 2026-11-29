# Pisa Kulesi neden hâlâ düşmedi? — teslim notu

**Dosya:** `pisa/pisa-kulesi-neden-dusmedi.mp4` (1080x1920, 30 fps, H.264, 60,0 sn, ses -13,7 LUFS, tepe -1,5 dBFS)

## 1) Yapılamayan, atlanan veya değişen (önce bunlar)
- **Araç seti bulundu** (`open-3d-skills`: starter, kit.js, env.js, frame-capture). Motor yeniden yazılmadı. Tek fark: `record.py` tek süreç olduğu için, aynı mantıkla (kare başına tam sanal zaman, kare başına bir ekran görüntüsü) **kare aralıklı** bir kaydedici yazdım: `tools/rec.py`. 4 süreç paralel çalıştı. Sayfa `window.__renderAt(t)` / `__recordFrame(t)` sunar; her kare t'nin saf fonksiyonudur.
- **Ses ElevenLabs'e geçti (v2).** MÜHENDİS = "Ömür" (`X6EHbOBe9sjpG7kyfrOA`), TEYFİK = benim tasarladığım ayrı ses (`LiHlUdRrlGlymeprhwTE`, meraklı/hafif ürkek, genç erkek), model `eleven_v4`. Her satır ayrı üretildi, konuşmacı başına tek doğrusal kazanç uygulandı. Ayarlar `karakter/teyfik_ses.json`.
- **Diyalog baştan yazıldı: konudan konuya atlama yok.** Her satır öncekinin cevabı/devamı: devrilmeli mi → kutu deneyi → "neden devrilmedi?" → altında ne var → yumuşak kil → durup beklediler → kil güçlendi → halka neden kapandı → kurşun → yetti mi → yetmedi, 41 delik → dikleşti → "bekleyerek kurtulmuş". Kısaltıldı (ilk sürüm 66 sn sürüyordu, 60 sn sınırı için sadeleştirdim). `lines_el.json`.
- **Görüntü-ses senkronu:** Sahne olayları (kutular, kapak, yıl sayacı, kurşun, delikler) eski satır zamanlarına göre tasarlanmıştı; yeni konuşma süreleriyle eşlemek için zaman bükme (`WARP`) kullandım. Altyazı ve ağız gerçek zamanda. Efektler (`audio.py`) aynı eşlemeyle kaydırıldı.
- **GTAO ve bloom kullanılmadı.** Yazılım (SwiftShader) render'ı için çok yavaş; doğrudan MSAA + yumuşak gölge ile çekildi. Bu yüzden gölgeler düz toon, ortam kararması yok.
- **site-check çalıştırılmadı** (WebKit yok). Yerine: kare sayfaları, `freezedetect` (3 sn'den uzun donma yok), `blackdetect` (siyah kare yok), `silencedetect` (1,5 sn üstü sessizlik yok), `ebur128`.
- **Gerçek kule 56 m, maket 0,019 ölçekli.** Kule kesiti ayrı bir "kesit maketi" olarak sahnede duruyor; karakterler (1,23 m) maketin yanında. Aksi hâlde karakterler 56 m kulenin yanında nokta kalırdı. Kule, katman oranları (10 m silt / 40 m kil) gerçek oranda.
- **Dikleşme açısı görsel olarak abartıldı.** Gerçek değişim yaklaşık 0,5°; maket ölçeğinde görünmez. Videoda 5,5° → 4,4° (yaklaşık 2 kat) gösterildi. Etiket "YARIM DERECE · 44 CM" gerçek değeri söylüyor.
- **Metne 3 kısa tepki satırı eklendi** (boşlukları doldurmak için): "Bekle, bak." / "Evet, kırk bir delikten." / "Vay be!". Toplam 105 kelime (19 satır).
- Kil çanak çökmesi (3 m) maket için yaklaşık 2,6 birim çökme olarak gösterildi ve "ABARTILI" yazılmadı; sadece görsel.
- Bitiş sorusunun seçenekleri KİL / SABIR; eğlence amaçlı, doğru cevap videoda verildi.

## 2) Karar noktaları (onay beklemeden verildi)
- Karakter test sayfası 3 denemede geçti (referansla yan yana: kel, bıyık, kaş, hardal kazak, gri pantolon, ayakkabı ve bacaklar görünür; kafa ölçeği referanstaki iri kafaya göre %12 büyütüldü). Durak kare sayfası yerine kilit anlardan çok sayıda kare incelendi; düzeltilenler: gerçek kule maket sahnelerinin arkasında dev duruyordu (kadraj dışına alındı), kum katmanı kili örtüyordu (z-çakışma), katedral arka planı bastırıyordu (uzağa alındı), alt kenarda kırpılan karakterler.
- Kapanış döngüsü: 55-58,5 sn kamera ilk kare kompozisyonuna döner, maket küçülüp kaybolur, MÜHENDİS çıkar; 58,5 sn'de tek sert kesmeyle bitiş kartı.
- Beyaz flaş (6 kare) sadece yer/zaman atlamalarında: 30,7 sn (1178→1272) ve 41,1 sn (→1990).
- İmza: dünyada bir kez (bilgi tabelası), altyazı altında soluk, bitiş kartında.

## 3) Doğrulama ve kaynaklar
Arama ile desteklenenler: ~14.500 ton ve 19,6 m temel çapı; silt ~10 m, altında Pancone kili (~10-40 m); 41 çıkarma deliği (kuzey taraf); 1993'te yaklaşık 600 ton kurşun; 1999-2001 toprak çıkarma; ~44 cm düzelme; 1178-1272 duraklama.
**Doğrudan okunamayanlar** (`ingenia.org.uk` ağ izni yok): Ingenia makalesi ve ICE sayfası; bu yüzden "duraklamada kil güçlendi" çerçevesi ve belediye başkanının sözü prompt'taki özetlere dayanıyor. "Kesin tek neden" denmedi; Burland'ın "en güçlü açıklama" çerçevesi kullanıldı. Kaynaklar arasında 1998-2001 tarihleri ve ek kurşun miktarı (300/350 ton) çelişiyor; videoda kullanılmadı.
- [Ingenia: The stabilisation of the Leaning Tower of Pisa](https://ingenia.org.uk/articles/the-stabilisation-of-the-leaning-tower-of-pisa/)
- [Britannica: efforts to keep the tower up](https://www.britannica.com/question/What-efforts-have-been-made-to-ensure-the-Leaning-Tower-of-Pisa-stays-up)
- [Scientific American](https://www.scientificamerican.com/article/leaning-tower-of-pisa-corrects-itself-a-little/)
- [ICE](https://www.ice.org.uk/what-is-civil-engineering/what-do-civil-engineers-do/stabilising-the-leaning-tower-of-pisa/)
- [NOVA: interventions](https://www.pbs.org/wgbh/nova/pisa/interventions2.html)
- [Practical Engineering](https://practical.engineering/blog/2023/12/19/how-engineers-straightened-the-leaning-tower-of-pisa)

## 4) Sabah dinlemen gerekenler ("duyamadım")
- Ses tonu ve vurgu: iki ses artık farklı ElevenLabs sesleri; ama Türkçe sayı telaffuzları ("bin yüz yetmiş üç", "on dört bin beş yüz") ve satır geçişlerindeki doğal akış dinlenerek doğrulanmadı. Satır 12 ("Peki halka…") kelime zamanı eşit bölmeyle tahmin edildi (altyazı hafif kayabilir).
- Ağız hareketinin sesle uyumu: ağız kelime zamanlarına (faster-whisper) bağlı; dudak uyumunu izleyemedim.
- Müzik (mandolin/akordeon havası, kodla üretildi) ve efektlerin (kutular, taş katları, delme, kurşun) hissi ve seviyesi. Ölçülen: konuşma -14,4 LUFS ana karışım; müzik konuşmanın altında, kompresörle bastırılıyor.
- Altyazı: Poppins Bold, %66-72 yükseklik; ekranda 1-3 kelime.

## 5) Dosyalar
`karakter/` (teyfik.js, engineer.js, rig.js, KARAKTER.md, teyfik_ses.json, teyfik.png), `web/` (index.html, main.js, film.js, world.js, chartest.js), `tools/` (rec.py, serve.py, stills.py), `tts.py`, `timing.py`, `audio.py`, `mix.sh`, `lines.json`, `timeline_lines.json`.
