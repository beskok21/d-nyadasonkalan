# Japon Pagodaları Depremde Neden Yıkılmıyor? Teslim notu

İçerik kurgudur (karakterler ve olaylar bir öğretici animasyon için çizildi). Başkasının görüntüsü, sesi veya gerçek logo kullanılmadı. Müzik ve efektler bu repoda numpy ile sentezlendi, dışarıdan örnek yok.

## 1) Yapılamayan, atlanan, istenenden farklı olanlar (önce bunlar)
- **Remotion kullanılmadı.** Remotion'ın video işleme hattı bu ortamda kurulup denenmedi. Bunun yerine three.js sahnesi "sanal saat" ile kare kare Playwright ile kaydedildi (`window.__renderAt(t)`, her kare t'nin saf fonksiyonu), ffmpeg ile birleştirildi. Önceki videolarla aynı hat; sonuç aynı kalitede.
- **Konuşma hızı hedefin altında.** Hedef 2,8-3,3 kelime/sn idi. Ölçülen: 89 kelime, konuşma süresi 34,96 sn, yani 2,55 kelime/sn (boşluklar dahil 36,2 sn'de 2,46). ElevenLabs `eleven_v4`'te hız parametresi yok, "hızlı, enerjili" etiketi okunmadı ve hızı artırmadı. Çare olarak her satıra tek `atempo=1.15` uygulandı; daha fazlası sesi bozuyordu. Metin 89 kelimeye kısaltıldı, "Yani" yalnız son cümlede kaldı.
- **Ses omnivoice değil ElevenLabs.** Teyfik sesi `LiHlUdRrlGlymeprhwTE`, her satır tek take. Ses tonu, vurgu, "şinbaşira" ve "Skytree" okunuşu **duymadım, sabah dinle**. Skytree için TTS metni "Skaytri'de" yazıldı; altyazıda "Skytree'de" görünüyor.
- **Ağız hareketi lip-sync değil.** Ağız kelime başlangıç ve bitiş zamanlarına bağlı açılıp kapanıyor (duyamadım, sabah izle).
- **Müziği duymadım, sabah dinle.** Müzik orijinal 120 BPM lo-fi halay (davul, darbuka, zurna benzeri sentez öncü). Ölçüm: konuşma sırasında müzik konuşmanın yaklaşık 12 dB altında (sidechain ile ayrıca kısılıyor), efekt tepe düzeyi konuşma tepesinin yaklaşık 13 dB altında, toplam -14,0 LUFS, tepe -1,6 dBFS. Müzik vuruşları dansçıların vuruşlarıyla aynı 0,5 sn ızgarada ama kulakla doğrulanmadı.
- **Dansçılar çerçevede %10-14 değil, başta daha küçük.** Halay planında kamera uzaktan başlıyor (dansçılar yaklaşık %9), espri gereği yaklaşıp büyüyor (sonunda belirgin şekilde büyük; oranı ölçmedim). Dansçılar Teyfik'in ve pagodanın önüne geçmiyor, alt %25'te değiller.
- **Pagoda gerçeğin basitleştirilmiş modeli.** Katlar kutu gövde ve çatı, kesit modunda ön duvarlar saydamlaşıyor. Şinbaşira modeli "tek serbest sütun, ters faz sallanır" fikrini gösteriyor; gerçek yapı ayrıntıları (kat başına geçme ve ağırlıklar) çizilmedi. Bu anlatı yaklaşık/öğreticidir.
- **Skytree dioraması.** Pagodadan ayrı bir sahnede (ölçek ve yer farklı), beyaz flaşla geçiliyor. "Tek sürekli sahne" bu geçiş dışında korunuyor. Skytree'nin gövdesi stilize silindir kule; gerçek profil değil.
- **Teyfik kollarında ara sıra T-poz benzeri duruş** (özellikle şinbaşira ve denge anlarında): kolları iki yana açma jesti bilinçli, ama biraz katı duruyor.
- **Kapak karesi** `kontrol/kapak.png`: Teyfik ifadesi `surprised` ama referanstaki kadar iri gözlü değil (beyaz zemin yalnız şiddetli ifadelerde açılıyor); dansçılar kapak için 2,6 kat büyütüldü.
- **Referanstan farklar:** kulaklar ve saç çizgisi daha küçük, bıyık biraz ince, kazak yüzey gölgelemesi referanstaki kadar yumuşak değil, eller blok parmaklı, bankta oturma pozu karakter test sayfasında var ama filmde kullanılmadı. Kollar gövdeye bağlı (referanstaki gibi), omuz küresi %40 gömülü.
- **Otomatik bağlantı testi sonucu:** `bağlantı testi: 2264 kare, 0 ihlal (33961 kontrol)` (hareket kütüphanesi ve halay) ve filmdeki gerçek kareler için `film bağlantı testi: 222 kare, 0 ihlal (2664 kontrol)`. Ayak kayması 0,0 mm, halay el mesafesi en kötü 0,8 cm. Diz ve dirsek "kırpma" sayaçları (48) IK erişim sınırından geliyor, bilgi amaçlı.
- `site-check` ve Safari/WebKit denemesi çalıştırılmadı; kayıt yalnız Chromium (SwiftShader) ile.
- Mp4 dosyaları git'te değil (.gitignore, depo geleneği). Video yerel olarak `pagoda/japon-pagodalari-depremde-neden-yikilmiyor.mp4` (yaklaşık 28 MB).
- Halay 4 vuruşluk adımı (iki adım sağa, tekme, iki adım sola, omuz sallama) uygulandı; eller bitişik (0,8 cm), ama "ellerin üst üste binmesi" ayrıca ölçülmedi.

## 2) Varsayımlar
- Pagoda yüksekliği ~11 m, Teyfik 1,23 m; halaycılar insan boyunda (ölçek 1,7) ki uzaktan okunsun. Yüksek platform pagodanın arkasında ve sağında; dansçılar yüzü kameraya dönük.
- "Uzmanlara göre ana sebeplerden biri, tek sebep değil" ifadesi kullanıldı; rekor veya sayı iddiası yok.
- Tokyo Skytree 634 m (sayaç 0'dan 634 M'ye sayar).
- Soru kartında seçenekler "ESKİ USTALAR" ve "MODERN MÜHENDİSLER".

## 3) Kullanılan kanca ve alternatifleri
Seçilen: A "Japonya'da yüzyıllardır büyük depremler oluyor, ama bu ahşap kule hâlâ ayakta!". Alternatifler: B "Bu kule depremde sallanıyor ama yıkılmıyor!", C "Ahşap kule sallanıyor ama düşmüyor, sırrı ortadaki sütunda!". Neden A: sarsılan kuleyi gösterirken "yüzyıllardır" ile bir çelişki kuruyor ve "neden?" sorusunu cevapsız bırakıyor. Kanca satırı 4,5 sn sürüyor; soru etiketi (NEDEN YIKILMIYOR?) ilk 0,2 sn'de ekranda, yani merak ilk 3 sn içinde kuruluyor.

## 4) Kaynaklar (web aramasıyla doğrulandı)
- Şinbaşira sarsıntıyı sönümler, kule ve sütun ters faz/frekansta sallanır: nippon.com, Web Japan (NIPPONIA).
- Pagodalar depremde neredeyse hiç yıkılmamış; Wikipedia'ya göre 1.400 yılda yalnız iki kayıp (videoda sayı verilmedi): nippon.com, Wikipedia.
- Tokyo Skytree 634 m, merkez sütunla titreşim kontrolü, gövde ve sütun yapısal olarak ayrı: Japan Times, Tokyo Metropolitan Government.
- Sırrın tamamı kesin açıklanmış değil: Kids Web Japan (bu yüzden "ana sebeplerden biri" dendi).

## 5) Başlık, açıklama, kapak
Başlık: Japon Pagodaları Depremde Neden Yıkılmıyor? 🗼
Açıklama: Ahşap pagodalar yüzyıllardır deprem görüyor. Sırrı ortadaki sütun. #Pagoda #Deprem #KodluMasal1 #bilgivideo
Kapak: `pagoda/kontrol/kapak.png` ("YIKILMIYOR?").

## 6) Teyfik dosyaları ve kullanılan pozlar
`karakter/teyfik.js`, `rig.js`, `rig2.js`, `anim.js`, `hayvan.js`, `halay.js`, `KARAKTER.md` (hex renkler, oranlar, pivotlar, el pozları, hayvanlar), `teyfik_ses.json`. Filmde kullanılan pozlar: durma, sarsıntıda salınım, dönüp bakma, işaret (sol el), kase dizme (IK, kavrama eli), kayma gösterme (iki avuç), kolları iki yana açma, iki kolla zıt sallanma (swing), avuç yukarı, omuz silkme, parmak sallama (IK), Skytree boyut gösterme, geriye dönüp bakma, başparmak yukarı, kollarla denge. İfadeler: surprised, curious, happy, understood, suspicious, horror. Yan karakterler: kedi, eşek, köpek (halay).
Animasyonlar ayrı dosya olarak da teslim edildi: `pagoda/teyfik_animasyonlari.mp4` (1080x1920, 103,5 sn: yürüme, koşma, işaret, şaşırma, düşünme, omuz silkme, alkış, yukarı bakma, ölçme, geri çekilme, göz atma, sevinç, kol kaldırma, kol bükme (flex), zıt sallanma; her biri 2 varyant). Yürüme temposu ayak hareketiyle eşleşiyor (duruş ayağı kaymıyor, 0,0 mm).

## 7) Kontrol çıktıları
`kontrol/`: kapak, referansla yan yana karşılaştırma (`karsilastirma.png`), yakın plan sayfası (omuz, dirsek, bilek, kalça, boyun × 6 jest, `sheet_close.png`), yüz ifadeleri (`sheet_face.png`), filmin 2 sn aralıklı kare sayfası, animasyon videosu kare sayfası. Video: 1200 kare, donmuş veya siyah kare yok (freezedetect temiz), son kare ilk kareyle neredeyse aynı (ortalama fark 0,34/255), konuşma altyazıları 1-3 kelime ve kelime başına vurgulu.
Hat kararı: sert kesme yalnız son kartta; Skytree'ye geçişte 6 karelik beyaz flaş.

## 8) Öneriler
- Konuşma hızı için ElevenLabs'te daha hızlı bir ses veya omnivoice denenebilir; ya da metin 80 kelimeye indirilebilir.
- Kanca kısaltılabilir: "Yüzyıllardır depremler oluyor, bu kule hâlâ ayakta!".
- Şinbaşira için ayrı bir kesit planı (üstten bakış) eklenebilir.
- Sabah bir dinleme turu: ses tonu, müzik dengesi, mendil atma anı (34,85 sn), flaş sesi.

Video: `/home/user/d-nyadasonkalan/pagoda/japon-pagodalari-depremde-neden-yikilmiyor.mp4`
