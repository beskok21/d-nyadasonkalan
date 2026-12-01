# Mikrodalgada metal: teslim notu
**Video:** `mikrodalga/mikrodalgada-metal.mp4` (1080x1920, 30 fps, H.264, 60,0 sn, -14,2 LUFS, tepe -1,2 dBFS; donmuş/siyah kare yok). Git'te değil (87 MB, .gitignore).

## 1) Yapılamayan / eksik / değişen (önce bunlar)
- **Ses omnivoice değil ElevenLabs** (kullanıcı talimatı): `eleven_v4`, tek take. Teyfik `LiHlUdRrlGlymeprhwTE`, Usta için "Ömür" `X6EHbOBe9sjpG7kyfrOA` (yaşlı sesi yok; orta yaşlı derin sakin ses). Ayarlar `karakter/teyfik_ses.json`. 16 satır; ilk üretim 52 sn çıktığı için 5 satır kısaltılıp yeniden üretildi (eski mp3'ler `audio/el/old_*`). Kalan konuşma ~48 sn.
- **Kanca süre**: kanca satırı ~4,6 sn (3 sn hedefi aşıldı; soru 3. sn'de netleşiyor).
- **Kelime sayısı** 107'den kısaltmalarla ~100'e indi.
- **Karakter test sayfası**: poz sayfası çalışıyor (ön, yan, arka, yürüme, oturma, işaret). Yüz ifadeleri sayfası (`?mode=chartest&sheet=face`) kadrajı bozuk, düzeltilmedi; ifadeler filmde görülüyor. Oturma poz sayfasında bank yok.
- **Usta kapıyı elle itmiyor**: kapı Usta'nın tuşa basma hareketiyle kendi açılıp kapanıyor (temas simüle edilmedi).
- **Fırın içi metal duvarlar** X-ray'de koyu/mavi; gerçek fırın rengi değil, okunurluk için.
- **Kare sayfaları** sahne başına tam yapılmadı; ana kareler kontrol edildi (kadraj tekrarı yok, ölçek: Teyfik fırın boyunun yarısı). `site-check` çalıştırılmadı. Müzik/sfx sentetik (numpy), telifsiz.
- Son kart: son 0,6 sn ilk kareye çözülür (döngü). Sert kesme yalnızca son kartta; yer atlamasında (39,9 ve 46,6 sn) beyaz flash (0,2 sn).

## 2) Varsayımlar
Mikrodalga ve eşyalar 8,3x büyütülmüş, Teyfik 1,23 m (karakter fırından küçük). Tek video, seri değil. Seçilen kanca (b): Teyfik soran taraf ve ilk karede ekranda; (a) Usta'yı 3. sn'den önce konuşturur. "Delik ≈ 2 mm, dalga ≈ 12 cm" rakamı yaklaşık/öğretici.

## 3) Sabah dinle ("duyamadım")
Teyfik ve Usta ses tonu/vurgu, "hapsolur" ve "yaldız" okunuşu, ağız-ses uyumu (genliğe bağlı, lip-sync değil), müzik seviyesi, kıvılcım çıtırtısı ve vızıltı efektleri. Ölçülen: efekt konuşmanın ~14 dB altında, müzik ~12 dB altında ve kıvılcım/final sahnelerinde kısılıyor, son replikte duruyor.

## 4) Kaynaklar (web aramasıyla doğrulandı)
- Metal anten gibi alan toplar, sivri uçta voltaj artar, hava iyonlaşıp ark: Scientific American, Live Science, Physics Forums, Illinois Physics Q&A.
- Buruşuk folyo kıvılcımlanır, düz folyo çok az; kalın düz metal yavaş ısınır, ince metal hızlı: Live Science.
- Kapı ağı: delikler dalga boyundan (2,45 GHz ≈ 12,2 cm) çok küçük, ışık geçer; Faraday kafesi benzeri: patent US3544751A, Illinois Physics Q&A.
- Boş fırın: enerji emilmez, yansır, magnetron zarar görebilir: Panasonic, Wolf destek sayfaları, Univ. of Delaware EHS (süre eşiği kaynağa göre değişir; videoda süre verilmedi).
- "Düz kalın kap sessiz ama riskli": kaynaklarda "kalın düz metal kıvılcımlanmayabilir" diye geçer; "riskli" genel güvenlik çerçevesi.

## 5) Dosyalar
`karakter/teyfik.js`, `rig.js`, `usta.js`, `KARAKTER.md`, `teyfik_ses.json`; `web/` (film.js, world.js, chartest.js), `lines.json`, `timing.py`, `timeline_lines.json`, `audio.py`, `mix.sh` (GAIN=9.8 MG=0.2 SG=0.3), `tools/`, `PLAN.md` (özet, kancalar, sahne listesi). ElevenLabs flow: https://elevenlabs.io/app/flows/oUO0Seu9j9MTfCZK22rE

## 6) Öneriler
Kanca satırını 3 sn'ye indirmek için "Nasıl oluyor?" kısaltılabilir. Usta için gerçek yaşlı ses tasarlanabilir (creative_design_voice).

Video: `/home/user/d-nyadasonkalan/mikrodalga/mikrodalgada-metal.mp4`
