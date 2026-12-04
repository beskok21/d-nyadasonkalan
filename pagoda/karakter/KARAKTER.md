# TEYFİK (ana karakter), sürüm 2: her videoda aynı

Referans: `karakter/teyfik.png` (ön, arka, yan, 3/4, bankta oturma, yürüme, işaret, şaşkın yüz). Kod: `karakter/teyfik.js` (sınıf `Teyfik`), iskelet ve el/uzuv yapıcıları `karakter/rig2.js`, ortak yardımcılar `karakter/rig.js`, hareket kütüphanesi `karakter/anim.js`. Sesi: `karakter/teyfik_ses.json`.

## Renkler (referanstan ölçüldü)
| parça | hex |
|---|---|
| deri | #e0b994 (gölge #c39274) |
| kazak (hardal) | #d9a52c (gölge #b98a1f) |
| pantolon | #4d4d52 |
| ayakkabı | #151515 |
| kaş, bıyık, saç çizgisi | #18130f |
| ağız içi | #3a0a0a |

## Oranlar (metre, 1 birim = 1 m)
Boy ≈ 1,23. Kalça yüksekliği dururken 0,425, yürürken 0,397, koşarken 0,372, otururken 0,335. Kalça aralığı ±0,095, omuz aralığı ±0,178, omuz yüksekliği (pelvis çerçevesi) 0,24. Gövde armut biçimli lathe (torsoR profili), belirgin karın, kazak ucunda kıvrım çizgileri. Kafa ölçek 1,12, kel, iri; kulak, burun, kalın kaş, nokta göz (beyaz zemin yalnız şaşkın ve dehşette), kalın bıyık (sallanır). Solaktır: `armL` = karakterin SOL kolu (+X).

## Kemik hiyerarşisi (V2, uzuvlar bağlı)
root → pelvis → spine → chest → (neck → head), (omuz pivotu → üst kol → dirsek → ön kol → bilek → el). Bacaklar pelvise bağlı: kalça → üst bacak → diz → alt bacak → ayak bileği → ayakkabı.
- Omuz küresi gövdeye en az %40 gömülü; eklem küreleri uzuv yarıçapının 1,15 katı; her eklemde kapsül uçları aynı noktada buluşur (distal uç = alt uzvun proksimal ucu).
- Limitler: omuz ±150°, dirsek 0–145°, diz 0–140°, bilek ±60°, boyun ±50°. Aşan açı kırpılır (sayaç `stats`).
- Kollar iki kemikli dünya-uzayı IK ile (`armX: {ik:[x,y,z], pole, wrist}`) ya da FK (`fk:[ileri, yana, dirsek, burulma, bilekX, bilekZ]`) ile sürülür. Yürümede duruş ayağı yerde kaymaz (faz u = yol/(4·adım)).
- Squash yalnız omurgaya uygulanır; uzuv boyları sabit kalır.

## El
Avuç + işaret parmağı + 3 parmaklı blok + 2 parçalı başparmak. Pozlar: `open`, `point`, `fist`, `palmUp`, `thumbsUp`, `grip`, `relaxed` (varsayılan). `{a,b,k}` ile iki poz arası karışım.

## Poz / hareket kütüphanesi (`anim.js`, `ANIMS`)
idle, walk, run, point, surprise, think, shrug, clap, lookup, measure, recoil, peek, bigshow, joy, raise (kol kaldırma), flex (kol bükme), swing (iki kolla zıt sallanma). Her biri `{dur, f(t, varyant)}`, varyant 1 ve 2. Animasyon videosu: `teyfik_animasyonlari.mp4` (`?mode=animdemo`).

Poz alanları (`setPose`): t, pos, rotY, walkDist, walkAmt, gait, sit, lean, twist, sway, bend, hop, hopV, squash, crouch, armL/armR, handL/handR, footL/footR, footPitch, expr, look, nod, talk, blink.

## İfadeler
neutral, surprised, suspicious, happy, troubled, curious, understood, horror (`exprAt(keys,t)` yumuşak geçiş). Ağız kelime zamanlarına bağlı (`talkAt`), göz kırpma 2-4 sn, nefes ±%2.

## Stil
Düz yüzeyli (flat-shaded) low-poly, 2 kademeli toon rampası, ters kabuk dış çizgi (~0,011 m).

## Yan karakterler (aynı iskelet, `hayvan.js`)
Kedi (#e8862a turuncu-beyaz, kırmızı mendil, alında çizgi), eşek (#8d9097 gri, kulaklar ritimle zıplar), köpek (#8b5a2b kahve-krem, kuyruk sallar). `Animal extends Biped`, halay için ölçek 1,7. Halay (`halay.js`): 120 BPM, 4 vuruş: iki adım sağa, tekme, iki adım sola, omuz sallama; eller birbirine yapışık (en kötü el mesafesi 0,8 cm).

## Otomatik bağlantı testi
`node pagoda/tools/baglanti_testi.mjs` (hareket kütüphanesi + halay) ve `python pagoda/tools/conn_film.py` (filmdeki gerçek kareler). Kontroller: komşu uzuv küreleri kesişiyor, segment boyu ±%7, omuz gömülmesi ≥ %40, kalça pelvis içinde, boyun tabanı göğüste, ayak yere gömülü değil, duruş ayağı kaymıyor. Sonuç dosyaları `BAGLANTI_TESTI.txt`, `BAGLANTI_TESTI_FILM.txt`.
