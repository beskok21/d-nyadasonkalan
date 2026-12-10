# Teslim notu: "Ölümsüz denizanası" (33 sn Shorts, 3D açıklayıcı, karaktersiz)

## Yapılamayan / atlanan / belirsiz (önce bunlar)
1. **Sesi duyamadım, sabah dinle.** Ses tonu, vurgu, tempo hissi ve müziğin nabızla uyumu kulakla doğrulanmadı; yalnızca ölçülebilenler ölçüldü.
2. **Anlatıcı sesi ElevenLabs değil, yerel OmniVoice.** İstenen ElevenLabs sesi (SY5qCVBxHoskX3NQ9Avo) kullanılmadı: hesap kotası bitikti (9970/10000). Antikythera videosundaki aynı yerel referans ses klonlandı (`audio/el/ref_anlatici.wav`), böylece kanalın anlatıcı sesi tutarlı. Hız parametresi 1,2 (perde bozulmadı), sonra metni süreye oturtmak için `atempo 0.95` uygulandı (hafif yavaşlatma, perde korunur).
3. **Kaynaklar doğrulanamadı.** NHM sayfasına bu ortamdan ağ erişimi yok (proxy 403). Rakamlar (yaklaşık 4,5 mm, yaklaşık 24-36 saat, transdifferentiation ile polip evresine dönüş) isteğinizdeki doğrulanmış bilgi bloğundan alındı; üretici olarak yeniden kontrol edemedim. Yayından önce bir kez bakın.
4. **Ses okunuşu şüphesi.** Bağımsız bir faster-whisper (small) kontrolü bazı kelimeleri farklı duydu ("yetişkin denizanası" → "geçkin deniz anası", "ölmeyebilir" → "ölmebilir", "sırrını" → "sırını"). Küçük model olduğu için bu bir ASR hatası da olabilir, ama gerçek bir telaffuz kusuru da olabilir. **Sabah özellikle şu üç yeri dinle:** satır 3 (9,5 sn civarı "Yetişkin"), satır 9 ("ölmeyebilir", "edilemez") ve satır 10 ("sırrını").
5. **Tek metin değişikliği:** "Yani yaşlanmayı atlayabiliyor!" → "Böylece yaşlanmayı atlayabiliyor!" ("yani" yalnızca son cümlede kalsın kuralı; son cümle farklı). Ekranda ve seste "Böylece" yazıyor/okunuyor. "hâlâ" ekranda yazılı, TTS'e "hala" olarak verildi.
6. **Süre kayması:** konuşma 29,16 sn'de bitiyor (hedef 29,4), son kart 29,5-33,0 sn (3,5 sn; hedef 3,6). Sahne sınırları sabit tablodan değil gerçek ses zamanlarından türetildi.
7. **Efsane/Gerçek** bilgisi son karta kısa iki kutu olarak sığdırıldı ("Hiç ölmez" / "Yenilebilir, hastalanabilir"); tam cümleler 3,5 sn'ye sığmaz.
8. Müzik ve efektler numpy ile sentezlendi (dışarıdan örnek ses yok). Son kartta müzik 0,35 sn'de durur, yalnız kısa bir tın kalır (30,4-33 sn arası sessizlik ölçüldü, bilinçli).

## Varsayımlar (VARSAYIM)
* Seri adı "Doğanın garip sırları" (son kartta "Takip et" altında).
* Tür çizimi şematik: polip kolonisi, yaşam halkası ve hücre kesiti gerçek biyolojik ölçüde değil, anlatım için sadeleştirilmiş. Dişi/erkek, planula gibi ara evreler halkada "bebek" simgesi olarak gösterildi.
* "Bebek/yavru" yalnızca benzetme: konuşmada "çocukluk evresi olan polip" deniyor, ekranda "POLİP (ÇOCUKLUK EVRESİ)".
* Hücre kesiti: mor hücreler turkuaz-altın hücrelere dönüşür; tür adı videoda söylenmedi/yazılmadı.
* Müzik 90 BPM; denizanası çanı tam her vuruşta kasılır (t = k/1,5 sn). Saat 0→36 sayacı doğrusal artar (sahne 5, 15,4-17,5 sn); gövde gelişimi aynı sayaçla sürülür.

## Ölçümler
| Ölçüt | Sonuç |
|---|---|
| Süre / boyut / fps | 33,000 sn, 1080x1920, 30 fps, h264 + aac |
| Ses | -14,2 LUFS, tepe -1,5 dBFS |
| Konuşma hızı | 85 kelime / 29,08 sn = 2,92 kelime/sn (boşluklar dahil); cümle arası boşluk 0,12 sn |
| Donmuş / siyah kare | freezedetect ve blackdetect: 0 |
| Altyazı / çip taşması | `tools/capcheck.py`: 296 örnek, 0 ihlal; en dar çip 520 px (>= 324), etiketler >= 340 px; altyazı alt %25 dışında |
| Döngü | ilk kare - son kare farkı 0,83/255 |
| Dosya | 15,3 MB |

## Kontrol listesi
* [x] İlk 3 sn'de kanca ("Yaşlanınca bebeğe dönen bir hayvan var! Ölümsüz mü?"), ilk karede nabız + saat halkası hareketi
* [x] Kelime sayısı süreye uyuyor (2,92 kelime/sn)
* [x] Altyazı kelimesi kelimesine, söylenen kelime vurgulu, taşma yok
* [x] Palet: lacivert okyanus, turkuaz-mor denizanası, altın sarısı (sayaç, etiket, vurgu); yırtıcı ve hastalık simgeleri bu paletin koyu/altın tonları
* [x] Sert kesme yalnızca son kartta; sahne geçişleri kamera + turkuaz perde
* [x] "Ölümsüz" tek başına iddia olarak kullanılmıyor: "Ölümsüz mü?" (soru), "ölümsüz değil", "yaşlanarak ölmeyebilir, ama yok edilemez değil"
* [x] Son kartta iki seçenekli soru + @kodlumasal1
* [x] Karakter / insan figürü yok; gerçek fotoğraf, logo, marka yok
* [x] Saat sayacı 0 → 36 tutarlı, "ZAMAN HIZLANDIRILDI" rozeti, 4,5 mm cetvel + büyütme rozeti
* [x] Son kare ilk kareye bağlı (son 0,5 sn kart solar, altta t=0 karesi)

## Kaynaklar (yeniden kontrol edilmedi, bkz. madde 3)
* NHM: https://nhm.ac.uk/discover/immortal-jellyfish-secret-to-cheating-death.html (yaklaşık 4,5 mm; stres altında yaşam döngüsünü tersine çevirme; transdifferentiation; yaklaşık 24-36 saat; teorik ölümsüz ama pratikte ölür)

Uyarı satırı: "hiç ölmez" ve tür adı (Turritopsis dohrnii) videoda söylenmiyor. Abartı riski olan iddia: "ölümsüz" başlığı; videoda soruyla ve "ölümsüz değil" ters köşesiyle çerçevelendi.

## YouTube paketi
* **Başlık:** Yaşlanınca bebeğe dönen hayvan! Gerçekten ölümsüz mü? 🪼
* **Hashtag:** #denizanası #bilim #doğa #shorts #KodluMasal1
* **Açıklama:** Dört buçuk milimetrelik bir denizanası yaşlanmayı atlayabiliyor! Ama gerçekten ölümsüz mü? 3D animasyonla anlatılan eğitici içeriktir. @kodlumasal1
* **Kapak (hazır görsel):** `kapak_denizanasi.png` (1080x1920, videodan kare değil; `tools/cover.py` ile başlık bindirilmiş ayrı kompozisyon)
* **Kapak prompt'u:** Dikey 9:16, derin lacivert okyanus, ortada parlayan camsı turkuaz-mor minik denizanası, yanında yaşam döngüsü halkası, iri altın sarısı "ÖLÜMSÜZ MÜ?" yazısı, 3D low-poly toon, yüksek kontrast, insan yok, logo yok.

## Sabah dinle / bak
* Ses tonu ve telaffuz (özellikle madde 4'teki üç yer), müzik-nabız uyumu, efekt seviyeleri (sessiz yırtıcı ısırığı, kırık efekti).
* Sahne 8'deki yırtıcı: koyu siluet, altın göz; çok iri kalırsa `web/film.js` içinde `scale` ayarı.

## Yeniden üretim
`tools/tts_all.py` -> `timing.py 0.95` -> `tools/events.py` -> `audio.py` -> `mix.sh` -> `run_render.sh` -> mux (`-c:v libx264 -crf 20 -c:a aac -b:a 192k -shortest -movflags +faststart`). Sunucu: `python3 pagoda/tools/serve.py . --port 8765` (repo kökünden).

Video yolu: `olumsuz-denizanasi/olumsuz-denizanasi-olumsuz-mu.mp4`
