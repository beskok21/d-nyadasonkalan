#!/usr/bin/env bash
# Kodlu Masal1 video hattı kurulumu (Ubuntu / Debian). Tekrar çalıştırmak güvenli.
# Kullanım: bash kurulum.sh        İsteğe bağlı: CHROME_PATH=/yol/chrome bash kurulum.sh
# Ayrıntılar ve OmniVoice kurulumu için KURULUM_NOTU.md dosyasına bak.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
MISSING=0
ok()   { echo "  [tamam] $*"; }
warn() { echo "  [uyarı] $*"; MISSING=1; }

SUDO=""; [ "$(id -u)" -ne 0 ] && SUDO="sudo"

echo "== 1/6 Sistem paketleri"
if command -v apt-get >/dev/null 2>&1; then
  $SUDO apt-get update -qq
  $SUDO apt-get install -y -qq ffmpeg libegl1 libgl1 python3 python3-venv python3-pip curl unzip ca-certificates
  ok "apt paketleri kuruldu"
else
  warn "apt-get yok. Elle kur: ffmpeg, libEGL, libGL, python3 (3.10+), python3-venv, curl"
fi
command -v ffmpeg >/dev/null && ok "ffmpeg: $(ffmpeg -version | head -1 | cut -d' ' -f1-3)" || warn "ffmpeg bulunamadı"

echo "== 2/6 Node.js (three.js için npm)"
if command -v npm >/dev/null 2>&1; then
  ok "npm: $(npm -v) / node: $(node -v)"
else
  warn "npm yok. Node 22 kur (https://nodejs.org) sonra bu betiği tekrar çalıştır"
fi

echo "== 3/6 Python sanal ortamı (.venv) ve paketler"
python3 -c 'import sys; assert sys.version_info >= (3, 10), sys.version' \
  && ok "python: $(python3 -V)" || warn "Python 3.10+ gerekli"
if [ ! -d .venv ]; then python3 -m venv .venv; fi
# shellcheck disable=SC1091
. .venv/bin/activate
pip install -q -U pip
pip install -q numpy pillow faster-whisper piper-tts playwright skia-python edge-tts
ok "pip paketleri: numpy, pillow, faster-whisper, piper-tts, playwright, skia-python, edge-tts"
# Chromium: CHROME_PATH verilmediyse Playwright'ın kendi tarayıcısı
if [ -z "${CHROME_PATH:-}" ]; then python -m playwright install chromium && ok "Playwright Chromium kuruldu"; else ok "CHROME_PATH kullanılacak: $CHROME_PATH"; fi
# Sandbox'ta Hugging Face xet hatası veriyordu; gerekirse aç
# export HF_HUB_DISABLE_XET=1

echo "== 4/6 Ses modeli (Piper, Türkçe, dfki medium)"
mkdir -p voices
B=https://huggingface.co/rhasspy/piper-voices/resolve/main/tr/tr_TR/dfki/medium
[ -s voices/tr_TR-dfki-medium.onnx ] || curl -fsSL -o voices/tr_TR-dfki-medium.onnx "$B/tr_TR-dfki-medium.onnx"
[ -s voices/tr_TR-dfki-medium.onnx.json ] || curl -fsSL -o voices/tr_TR-dfki-medium.onnx.json "$B/tr_TR-dfki-medium.onnx.json"
ok "voices/tr_TR-dfki-medium.onnx"

echo "== 5/6 Fontlar (Anton: dolap/sahne başlıkları; Poppins Bold: altyazı)"
mkdir -p build/fonts pisa/web
GF=https://raw.githubusercontent.com/google/fonts/main/ofl
[ -s build/fonts/Anton-Regular.ttf ] || curl -fsSL -o build/fonts/Anton-Regular.ttf "$GF/anton/Anton-Regular.ttf"
[ -s build/fonts/Poppins-Bold.ttf ] || curl -fsSL -o build/fonts/Poppins-Bold.ttf "$GF/poppins/Poppins-Bold.ttf"
cp -n build/fonts/Poppins-Bold.ttf pisa/web/Poppins-Bold.ttf 2>/dev/null || true
ok "build/fonts ve pisa/web/Poppins-Bold.ttf"

echo "== 6/6 Pisa 3D sahnesi: three.js 0.169.0"
if [ ! -f pisa/package.json ]; then (cd pisa && npm init -y >/dev/null); fi
if command -v npm >/dev/null 2>&1; then (cd pisa && npm i -s three@0.169.0) && ok "pisa/node_modules/three"; fi

echo
echo "== Denetim"
python -c "import numpy, PIL, faster_whisper, piper, playwright, skia; print('  [tamam] python paketleri içe aktarılıyor')" \
  || warn "bir python paketi içe aktarılamadı (kurulumu tekrar dene)"
[ -d pisa/node_modules/three ] && ok "three.js hazır" || warn "three.js eksik"
[ -s voices/tr_TR-dfki-medium.onnx ] && ok "ses modeli hazır" || warn "ses modeli eksik"

echo
echo "OmniVoice: bu betik kurmaz (Python 3.12, CUDA GPU veya Apple Silicon, ~3,3 GB model gerekir)."
echo "Kurulum adımları KURULUM_NOTU.md içinde, 'OmniVoice' bölümünde."
if [ "$MISSING" -eq 0 ]; then
  echo; echo "Kurulum tamam. Hat için: source .venv/bin/activate && cd pisa && python tts.py"
else
  echo; echo "Bazı adımlarda uyarı var; yukarıdaki satırlara bak."
  exit 1
fi
