#!/bin/bash
# BRAIN: moving average + least-squares trend of the last BRAIN_WINDOW samples -> mood in 30 minutes
ROOT=$(cd "$(dirname "$0")/.." && pwd); . "$ROOT/config/thresholds.conf"
DATA=$ROOT/web/data; mkdir -p "$DATA"; H=$DATA/history.csv; INTERVAL=${TEST_INTERVAL:-$INTERVAL}
BRAIN_EVERY=${TEST_BRAIN_EVERY:-$BRAIN_EVERY}; last=ok
echo "window.BRAIN=null;" > "$DATA/brain.js"
while true; do
  if [ -f "$H" ]; then
    IFS='|' read -r n mood reason < <(tail -n "$BRAIN_WINDOW" "$H" | awk -F'|' \
      -v ct="$CPU_TIRED" -v dh="$DISK_HUNGRY" -v iv="$INTERVAL" '
      function slope(a,n,  i,sx,sy,sxx,sxy,den){
        for(i=1;i<=n;i++){sx+=i;sy+=a[i];sxx+=i*i;sxy+=i*a[i]}
        den=n*sxx-sx*sx; return den ? (n*sxy-sx*sy)/den : 0 }
      function clamp(v){return v<0?0:(v>100?100:v)}
      $1 ~ /^[0-9]+$/ {n++; c[n]=$2; d[n]=$5}
      END{
        if(n<12){printf "%d|learning|not enough history yet (%d samples)\n",n,n; exit}
        steps=1800/iv
        for(i=n-11;i<=n;i++){ac+=c[i];ad+=d[i]}; ac/=12; ad/=12
        sc=slope(c,n); sd=slope(d,n)
        pc=clamp(ac+sc*steps); pd=clamp(ad+sd*steps)
        r=sprintf("CPU avg %.0f%% trend %+.2f%%/min -> %.0f%% in 30 min; disk %.0f%% -> %.0f%%",ac,sc*60/iv,pc,ad,pd)
        mo="ok"
        if(sc>0&&pc>=ct){mo="worried"; r=r" (CPU will pass "ct"%)"}
        else if(sd>0&&pd>=dh){mo="worried"; r=r" (disk will pass "dh"%)"}
        printf "%d|%s|%s\n",n,mo,r }')
    now=$(date +%s)
    echo "window.BRAIN={\"ts\":$now,\"mood\":\"$mood\",\"reason\":\"$reason\"};" > "$DATA/brain.tmp" && mv "$DATA/brain.tmp" "$DATA/brain.js"
    echo "[brain] $(date +%T) $mood: $reason"
    [ "$mood" = worried ] && [ "$last" != worried ] && echo "$now|brain|worried|$reason" >> "$DATA/alerts.log"
    last=$mood
  fi
  sleep "$BRAIN_EVERY"
done
