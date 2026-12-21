#!/bin/bash
# Starts the whole pet: senses + brain + guard ears. Open web/index.html in your browser. Ctrl+C stops everything.
cd "$(dirname "$0")" && mkdir -p web/data
trap 'kill $(jobs -p) 2>/dev/null; echo; echo "SysPet stopped."' EXIT INT TERM
./collector/collect.sh & ./brain/brain.sh & ./guard/guard.sh &
sleep 2; echo "Open: file://$PWD/web/index.html"
command -v xdg-open >/dev/null && xdg-open "web/index.html" >/dev/null 2>&1
wait
