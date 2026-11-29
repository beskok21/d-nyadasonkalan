#!/usr/bin/env bash
# Kodlu Masal1 video hattı kurulumu (Ubuntu/Debian, macOS). Tekrar çalıştırmak güvenli.
#   bash kurulum.sh                      # CPU torch (GPU yoksa)
#   TORCH=cu128 bash kurulum.sh          # NVIDIA GPU (CUDA 12.8)
#   TORCH=mps   bash kurulum.sh          # Apple Silicon
#   SKIP_MODEL=1 bash kurulum.sh         # OmniVoice modelini (3,1 GB) indirme
#   CHROME_PATH=/yol/chrome bash kurulum.sh   # hazır Chromium kullan (playwright install atlanır)
# Ayrıntılar: KURULUM_NOTU.md
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"; cd "$ROOT"
TORCH="${TORCH:-cpu}"; WARN=0
ok()   { echo "  [tamam] $*"; }
warn() { echo "  [uyarı] $*"; WARN=1; }
SUDO=""; [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null && SUDO="sudo"
# Hugging Face "xet" indirmesi bazı ağlarda takılıyor; kapalı tut
export HF_HUB_DISABLE_XET=1
export HF_HOME="${HF_HOME:-$ROOT/models/hf}"

echo "== 1/7 Sistem paketleri (FFmpeg dahil)"
if command -v apt-get >/dev/null 2>&1; then
  $SUDO apt-get update -qq && $SUDO apt-get install -y -qq ffmpeg libegl1 libgl1 libsndfile1 curl unzip ca-certificates python3-venv
elif command -v brew >/dev/null 2>&1; then
  brew install ffmpeg libsndfile node
else
  warn "apt/brew yok: ffmpeg, libsndfile'ı elle kur (FFmpeg yoksa aşağıda static-ffmpeg denenir)"
fi

echo "== 2/7 Node.js"
if command -v node >/dev/null 2>&1; then ok "node $(node -v) / npm $(npm -v)"; else warn "Node 22 yok (https://nodejs.org). Kurup tekrar çalıştır"; fi

echo "== 3/7 Python 3.12 venv (.venv)"
if ! command -v uv >/dev/null 2>&1; then python3 -m pip install -q --user uv 2>/dev/null || curl -LsSf https://astral.sh/uv/install.sh | sh; export PATH="$HOME/.local/bin:$PATH"; fi
if [ ! -d .venv ]; then uv venv --python 3.12 .venv; fi
# shellcheck disable=SC1091
. .venv/bin/activate; ok "$(python -V)"
export UV_HTTP_TIMEOUT=600

echo "== 4/7 PyTorch ($TORCH)"
case "$TORCH" in
  cpu)   uv pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu ;;
  cu128) uv pip install torch torchaudio --index-url https://download.pytorch.org/whl/cu128 ;;
  mps)   uv pip install torch torchaudio ;;
  *)     warn "TORCH=cpu|cu128|mps olmalı"; exit 1 ;;
esac
ok "torch kuruldu"

echo "== 5/7 Python paketleri"
uv pip install omnivoice faster-whisper playwright numpy scipy soundfile librosa pillow static-ffmpeg
ok "omnivoice, faster-whisper, playwright, numpy, scipy, soundfile, librosa, pillow, static-ffmpeg"
# FFmpeg hâlâ yoksa (brew/apt olmadan) static-ffmpeg indirir
if ! command -v ffmpeg >/dev/null 2>&1; then python -c "import static_ffmpeg; static_ffmpeg.add_paths()" && warn "FFmpeg static-ffmpeg ile geldi; her oturumda: python -c 'import static_ffmpeg; static_ffmpeg.add_paths()'"; fi
command -v ffmpeg >/dev/null && ok "$(ffmpeg -version | head -1 | cut -d' ' -f1-3)"
if [ -z "${CHROME_PATH:-}" ]; then python -m playwright install chromium && ok "Playwright Chromium"; else ok "CHROME_PATH=$CHROME_PATH (playwright install atlandı)"; fi

echo "== 6/7 npm: three.js 0.169.0 ve @fontsource/poppins"
[ -f package.json ] || npm init -y >/dev/null
npm i -s three@0.169.0 @fontsource/poppins && ok "node_modules/three, node_modules/@fontsource/poppins"

echo "== 7/7 OmniVoice modeli (k2-fsa/OmniVoice, ~3,1 GB)"
if [ -z "${SKIP_MODEL:-}" ]; then
  python - <<'PY'
from huggingface_hub import snapshot_download
print("   ", snapshot_download("k2-fsa/OmniVoice"))
PY
  ok "model önbellekte ($HF_HOME)"
else ok "SKIP_MODEL: model indirilmedi"; fi

echo; echo "== Denetim"
python - <<'PY' || WARN=1
import importlib
bad=[]
for m in ['torch','torchaudio','omnivoice','faster_whisper','playwright','numpy','scipy','soundfile','librosa','PIL']:
    try: importlib.import_module(m)
    except Exception as e: bad.append((m,str(e)[:80]))
print('  [tamam] tüm python paketleri içe aktarıldı' if not bad else f'  [uyarı] eksik: {bad}')
raise SystemExit(1 if bad else 0)
PY
[ -d node_modules/three ] && ok "three.js" || warn "three.js eksik"
[ -d node_modules/@fontsource/poppins ] && ok "@fontsource/poppins" || warn "@fontsource/poppins eksik"

echo
echo "Hızlı deneme (CPU'da ~10 sn):  source .venv/bin/activate && HF_HUB_DISABLE_XET=1 HF_HOME=$HF_HOME python ov_test/test.py"
if [ "$WARN" -eq 0 ]; then echo "Kurulum tamam."; else echo "Bazı adımlarda uyarı var."; exit 1; fi
