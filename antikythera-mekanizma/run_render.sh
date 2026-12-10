#!/bin/bash
# 4 dilimde paralel kayıt -> concat -> mux
set -e; cd "$(dirname "$0")"; export CHROME_PATH=/usr/bin/google-chrome
URL="http://127.0.0.1:8765/antikythera-mekanizma/web/index.html?mode=film"; TOT=1140; Q=$((TOT/4)); mkdir -p out
for k in 0 1 2 3; do s=$((k*Q)); e=$(((k+1)*Q)); [ $k -eq 3 ] && e=$TOT; nohup ../.venv/bin/python ../pagoda/tools/rec.py "$URL" out/p$k.mp4 --start $s --end $e --fps 30 > out/rec$k.log 2>&1 & done
wait
printf "file 'p0.mp4'\nfile 'p1.mp4'\nfile 'p2.mp4'\nfile 'p3.mp4'\n" > out/list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/list.txt -c copy out/video_silent.mp4
echo rec-done
