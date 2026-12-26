#!/bin/sh
# Everything that must pass before a change lands. Needs blood and a C compiler.
set -eu
cd "$(dirname "$0")"
mkdir -p bench/out
# Two test builds that write the same object at once can spoil it for each other. That is the compiler's, so only then it is tried once more.
sweep() {
    said=$(mktemp); how=0
    blood test "$@" > "$said" 2>&1 || how=$?
    if [ $how -ne 0 ] && grep -q 'unreadable ELF input' "$said"; then how=0; blood test "$@" > "$said" 2>&1 || how=$?; fi
    cat "$said"; rm -f "$said"
    return $how
}
# What is made from comments has to be made again after a change.
sh bench/dom.sh check
perl bench/natives.pl | cmp - js/natives.blood
blood check
blood test
# The slow ones run side by side.
sweep --fuzz 10s -k "damaged input" & fuzz=$!
sweep --fuzz 10s -k "damaged values" & values=$!
sweep --seeds 2000 --engine native -k "damaged pages" & sweep=$!
drawn=
for from in 0 500 1000 1500; do sweep --seeds $from:500 --engine native -k "damaged layouts" & drawn="$drawn $!"; done
sweep --seeds 2000 --engine native -k "damaged labels" & labels=$!
sweep --seeds 2000 --engine native -k "damaged pictures" & seen=$!
sweep --seeds 5000 --engine native -k "damaged substitutions" & shaped=$!
sweep --seeds 5000 --engine native -k "damaged places" & placed=$!
sweep --seeds 5000 --engine native -k "damaged fonts" & fonts=$!
sweep --seeds 5000 --engine native -k "damaged Brotli" & brotli=$!
# In three groups: all at once they take over 14 GB of memory.
for job in $fuzz $values $sweep $drawn $labels $seen $shaped $placed $fonts $brotli; do wait "$job"; done
sweep --seeds 5000 --engine native -k "damaged markup" & markup=$!
sweep --seeds 1000 --engine native -k "damaged shadows" & shadows=$!
moved=
for name in films animations profiles; do sweep --seeds 2000 --engine native -k "damaged $name" & moved="$moved $!"; done
sweep --seeds 3000 --engine native -k "damaged scripts" & scripts=$!
sweep wasm --seeds 5000 --engine native -k "damaged modules" & modules=$!
sweep --seeds 500 --engine native -k "damaged live pages" & lived=$!
sweep --seeds 100 --engine native -k "workers in any order" & hired=$!
sweep --seeds 300 --engine native -k "damaged drawings on a canvas" & inked=$!
sweep --seeds 1500 --engine native -k "damaged motion" & shaken=$!
for job in $markup $shadows $moved $scripts $modules $lived $hired $inked $shaken; do wait "$job"; done
sweep --seeds 200 --engine native -k "frames that only paint" & tinted=$!
# Styles that are shared, and pages that scripts change, beside the same worked out from nothing.
sweep --seeds 1000 --engine native -k "styles that are shared" & shared=$!
sweep --seeds 200 --engine native -k "a page changed by scripts" & changed=$!
sweep --seeds 200 --engine native -k "a changed page has nothing" & left=$!
blood build -o leech
# The library, called from C: the header has to say what the library has, and host.c checks what it promises.
blood build cabi --emit cdylib --rt-prefix leech --emit-header bench/out/generated.h -o bench/out/libleech.so
printf '#include "generated.h"\n#include "../../cabi/leech.h"\n' > bench/out/agree.c
cc -std=c11 -Wall -Wextra -Werror -c bench/out/agree.c -o bench/out/agree.o
cc -std=c11 -D_DEFAULT_SOURCE -Wall -Wextra -Werror -o bench/out/host cabi/host.c -Lbench/out -lleech -Wl,-rpath,'$ORIGIN' -lpthread
./bench/out/host bench/more/pictures.html 900 1600 bench/out/host.ppm bench/fonts/*.?tf
# Exit 1 only means the page asks for something not supported yet, which the output names.
draw() {
    ./leech check "$1" || [ $? -eq 1 ] || return 1
    ./leech check "$1" 1200 900 bench/fonts || [ $? -eq 1 ] || return 1
    ./leech render "$1" "bench/out/check-$(basename "$1" .html).png" 1200 900 bench/fonts || [ $? -eq 1 ]
}
pages=
for page in bench/pages/*.html bench/more/*.html; do draw "$page" & pages="$pages $!"; done
# Text in both directions has nothing to report.
./leech check bench/more/directions.html 1200 900 bench/fonts
for job in $pages $shared $changed $left $tinted; do wait "$job"; done
# Layouts that take over what did not change, beside new ones; half of these in a frame. By itself, as those above take all the memory there may be.
sweep --seeds 200 --engine native -k "that takes over"
