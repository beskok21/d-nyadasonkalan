# Rögar kapağı neden yuvarlak? Teslim notu

İçerik kurgudur; karakterler öğretici animasyon için çizildi. Başkasının görüntüsü, sesi, logosu, belediye arması yok. Müzik ve efektler numpy ile sentezlendi. Hiçbir yerde onay istenmedi.

## 1) Yapılamayan, atlanan, belirsiz olanlar (önce bunlar)
- **Ses ElevenLabs ile üretilemedi.** Hesapta 10000 karakterin 9970'i harcanmış (30 kaldı, yeniden kontrol edildi). Tüm sesler yerel OmniVoice: Teyfik önceki videodaki Teyfik sesinin klonu; Rıza Usta için "erkek, yaşlı, kalın" komutuyla tasarlanıp klonlanan yeni ses (istenen ElevenLabs SY5q... sesi kullanılamadı). Kota yenilenirse satırlar ElevenLabs ile üretilip `audio/el/lNN.wav` yerine konabilir, sonra `timing.py 1.15 ""`, `tools/events.py`, `audio.py`, `mix.sh`, render.
- **Hiçbir ses kulakla dinlenmedi:** ton, doğallık, dudak uyumu, Rıza'nın babacan tonu, müzik: **"duyamadım, sabah dinle"**. Özellikle "bir virgül kırk bir" ve "Reuleaux" (TTS metninde "Röleo" yazıldı) telaffuzunu dinle. Satır 3 whisper'da rakamla yazıldığı için otomatik doğrulama düşük çıktı, ses seçimi yine de en yüksek skorluydu.
- **Kaynaklar doğrulanamadı** (ağ yok): Wikipedia "Manhole cover", Live Science, Science News, Mental Floss. Bilgiler verdiğin özetle uyumlu; yayından önce kaynağa göz at.
- **Karakter görünümleri eksik:** motor yalnız ön görünüm kuruyor; arka, yan, 3/4 setleri ve oturma pozu çizilmedi (baş dönüşü `yaw` ile). Model sayfasıyla yan yana karşılaştırma sayfası çıkarılmadı; renk ve oranlar KARAKTER2D.md hex değerleriyle kuruldu, **referansla farkı gözle kontrol et**.
- **2D bağlantı testi geometriktir** (şekil denklemleriyle, piksel okuması değil): "2D bağlantı testi: 207 kare, 0 ihlal (7560 kontrol)" (Teyfik, Rıza, halaycılar). Yakın çekim eklem sayfası çıkarılmadı.
- **Sapmalar:** (1) "Üstten" planlar saf top-down değil, yaklaşık 65 derece yüksek açı (2D karakter gövdesi hole'u kapatmasın diye). (2) Kesit, köşegen düzleminde basit bir profil: kare kapak kesitte köşegen uzunluğunda (0,88 m), delik 0,79 m; kapak dönerek geçer. Daire ve Reuleaux kesitte yuvada eğilip kalır; bu görsel bir anlatım, fizik simülasyonu değil. (3) Satır 12 sırasında kamera halaycılara kaymıyor; kayma satır 11'de (pan). (4) Kedi mendili son kartta kameraya fırlatıyor (büyüyerek). (5) Kare kapağı Teyfik elinde taşımıyor: kapak yanında duruyor (2D karakter 3D nesnenin önüne çizilemediği için), ve son planda kapağı bırakma, elin deliğin üstünden uzanmasıyla veriliyor. (6) Teyfik "kaldıramıyorum" sahnesinde eli kapağa tam değmiyor, yana uzanıyor. (7) Satır 11 altyazı zamanları whisper ile eşleşmedi (kelimeler eşit bölündü). (8) "Ekranda sayaç": ~100 KG sabit etiket, sayan sayaç yok.
- Çerçeveli kare kapak (İngiltere) yalnızca anlatımda geçiyor, ekranda gösterilmedi.

## 2) Varsayımlar (VARSAYIM)
Süre 38 sn (fikir 35 sn). Seri adı sabit kart metni: "Her gün gördüğün şeyler nasıl çalışıyor?". Kare kapak kenarı 0,62 m, çerçeve açıklığı 0,56 m; daire kapak 0,66 m, delik 0,60 m. Altyazı vurgusu kutu içinde: Teyfik sarı, Rıza turuncu. Rıza karakter tasarımı: turuncu yelek, sarı baret, mavi gömlek, gri sakal, kapak kancası.

## 3) Kontroller (ölçülen)
- 38,000 sn, 1080x1920, 30 fps, 1140 kare, H.264 + AAC.
- Ses: -14,2 LUFS, tepe -1,9 dBFS. Konuşma 32,63 sn'de biter; müzik son replikten sonra durur.
- Konuşma hızı: 103 kelime, 3,16 kelime/sn (boşluklar dahil). atempo 1,15.
- Cümle arası boşluk 0,12 sn; eylem anlarında ek: satır 1 öncesi +0,15, satır 5 öncesi +0,1, satır 12 öncesi +0,2.
- blackdetect ve freezedetect temiz. Döngü: ilk ve son kare ortalama farkı 0,20/255 (son kart fade ile ilk kareye bağlanır).
- İlk karede hareket: kare kapak tilt halinde deliğin üstünde; GÜM 0,36 sn.
- GÜM sonrası 3 karelik donma: dünya, karakterler ve halaycılar.
- Altyazı alt %25 dışında (y≈1262-1350), 1-3 kelime. Etiketler ekran genişliğinin ≥%30'u. Sert kesme yok, geçişler silme.
- "Tek sebep düşmemesi", "her yerde yuvarlak" denmiyor; ağırlık "yüz kiloya yakın olabilir", etiket "~100 KG".

## 4) Kaynaklar
Verilen listedeki kaynaklar (açılamadı, yukarıya bak). Matematik: kare kenarı 1 ise köşegen kök 2 ≈ 1,414.

## 5) Paketleme
**Başlık:** Rögar kapakları neden kare değil de yuvarlak? 🤔
**Hashtag:** #rögar #mühendislik #bilgi #shorts #KodluMasal1
**Açıklama:** Kare kapak deliğe düşerse? Teyfik ve Rıza Usta, rögar kapaklarının neden çoğunlukla yuvarlak olduğunu anlatıyor. Kurgu karakterlerle anlatılan eğitici içeriktir. @kodlumasal1
**Kapak prompt'u:** Dikey 9:16, gün batımı sokağı, üstten bakışla 3D low-poly toon rögar deliği, yanında düşmek üzere duran kare kapak, 2D çizgi karakter Teyfik (kel, kalın siyah bıyık, hardal sarısı kazak) şaşkın, iri "KARE OLSAYDI?" yazısı, yüksek kontrast, asfalt gri ve turuncu vurgu, logo yok.

## 6) Kullanılan karakter dosyaları
`karakter/chars2d.js` (Teyfik, Rıza Usta, kedi, eşek, köpek), `karakter/KARAKTER2D.md`, `karakter/teyfik_ses.json`, `karakter/teyfik_2d.png`. Pozlar: şaşkınlık, korkmuş, işaret, düşünme (el çenede), zorlanma, üçgen çizme, başparmak/anladım, halay. İfadeler: normal, mutlu, şaşkın, korkmuş, meraklı, şüpheli, anladım, sakin.

## 7) Önerilerim
Kaldırma sahnesinde 2D kuklayı kapağın önüne alacak katman sırası ve gerçek taşıma; yan ve 3/4 görünüm setleri; ElevenLabs sesi.

Video: `rogar-kapagi/rogar-kapagi-neden-yuvarlak.mp4`
