#!/bin/bash
# Run ONE experiment and log the commands and times. Usage: ./stress.sh cpu|disk|mem
# Then screenshot the pet (username + hostname visible) and copy the matching lines from web/data/history.csv
OUT="$(dirname "$0")/$(whoami)-diary.md"
log(){ echo "- $(date '+%F %T') $*" | tee -a "$OUT"; }
case $1 in
  cpu)  log "CMD yes > /dev/null &  (2 min)"; yes > /dev/null & P=$!; sleep 120; kill $P; log "killed yes (pid $P)";;
  disk) log "CMD fallocate -l 1G big.tmp  (use a bigger size, or lower DISK_HUNGRY, so the pet gets hungry)"
        fallocate -l 1G big.tmp; sleep 120; rm -f big.tmp; log "deleted big.tmp";;
  mem)  log "CMD hold ~300MB in a bash variable (2 min)"; x=$(head -c 300000000 /dev/zero | tr '\0' x); sleep 120; unset x; log "memory released";;
  *)    echo "usage: $0 cpu|disk|mem"; exit 1;;
esac
