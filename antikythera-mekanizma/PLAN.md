# Plan: "2000 yıllık bilgisayar: Antikythera mekanizması" (38 sn Shorts, 3D açıklayıcı)

Çalışma modu otomatik: onay beklenmedi, kararlar bu dosyaya yazıldı. Tahmine dayalı her karar "VARSAYIM" ile işaretli.

## Kanca seçimi
Üç kanca yazıldı, A seçildi.

* **A (SEÇİLDİ):** "İki bin yıl önce batan gemiden bir bilgisayar çıktı! Kim yaptı?"
  Neden: "antik" ile "bilgisayar" yan yana gelince çelişki merak yaratır, tek soru var, ilk karede hareket (kamera dalışı, kabarcık, ışık huzmesi) ve bronz yığın hemen görünür.
* B (yedek): "Deniz dibinden çıkan bronz yığının içinde dişliler vardı! Kimin işi?"
* C (yedek): "İki bin yıl önce biri gökyüzünü dişlilerle hesapladı! Kim?"

## Hikâye (6 madde)
1. Kanca (0 - 3,7 sn): deniz dibine dalış, bronz yığın.
2. Durum: sünger dalgıçları 1901'de adanın açıklarında yığını buluyor.
3. Gelişme 1: yığının içinden otuzdan fazla dişli çıkıyor (x-ray, sayaç 0 - 30+).
4. Gelişme 2: ön ve arka kadran, Ay evreleri, tutulma, dört yılda bir Olimpiyat kadranı, kol (varsayım), yüzyıllar sonra benzer aletler.
5. Doruk: "Peki bunu kim yaptı? Bilmiyoruz!" Elimizde yarısından azı var.
6. Bitiş: cihaz denize geri iner, kare ilk kareye bağlanır; son kartta iki seçenekli soru ve takip çağrısı.

## Stil kartı
* 3D low-poly toon: MeshToonMaterial, iki kademeli gölge, ters kabuk (inverted hull) dış hat, düz gölgelendirme. Sis rengi ufuk rengine eşit.
* Palet (en fazla 3 renk ailesi): derin deniz laciverti-turkuazı (dünya, su), bronz ve turkuaz patina (cihaz), altın sarısı (sayaç, vurgu, anahtar kelime).
* Işık: üstten soğuk deniz ışığı, geriden sıcak bronz rim, cihaz yakınında sıcak nokta ışık.
* Kadraj: 1080x1920, çipler üstte (yaklaşık %11), altyazı %66 civarı, alt %25 boş.
* Karakter YOK. Dalgıç yalnızca uzak planda yüzsüz siluet. Teyfik, 2D kukla, halay hayvanları yok (VARSAYIM: bu videoda karakter olmadığı için serinin halay espirisi atlandı).

## Çekim listesi (konuşma satırlarına bağlı, gerçek zamanlar `timeline_lines.json`'dan)
| Satır | Kadraj | Ekranda | Etiket |
|---|---|---|---|
| 0 | Yüksekten deniz dibine hızlı dalış | Enkaz, kabarcıklar, ışık huzmeleri, parlayan bronz yığın (ilk kare hareketli) | İKİ BİN YIL ÖNCE |
| 1 | Uzak plan, sonra yığına yaklaşma | Yüzeyde tekne siluet, hortumlu yüzsüz dalgıç, el feneri huzmesi, ada çipi | ANTİKYTHERA ADASI · 1901 |
| 2 | Yığına zoom, x-ray kabuk | Dişliler tek tek belirir, sayaç 0 - 30+ | 30+ DİŞLİ |
| 3 | Exploded view, yörünge kamerası | Kasa ayrılır, ön ve arka kadran açılır, oklar dişli yönünü gösterir | ÖN KADRAN · ARKA KADRAN |
| 4 | Ön kadran yakın, sonra tutulma maketi | Ay küresi evreleri, Güneş-Ay-Dünya hizalanır, gölge düşer | AY EVRELERİ · TUTULMA |
| 5 | Arka kadran yakın | Dört bölmeli halka, bölme başına 1-2-3-4 nokta, zeytin dalı, gösterge dört adım atar (Olimpiyat halkaları YOK) | 4 YILDA BİR · OLİMPİYAT |
| 6 | Orta plan | Yarı saydam (hayalet) kol döner, dişliler döner, gök küresi göstergesi hareket eder | KOL (VARSAYIM) |
| 7 | Soldan sağa yan pan | Solda antik alet, sağda genel bir ortaçağ kule saati siluet, arada "yüzyıllar" şeridi | YÜZYILLAR SONRA |
| 8 | Karanlık atölye, yavaş zoom | Dev soru işareti, yüzsüz silüet, önde parlayan cihaz | KİM YAPTI? |
| 9 | Üstten yörünge | Cihazın hayaleti, bulunan dişliler altın yanar, dolu bar yarıdan az | YARISINDAN AZI |
| 10 | Geri çekilme, deniz dibine iniş | Cihaz kabuğuna geri döner, ilk kare kompozisyonu | (yok) |
| Kart | Sert kesme (yalnız burada) | Soru + dönen dişliler + @kodlumasal1 | SENCE KİM YAPTI? |

Geçişler: satır 6-7, 7-8, 8-9 arasında 0,3 sn'lik parlak su perdesi (sert kesme yok). Diğer sahneler kamera hareketiyle sürekli akar.

## Kontrol kapıları
* Dişli düzeni testi (`tools/gears_check.py`): çakışma, diş içe girmesi, en az 30 dişli.
* Cihaz test sayfası ve durak kareler (`kontrol/`).
* Ses: LUFS, tepe, kelime/sn (`timing.py`, `mix.sh`).
* Kare kontrolü: siyah/donmuş kare, döngü farkı.
