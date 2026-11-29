# Kodlu Masal1 video hattı: kurulum notu

Bu not, bu repodaki iki videonun (buzdolabı bölüm 1 ve Pisa Kulesi) nasıl üretildiğini ve makineye ne kurulacağını anlatır. Hızlı yol: `bash kurulum.sh`. Aşağıdaki bölümler betiğin neyi yaptığını ve elle kurmak istersen adımları açıklar.

## 1. Sistem gereksinimleri
- Ubuntu/Debian (betik apt kullanır; macOS için Homebrew ile aynı paketler).
- Python 3.12 (uv ile `.venv`).
- Node.js 22 (npm, three.js için).
- ffmpeg ve ffprobe.
- En az 8 GB RAM. 4 çekirdek ve GPU olmadan video render'ı yavaş (Pisa videosu sanal ekranda kare başına yaklaşık 0,5 sn, 4 paralel süreçle yaklaşık 4 dakika sürdü).
- Disk: Chromium ~400 MB, Piper ses modeli ~63 MB, OmniVoice modeli ~3,3 GB (isteğe bağlı).

## 2. Kullanılan araçlar ve ne için

| araç | ne için | nereden |
|---|---|---|
| ffmpeg / ffprobe | kare birleştirme, ses karıştırma, LUFS ölçümü, kare sayfası | apt |
| Piper + `tr_TR-dfki-medium` | Türkçe seslendirme (ücretsiz, yerel) | pip `piper-tts`, ses modeli Hugging Face |
| faster-whisper | kelime zamanları (altyazı senkronu) | pip |
| edge-tts | Microsoft sesi (denendi, bu sandbox'ta ağ engelli) | pip (isteğe bağlı) |
| OmniVoice | Türkçe TTS (voice design/klonlama), CPU'da çalışır | pip `omnivoice` + HF modeli |
| numpy, pillow | ses sentezi (müzik/efekt), görüntü | pip |
| skia-python | 2D çizim (buzdolabı videosu, `build/render.py`) | pip (Linux'ta libEGL, libGL gerekir) |
| Playwright + Chromium | 3D sahneyi tarayıcıda kare kare çekmek | pip + `playwright install chromium` (veya `CHROME_PATH`) |
| torch / torchaudio | OmniVoice altyapısı (CPU / CUDA / MPS) | pytorch.org wheel |
| scipy, soundfile, librosa | ses işleme, f0 ölçümü | pip |
| @fontsource/poppins | altyazı fontu (npm, ttf/woff2) | npm |
| three.js 0.169.0 | Pisa 3D sahnesi | npm |
| Poppins Bold, Anton | altyazı, başlık fontları | Google Fonts (GitHub, ofl) |

## 3. Betiğin yaptıkları (kurulum.sh)
1. apt ile ffmpeg, libEGL, libGL, python venv paketleri.
2. `.venv` oluşturur, pip paketlerini kurar, Playwright Chromium'u indirir (`CHROME_PATH` verilirse onu kullanır).
3. `voices/` içine Piper Türkçe ses modelini indirir.
4. `build/fonts/` ve `pisa/web/` içine fontları indirir.
5. `pisa/` içinde `npm i three@0.169.0` çalıştırır.
6. Denetim: paketler içe aktarılıyor mu, dosyalar var mı.

Betik tekrar çalıştırmaya dayanıklıdır: var olan dosyaları atlar.

## 4. Repo yapısı
- `build/`: buzdolabı videosu (bölüm 1). `render.py` (skia, kare kare ffmpeg'e), `audio.py` (müzik, efekt), `voice.py` (seslerin zaman çizelgesi), `lines.txt`, `segs.json`, `words.json`, `meta.json`.
- `pisa/`: Pisa Kulesi videosu. `tts.py` (Piper, iki karakter), `timing.py` (zaman çizelgesi + faster-whisper), `audio.py` (mandolin/akordeon müzik, efektler), `mix.sh` (karıştırma, -14 LUFS), `lines.json`, `timeline_lines.json`.
  - `pisa/karakter/`: Teyfik ve Mühendis modelleri (`rig.js` ortak yardımcılar, `teyfik.js`, `engineer.js`), `KARAKTER.md` (renkler, oranlar, pivotlar).
  - `pisa/web/`: sahne. `index.html`, `main.js`, `film.js` (zaman → kare, `window.__renderAt(t)`), `world.js` (piazza, kule, maket), `chartest.js` (karakter test sayfası).
  - `pisa/tools/`: `serve.py` (yerel sunucu), `rec.py` (kare aralığı kaydedici, paralel), `stills.py` (birkaç kare önizleme), `shot.py`.
- `voices/`: Piper modeli (betik indirir).
- `kurulum.sh`, `KURULUM_NOTU.md`: bu dosyalar.

## 5. Üretim sırası (Pisa videosu)
```bash
source .venv/bin/activate
cd pisa
python tts.py          # audio/seg/*.wav üretir (lines.json'dan)
python timing.py       # audio/voice.wav + timeline_lines.json (faster-whisper)
python audio.py        # audio/music.wav, audio/sfx.wav
python tools/serve.py . --port 8765 &
# 4 paralel kayıt (her biri 450 kare; 30 fps, toplam 1800 kare)
python tools/rec.py "http://127.0.0.1:8765/web/index.html?mode=film" out/part0.mp4 --start 0    --end 450
python tools/rec.py "http://127.0.0.1:8765/web/index.html?mode=film" out/part1.mp4 --start 450  --end 900
python tools/rec.py "http://127.0.0.1:8765/web/index.html?mode=film" out/part2.mp4 --start 900  --end 1350
python tools/rec.py "http://127.0.0.1:8765/web/index.html?mode=film" out/part3.mp4 --start 1350 --end 1800
# birleştir
printf "file part0.mp4\nfile part1.mp4\nfile part2.mp4\nfile part3.mp4\n" > out/list.txt
ffmpeg -y -f concat -i out/list.txt -c copy out/video.mp4
# ses karıştırma (-14 LUFS, tepe sınırı): kazançlar bu videoda kullanıldı
MG=0.45 SG=0.5 GAIN=5.3 ./mix.sh
# son dosya
ffmpeg -y -i out/video.mp4 -i out/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart pisa-kulesi-neden-dusmedi.mp4
```
Kontrol: `python tools/stills.py stills/f 0.5 4.6 13.4` ile birkaç kare alıp kare sayfası çıkar; `ffmpeg -vf freezedetect` ve `ebur128` ile donma ve ses seviyesini ölç.

Buzdolabı videosu için (`build/`): `python voice.py`, sonra `python render.py <başlangıç_kare> <bitiş_kare> part.mp4` (kareler paralel), `audio.py`, ardından aynı concat ve karıştırma adımları. Ayrıntılar `build/` içindeki betiklerde.

## 6. OmniVoice (kurulu ve çalışıyor)
`kurulum.sh` OmniVoice'u kurar (pip `omnivoice`, k2-fsa) ve modeli (~3,1 GB) Hugging Face'ten indirir. Bu sandbox'ta GPU yok; CPU'da çalışır: yaklaşık 4 sn ses = 10 sn hesap (`num_step=16`). GPU için `TORCH=cu128 bash kurulum.sh` (NVIDIA) veya `TORCH=mps bash kurulum.sh` (Apple Silicon).

Önemli: `export HF_HUB_DISABLE_XET=1` (xet indirmesi takılıyor). Model önbelleği `models/hf` altında (`HF_HOME`).

Kullanım (referans ses gerekmez, "voice design"):
```python
import torch, soundfile as sf
from omnivoice import OmniVoice
model = OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map="cpu", dtype=torch.float32)   # cuda:0 / mps
a = model.generate(text="Galata Kulesi neden beton yığınına döndü?", instruct="male, middle-aged, low pitch", num_step=16)
sf.write("out.wav", a[0], 24000)      # 24 kHz, a[0] numpy dizisi
```
Türkçe için denenen ses tanımları (faster-whisper ile anlaşılırlık, librosa ile f0 ölçüldü):
| rol | `instruct` | ölçülen f0 | not |
|---|---|---|---|
| anlatıcı | `male, middle-aged, low pitch` | ~149 Hz | Türkçe anlaşılır |
| Teyfik | `male, teenager` | ~161 Hz | anlaşılır; "high pitch" çok tiz çıktı (357 Hz, anlaşılmaz) |
| (denenen) | `male, young adult` | ~128 Hz | anlaşılır |
Sabit ses için `torch.manual_seed(n)` kullan. Voice design Türkçe'de kararsız olabilir; kısa cümlelerle üretip Whisper ile doğrula, tutmazsa yeniden dene. Daha kararlı mod: sahip olduğun veya izinli kısa bir referans sesle klonlama (`ref_audio`, 3-10 sn).

Deneme betiği: `ov_test/test.py`.

## 7. Bilinen sorunlar
- **edge-tts** `speech.platform.bing.com` hostuna ihtiyaç duyar. Sandbox'ta DNS çözülmediği için çalışmadı; OmniVoice bu ortamda çalıştığı için gerekmedi.
- **Hugging Face xet hatası** (`CAS Client Error`): `export HF_HUB_DISABLE_XET=1`.
- **skia-python** Linux'ta `libEGL.so.1` ister: `apt install libegl1 libgl1`.
- **Chromium yolu**: betik Playwright'ın kendi tarayıcısını kullanır. Elle kurulu bir Chrome kullanacaksan `CHROME_PATH=/yol/chrome` ver.
- **GPU yoksa** WebGL, SwiftShader (yazılım) ile çalışır. Kare başına yaklaşık 0,5 sn. GTAO ve bloom kapalı tutuldu.
- **Ses robotik**: Piper tek bir Türkçe model. Daha doğal ses için OmniVoice veya ücretli bir TTS.
- **Git push**: bu repo GitHub App olmadan push edilemiyor (403). Org admin'in Claude GitHub App'i kurması gerekir.

## 8. Başka bir Claude oturumuna verilecek prompt

Aşağıdaki bloğu yeni bir Claude Code oturumuna yapıştır. Repo klonlu olmalı.

```
Bu repo bir Shorts video hattı. Görevin: makinede kurulumu tamamlamak ve Pisa videosunu yeniden üretebilir hâle getirmek.

1. KURULUM_NOTU.md ve kurulum.sh'i oku.
2. Önce `bash kurulum.sh` çalıştır. Hata çıkarsa hatayı oku, düzelt, tekrar dene. Kurulamayan paketi ve nedenini bana yaz.
3. Denetim: python paketleri içe aktarılıyor mu, voices/tr_TR-dfki-medium.onnx var mı, pisa/node_modules/three var mı.
4. Sonra KURULUM_NOTU.md bölüm 5'teki sırayı çalıştır. Önce kısa bir test (pisa/tts.py'nin ilk satırı), sonra tam üretim.
5. OmniVoice istersen bölüm 6'yı uygula; GPU yoksa bunu bana söyle, Piper ile devam et.

Kurallar:
- Onay isteme, sadece kritik ve geri alınamaz işlerde dur (dosya silme, repoya push).
- Ses tonunu, ağız uyumunu ve müziği duyamazsın. Bunları "sabah dinle" diye not et, uydurma.
- Rakamları ve kaynakları değiştirme; kurgu ile gerçek ayrı.
- Her adımın sonunda tek satır durum yaz: tamam, uyarı ya da hata.
```

## 9. Kontrol listesi
- [ ] `bash kurulum.sh` hatasız bitti
- [ ] `source .venv/bin/activate && python -c "import piper, faster_whisper, playwright, skia"` çalışıyor
- [ ] `echo "Merhaba" | piper -m voices/tr_TR-dfki-medium.onnx -f test.wav` ses dosyası üretiyor (test.wav'ı sil)
- [ ] `cd pisa && python tts.py` 16-19 dosya üretiyor
- [ ] Kayıt ve birleştirme sonunda MP4 1080x1920, 30 fps, 60 sn
