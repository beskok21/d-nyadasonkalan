# Ev çatısı — SIFIRDAN İNŞA ET, bölüm 1 — teslim notu
**Video:** `cati/ev-catisi-sifirdan-insa.mp4` (1080x1920, 30 fps, H.264, 60,0 sn, -13,9 LUFS, tepe -1,3 dBFS; donmuş/siyah kare yok; son kart 55,95 sn).

## 1) Yapılamayan / atlanan / değişen (önce bunlar)
- **Ses omnivoice değil ElevenLabs** (`eleven_v4`, istediğin gibi). Anlatıcı: "Ömür" (`X6EHbOBe9sjpG7kyfrOA`), Teyfik: `LiHlUdRrlGlymeprhwTE`. 17 satır, tek take, sadece doğrusal kazanç. Brief'teki "30-40 yaş, hafif alaycı" ton birebir yok.
- **Web doğrulaması yapılmadı** (kaynak sitelere ağ erişimi denenmedi). Videodaki iddialar genel bilgi: eğim suyu atar, alt örtü ikinci bariyer, flashing birleşimi korur, oluk+boru suyu toplar, buz seti saçakta donan suyun kiremit altına girmesi, buz önleyici membran. Kaynak listesi (yayından önce kontrol et): housedigest.com, proremodeler.com, homeadvisor, fixr.com, e-architect.com. "Genel bir çatı"; ülkeye göre katmanlar değişir.
- **Teyfik 5. adımda omuz silker** (replik yok). Brief'teki 6 satırlık Teyfik tablosundan 3 replik kullanıldı: "Burası havuz oldu.", "Altında ne var?", "Bana geldi!".
- Anlatım metni brief'e çok yakın; cümleler satırlara bölündü. Toplam ~125 kelime.
- **Karakter test sayfası ayrı yapılmadı**: hazır `karakter/teyfik.js` (deprem videosundakiyle aynı), durak karelerde incelendi. Teyfik ölçeği sabit 1,3x (ev 10 m genişlik, Teyfik ~1,6 m).
- **Kesit** gerçek kesit değil: kiremitler kalkıp alt örtü serilen "patlatılmış katman" görünümü (orbit kamera).
- Alt örtü altındaki sızıntı doğrudan gösterilmedi: kırmızı ünlem + kiremit boşlukları. Baca sızıntısı kırmızı halka + su birikintisi.
- Kış sahnesinde kar yağıyor; buz blokları/saçak sarkıtları, membran turkuaz şerit. GTAO/bloom yok. `site-check` çalıştırılmadı. Kare sayfaları, freezedetect, blackdetect, ebur128 yapıldı.
- Seri bölüm no **1** (VARSAYIM).
- Kanca seçimi: "Yağmur yağıyor. Peki ev neden ıslanmıyor?" — ilk karede hareket, cevabı videonun tamamı.

## 2) Sabah dinle ("duyamadım")
Anlatıcı ton ("hafif alaycı" tutmadı olabilir), Teyfik'in 3 repliği, "flashing"/"membran" okunuşu, ağız-ses uyumu (genliğe bağlı, lip-sync yok), müzik seviyesi, efektler (kiremit, metal tık, buz çatırtısı, su akışı).

## 3) Karakter dosyaları
`karakter/teyfik.js`, `rig.js`, `KARAKTER.md`, `teyfik.png` (deprem videosundan, değişmedi). Kullanılan pozlar: durma, yürüme, kafayı kapatma, işaret (sol el), eğilip bakma, avuç açma, omuz silkme, başparmak/kol kaldırma+sıçrama. İfadeler: troubled, surprised, curious, happy, understood, neutral. Referansla fark yok (kodu aynı).

## 4) Dosyalar
`web/` (film.js, index.html, env.js), `lines_el.json`, `timing_el.py`, `timeline_lines.json`, `audio.py`, `mix.sh` (GAIN=10), `tools/`, `PLAN.md`. Ham ElevenLabs mp3'ler `audio/el/` (git'te değil). Flow: elevenlabs.io flows `sI2DSVP4VgBiayCd4pwU`.
