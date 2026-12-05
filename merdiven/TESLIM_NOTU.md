# Yürüyen Merdivenin Basamakları Nereye Gidiyor? Teslim notu

İçerik kurgudur (karakterler ve olaylar öğretici animasyon için çizildi). Başkasının görüntüsü, sesi, logosu kullanılmadı; marka ve gerçek AVM adı yok. Müzik ve efektler bu repoda numpy ile sentezlendi, dışarıdan örnek yok. Sen uyurken otomatik modda üretildi, hiçbir yerde onay istenmedi, hiçbir mesaj/ödeme/hesap işlemi yapılmadı.

## 1) Yapılamayan, atlanan, belirsiz olanlar (önce bunlar)
- **Hiçbir ses kulakla dinlenmedi.** Ölçülen: süre 38,0 sn, ~-14,3 LUFS, gerçek tepe -1,6 dBTP, konuşma sonrası sessizlik (34,86 sn'den sona kadar). Ton, doğallık, dudak uyumu (ağız hareketi kelime zamanlarından sürüldü) ve müziğin hissi için: **"duyamadım, sabah dinle"**.
- **Sesler iki farklı motordan.** ElevenLabs ücretsiz kotası (10000 karakter) 11 satırı paralel üretince bitti. 0-5 ve 7 numaralı satırlar ElevenLabs'ten; 6, 8, 9, 10 numaralı satırlar (Bekir'in 3 satırı ve Teyfik'in son satırı) ElevenLabs çıktıları referans alınarak yerel OmniVoice ile klonlandı. Aynı karakterin sesi satırlar arasında az farklı duyulabilir. Satır 3'ün kelime zamanları whisper uyuşmadığı için eşit bölündü, altyazı o satırda biraz oynayabilir.
- **Konuşma hızı hedefin altında.** Hedef 2,8-3,3 kelime/sn. Ölçülen: 89 kelime, 33,0 sn konuşma = 2,70 kelime/sn (boşluklar dahil 2,60). Boşluklar hedefe uygun: 0,12 sn (≤0,15). Her satıra `atempo=1.35` uygulandı; daha fazlası sesi bozuyordu.
- **Kaynaklar bu oturumda açılıp yeniden doğrulanmadı.** Verdiğin üç sayfa (aşağıda) içerik için kullanıldı ama ben sayfaları bu çalışmada okuyup satır satır karşılaştırmadım. Bilgiler (kapalı zincir, iki ray, uçta düzleşme, tarak dişleri) yaygın bilgiyle uyumlu; yine de sabah kaynaklara göz at.
- **Bekir için yakın çekim kontrol sayfası (omuz/dirsek/bilek/kalça/boyun × 6 jest) çıkarılmadı.** Yerine filmdeki 209 gerçek karede otomatik bağlantı testi: 0 ihlal. Bekir'in referans görseli olmadığı için "referansla karşılaştırma" yalnız Teyfik'te mümkündü (daha önceki videolarda yapıldı, bu videoda aynı model).
- **Animasyon kütüphanesi demo videosu (yürüme, şaşırma, işaret, kol kaldırma/bükme) bu videoda ayrıca üretilmedi;** filmin içinde kullanıldılar. Pixar düzeyi yüz/kas simülasyonu bu hatta mümkün değil (düşük poligon toon).
- **Remotion kullanılmadı.** Sahne three.js ile kuruldu, "sanal saat" ile kare kare Playwright'ta kaydedildi, ffmpeg ile birleştirildi (önceki videolarla aynı hat).
- **Kapak görseli yalnız taslak** (`kontrol/kapak.png`, filmden bir kare + başlık). Basamağın düzleşip kaybolması net değil; aşağıdaki yazılı prompt ile asıl kapak üretilmeli.
- Kendi merdiven ("bant") sahnesi oyuncak soyutlama: bant ve kutular, gerçek mekanik değil. Yürüyen merdivende basamaklar gerçekte ~1,3 kat büyük çizildi, yükseklik 3,5 m; oranlar gösterim içindir.
- Efekt seviyesi konuşmanın ≥12 dB altına ayarlandı (kazançla) ama bu ayrıca ölçülmedi.

## 2) Varsayımlar (VARSAYIM)
- Arka plan halay hayvanları: yok (prompttaki "arka plan karakterleri: yok").
- Başlık etiketleri, mavi/turuncu ray renkleri, "tık-tık" ritmi, düdük, kırmızı çarpı: benim tasarımım.
- Teyfik solak; sağ el düğmeye basar, sol el bant tutar.
- Son kart soru metni, TARAK/BAĞCIK butonları ve @kodlumasal1 istediğin gibi; döngü için son kare ilk kareyle özdeş (ortalama kare farkı 0,36/255).

## 3) Kontroller (ölçülen)
- Süre 38,000 sn, 1080x1920, 30 fps, 1140 kare, H.264 + AAC.
- Donma/siyah kare: freezedetect ve blackdetect hiçbir şey bulmadı.
- Ses: -14,3 LUFS, tepe -1,6 dBTP (hedef ~-14 / ≤-1,5). Müzik son satırda (34,29 sn) kesilir.
- Bağlantı testi: "film bağlantı testi: 209 kare, 0 ihlal (3993 kontrol)" (`BAGLANTI_TESTI_FILM.txt`).
- Kanca: ilk 3 sn içinde soru ("Bu basamaklar nereye kayboluyor?").
- Altyazı: alt %25 dışında (y≈1260-1350), 1-3 kelime, kelime senkronlu; etiketler ekran genişliğinin ≥%30'u.
- Sahne kareleri: `kontrol/sahne_kareleri.png` (videodan, 20 kare).

## 4) Kaynaklar
- science.howstuffworks.com/transport/engines-equipment/escalator1.htm
- science.howstuffworks.com/escalator.htm
- designingbuildings.co.uk/Escalator

## 5) Öneriler
- Önce sesi dinle; sorun varsa ElevenLabs kotası yenilenince 6, 8, 9, 10 numaralı satırları tek motorla yeniden üret (`merdiven/lines.json`, sonra `timing.py`, `audio.py`, `mix.sh`).
- Kamera ve sahne çerçeveleri tek geçişte ayarlandı; "iki ayrı ray" ve "tarak" sahneleri iyi okunuyor, kendi merdiven sahnesi daha sade olabilir.
- Gerçek merdiven güvenliği (bağcığı bağla, tutamaktan tut, kenara basma) videoda söylenmiyor; yorum olarak sabitlenebilir.

## 6) YouTube paketi
**Başlık:** Yürüyen merdivenin basamakları nereye kayboluyor? 🤔

**Kancalı giriş (ilk cümle / sabit yorum):** Her gün bindiğin yürüyen merdivenin basamakları tepede nereye gidiyor? Teyfik kendi merdivenini yapıp bunu denedi, ipin ucunu güvenlikçi Bekir tuttu.

**Açıklama:**
Yürüyen merdivenin basamakları üstte nereye gidiyor? Yere girip katlanmıyorlar: kapalı bir zincirde makinenin altından ters dönüp geri geliyorlar. Her basamağın iki ayrı rayda giden iki çift tekerleği var, uçlarda raylar aynı seviyeye gelince basamak düzleşiyor, tarak plakasının dişleri basamak oluklarına geçiyor (sıkışmayı zorlaştırır).
Sence hangisi daha tehlikeli: tarak mı, bağcık mı? Yoruma yaz!
Kurgu bir öğretici animasyondur.
#YürüyenMerdiven #Mühendislik #KodluMasal1 #nasılçalışır #yürüyenmerdiven #basamaklar #avm #bilimvemühendislik #shorts #keşfet #animasyon #3danimasyon #öğreticivideo #merak #mekanizma

**Kapak görseli için yazılı prompt:**
Dikey 9:16 YouTube Shorts kapağı, düşük poligonlu 3D toon çizim, kalın koyu dış hatlı. Sahne: bir AVM atriumunda yürüyen merdivenin yan kesiti (duvar şeffaf), mavi ve turuncu iki ray net görünüyor. Merdivenin üst ucunda basamaklar düzleşip makinenin içine kayboluyor gibi; basamaklardan biri yarı saydam, hareket çizgili. Ön planda, kamerada sağ üstte, sarı kazaklı, kel, siyah bıyıklı şaşkın Teyfik: gözler iri, ağız açık, bir elini yanağına koymuş, merdivenin basamaklarına bakıyor. Arkada küçük, uzun boylu, lacivert üniformalı gri saçlı güvenlikçi. Büyük sarı kalın yazı üstte: "NEREYE GİDİYOR?" (Poppins Bold benzeri, beyaz kalın kontur, ekran genişliğinin en az %60'ı). Parlak, yüksek kontrast, canlı mavi-turuncu-sarı palet, krem zemin. Alt %25'te önemli öğe yok. Logo, marka, gerçek mağaza adı yok.

## 7) Video
`merdiven/yuruyen-merdivenin-basamaklari-nereye-gidiyor.mp4`
