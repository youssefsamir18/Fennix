#!/bin/bash
# Run once by the team lead. Then each member works ONLY in their own branch and merges by pull request.
git init -b main && git add . && git commit -m "chore: project skeleton"
for b in senses face brain guard-ears; do git branch "$b"; done
