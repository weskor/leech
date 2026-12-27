#!/bin/sh
# Builds fleam twice: once with counters in it, which runs over the pages in bench/, and once by what those counted. Needs llvm-profdata.
#   sh bench/release.sh [OUT]
set -eu
cd "$(dirname "$0")/.."
dir=$(mktemp -d); trap 'rm -rf "$dir"' EXIT
blood build --pgo "generate=$dir" -o "$dir/fleam"
# Exit 1 only means that a page asks for something that is not there.
for page in bench/pages/*.html bench/more/*.html; do
    "$dir/fleam" render "$page" "$dir/out.png" 1200 900 bench/fonts > "$dir/out.txt" 2>&1 || [ $? -eq 1 ]
    "$dir/fleam" check "$page" 1200 900 bench/fonts > "$dir/out.txt" 2>&1 || [ $? -eq 1 ]
done
printf 'wait 1500\nclick #add\nclick #find\ntype al\nwait 1500\nwheel 0 400\nwait 500\ndraw %s/out.png\n' "$dir" > "$dir/steps"
"$dir/fleam" live bench/train.html 1200 900 bench/fonts "$dir/steps" > "$dir/out.txt"
llvm-profdata merge -o "$dir/fleam.profdata" "$dir"/*.profraw
blood build --opt 2 --pgo "use=$dir/fleam.profdata" -o "${1:-fleam}"
