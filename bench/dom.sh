#!/bin/sh
# Writes dom_natives.blood, dom_late.blood and dom_code.blood, after a change in dom/*.js or in a comment `/// dom:` or `/// app:` in live*.blood.
# The scripts are read here by the engine itself, so that a page does not have to. With `check` it only says whether the two are as they should be.
set -eu
cd "$(dirname "$0")/.."
out=bench/out
put() { cmp -s "$out/$1.new" "$1.blood" || { [ "$how" != check ] || { echo "$1.blood is not up to date: run sh bench/dom.sh"; exit 1; }; cp "$out/$1.new" "$1.blood"; }; }
how=${1:-write}
mkdir -p $out
[ -f dom_code.blood ] || printf 'namespace leech\nconst DOM_CODE: str = ""\nconst DOM_WORDS: str = ""\n' > dom_code.blood
perl bench/dom.pl > $out/dom_natives.new
put dom_natives
perl bench/dom.pl late > $out/dom_late.new
put dom_late
blood build js/run -o $out/leech-js > $out/leech-js.txt 2>&1 || { cat $out/leech-js.txt; exit 1; }
perl bench/dom.pl script > $out/dom.js
./$out/leech-js pack $out/dom_natives.new $out/dom.js > $out/dom_code.new || { cat $out/dom_code.new; exit 1; }
put dom_code
