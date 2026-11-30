#!/usr/bin/env bash
# Reproducible local verification of the submitted entry.
# Prints the run times, the determinism check and the official scorer's scores.json.
set -euo pipefail
KIT="${KIT:?set KIT to the unpacked kit directory}"
REPO="${REPO:-$(cd "$(dirname "$0")" && pwd)}"
OUT=$(mktemp -d)
cd "$REPO"
start=$(date +%s%N)
MAKEFUN_INPUT_DIR="$KIT/practice/input" MAKEFUN_OUTPUT_DIR="$OUT/run1" node main.ts
end=$(date +%s%N)
echo "run 1: $(( (end-start)/1000000 )) ms of the 60000 ms wall"
MAKEFUN_INPUT_DIR="$KIT/practice/input" MAKEFUN_OUTPUT_DIR="$OUT/run2" node main.ts
if diff -r "$OUT/run1" "$OUT/run2" >/dev/null; then echo 'determinism: two executions byte-identical'; else echo 'determinism: FAILED'; exit 1; fi
MAKEFUN_OUTPUT_DIR="$OUT/run1" MAKEFUN_REFERENCE_DIR="$KIT/practice/reference" MAKEFUN_SCORES_DIR="$OUT/scores" node "$KIT/program/scorer/score.ts"
echo 'scores.json:'
cat "$OUT/scores/scores.json"
echo
rm -rf "$OUT"
