# Uçağa yıldırım düşünce neden düşmüyor? Teslim notu

İçerik kurgudur (karakterler ve olaylar öğretici animasyon için çizildi). Başkasının görüntüsü, sesi, logosu kullanılmadı; marka, hava yolu arması ve gerçek mekan adı yok. Müzik ve efektler bu repoda numpy ile sentezlendi. Hiçbir yerde onay istenmedi; mesaj, ödeme veya hesap işlemi yapılmadı.

## 1) Yapılamayan, atlanan, belirsiz olanlar (önce bunlar)
- **Ses ElevenLabs ile üretilemedi.** Hesapta 10000 karakterin 9970'i harcanmış (30 karakter kaldı, ücretsiz katman). Bu yüzden tüm sesler yerel OmniVoice: Teyfik önceki videodaki Teyfik sesinin klonu, Kaptan Selim yeni tasarlanmış erkek sesi. Kalite kaygın ElevenLabs'e göre düşük olabilir. Kota yenilenince veya ücretli planla `tools/tts_all.py` yerine ElevenLabs'ten üretip `audio/el/lNN.wav` yerine koyup `timing.py 1.15 ""`, `audio.py`, `mix.sh` ve render adımlarını yeniden çalıştırabilirsin.
- **Hiçbir ses kulakla dinlenmedi.** Ölçülenler aşağıda. Ton, doğallık, dudak uyumu (ağız açıklığı kelime zamanlarından sürüldü), Kaptan'ın sakin-esprili tonu, müziğin hissi: **"duyamadım, sabah dinle"**.
- **Kaynaklar doğrulanamadı.** Verdiğin kaynaklar (Airbus, NWS, Smithsonian, Scientific American, SKYbrary, Golding 2005) bu oturumda açılmadı (ağ erişimi yok). Bilgiler senin verdiğin özetle uyumlu ve videoda "asla", "kesinlikle güvenli", "yalıtımlı" denmedi; "yaklaşık bir", "çoğunlukla", "tasarlanıp test ediliyor" denildi. Yayından önce kaynağa göz at.
- **Karakter görünümleri eksik:** 2D kukla motoru yalnızca ön görünüm kuruyor. Model sayfasındaki arka, yan ve 3/4 görünüm setleri çizilmedi (baş dönüşü yüz parçalarının kaydırılmasıyla verildi). Oturma pozu da yok: Teyfik "pencere koltuğunda" yerine pencerenin yanında ayakta duruyor. Yürüme yalnızca Kaptan'da var.
- **2D bağlantı testi geometriktir**, piksel okuması değil: "2D bağlantı testi: 223 kare, 0 ihlal (6048 kontrol)" (`BAGLANTI_TESTI_2D.txt`). Omuz gömülmesi, dirsek-bilek-diz bağlantı noktası farkı, çember doluluğu, kalça-pelvis ve baş-gövde örtüşmesi şekil denklemleriyle ölçüldü. Yakın çekim eklem sayfası (6 jest × eklem) çıkarılmadı; gözle kontrol `kontrol/sahne_kareleri.png` ve `kontrol/karakterler.png` üzerinden yapıldı. Model sayfasıyla yan yana karşılaştırma sayfası da çıkarılmadı; renkler ve oranlar elle prompt'taki hex değerleriyle kuruldu, **referansla farkı gözle kontrol et**.
- **Satır 8 altyazı zamanı** whisper ile eşleşmedi, kelimeler eşit bölündü ("Ama yakıt tankı? Tek bir kıvılcım felaket olmaz mı?").
- **Zayıf kalan sahneler:** kuyruk ve kanat ucu makro çekimi (satır 7) sade; uçak kısmen kadraj dışında, okunurluk orta. Kesit ve tank sahnesi sade low-poly bloklardan oluşuyor.
- **Kasıtlı:** ilk kare beyaz-mor şimşek flaşı ve "ÇAT!" yazısı; bu yüzden ilk karenin ortalaması açık. Son şimşek de aynı flaş.
- Kabinde koltuklar kaba bloklar; pencere dışı dünya basit. Karakter altyazıyla (y≈1262) kısmen örtüşüyor: yakın çekimlerde Teyfik'in gövdesi altyazının arkasında kalıyor, yüz kapanmıyor.

## 2) Varsayımlar (VARSAYIM)
- Seri değil; son kartta "Her gün gördüğün şeyler nasıl çalışıyor?" sabit metni.
- Eklenen satır yok; konuşma tablondaki 13 satır birebir (107 kelime).
- Altyazı vurgusu kutu içinde (Teyfik'in sarı kazağıyla karışmasın diye); Teyfik satırı sarı kutu, Kaptan satırı mor kutu.
- Halaycılar kabin sahnelerinde (satır 0b, 1, 2, 4?, 6, 10, 11, 12 çekimleri) aynı kabin arkasında, kamera onlara bakmadığı sahnelerde görünmez. Kedi mendili son kartta kameraya fırlatmıyor, yalnızca kolunu kaldırıp sallıyor (fırlatma animasyonu eklenmedi).
- Kapak: pencere yanında korkmuş Teyfik, `kontrol/kapak.png`.
- Çekim listesi `PLAN.md`'de.

## 3) Kontroller (ölçülen)
- Süre 40,000 sn, 1080x1920, 30 fps, 1200 kare, H.264 + AAC.
- Ses: -13,7 LUFS, tepe -1,9 dBFS (AAC sonrası). Konuşma 36,09 sn'de biter; müzik son replikten sonra durur; son 2,19 sn (37,81-40) sessiz.
- Konuşma hızı: 107 kelime, 33,67 sn konuşma = 3,18 kelime/sn (yalnız konuşma), boşluklarla 2,97 kelime/sn (hedef 2,8-3,3). atempo 1,15; TTS üretimi speed 1,2.
- Cümle arası boşluk 0,12 sn; eylem anlarında daha uzun: satır 1 öncesi 0,2 (şimşek sonrası), satır 8 öncesi 0,2, satır 10 öncesi 0,2, satır 12 öncesi 0,3 sn.
- Siyah kare yok, donmuş kare yok (blackdetect ve freezedetect temiz).
- İlk ve son kare ortalama farkı 0,16/255 (döngü).
- Kanca: ilk 3 sn içinde "Yıldırım uçağa çarptı! Neden hâlâ uçuyoruz, Kaptan?", ilk karede şimşek ve kamera titremesi.
- Altyazı alt %25 içinde değil (y≈1262-1350 aralığı 1440'ın üstünde), 1-3 kelime, kelime senkronlu; etiketler ekran genişliğinin ≥%30'u. Etiket "ÇIKIŞ: KUYRUK / KANAT UCU" küçük punto (50 px).
- Sert kesme yalnızca son kartta; diğer geçişler silme.
- Etiketlerde "yalıtımlı" yok; "TANK KORUMALI" ve "UÇAK = KAFES" anlatımla uyumlu.
- Efekt seviyesi: efektler konuşmanın altında sidechain'li miksle; ayrıca ölçülmedi (konuşma-efekt oranı için ayrı ölçüm yapılmadı).

## 4) Kaynaklar
Verdiğin kaynak listesi `PLAN.md` içinde; bu oturumda hiçbiri açılmadı.

## 5) Öneriler
- Önce sesi dinle; Kaptan'ın tonu ve atempo 1,15 hızı sorunluysa satırı `tools/tts_all.py N` ile yeniden üret, `timing.py 1.15 ""`, `tools/events.py`, `audio.py`, `mix.sh`, sonra render.
- ElevenLabs kotası yenilenince ana karakter sesini oradan üret.
- Teyfik için yan, arka ve 3/4 sprite setlerini çizmeyi düşün; oturma pozu ve kuyruk-kanat makro çekimi iyileştirilebilir.

## 6) YouTube paketi
`YOUTUBE_PAKET.md`: başlık "Uçağa yıldırım düşerse ne olur? ⚡✈️", hashtag'li açıklama, kancalı giriş, kapak prompt'u.

## 7) Karakter dosyaları
`karakter/chars2d.js` (SVG kukla motoru), `karakter/KARAKTER2D.md` (hex'ler, oranlar, pivotlar, ifadeler), `karakter/teyfik_ses.json`, `karakter/teyfik_2d.png` (model sayfası).

## 8) Video
`ucak-yildirim/ucak-yildirim-neden-dusmuyor.mp4`
