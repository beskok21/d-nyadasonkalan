# 2D karakter dosyası (Teyfik, Kaptan Selim, halaycılar)

Kod: `karakter/chars2d.js` (SVG kesme-kukla motoru). Karakter bu dosyadan her videoda aynen alınır; renk ve oran yalnızca bu dosya güncellenirse değişir.

## Renkler (model sayfasından, yaklaşık)
Teyfik: ten #F4C195, kazak #EDB634 (gölge #CF9A22), pantolon #4A4A4E, ayakkabı #1D1D1C, kaş ve bıyık #1A1A1B, kontur #16131C (3 px).
Kaptan Selim: ten #E9B88C, ceket ve pantolon #1D2A52, gömlek #F7F4EE, omuzda üç sarı şerit #F2C230, kıvırcık gri saç #B9BCC4, düz lacivert kasket (arması yok), yuvarlak çerçeveli gözlük, elinde kalem-tablet.
Hayvanlar: kedi #F4A044 (kırmızı mendil), eşek #9AA0AB, köpek #B9794A.

## Oranlar (karakter birimi; 290 birim = 1 metre)
Teyfik: baş yarıçapı 78, gövde elips 106x108 (armut), omuz ±64, kol 74+66 (kalınlık 40), bacak 52+54 (kalınlık 46), ayakkabı eni 40. Toplam boy yaklaşık 446 birim (1,54 m).
Kaptan: baş yarıçapı 62, gövde 66x132, kol 88+80 (kalınlık 30), bacak 86+84. Yaklaşık 1,9 m, uzun ve ince.

## Parça yapısı ve eklem kuralı
Parçalar: baş (kulaklar dahil), kaş sol/sağ, göz sol/sağ (üst kapak ayrı), bıyık, ağız (kapalı çizgi, oval, geniş), gövde, üst kol, ön kol, el seti (open, fist, point, thumb, palm, relaxed), uyluk, baldır, ayakkabı. Her uzuv yuvarlak uçlu kapsüldür; omuz pivotu gövde elipsinin içine gömülüdür, dirsek ve diz uçları yuvarlak ve birbirinin içine biner, bilek manşetin içindedir, kalça pelvis elipsinin içindedir. Dış kontur her katmanda (arka bacak, ön bacak, gövde, baş, arka kol, ön kol) önce tüm parçalar için çizilir, sonra dolgular; böylece birleşimde iç kontur görünmez.
Not: motor yalnızca ön görünüm kurar. Yan, arka ve 3/4 görünüm setleri bu videoda çizilmedi (VARSAYIM); baş dönüşü `yaw` ile yüz parçalarının kaydırılmasıyla verilir.

## 2D bağlantı testi
`window.__conn2d()` filmin gerçek karelerinde (0. kare ve her 5. kare) her görünen karakterde şunları ölçer: omuzun gövde elipsine gömülüğü, dirsek, bilek ve diz bağlantı noktası farkı (0,5 px sınır), bilek ve dirsek çevresinde 8 noktalı çember doluluğu (en az 7), kalçanın pelvis içinde olması, ayakkabının baldır ucunda olması, baş-gövde örtüşmesi. Ölçüm geometriktir (şekil denklemleri), piksel okuması değildir. Sonuç `BAGLANTI_TESTI_2D.txt` dosyasına yazılır.

## Yüz ifadeleri
normal, happy, surprised, horror (korkmuş), angry, sad, calm (sakin), sleepy (uykulu), curious, suspicious, understood. Parametreler sayısaldır; geçiş yumuşak ara değerle yapılır (0,18 sn).

## Pozlar bu videoda
Teyfik: korkmuş el kaldırma, şaşkınlık, çenede el, iki elle kafes çizme, düşünme, yanaklarda eller, başparmak, kulağını tutma. Kaptan: yürüyüş, el kaldırma, omuz silkme, konuşma jestleri. Halay: iki adım sağa, vurma, iki adım sola, omuz sallama (120 BPM, 2 sn döngü).

## Rıza Usta (rögar kapağı videosunda eklendi)
Orta yaşlı belediye su işleri ustası (orijinal, arması yok): kısa boylu ve sağlam. Kod: `CFG.riza` (`chars2d.js`). Renkler: ten #E2AE82, gömlek ve kollar #2F6FB3, turuncu reflektif yelek #F2751F (gölge #C95A12, krem şeritler #E9ECD0), pantolon #1D2A52, bot #5A3A22, sarı baret #F6C21B (armasız), gri sakal #A9ACB4, gri kaş ve bıyık. Oran: baş yarıçapı 60, gövde 100x98, kol 68+62 (kalınlık 44), bacak 48+50; boy yaklaşık 1,40 m + baret. Elinde kapak kancası (`P.tool`, `P.toolRot`).
Yeni yardımcı: `ikArm(cfg, taraf, x, y)` iki kemikli IK (dünya noktasına uzanma).
