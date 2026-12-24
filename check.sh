#!/bin/sh
# Everything that must pass before a change lands. Needs blood.
set -eu
cd "$(dirname "$0")"
blood check
blood test
# The slow ones run side by side.
blood test --fuzz 10s & fuzz=$!
blood test --seeds 2000 --engine native -k "damaged pages" & sweep=$!
blood test --seeds 2000 --engine native -k "damaged layouts" & drawn=$!
blood test --seeds 2000 --engine native -k "damaged pictures" & seen=$!
blood build -o leech
wait $fuzz
wait $sweep
wait $drawn
wait $seen
# Exit 1 only means the page asks for something not supported yet, which the output names.
mkdir -p bench/out
for page in bench/pages/*.html bench/more/*.html; do
    ./leech check "$page" || [ $? -eq 1 ]
    ./leech check "$page" 1200 900 bench/fonts || [ $? -eq 1 ]
    ./leech render "$page" bench/out/check.png 1200 900 bench/fonts || [ $? -eq 1 ]
done
