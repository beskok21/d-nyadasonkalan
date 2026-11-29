# Her hapşırık öncekinden 100 kat güçlü olsaydı? — teslim notu

**Dosya:** `hapsirik/hapsirik-100x-gezegen.mp4` (1080x1920, 30 fps, H.264, 75,3 sn, ses -14,2 LUFS, tepe -1,7 dBFS; donma ve siyah kare yok; 1,5 sn üstü sessizlik yalnızca bilerek bırakılan uzay sessizliği: 58-64 ve 68-70 sn)

## 1) Yapılamayan, atlanan veya değişen (önce bunlar)
- **Bloom, derinlik bulanıklığı ve film greni YOK.** Bu ortamda yazılım (SwiftShader) render'ı var; efekt zinciri kare başına dakikalar sürerdi. Güzellik şunlardan geliyor: gün batımı ışığı, 3 renkli toon gölge, pencereden ışık huzmeleri, toz parçacıkları, mum alevi + titreyen ışık, dalgalı/fresnel'li shader'lı deniz (köpük, yansıma), hacimli bulut kümeleri, rüzgârda sallanan ağaçlar, çim dokusu, martılar. Fotogerçekçi değil, istenen stil bu.
- **Dünya merkezli tek sahne, uzay sahnesi ayrı:** son hapşırıkta (48 sn) kamera uzaya sert kesmez, 6 karelik beyaz flaşla geçer; Teyfik'in uzaya nasıl çıktığı ayrı gösterilmedi (hapşırığın onu fırlattığı varsayımı).
- **Gezegenin parçalanması** üçgen kabuk parçaları + çekirdek parlaması + şok halkasıyla yapıldı; kıymık ay ayrıca parçalanıyor. Hacimli (kalınlıklı) parça yok.
- **Mahalle/şehir/okyanus ölçekleri stilize** (şehir ~640-1400 m, okyanus kesiti ~660 m genişlik); büyük karakter + minik yapı kuralı: Teyfik yakın planda sadece 0-3 sn, 3-6 sn (mum), 64-70 sn.
- **Bin küçük figür** mahalle sahnesinde yok; yerine 700 figür kodda var ama kapalı (hapşırıkla yok olan şeyler: ev, ağaç, bulut, şehir kuleleri, köprü, balık, martı). Sebep: kare hızı.
- **Karakter test sayfası ayrı yapılmadı.** Teyfik hazır modül, ifadeler durak karelerde incelendi: hapşırık öncesi (kafa geri, göz kısık), hapşırık anı (göz kapalı, kafa öne), sonrası (şaşkın). **Kedi** yeni (turuncu, kulak yatar, havaya fırlar).
- **Yapılan son hâl "geri sarma":** 70-73,6 sn dünya zamanı geriye akıyor (sayaçlar, kamera, hasar hepsi tersine), 73,9'da bitiş kartı. Kedi "yerine döner", mum yeniden yanar (ilk kareyle bağlı).
- **Bitiş kartı** seçenekleri AY / GÜNEŞ; eğlence amaçlı.
- **site-check çalıştırılmadı** (WebKit yok); donmuş kare, siyah kare, sessizlik, LUFS ölçüldü.

## 2) Karar noktaları
- **Kanca alternatifleri:** (a) mum alevi yakın + "Hap… hap…"; (b) cümle kancası "Her hapşırık öncekinden 100 kat güçlü olsaydı?". İkisini birleştirdim: ilk karede Teyfik burnu kıpırdıyor, başlık chip'i 0,1 sn'de.
- Çarpanlar sırayla ×1, ×100, ×10.000, ×1 milyon, ×100 milyon, ×10 milyar, ×1 trilyon (her adım tam 100 kat); DÜNYA % 100, 99, 95, 80, 55, 25, 0.
- Hapşırıklar yedi adet, giderek uzayan "HAPŞUUU…" (1,1 sn → 2 sn).
- Kamera: her hapşırıkta farklı açı, yer atlamalarında 6 karelik flaş, aralarda yumuşak uçuş.

## 3) Sesler (hepsi ElevenLabs, `eleven_v4`)
| Rol | Ses | voice_id |
|---|---|---|
| TEYFİK (konuşma + hapşırık) | tasarlanmış "Teyfik" | `LiHlUdRrlGlymeprhwTE` |
- `[sneezes]`/`[shouting]`/`[screaming]` etiketleri denendi: etiketler sesli okunmadı (Whisper kontrolü: "Hapşu!"), hapşırık karakteri gelip gelmediğini DUYAMADIM.
- Her hapşırık için 2 take üretildi, en uygunu (ilk take, süre ve tepe kontrolü) seçildi; toplam yaklaşık 250 kredi. Hız/EQ yok, tek doğrusal kazanç. Hapşırık sesine ayrıca sentez hava üflemesi katıldı (ElevenLabs SFX kullanılmadı).
- **"duyamadım, dinle":** hapşırığın doğal gelip gelmediği, "Çok pardon." tonu (sakin/kibar), ağız hareketi uyumu, müzik ve efekt seviyesi.

## 4) Efekt ve müzik
Kodla sentezlendi (telifsiz): mum üflemesi, perde çırpınması, çatı, kiremitler, rüzgâr, bina inlemesi, su duvarı, gezegen çatlaması, uzay hâlâ (neredeyse sessiz), mendil hışırtısı, geri sarma süpürmesi. Müzik kısık pluck, her hapşırık öncesi ve uzayda kesiliyor.

## 5) Dosyalar
`web/` (index.html, main.js, film.js, world.js, env.js, kit.js), `karakter/` (teyfik.js, rig.js, KARAKTER.md), `tools/`, `lines_el.json`, `timing_el.py`, `timeline_lines.json`, `audio.py`, `mix.sh`, `sessions.txt`.
