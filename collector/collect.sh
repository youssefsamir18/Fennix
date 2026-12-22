#!/bin/bash
# SENSES: one log line every INTERVAL seconds -> web/data/history.csv
# Format: ts|cpu|load|mem|disk|temp|zombies   (temp = NA in a VM)
ROOT=$(cd "$(dirname "$0")/.." && pwd); . "$ROOT/config/thresholds.conf"
DATA=$ROOT/web/data; mkdir -p "$DATA"; INTERVAL=${TEST_INTERVAL:-$INTERVAL}
H=$DATA/history.csv; A=$DATA/alerts.log
[ -f "$H" ] || echo "ts|cpu|load|mem|disk|temp|zombies" > "$H"
clean() { tr -d '`$\\"'; }

# thresholds for the web page
awk -F= '/^[A-Z_]+=[0-9.]+$/{printf "%s%s:%s",(n++?",":""),$1,$2}' "$ROOT/config/thresholds.conf" > "$DATA/cfg.tmp"
echo "window.CFG={$(cat "$DATA/cfg.tmp")};" > "$DATA/config.js"; rm -f "$DATA/cfg.tmp"

cpu_raw() { awk 'NR==1{t=0;for(i=2;i<=9;i++)t+=$i;print t, $5+$6;exit}' /proc/stat; }
export_js() {   # the web page reads plain .js files, so no web server is needed
  { echo 'window.RECENT=`'; head -n1 "$H"; tail -n 720 "$H" | grep -v '^ts'; echo '`;'
    echo 'window.ALERTS=`'; tail -n 30 "$A" 2>/dev/null | clean; echo '`;'; } > "$DATA/recent.tmp" \
    && mv "$DATA/recent.tmp" "$DATA/recent.js"
}
chk() {  # key mood message -> alert only when the condition STARTS
  cur+="$1 "; [[ "$prev" == *" $1 "* ]] || echo "$now|senses|$2|$3" >> "$A"
}

read -r t1 i1 <<< "$(cpu_raw)"; prev=" "; n=0
echo "[senses] sampling every ${INTERVAL}s -> $H"
while sleep "$INTERVAL"; do
  read -r t2 i2 <<< "$(cpu_raw)"
  dt=$((t2-t1)); di=$((i2-i1)); t1=$t2; i1=$i2
  cpu=$(( dt>0 ? 100*(dt-di)/dt : 0 ))
  load=$(cut -d' ' -f1 /proc/loadavg)
  mem=$(awk '/^MemTotal/{t=$2}/^MemAvailable/{a=$2}END{printf "%d",100*(t-a)/t}' /proc/meminfo)
  disk=$(df -P / | awk 'NR==2{gsub("%","",$5);print $5}')
  temp=NA
  for f in /sys/class/thermal/thermal_zone*/temp; do
    [ -r "$f" ] || continue
    v=$(( $(cat "$f" 2>/dev/null || echo 0) / 1000 ))
    [ "$temp" = NA ] || [ "$v" -gt "$temp" ] && temp=$v
  done
  zomb=$(grep -h '^State:' /proc/[0-9]*/status 2>/dev/null | grep -c 'zombie')
  now=$(date +%s)
  echo "$now|$cpu|$load|$mem|$disk|$temp|$zomb" >> "$H"

  cur=" "
  (( cpu >= CPU_TIRED )) && chk cpu tired "CPU at ${cpu}%"
  awk -v a="$load" -v b="$LOAD_TIRED" 'BEGIN{exit !(a>=b)}' && chk load tired "load average ${load}"
  (( disk >= DISK_HUNGRY )) && chk disk hungry "disk ${disk}% full"
  [ "$temp" != NA ] && (( temp >= TEMP_FEVER )) && chk temp feverish "temperature ${temp}C"
  (( zomb >= ZOMBIE_FEVER )) && chk zomb feverish "${zomb} zombie processes"
  prev=$cur
  export_js
  # keep about 24 hours of history
  if (( ++n % 500 == 0 )); then { head -n1 "$H"; tail -n 17280 "$H" | grep -v '^ts'; } > "$H.tmp" && mv "$H.tmp" "$H"; fi
done
