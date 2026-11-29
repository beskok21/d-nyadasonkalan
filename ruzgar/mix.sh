#!/bin/bash
# Anlatım (yalnız tek doğrusal kazanç) + müzik (konuşmada kısılır) + efekt -> -14 LUFS, tepe -1,5 dBFS
# Konuşma ham -21,5 LUFS; müzik ve efekt konuşmadan >=12 dB altında kalacak şekilde ayarlı.
set -e; cd "$(dirname "$0")"
M=${MG:-0.22}; S=${SG:-0.25}; G=${GAIN:-7.5}; LIM=${LIM:-0.82}
ffmpeg -v error -y -i audio/voice.wav -i audio/music.wav -i audio/sfx.wav -filter_complex \
"[0:a]aresample=48000,asplit=2[v][vs];[1:a]volume=${M}[m];[m][vs]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=400[md];[2:a]volume=${S}[s];[v][md][s]amix=inputs=3:normalize=0,volume=${G}dB,aresample=192000,alimiter=limit=${LIM}:attack=1:release=60:level=false,aresample=48000[a]" \
-map "[a]" -c:a pcm_s16le out/mix.wav
ffmpeg -nostats -i out/mix.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tail -2
