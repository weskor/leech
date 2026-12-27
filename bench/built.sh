#!/bin/sh
# Part of check.sh: builds the program and the C library, and uses both.
set -eu
cd "$(dirname "$0")/.."
blood build -o fleam
# The library, called from C: the header has to say what the library has, and host.c checks what it promises.
blood build cabi --emit cdylib --rt-prefix fleam --emit-header bench/out/generated.h -o bench/out/libfleam.so
printf '#include "generated.h"\n#include "../../cabi/fleam.h"\n' > bench/out/agree.c
cc -std=c11 -Wall -Wextra -Werror -c bench/out/agree.c -o bench/out/agree.o
cc -std=c11 -D_DEFAULT_SOURCE -Wall -Wextra -Werror -o bench/out/host cabi/host.c -Lbench/out -lfleam -Wl,-rpath,'$ORIGIN' -lpthread
./bench/out/host bench/more/pictures.html 900 1600 bench/out/host.ppm bench/fonts/*.?tf
# Exit 1 only means the page asks for something not supported yet, which the output names.
draw() {
    ./fleam check "$1" || [ $? -eq 1 ] || return 1
    ./fleam check "$1" 1200 900 bench/fonts || [ $? -eq 1 ] || return 1
    ./fleam render "$1" "bench/out/check-$(basename "$1" .html).png" 1200 900 bench/fonts || [ $? -eq 1 ]
}
pages=
for page in bench/pages/*.html bench/more/*.html; do draw "$page" & pages="$pages $!"; done
# Text in both directions has nothing to report.
./fleam check bench/more/directions.html 1200 900 bench/fonts
for job in $pages; do wait "$job"; done
