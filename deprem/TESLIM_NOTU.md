# Depreme dayanıklı bina (taban izolatörü) — SIFIRDAN İNŞA ET, bölüm 1 — teslim notu

**Dosya:** `deprem/depreme-dayanikli-bina-izolator.mp4` (1080x1920, 30 fps, H.264, 60,0 sn, ses -14,1 LUFS, tepe -1,4 dBFS; donma ve siyah kare yok; son 2 sn konuşma bitmiş, bitiş kartı sessiz)

## 1) Yapılamayan, atlanan veya değişen (önce bunlar)
- **Ses omnivoice değil, ElevenLabs.** Brief omnivoice diyordu; bu oturumda bundan sonraki videolar için ElevenLabs istenmişti, o yüzden onu kullandım (`eleven_v4`). ANLATICI = "Ömür" (`X6EHbOBe9sjpG7kyfrOA`: sakin, derin, orta yaş; brief'teki "30-40 yaş, hafif alaycı" tonu hesaptaki Türkçe seslerde birebir yok). TEYFİK = tasarlanmış ses (`LiHlUdRrlGlymeprhwTE`). 16 satır, hepsi tek take, hız/EQ yok.
- **Anlatım metni brief'tekinin sadeleştirilmiş hâli:** süreye sığsın diye üç cümle kısaldı/bölündü ("Salınım yavaşça söner.", "Buna hendek denir." ayrı satır). Anlam aynı. Toplam 101 kelime, konuşma 50,9 sn; kalan süre görsel nefes. Kapanış "Sence başka ne eklenmeli? Takip et." bitiş kartının üstünde okunuyor (55,3-58,1 sn).
- **Seri bölüm numarası: 1** (VARSAYIM; önceki bölüm yok).
- **Zemin kesiti "diorama" olarak yapıldı:** ön yüzü toprak katmanlarıyla kesilmiş bir toprak bloğu, binanın altında ön tarafa açık bir "izolatör katı" (boşluk, 2,4 m). Gerçek binada izolatör katı genelde bodrum seviyesindedir; gösterim amaçlı sadeleştirme. İzolatör kat yüksekliği, bina boyutu, yer değiştirme miktarları (1-1,5 m) **anlatım için abartılı**; gerçek izolatörlerde tipik yer değiştirme çok daha küçüktür.
- **Binadaki yastık sayısı 9 ve ölçüleri stilize.** Katmanlar (kauçuk, çelik, kurşun çekirdek) kesit yüzeyiyle gösteriliyor; gerçek yastığın katman sayısı farklıdır.
- **Komşu çarpışması** karikatür: komşu bina ve çarpma kırıntıları. Hendek, komşunun bulunduğu zemin parçasının kayıp açılmasıyla gösterildi (gerçekte boşluk baştan tasarlanır).
- **"Zamanla eski yerine dönme"** süre: ekrana kesin süre yazılmadı, "ZAMAN HIZLANDIRILDI" rozeti var; kaynaklarda "aylar sürebilir" geçer → **olası**, doğrulanmadı.
- **GTAO/bloom yok** (yazılım render'ı). Gölge düz toon. `site-check` çalıştırılmadı; kare sayfaları, `freezedetect`, `blackdetect`, `silencedetect`, `ebur128` yapıldı.
- **Karakter test sayfası ayrı yapılmadı:** Teyfik hazır modül (`karakter/teyfik.js`), durak karelerde incelendi. Bina adı/şehir yok, gerçek marka yok.
- **GitHub:** push yapıldı; `gh`/MCP gerekmedi.

## 2) Kanca seçimi
Seçilen: "Yer sallanıyor. Bina neden sallanmıyor?" Neden: ilk karede hareket (zemin sarsılıyor, bina duruyor), soru net ve cevabı videonun tamamı. Alternatif ("zemini bina yerine sen sallasan") daha soyut, ilk 3 sn'de görselleştirmesi zor.

## 3) Doğrulama ve kaynaklar
Teyit edilmesi istenen kaynaklar (web ağından okunmadı; ağ izin vermediyse "okunamadı" sayın): Seismic base isolation (Wikipedia), soe.org.uk, sciencelearn.org.nz, designworldonline.com.
Videoda iddia edilenler: izolatör binayı zemin hareketinden ayırır; kurşun çekirdekli kauçuk yastık kauçuk, kurşun ve çelik katmanlardan oluşur; kurşun çekirdek enerjiyi emer (söndürür); kauçuk binayı eski konumuna döndürmeye yardım eder; sarsıntıda bina yatay kayacağı için çevresinde boşluk gerekir; "hiçbir bina garantili değil". **Bu iddialar genel bilgi seviyesindedir; bu oturumda kaynak sayfaları ağdan okuyup doğrulamadım.** Kaynak listesi yukarıdaki dört sayfa; yayımlamadan önce kontrol et.

## 4) Sabah dinlemen gerekenler ("duyamadım")
Anlatıcı sesin tonu ("sakin, hafif alaycı" tutmadı olabilir), Teyfik'in iki repliği ("Havada mı duruyor?", "Yumuşak ama sağlam."), rakam/terim okunuşu (izolatör, kurşun çekirdekli), ağız-ses uyumu, müzik (lofi pluck, final cümlede durur) ve efekt seviyesi.

## 5) Dosyalar
`web/` (index.html, film.js, main.js, env.js, kit.js), `karakter/` (teyfik.js, rig.js, KARAKTER.md), `tools/`, `lines_el.json`, `timing_el.py`, `timeline_lines.json`, `audio.py`, `mix.sh`, `sessions.txt`.
