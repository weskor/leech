#!/bin/sh
# Everything that must pass before a change lands. Needs blood.
set -eu
cd "$(dirname "$0")"
blood check
blood test
# The slow ones run side by side.
blood test --fuzz 10s & fuzz=$!
blood test --seeds 2000 --engine native -k "damaged pages" & sweep=$!
blood build -o leech
wait $fuzz
wait $sweep
# Exit 1 only means the page asks for something not supported yet, which the output names.
for page in bench/pages/*.html; do ./leech check "$page" || [ $? -eq 1 ]; done
