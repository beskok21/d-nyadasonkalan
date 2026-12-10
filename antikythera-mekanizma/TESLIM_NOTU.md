# Teslim notu: "2000 yıllık bilgisayar: Antikythera mekanizması"

Video: `antikythera-mekanizmasi-2000-yillik-bilgisayar.mp4` (38 sn, 1080x1920, 30 fps; yeniden kodlanmış CRF 21, ana kayıt `out/video_silent.mp4`). Kapak: `kapak_antikythera.png`.

## Yapılamayan / atlanan / dikkat (önce bunlar)
1. **Ses ElevenLabs değil.** Hesapta 9970/10000 karakter kullanılmış (bu oturumda yeniden ölçüldü), üretim imkânsızdı. Anlatıcı yerel OmniVoice ile üretildi: "male, middle-aged, low pitch" tasarım sesi önce referans olarak üretildi, sonra klonlandı. İstenen ElevenLabs sesi (SY5qCVBxHoskX3NQ9Avo) kullanılmadı.
2. **Sesi duyamadım, sabah dinle.** Ton, vurgu, nefes, "Antikitera" okunuşu, "analog" (sondaki g sesi k'ya kayabilir) ve müziğin uyumu kulakla doğrulanmadı. Yalnız ölçülebilenler (LUFS, tepe, süre, sessizlik, whisper eşleşmesi) ölçüldü.
3. **Kaynaklar açılamadı.** Ağ bu oturumda bu sitelere kapalı (HTTP 403), aşağıdaki bağlantılar doğrulanmadı. Yayından önce kontrol et.
4. **"Bilgisayar" sözcüğü yalnız kancada.** Metindeki "mekanik bir analog bilgisayardı" ve son cümledeki "iki bin yıllık bilgisayar" kontrol listesiyle çelişiyordu. Listeyi izledim: gövdede "mekanik bir analog hesap aleti", sonda "iki bin yıllık bu alet" (VARSAYIM). Kancadaki "bilgisayar" aynen kaldı.
5. **Konuşma 31,0 sn'de bitiyor** (taslakta 32,4). Kelime sayısı 96, hız 3,10 kelime/sn, yani aralıkta. Ses hızlandırılmadı (atempo 1,0). Son kart bu yüzden 6,6 sn.
6. **Satır 4'ün (analog hesap aleti) altyazı zamanı eşit bölmeyle** verildi: whisper kelime sayısını tutturamadı. Birkaç kelimede vurgu kayabilir.
7. **Model basitleştirilmiş.** 36 dişli gerçek dişli düzeni değil, görsel örnek (diş boyutu büyütülmüş). Kadran, Ay küresi, tutulma maketi, gök küresi göstergesi ve zeytin dallı Olimpiyat kadranı şematik. Gerçek cihazın ölçüsü bilinen yaklaşık değerlerden alınmadı: kasa 20x34x10 cm (VARSAYIM, "ayakkabı kutusu" hissi için).
8. **Kol hayalet olarak çizildi** ve "KOL (VARSAYIM) / günümüze ulaşmadı" etiketi var, çünkü kol kalıntıda yok.
9. **"Yarısından azı" barı** 13/36 dişliyi (%36) gösterir. Bu gerçek bir oran değil, görsel örnek.
10. **Ada çipi** gerçek harita değil, stilize bir şekil. Dalgıç ve atölye silüeti yüzsüz. Kule saati genel bir siluet, marka ve gerçek yapı değil. Zaman çizelgesi ölçeği semboliktir.
11. **Halay espirisi ve karakterler yok** (VARSAYIM, karaktersiz video). Olimpiyat halkaları/logosu çizilmedi.
12. **Geçişler:** sert kesme yalnız son kartta. Satır 6-7, 7-8, 8-9 geçişlerinde 0,3 sn'lik parlak su perdesi var. Diğer sahneler kamera hareketiyle akar.

## Varsayımlar
* Kanca A seçildi (neden `PLAN.md`'de).
* Seri adı "Tarihin gizemleri" (kartta alt başlık).
* Dişli sayacı çizilen dişli sayısını sayar (36'ya kadar), etiket 30'dan sonra "30+" yazar.
* Cihazın üstten görünüşü yerine yarı yüksek açılı yörünge kullanıldı.

## Ölçümler
| Ölçüm | Sonuç |
|---|---|
| Süre / çözünürlük / fps / kare | 38,000 sn, 1080x1920, 30 fps, 1140 kare |
| Ses | -14,3 LUFS, tepe -1,9 dBFS |
| Konuşma | 96 kelime, 29,7 sn konuşma, 3,10 kelime/sn (boşluklar dahil), cümle arası 0,12 sn |
| Konuşma sonu / son kart | 31,0 sn / 31,4 sn |
| Sessizlik | yalnız son kartta (32,8 sn sonrası); konuşma ve müzik sürekli |
| Siyah veya donmuş kare | yok (blackdetect ve freezedetect boş) |
| Döngü: ilk ve son kare farkı | 0,61/255 (sıkıştırma gürültüsü) |
| İlk karede hareket | ilk ve 4. kare farkı 16,3/255 (kamera dalışı, kabarcık, huzme) |
| Dişli testi (`tools/gears_check.py`) | 36 dişli, temas çifti 26, aynı katmanda çakışma 0, 24 açıda diş içe girme 0 |
| Altyazı ve çip taşması (`tools/capcheck.py`) | 315 örnek, ihlal 0; en dar çip 520 px (en az 324 px) |
| Karakter bağlantı testi | geçerli değil (karakter yok) |

Not: Konuşma kelime eşleşmesi (whisper) rakamları ("iki bin" yerine "2000") farklı yazdığı için oran gösterimi düşük çıkıyor, anlam hatası değil.

## Kontrol dosyaları
`kontrol/cihaz_test.png` (dış görünüş, x-ray, dişli, kadranlar), `kontrol/durak_kareler_1.png` ve `_2.png` (sahne başına durak kareler), `BAGLANTI` yerine `tools/gears_check.py` çıktısı yukarıda.

## Kaynaklar (doğrulanmadı, bağlantılar verilen metinden)
* Euronews: https://www.euronews.com/2026/07/20/the-antikythera-mechanism-ancient-greek-computer-that-predicted-eclipses (1901, Roma dönemi batık)
* Computer History Museum: https://www.computerhistory.org/revolution/calculators/1/42 (30+ dişli, tutulma, Olimpiyat)
* History: https://www.history.com/articles/antikythera-mechanism-ancient-computer-secrets ("en eski analog bilgisayar", yarıdan azı çıkarıldı)
* CACM: https://cacm.acm.org/research/the-antikythera-mechanism (yapanı ve yeri bilinmiyor)

Uyarı: "ilk bilgisayar", "dijital", "programlanabilir" denmedi. Yapanın adı ve tek bir yıl söylenmedi ("iki bin yıl önce").

## YouTube paketi
* **Başlık:** 2000 yıllık bilgisayar: Antikythera'yı kim yaptı? 🤔
* **Hashtag:** #antikythera #tarih #gizem #shorts #KodluMasal1
* **Açıklama:** Deniz dibinden çıkan bronz yığının içinde otuzdan fazla dişli vardı! Antikythera mekanizması Ay'ı, tutulmaları ve Olimpiyat tarihini hesaplıyordu. Peki onu kim yaptı? 3D animasyonla anlatılan eğitici içeriktir. @kodlumasal1
* **Kapak (hazır görsel):** `kapak_antikythera.png` (1080x1920, videodan kare değil, ayrı kompozisyon).
* **Kapak prompt'u:** Dikey 9:16, derin mavi deniz dibi, ortada parlayan paslı bronz dişli yığını, yarı saydam x-ray ile içindeki dişliler görünür, iri altın sarısı "KİM YAPTI?" yazısı, 3D low-poly toon, yüksek kontrast, insan yüzü yok, logo yok.

## Yeniden üretim
`tools/tts_all.py` -> `timing.py 1.0 ""` -> `tools/events.py` -> `audio.py` -> `GAIN=7.7 mix.sh` -> `run_render.sh` -> mux (`-c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart`). Sunucu: `python3 pagoda/tools/serve.py . --port 8765`.

Video yolu: `antikythera-mekanizma/antikythera-mekanizmasi-2000-yillik-bilgisayar.mp4`
