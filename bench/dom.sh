#!/bin/sh
# Writes dom_natives.blood, dom_late.blood and dom_code.blood, after a change in dom/*.js or in a comment `/// dom:` or `/// app:` in live*.blood.
# The scripts are read here by the engine itself, so that a page does not have to. With `check` it only says whether the two are as they should be.
set -eu
cd "$(dirname "$0")/.."
out=bench/out
put() { cmp -s "$out/$1.new" "$1.blood" || { [ "$how" != check ] || { echo "$1.blood is not up to date: run sh bench/dom.sh"; exit 1; }; cp "$out/$1.new" "$1.blood"; }; }
how=${1:-write}
mkdir -p $out
sh bench/tool.sh build
[ -f dom_code.blood ] || printf 'namespace fleam\nconst DOM_CODE: str = ""\nconst DOM_WORDS: str = ""\n' > dom_code.blood
[ -f dom_late.blood ] || printf 'namespace fleam\nconst DOM_LATE: [u8; 1] = b"x"\nconst LATE_ENDS: [u32; 1] = [1]\n' > dom_late.blood
$out/tools-dev dom > $out/dom_natives.new
put dom_natives
blood build js/run -o $out/fleam-js > $out/fleam-js.txt 2>&1 || { cat $out/fleam-js.txt; exit 1; }
$out/tools-dev dom late > $out/dom_late.txt
./$out/fleam-js late $out/dom_late.txt > $out/dom_late.new || { cat $out/dom_late.new; exit 1; }
put dom_late
$out/tools-dev dom script > $out/dom.js
./$out/fleam-js pack $out/dom_natives.new $out/dom.js > $out/dom_code.new || { cat $out/dom_code.new; exit 1; }
put dom_code
