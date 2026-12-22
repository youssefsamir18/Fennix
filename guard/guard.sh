#!/bin/bash
# GUARD (Fennix's big ears): 4 checks on this machine. A finding -> alerts.log + guard.js -> the pet gets scared.
ROOT=$(cd "$(dirname "$0")/.." && pwd); . "$ROOT/config/thresholds.conf"
DATA=$ROOT/web/data; mkdir -p "$DATA"; GUARD_EVERY=${TEST_GUARD_EVERY:-$GUARD_EVERY}
AUTH=${AUTH_LOG:-/var/log/auth.log}; WATCH=${WATCH_FILES:-"/etc/passwd /etc/hosts /etc/ssh/sshd_config"}
declare -A hash seen
echo "window.GUARD=null;" > "$DATA/guard.js"

event() {
  local now msg; now=$(date +%s); msg=$(echo "$1" | tr -d '`$\\"')
  echo "$now|guard|scared|$msg" >> "$DATA/alerts.log"
  echo "window.GUARD={\"ts\":$now,\"msg\":\"$msg\"};" > "$DATA/guard.tmp" && mv "$DATA/guard.tmp" "$DATA/guard.js"
  echo "[guard] $msg"
}
ports() { ss -tuln 2>/dev/null | awk 'NR>1{n=split($5,a,":");print a[n]}' | sort -u; }
fails() { local c; c=$(grep -cE 'Failed password|authentication failure' "$AUTH" 2>/dev/null); echo "${c:-0}"; }

base=$(ports); lf=$(fails)                                    # what is normal right now
for f in $WATCH; do [ -r "$f" ] && hash[$f]=$(sha256sum "$f" | cut -d' ' -f1); done
[ -r "$AUTH" ] || echo "[guard] cannot read $AUTH (try: sudo ./start.sh) - failed-login check is off"
echo "[guard] watching ports, processes, logins and: $WATCH"

while sleep "$GUARD_EVERY"; do
  # 1. failed logins
  nf=$(fails); (( nf > lf )) && event "$((nf-lf)) failed login attempt(s)"; lf=$nf
  # 2. new listening ports
  for p in $(comm -13 <(echo "$base") <(ports)); do
    [ -z "${seen[$p]}" ] && seen[$p]=1 && event "new listening port $p"
  done
  # 3. unknown high-CPU process
  while read -r pid cpu age comm; do
    cpu=${cpu%.*}; (( cpu >= GUARD_CPU )) || continue
    [[ " $ALLOW_PROCS " == *" $comm "* ]] && continue
    [ -z "${seen[p$pid]}" ] && seen[p$pid]=1 && event "unknown process $comm (pid $pid) using ${cpu}% CPU"
  done < <(ps -eo pid=,pcpu=,etimes=,comm= --sort=-pcpu | awk '$3>=10' | head -3)
  # 4. changed files
  for f in $WATCH; do
    [ -r "$f" ] || continue
    h=$(sha256sum "$f" | cut -d' ' -f1)
    [ "${hash[$f]}" != "$h" ] && { event "file changed: $f"; hash[$f]=$h; }
  done
done
