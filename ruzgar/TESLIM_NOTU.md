# Rüzgâr türbini: kanatlar dönünce elektrik nasıl çıkar? — teslim notu

**Dosya:** `ruzgar/ruzgar-turbini-elektrik.mp4` (1080x1920, 30 fps, H.264, 60,0 sn, ses -14,5 LUFS, tepe -1,6 dBFS)

## 1) Yapılamayan, atlanan veya değişen (önce bunlar)
- **Sesi duyamadım.** Ton, vurgu, müzik uyumu: "duyamadım, dinle". Ölçülenler: LUFS, tepe, süre, sessizlik, kelime zamanı.
- **Seslendirme ElevenLabs** (Ömür, Türkçe, `eleven_v4`, voice_id `X6EHbOBe9sjpG7kyfrOA`). 9 beat ayrı üretildi, hepsi ilk denemede kabul edildi (tekrar üretim yok), toplam yaklaşık 782 kredi. Whisper her beat'in metnini kelime sayısı olarak doğruladı; telaffuzu kulakla kontrol etmedim.
- **Kelime sayısı 114, hedef ~145 değil.** ElevenLabs sesi bu hızda 145 kelimeyi 60 sn'ye sığdırmıyor (konuşma 52,3 sn). Kalan süre beat aralarında görsel nefes payı.
- **Görsel dönüş hızı yavaşlatıldı.** Gerçekte mil dakikada bin devir dönerken 30 fps'de dönüş yönü seçilemez; kanatlar yaklaşık 0,35-0,8 rad/s, jeneratör mili 29,7 kat hızlı gösterildi (oran doğru, mutlak hız değil).
- **Dişli kutusu stilize.** Gerçek kutu planet dişli; videoda 3 kademeli düz dişli (3×3×3,3 ≈ 29,7) yan yana çizildi.
- **Teyfik çok küçük.** Kule 90 m, Teyfik 1,23 m: dış planlarda (kanca, rüzgâr, fırtına, açı, final) birkaç piksel. Nacelle içinde (B2-B4) görünür. Kulenin içinde asansörle çıkıp indiği varsayıldı (kamera kuleyi tırmanır).
- **Müzik:** kodla üretilmiş hafif pluck + pad; fırtınada hafif tremolo. Telifsiz.
- GTAO ve bloom yok, `site-check` çalıştırılmadı (kare sayfaları, freezedetect, blackdetect, silencedetect, ebur128 kullanıldı).

## 2) Varsayımlar ve emin olunmayanlar
- **VARSAYIM:** "yirmi ile otuz kat" oranı rpm aralıklarından: 30-60 rpm → 900-1800 rpm ≈ 30 kat; aralık sınırlarına göre 20-60 kat arası çıkabilir. Videoda "yirmi ile otuz kat" söyleniyor (senaryodaki ifade); sunmadan önce kendin kontrol et.
- Kanat fırtınada "rüzgâra göre çevrilir" = kanat açısı (pitch) kontrolü; aşırı rüzgârda kanatlar rüzgâra paralel (feather) çevrilip rotor durdurulur. Tipik durdurma hızı yaklaşık 25 m/s (kaynaklara göre 20-25 m/s).
- Bazı modellerde dişli kutusu yoktur (doğrudan tahrik); videoda dişli kutulu tipik türbin gösteriliyor.
- Dönüş hızı kaynaklara göre değişir: örnek patentte 30-60 rpm → 900-1800 rpm; 15-20 rpm ve düşük hızlı tasarımlar da var.

## 3) Kaynaklar
- [NI: Wind Turbine Control Methods](https://www.ni.com/en/solutions/energy/wind-turbine-control-methods.html)
- [Control Engineering: Winds of Change for Power and Control](https://www.controleng.com/winds-of-change-for-power-and-control/)
- [Gearbox system for a wind turbine (patent, 30-60 → 900-1800 rpm)](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11619210)
- [Rotor blade control for high winds (patent)](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10662924)

## 4) Karakter
`pisa/karakter/` (teyfik.js, rig.js, KARAKTER.md); ses ElevenLabs olduğu için Teyfik konuşmuyor (monolog). Test sayfası Galata videosunda üretildi (aynı modül, değişmedi). Kullanılan pozlar: durma, yürüme, işaret, el kaldırma, şaşkınlık/dehşet/rahatlama ifadeleri, sıçrama.

## 5) Sabah dinle
Ömür sesi (hız, vurgu, "Çözüm:" cümleleri), müzik ve efekt seviyesi (konuşmanın altında), fırtına uğultusu ve yağmur, son sting.

## 6) Dosyalar
`ruzgar/web/` (film.js, world.js, index.html), `timing.py`, `audio.py`, `mix.sh`, `audio/el/*.mp3` (ElevenLabs çıktıları), `timeline_lines.json`.
