# Her "ANNE" öncekinden 100 kat yüksek olsaydı? — teslim notu

**Dosya:** `anne/anne-100x-bagirma.mp4` (1080x1920, 30 fps, H.264, 67,6 sn, ses -14,5 LUFS, tepe -2,5 dBFS; donma, siyah kare, 1,5 sn üstü sessizlik yok)

## 1) Yapılamayan, atlanan veya değişen (önce bunlar)
- **Prompt'ta olup videoda OLMAYANLAR:** "Anne bardağı süpürge ile içine çeker" sahnesi (22-25 sn) yok; senaryo repliklerinde karşılığı yoktu, konu atlamasın diye çıkardım. Merdivenle pencereye tırmanma yok (komşu erkek yola koşuyor). Polis "Bayım…" repliği sesli var, helikopter görünür; polis mankeni yok (sadece helikopter).
- **Süre 67,6 sn** (60-70 serbestti). Konuşma tabloya göre değil, ElevenLabs satır uzunluklarına göre sıralandı; sahne olayları satır başlarına bağlı (zaman bükme gerekmedi).
- **dB sayacı** 40'tan 500'e 20'şer adım, hepsi gösterildi. "ANNE DUYDU MU?" HAYIR→EVET **460 dB**'de (S16, Anne kulaklığı çıkarınca); prompt 440 diyordu, 440 anı uzay sahnesinde "Efendim?" olduğu için Anne'nin duyması bir sonraki anda.
- **Son kare ilk kareye tam bağlı değil:** video enkaz odasında (Teyfik masada, boş bardak masada) bitiyor, ilk kare sağlam oda. Döngü "ters köşe" ile anlamca bağlı, görsel olarak birebir değil.
- **Uzay sahnesi** ayrı bir sahne; yer yuvarlak Dünya modeli, "tüm kıta" için genişleyen halka. Kıta şekilleri kodla çizilmiş basit lekeler.
- **Ölçek:** geniş planlarda dünya büyük; mesafeler gerçeğe göre değil, stilize (şehir ~600-1100 m, orman ~1100-2000 m, dağlar ~2000-3100 m).
- **GTAO/bloom yok** (yazılım render'ı). Gölge ve ışık düz toon + iç mekânda iki noktasal ışık.
- **site-check çalıştırılmadı** (WebKit yok). Yerine kare sayfaları, `freezedetect`, `blackdetect`, `silencedetect`, `ebur128`.
- **Karakter test sayfası ayrı yapılmadı.** Teyfik hazır modül (`karakter/teyfik.js`) aynen kullanıldı + kulaklık/mikrofon eklendi; Anne/komşu/astronot yeni `karakter/mannequin.js`. Karakterler durak karelerde incelendi.
- **Kalabalık 1.400 kapsül figür** (prompt 3.000-10.000 istiyordu; yazılım render hızı için düşürüldü).

## 2) Sesler (hepsi ElevenLabs, `eleven_v4`)
| Rol | Ses | voice_id |
|---|---|---|
| TEYFİK | tasarlanmış "Teyfik" (Türk erkek, meraklı) | `LiHlUdRrlGlymeprhwTE` |
| ANNE | Sarah (hazır, çok dilli) | `EXAVITQu4vr4xnSDxMaL` |
| KOMŞU KADIN | Jessica | `cgSgspJ2msm6clMCkdW9` |
| KOMŞU ERKEK | Callum | `N2lVS1w4EtoT3dr4eOWO` |
| POLİS | Eric (EQ uygulanmadı) | `cjVigY5qzO86Huf0OWal` |
| UZAY MANKENİ | Charlie | `IKne3meq5aSn9XLyUdCD` |
- Bağırışlar `[shouting]` / `[screaming]` etiketiyle, giderek uzayan "ANNEEE…" yazımıyla (en uzunu 500 dB). Etiketlerin Türkçede çalıştığını kısa testle ayrıca doğrulamadım; satırlar çıktıda sesli etiket okumadı (süreler 1,1-2,3 sn, makul). Final: "[sighs] Su... lütfen." Whisper eşleşmesi 22/22 satırda tutturuldu.
- Her satır tek üretim (1 take), toplam yaklaşık 520 kredi. Hız/EQ/zaman uzatma yok; konuşmacı başına tek doğrusal kazanç (Teyfik'te bağırışlara göre sınırlandı).
- Teslim notundaki **"duyamadım, dinle":** bağırışların ses karakteri/"çığlık" hissi, `[screaming]` etiketinin Türkçede nasıl yorumlandığı, Anne sesinin sakin ve sıcak olması, ve aynı satırın ağız hareketiyle uyumu.

## 3) Efektler ve müzik
Kodla sentezlendi (telifsiz): süpürge uğultusu (Anne sahnesi boyunca), cam kırılması, çatı, helikopter, bas vuruşları (her bağırışta daha büyük), uzayda neredeyse sessizlik, kapanış vuruşu. Müzik kısık, kodla üretilmiş tempolu pluck/bas, konuşmada kısılıyor (sidechain), uzayda duruyor. Seviye/hissi dinlemedim.

## 4) Doğrulama
Fiziksel/gerçek bilgi yok (meme/abartı). Gerçek kişi/marka/oyun arayüzü kullanılmadı. Başkasının görüntü/ses/filigranı alınmadı.

## 5) Dosyalar
`web/` (index.html, main.js, film.js, world.js, env.js, kit.js), `karakter/` (teyfik.js, mannequin.js, rig.js, KARAKTER.md), `tools/` (rec.py, serve.py, stills.py), `lines_el.json`, `timing_el.py`, `timeline_lines.json`, `audio.py`, `mix.sh`, `sessions.txt` (ElevenLabs oturum kimlikleri).
