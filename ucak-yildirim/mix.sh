#!/bin/bash
# konuşma + (konuşma altında kısılan) müzik + tık-tık + efekt -> ~-14 LUFS, tepe <= -1.5 dB, 40 sn
set -e; cd "$(dirname "$0")"
M=${MG:-0.16}; T=${TG:-0.10}; S=${SG:-0.085}; G=${GAIN:-6.8}
ffmpeg -v error -y -i audio/voice.wav -i audio/music.wav -i audio/ticks.wav -i audio/sfx.wav -filter_complex \
"[0:a]aresample=48000,acompressor=threshold=0.1:ratio=3:attack=5:release=90:makeup=2,asplit=2[v][vs];[1:a]volume=${M}[m];[m][vs]sidechaincompress=threshold=0.02:ratio=4:attack=15:release=300[md];[2:a]volume=${T}[tk];[3:a]volume=${S}[s];[v][md][tk][s]amix=inputs=4:normalize=0,apad=whole_dur=42,volume=${G}dB,aresample=192000,alimiter=limit=0.79:attack=1:release=60:level=false,aresample=48000[a]" \
-t 40 -map "[a]" -c:a pcm_s16le out/mix.wav
ffmpeg -nostats -i out/mix.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tail -2
