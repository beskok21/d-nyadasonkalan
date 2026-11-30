# Galata Kulesi neden beton yığınına döndü? — teslim notu

**Dosya:** `galata/galata-kulesi-beton.mp4` (1080x1920, 30 fps, H.264, 60,0 sn, ses -14,2 LUFS, tepe -1,5 dBFS)

## v2 (ElevenLabs, düzgün cümle akışı)
- **Ses ElevenLabs'e geçti** (`eleven_v4`): ANLATICI = "Ömür" (`X6EHbOBe9sjpG7kyfrOA`), TEYFİK = tasarlanmış ses (`LiHlUdRrlGlymeprhwTE`). OmniVoice'in "yığın/ahşap/tesisat" okuma sorunları kalktı. Her satır tek take; hız/EQ yok.
- **Metin baştan yazıldı, konu atlaması yok:** her Teyfik satırı bir önceki anlatıcı cümlesine cevap ("Hay aksi! Şimdi ne yapacaklar?" → "Peki bu sefer dayanır mı?" → "Yine mi? Hep aynı çözüm mü?" → "Kafe ve ofis mi? Kule nefes alamıyor!" → "Bin ton mu? Vay be!" → "Tamam, bu mantıklı." → "Bence ikisi de olsun. Ama kafe kalsın!"). İlk sürümde ("Ben kafede oturuyordum") bitiş sorusuyla alakasızdı. Metin 60 sn'ye sığsın diye iki turda kısaltıldı; `lines_el.json`.
- **Altyazı metni değişti, bu yüzden video yeniden render edildi** (görsel olaylar aynı satır zamanlarına bağlı kaldı). Yakınlaştırma boşluğu 2,5 sn'den ~1,0 sn'ye indi; bu yüzden bazı geçişler biraz daha hızlı. Bakana göre ifadeleri aynen korundu; "kafe ve ofis" kısmı yine kurgu/karikatür, doğrulanmadı (v1 notu geçerli).
- Ölçüm: 60,0 sn, -14,2 LUFS, tepe -1,5 dBFS, donma/siyah/uzun sessizlik yok. Whisper'la satır zamanları 15/15 çıkarıldı (3 satır eşit-bölme: altyazı zamanı yaklaşık).
- Eski OmniVoice sürümü yedekte: `audio/omnivoice_old/`.
- **Duyamadım, dinle:** iki sesin ayırt edilebilirliği (anlatıcı derin, Teyfik canlı), rakam okunuşları ("bin sekiz yüz otuz bir", "iki bin yirmi"), ağız-ses uyumu, müzik/efekt seviyesi.

## 1) Yapılamayan, atlanan veya değişen (önce bunlar)
- **Ses kalitesini duyamadım.** Ton, vurgu, iki sesin ayırt edilebilirliği ve müzik uyumu "sabah dinle". Ölçülenler: LUFS, tepe, süre, sessizlik, kelime zamanı.
- **OmniVoice kuruldu ve kullanıldı** (pip `omnivoice` + `k2-fsa/OmniVoice`, CPU). Referans ses yok, "voice design" modu: anlatıcı `male, middle-aged, very low pitch`, Teyfik `male, high pitch` (ölçülen perde yaklaşık 120 Hz ve 250-280 Hz; Teyfik tiz ve çizgi film gibi). Ayarlar `galata/voice_settings.json`. Voice design Türkçe'de kararsız: her satır Whisper ile doğrulandı, tutmayanlar farklı seed/adım sayısıyla yeniden üretildi (`tts.py`, `tts_fix.py`, `tts_report.json`).
- **Metin değişikliği:** "Kule beton yığınına döndü" cümlesi 8+ denemede "yanına" diye okundu; kabul edilen sürüm **"Kule bir beton yığınına döndü"**. Başlık cümlesi ("beton yığınına döndü?") birkaç denemeden sonra doğru okundu.
- **Teyfik'in "Eeeee, şimdi naapıcaz?" repliği** yavaş üretildi (hız 0,72); Whisper "Eee şimdi ne yapıcaz" diye duydu (anlam aynı).
- **"Kule ahşaptı" sadeleştirme.** Gövde taştır; ahşap olan iç katlar ve külahtır. Videoda gövde taş dokulu, iç katlar ve külah ahşap. Açıklamaya "sadeleştirilmiş anlatım" notu ekle.
- **Kesit maketi.** Kule 67 m olduğu için karakterle aynı sahneye sığmaz; kule dış görünüşü arka planda (kanca), işlemler 1:45 ölçekli bir kesit maketi üzerinde yapılıyor. Ön yarısı açılan kule içindeki ahşap katlar, alevler, beton, kablolar maket üstünde gösterilir.
- **GTAO ve bloom yok** (yazılım render'ı çok yavaş). Gölgeler düz toon. `site-check` çalıştırılmadı; yerine kare sayfaları, `freezedetect`, `blackdetect`, `silencedetect`, `ebur128`.
- **Yapım yılı söylenmedi** (kaynaklar 507/528 arasında ayrışıyor).

## 2) Doğrulama (VARSAYIMLAR ve belirsizler)
Arama ile teyit edilen:
- "Bin ton beton söküldü, asıl tehlike yangın, elektrik baştan yenilendi" **Bakan Ersoy'un sözü**; videoda iki kez "Bakana göre" diye aktarıldı. Bin ton rakamını yalnız Habertürk anlatıyor; bağımsız ölçüm değil.
- 1831 yangını ve 1875 fırtınasında külahın uçması teyitli (kaynaklar bazen 1832 yazıyor).
- Restorasyon yaklaşık 100 günde bitti, 6 Ekim 2020'de açıldı.

**Teyit edilemeyen:** "Her onarımda ahşap yerine beton döküldü, içine kafe ve ofis girdi" bölümünü arama sonuçlarında doğrulayamadım (Sabah yazısı kaynak olarak verilmişti, ağdan okunamadı). Metin "kurgu + karikatür" olarak bırakıldı; gerçek olay gibi sunulmuyor.
**Tarafsızlık:** 2020 Ağustos'unda söküm görüntüleri (Hilti ile duvar kırma) tepki çekti, işlem durduruldu, İBB suç duyurusunda bulundu, duvar sonradan yeniden örüldü. 60 sn'ye sığmadığı için videoda yok; açıklamaya bu tartışmayı eklemeni öneririm. Videoda bakanın sözü açıkça "bakana göre" diye aktarılıyor.

Kaynaklar:
- [Habertürk: Ersoy, bin ton betonu söktük](https://www.haberturk.com/galata-kulesi-restorasyonu-tamamladi-2826573)
- [Habertürk: Galata Kulesi büyük aşkıyla](https://www.haberturk.com/galata-kulesi-buyuk-askiyla-sonsuza-kadar-2771297)
- [Sabah: 672 yıllık kule yenilendi](https://www.sabah.com.tr/yazarlar/dilek-gungor/2020/10/07/672-yillik-kule-yenilendi/amp) (okunamadı)
- [Evrensel: söküme tepki](https://www.evrensel.net/haber/411549/galata-kulesi-restorasyonunda-insaat-aletleri-ile-yikim-tepki-cekti) (okunamadı)
- [Bianet: restorasyon adına yıkım](https://bianet.org/haber/demolition-in-istanbul-s-iconic-galata-tower-in-the-name-of-restoration-228888)
- [Duvar English](https://www.duvarenglish.com/culture/2020/08/12/walls-of-istanbuls-ancient-galata-tower-torn-down-during-renovation)
- [Wikipedia: Galata Tower](https://en.wikipedia.org/wiki/Galata_Tower)

## 3) Her kapıda bulunan sorun ve çözüm
- Teyfik test sayfası (ön, yan, arka, 3/4, yürüme + 5 ifade: meraklı, şaşkın, sıkışık, rahatsız, rahatlamış) ilk denemede referansla uyuştu (`galata/stills/chartest_sheet.png`).
- Durak kareler 3 turda: maket görünmüyordu (yanlış konum), beton akışı yatay ve koyuydu, sol el kuleye ulaşmıyordu (Teyfik 20 cm geri alındı, maket 15 cm yaklaştırıldı), yakınlaştırmalar fazla yakındı, kil rengi taş gibi bejdi. Hepsi düzeltildi.
- Çözülemeyen: yakınlaştırmada beton katmanı pürüzsüz yarım diskler olarak görünüyor (kesitte donatı/ayrıntı yok).

## 4) Sabah dinlemen gerekenler
Sesler (Teyfik'in tiz tonu fazla mı?), "yığınına", "ahşabın", "tesisatı" okunuşu (Whisper doğruladı ama kulakla bakılmadı), müzik (ud benzeri pluck + hafif def) ve efekt seviyesi (konuşmanın altında), ağız-ses uyumu.

## 5) Dosyalar
`galata/web/` (film.js, world.js, chartest.js, index.html), `galata/tts.py`, `tts_fix.py`, `timing.py`, `audio.py`, `mix.sh`, `lines.json`, `timeline_lines.json`; Teyfik: `pisa/karakter/` (teyfik.js, rig.js, KARAKTER.md).
Üretim: `source .venv/bin/activate; cd galata; python tts.py; python timing.py; python audio.py;` sunucu: `python3 ../pisa/tools/serve.py .. --port 8766`; kayıt: `rec.py` (4 paralel); `mix.sh`.
