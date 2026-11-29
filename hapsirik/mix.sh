#!/bin/bash
# voice (linear gain only) + music ducked under voice + sfx -> loudness -14 LUFS, true peak <= -1.5 dB
set -e; cd "$(dirname "$0")"
V=${VG:-0.0}; M=${MG:-0.16}; S=${SG:-0.45}; G=${GAIN:-0.0}
ffmpeg -v error -y -i audio/voice.wav -i audio/music.wav -i audio/sfx.wav -filter_complex \
"[0:a]aresample=48000,volume=${V}dB,asplit=2[v][vs];[1:a]volume=${M}[m];[m][vs]sidechaincompress=threshold=0.02:ratio=5:attack=15:release=350[md];[2:a]volume=${S}[s];[v][md][s]amix=inputs=3:normalize=0,apad=whole_dur=75.3,volume=${G}dB,aresample=192000,alimiter=limit=0.80:attack=1:release=60:level=false,aresample=48000[a]" \
-t 75.3 -map "[a]" -c:a pcm_s16le out/mix.wav
ffmpeg -nostats -i out/mix.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tail -2
