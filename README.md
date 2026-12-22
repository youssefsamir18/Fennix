# SysPet - Fennix, the fennec fox that lives in your computer
Operating Systems, Project 12. Pure bash + awk + HTML/CSS/JS. No Python, no Docker.

| Part | Owner | Branch | Notes |
|---|---|---|---|
| Senses `collector/collect.sh` | | senses | |
| Face `web/`, README | | face | |
| Brain `brain/brain.sh` | | brain | |
| Guard ears `guard/guard.sh` | | guard-ears | |

## Run (Ubuntu / Kali / WSL / VM)
```
./start.sh          # use: sudo ./start.sh  to enable the failed-login check
```
Then open `web/index.html` in a browser (it opens automatically if xdg-open exists). Ctrl+C stops everything. Report: `web/report.html`.
The scripts write `web/data/*.js`; the page reloads them every 3 s, so no web server is needed. All thresholds live in `config/thresholds.conf`.

## Make the pet change mood
tired: `yes > /dev/null &` (then `kill %1`) · hungry: `fallocate -l 5G big.tmp` or lower `DISK_HUNGRY` · feverish: lower `ZOMBIE_FEVER`/`TEMP_FEVER` · scared: change a watched file (`/etc/hosts`) or open a port (`nc -l 9999`) · worried: rising CPU/disk trend · sleeping: leave it idle 3 min.

## Live-change hints
new mood: `decide()`, `SAYS`, `COL`, `HINT` in `web/app.js` + a new `mood-xxx` face (eyes, mouth, ears) in `web/index.html` and `web/style.css` · interval: `INTERVAL` in the conf · new metric: `collect.sh` + `rows()` in `web/lib.js` + `METRICS` · sleeps after midnight: `decide()`.

## Still yours to do
Stress diary with screenshots (every member, `evidence/stress-diary/stress.sh`), 3 bug stories, decision log, your own thresholds, creature registration, 15+ commits over 3+ weeks with reviewed pull requests, and understanding every line.

## Meet Fennix
Fennix is a fennec fox with enormous ears and a dark green scarf with an orange sun badge. He is drawn as one SVG inside `web/index.html`.
`app.js` decides the mood from the real numbers in `decide()` and only sets a class such as `mood-tired` on the SVG; `web/style.css` shows the matching eyes, mouth, eyebrows, ear pose and animation.

| Mood | When (see `config/thresholds.conf`) | Fennix looks like |
|---|---|---|
| happy | everything below the warning levels | big sparkling eyes, open smile, bouncing, fast tail |
| tired | CPU or load too high | half-closed eyes, ears drooping, head down |
| hungry | disk almost full | looks down at an empty tummy, tongue licking, empty bowl |
| feverish | temperature or zombie processes too high | red cheeks, dizzy eyes, sweat drops, steam |
| scared | the guard found something (last 5 min) | huge eyes, ears straight up, shivering, "!" marks |
| worried | the brain predicts trouble in 30 min | uneven eyes, ears tilted, head tilted, "?" mark |
| sleeping | CPU idle for 36 samples | closed eyes, curled body, floating ZZZ |

To see a face without stressing the computer (for a demo) click a mood card on the page, or open `web/index.html?mood=scared`. The real mood is used the rest of the time.
