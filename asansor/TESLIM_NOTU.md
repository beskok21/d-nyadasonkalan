# Asansör Halatı Koparsa Düşer misin? Teslim notu

İçerik kurgudur (karakterler ve olaylar öğretici animasyon için çizildi). Başkasının görüntüsü, sesi, logosu kullanılmadı; marka ve gerçek mekan adı yok. Müzik ve efektler bu repoda numpy ile sentezlendi, dışarıdan örnek yok. Sen uyurken otomatik modda üretildi; hiçbir yerde onay istenmedi, hiçbir mesaj/ödeme/hesap işlemi yapılmadı.

## 1) Yapılamayan, atlanan, belirsiz olanlar (önce bunlar)
- **Hiçbir ses kulakla dinlenmedi.** Ölçülenler aşağıda (süre, ses seviyesi, tepe, sessizlik). Ton, doğallık, dudak uyumu (ağız hareketi kelime zamanlarından sürüldü), Ayten'in "ciddi, kısa, hafif alaycı" tonu ve müziğin hissi için: **"duyamadım, sabah dinle"**.
- **Kaynaklar doğrulanamadı.** Verdiğin kaynaklar (Otis 1854 gösterisi, hız regülatörü ve emniyet freni) bu oturumda açılmaya çalışıldı ama ağ erişimi yok (`en.wikipedia.org` çözümlenemedi). Bilgiler yaygın mühendislik bilgisiyle uyumlu ama **satır satır karşılaştırılmadı**; yayından önce kaynağa göz at. Videoda "asla düşmez" denmedi; "genelde", "çoğu zaman", "zıplamak neredeyse hiçbir şey değiştirmez" kullanıldı. Halat sayısı binaya göre değişir, bu metinde yok ama açıklamada yazıyor.
- **Tüm sesler yerel OmniVoice** (ElevenLabs kotası bitik): Teyfik önceki videodaki sesin klonu, Ayten tasarlanmış yeni kadın sesi. Satır 10'un ("Genelde öyle. Fren hep hazır bekler.") kelime zamanları whisper ile eşleşmedi, eşit bölündü: o satırda altyazı biraz oynayabilir. Whisper "tek halat"ı "tek hala" duydu (skor yine ~1.0); sesin kendisini dinleyip doğrula.
- **Konuşma hızı:** 97 kelime, 31,06 sn konuşma = **3,12 kelime/sn (yalnız konuşma)**, boşluklarla 2,78 kelime/sn (hedef 2,8-3,3). Her satıra `atempo=1.3` uygulandı (TTS üretimi zaten speed=1.2): sesi hızlı/yapay bulursan satır 6, 7, 12'yi kısalt. Boşluklar 0,12 sn (hedef ≤0,15) ama **eylem anlarında bilerek daha uzun**: satır 0 içi 0,45 sn (KÜT), satır 2 öncesi 0,35, satır 3 öncesi 0,8 (geri sar), satır 4 öncesi 0,5, satır 9 öncesi 0,3, satır 12 öncesi 0,35 sn. (Satır 0 içindeki KÜT boşluğu yaklaşık 0,5 sn.)
- **Eklenen satırlar (VARSAYIM):** Senin tablonda 75 kelime vardı; ~100 kelimeye yaklaşmak için 4 satır ekledim: 4 "Ne yapıyorsun sen orada?" (Ayten), 5 "Asansör yapıyorum, ama hep düşüyor!" (Teyfik), 9 "Yani halat kopsa bile düşmeyiz, öyle mi?" (Teyfik), 10 "Genelde öyle. Fren hep hazır bekler." (Ayten). Beğenmezsen `lines.json`'dan çıkar, `timing.py` ile yeniden hesapla.
- **Zamanlama tablon yerine gerçek ses zamanları kullanıldı** (senin tablodaki saniyeler yaklaşık hedefti; bölümler `PLAN.md`'de).
- **Pixar düzeyi mümkün değil:** düşük poligon toon, el ve yüz basit; karakter kontrol sayfası `kontrol/karakterler.png`, yakın plan eklem kontrol sayfası (6 jest × eklem) çıkarılmadı. Yerine filmdeki 220 gerçek karede otomatik bağlantı testi var.
- **Kasıtlı donma:** videonun ilk 0,4 sn'si donmuş karedir (halat koptu, kabin düşmek üzere, Teyfik havada). Ayrıca 23,4-24,1 sn arasında frene kenetlenme sonrası 0,6 sn'lik duran an `freezedetect` tarafından da yakalandı (kenetlenen kabin, bilerek hareketsiz, altyazı değişir).
- **Remotion kullanılmadı**; sahne three.js ile kuruldu, sanal saatle kare kare Playwright'ta kaydedildi, ffmpeg ile birleştirildi.
- **Mekanik basitleştirme:** regülatör halatının çukur kasnağı, kabinden regülatör halatına bağlayan kol ve karşı ağırlık çizimi sadeleştirildi (karşı ağırlık görsel karışıklık yarattığı için hiç çizilmedi). Kabin içi yaklaşık 1,7 m, halat ve ray oranları gösterim içindir.
- Efekt seviyesi ölçüldü: konuşma içindeki en yüksek efekt, konuşma RMS'inin ~12,9 dB altında (hedef ≥12 dB). Müzik sidechain ile konuşmada ayrıca kısılıyor.

## 2) Varsayımlar (VARSAYIM)
- Seri değil; "Her gün gördüğün şeyler nasıl çalışıyor?" son kart alt yazısı önceki videolardan gelen sabit metin.
- Kanca üç seçenek (A seçildi): PLAN.md.
- Hook sahnesi gerçek asansörde tüm halatların koptuğu uç durum; fren yine tutuyor (A kanca cümlesi bunu söylüyor).
- Teyfik solak; Ayten sağ elinde anahtar taşır.
- Son kart: "ORTADA MI? / KÖŞEDE Mİ?" butonları ve @kodlumasal1 istediğin gibi; döngü için son kare ilk kareyle neredeyse özdeş (ortalama kare farkı 0,60/255).
- Başlık etiketleri (NEDEN DÜŞMÜYOR?, FREN TAKOZU, vb.), PAT/KÜT/BAM/TAK yazıları, mavi "GERİ SAR" tonu benim tasarımım.

## 3) Kontroller (ölçülen)
- Süre 40,000 sn, 1080x1920, 30 fps, 1200 kare, H.264 + AAC.
- Ses: -14,0 LUFS, tepe -2,0 dBFS (hedef ~-14 / ≤-1,5). Konuşma son satırda (35,0 sn) biter, müzik 35,39 sn'de durur, son kartta ses yok (silencedetect: 36,65-40 sn).
- Siyah kare yok (blackdetect temiz). Freezedetect: 23,4-24,1 sn (yukarıda açıklandı).
- Bağlantı testi: "film bağlantı testi: 220 kare, 0 ihlal (3916 kontrol)" (`BAGLANTI_TESTI_FILM.txt`), uzun render öncesi koşuldu.
- Kanca: ilk 3 sn içinde "Halat koptu! Ama neden düşmüyoruz?" ve donmuş ilk kare.
- Altyazı: alt %25 dışında (y≈1262-1350), 1-3 kelime, kelime senkronlu; etiketler ekran genişliğinin ≥%30'u (kapaktaki etiket ~%88).
- Çekim listesi `PLAN.md`: ardışık iki çekim aynı çerçevede değil; sert kesme yalnız son kartta, diğer geçişler silme.
- Sahne kareleri: `kontrol/sahne_kareleri.png` (videodan 20 kare), kapak: `kontrol/kapak.png`.

## 4) Kaynaklar
Kullanıcı tarafından verilen kaynaklar (Otis 1854 gösterisi, hız regülatörü + emniyet freni) bu oturumda açılamadı, yukarıda belirtildi. Bu belgedeki bilgiler yaygın mühendislik bilgisine dayanır.

## 5) Öneriler
- Önce sesi dinle; Ayten tonu ve hız (özellikle atempo 1.3) sorunluysa `asansor/tools/tts_all.py N` ile satırı yeniden üret, `timing.py 1.3 ""`, `audio.py`, `mix.sh`, sonra yeniden kaydet.
- Kaynakları doğrula, özellikle "genelde her halat kabini tek başına taşır" ve Otis 1854 ifadesi.
- Fren takozu makro sahnesi (I çekimi) sade ama okunur; istersen sahneyi yan görünüşe çevir.

## 6) YouTube paketi
`YOUTUBE_PAKET.md` içinde: başlık "Asansör halatı koparsa düşer misin? 🛗", hashtag'li açıklama, kancalı giriş, yazılı kapak prompt'u. Hazır kapak: `kontrol/kapak.png`.

## 7) Video
`asansor/asansor-halati-koparsa-duser-misin.mp4`
