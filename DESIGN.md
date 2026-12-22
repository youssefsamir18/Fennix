# DESIGN.md - Fennix (edit: every value must come from YOUR measurements)
## A. Log format
`web/data/history.csv`, pipe separated with a header: `ts|cpu|load|mem|disk|temp|zombies`
(ts = unix seconds, % for cpu/mem/disk, 1-min load, temp in C or `NA` in a VM, zombie count). Pipes never appear in numbers and awk reads it with `-F'|'`.
## B. Thresholds (config/thresholds.conf) - REPLACE using your stress diary
| Mood | Rule | Value | Why (your measurement) |
|---|---|---|---|
| tired | CPU % or load | 70 / 4 | TODO "our CPU idles at __%, `yes` makes it __%" |
| hungry | disk used % | 85 | TODO |
| feverish | temp C or zombies | 75 / 5 | TODO |
| sleeping | CPU < 5% for 36 samples | 5 / 36 | TODO |
| scared | guard event in last 300 s | 300 | TODO |
Priority: scared > feverish > hungry > tired > worried > sleeping > happy.
## C. Personality
Fennix, a curious fennec fox with huge ears who talks in short, cheerful sentences. Habit: TODO. His ears show the mood (up = scared, drooping = tired, tilted = worried) and his eyes change with every state. The seven faces are SVG drawings in `web/index.html`, styled in `web/style.css`.
## D. Extra metric
Zombie processes (`State: Z` in `/proc/*/status`) -> feverish at >= 5. TODO: why you chose it.
## E. Report style
`web/report.html`: SVG chart of CPU/memory/disk, min/avg/max table, alert table, print-friendly CSS.
## Brain
Moving average of the last 12 samples + least-squares slope of the last 120 samples. Prediction = average + slope x (1800 s / interval), limited to 0-100.
"Worried" only if the slope is rising AND the prediction crosses the tired/hungry threshold. TODO (your words): test on your stress diary and explain why it fits.
