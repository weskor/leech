#!/bin/sh
# Everything that must pass before a change lands. Needs blood.
set -eu
cd "$(dirname "$0")"
blood check
blood test
# The slow ones run side by side.
blood test --fuzz 10s -k "damaged input" & fuzz=$!
blood test --fuzz 10s -k "damaged values" & values=$!
blood test --seeds 2000 --engine native -k "damaged pages" & sweep=$!
drawn=
for from in 0 500 1000 1500; do blood test --seeds $from:500 --engine native -k "damaged layouts" & drawn="$drawn $!"; done
blood test --seeds 2000 --engine native -k "damaged pictures" & seen=$!
blood test --seeds 5000 --engine native -k "damaged substitutions" & shaped=$!
blood build -o leech
# Exit 1 only means the page asks for something not supported yet, which the output names.
mkdir -p bench/out
draw() {
    ./leech check "$1" || [ $? -eq 1 ] || return 1
    ./leech check "$1" 1200 900 bench/fonts || [ $? -eq 1 ] || return 1
    ./leech render "$1" "bench/out/check-$(basename "$1" .html).png" 1200 900 bench/fonts || [ $? -eq 1 ]
}
pages=
for page in bench/pages/*.html bench/more/*.html; do draw "$page" & pages="$pages $!"; done
for job in $pages $fuzz $values $sweep $drawn $seen $shaped; do wait "$job"; done
