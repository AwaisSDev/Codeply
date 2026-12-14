#!/bin/bash
cd /tmp/claude-0/s/574519444484/scratchpad/yv
B=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
P='{"fps":60,"shotdir":"shots60"}'
for r in "0-1750:a" "1751-3501:b" "3502-5252:c" "5253-7001:d"; do
  fr=${r%%:*}; tag=${r##*:}
  [ -f out/p60_$tag.mp4 ] && continue
  npx remotion render src/index.ts YuneLaunch out/p60_${tag}.tmp.mp4 --frames=$fr --props="$P" --concurrency=3 --codec=h264 --crf=16 --timeout=120000 --browser-executable=$B || exit 1
  mv out/p60_${tag}.tmp.mp4 out/p60_$tag.mp4
done
printf "file 'p60_a.mp4'\nfile 'p60_b.mp4'\nfile 'p60_c.mp4'\nfile 'p60_d.mp4'\n" > out/p60.txt
ffmpeg -v error -y -f concat -safe 0 -i out/p60.txt -c copy out/video60.mp4 || exit 1
ffmpeg -v error -y -i out/video60.mp4 -i /tmp/claude-0/s/574519444484/scratchpad/audio2/mix_final.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart out/yune-launch-final-60fps.mp4 && echo RENDER_DONE
