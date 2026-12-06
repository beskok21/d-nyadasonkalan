# Teslim Notu — Fermuar Nasıl Kilitleniyor?

## Bitmemiş / emin olmadığım şeyler (önce bunlar)
1. **Sesi hiç duymadım.** Ton (Şükran'ın "sakin, nazik ama kararlı" olması), ağız-ses uyumu ve Teyfik klonunun önceki videodaki Teyfik'e benzemesi için "duyamadım, sabah dinle". Ölçebildiklerim ölçüldü, aşağıda.
2. **Tüm sesler yerel OmniVoice**: ElevenLabs ücretsiz kotası bitti, bu videoda ElevenLabs'ten satır üretmedim. Teyfik, önceki videodaki ElevenLabs Teyfik referansından klonlandı; Şükran ses tasarımıyla üretildi (`female, middle-aged, moderate pitch`). Satır 1 ve 6 iki parçaya bölünüp birleştirildi; birleşme yerinde küçük bir tını sıçraması olabilir.
3. **Kaynaklar doğrulanamadı.** Verdiğin üç adres (Wikipedia Zipper, REI, Apartment Therapy) bu oturumda ağ izni olmadığı için açılmadı (DNS çözülmedi). Bilgi (Sundback 1910'lar/patent 1917, tümsek-çukur, Y sürgü, kama, pensle hafif sıkma, çoğu zaman düzelir) senin verdiğin özetten alındı. Yayından önce üç sayfayı kendin kontrol et.
4. **Replik değişti (VARSAYIM):** Satır 1, "Atma oğlum! Önce fermuar nasıl kapanıyor, onu öğren." yerine "Atma oğlum! Fermuar nasıl kapanıyor, önce onu öğren." Sebep: "Önce fermuar" birleşimini yerel TTS tutarlı biçimde bozuk söyledi (whisper "İsofer Muar" duydu, 4 farklı yazımda). Anlam aynı.
5. **Yakın plan eklem kontrol sayfasını (omuz/dirsek/bilek/kalça/boyun × 6 hareket) üretemedim.** İlk denemem kafa kırpmaları verdi, yanıltıcı olduğu için sildim. Yerine otomatik bağlantı testi var (aşağıda) ve sahne sayfası `kontrol/sahne_kareleri.png`. Karakter-referans yan yana sayfası da yok; `karakter/teyfik.png` referans olarak klasörde.
6. **Pixar düzeyi yüz ve kas simülasyonu yapılamaz**: düşük poligon toon, basit yüz ve el. Şükran'ın gözlüğü yarı saydam cam, sarı mezura bandı sallanıyor; yakın planda bunlar sade kalıyor.
7. Altyazı kenar payı dar: en uzun grup ("FERMUAR AÇILIYORSA SORUN") ekran genişliğinin ~%94'ünü kaplıyor (kenarda ~30 px boşluk). Shorts arayüzünde kesilmez diye düşünüyorum (VARSAYIM), telefondan bak.
8. Makro dişler tek renk değil: sol sıra krem, sağ sıra açık mavi-gri (iki sırayı ayırt etmek için). Paletin dışına küçük bir sapma.
9. Final kartı 4.7 sn (31.3–36.0). Son repliğin (ÇIT) ardından ~1.6 sn sessiz tepki var, sonra kart. İstersen kartı kısaltıp videoyu 36 sn'de tutmak için bir sahne eklenebilir.
10. `kontrol/kapak.png`: şaşkın Teyfik + dev makro fermuar + "NASIL KİLİTLENİYOR?" (3D sahneden alındı, çizim kalitesi videoyla aynı). Prompt YOUTUBE_PAKET.md içinde.
11. Remotion kullanılmadı (üç.js + Playwright kare kaydı).

## Varsayımlar
- Seri değil; kartta önceki videodaki gibi "Her gün gördüğün şeyler nasıl çalışıyor?" yazısı var (VARSAYIM).
- Tempo: 85 kelime, 2.87 kelime/sn (boşluklar dahil, atempo 1.0, TTS speed 1.2), boşluklar 0.12 sn.
- Kanca A seçildi (gerekçe PLAN.md).

## Ölçülenler
- Süre 36.000 sn, 1080 kare, 1080x1920, 30 kare/sn, H.264 + AAC.
- Ses: −13.9 LUFS, tepe −1.9 dBFS (hedef ≈ −14 / ≤ −1.5). Efektler konuşmanın ~20 dB, müzik ~14 dB, dikiş ritmi ~17 dB altında (aktif RMS, ham sinyaller üzerinden).
- Donma/siyah kare yok (freezedetect, blackdetect). Sessizlik: 29.85–31.30 (son repliğin ardı) ve final kartı.
- Döngü: ilk ve son kare ortalama farkı 0.56/255, >24 farklı piksel %0.037.
- Bağlantı testi: **189 kare, 0 ihlal (2222 kontrol)**, `BAGLANTI_TESTI_FILM.txt`.
- Etiketler ekran genişliğinin ≥%30'u (görsel kontrol, kareler `kontrol/sahne_kareleri.png`); alt %25 boş; sert kesme yalnız son karta (diğer geçişler wipe).

## Kaynaklar
Kullanıcının verdiği üç sayfa; doğrulanmadı (madde 3).

## Öneriler
- Yayından önce sesi dinle; Şükran sesi tonu tutmazsa `tools/tts_all.py` ile `INSTR` değiştirilip yeniden üretilebilir.
- Kart sorusuna yorum çekmek için pinli yorum öner.
- Başlık, açıklama, kancalı giriş ve kapak prompt'u: `YOUTUBE_PAKET.md`.

## Çıktı
`fermuar/fermuar-nasil-kilitleniyor.mp4`
