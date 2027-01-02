#!/bin/sh
# Everything that must pass before a change lands. Needs blood and a C compiler.
#   ./check.sh          all of it
#   ./check.sh wide     and longer sweeps of what is shared, kept and only painted, for changes in the cascade, the layout or dom/
# LANES says how many tests may run at once (4). Each may take some 3 GB.
set -eu
cd "$(dirname "$0")"
out=$PWD/bench/out; mkdir -p "$out"
# Blood holds one lock per store for as long as a test runs, so tests that share a store wait for each other, whatever is
# started side by side. So all is built in one store, and every lane gets a copy of that.
# Blood wants stores outside the project; this one belongs to this folder and this version of Blood.
stores="${XDG_CACHE_HOME:-$HOME/.cache}/fleam-check/$( (pwd; blood --version) | cksum | tr -d ' ')"; mkdir -p "$stores"
export BLOOD_DB="$stores/0"
began=$(date +%s)
say() { echo "$(($(date +%s) - began)) s: $*"; }

# What is made from comments has to be made again after a change.
# The tools are a workspace of their own, which has to go along with this one.
[ "$(grep -o 'toolchain: *"[^"]*"' workspace.blood)" = "$(grep -o 'toolchain: *"[^"]*"' bench/tools/workspace.blood)" ] || { echo "bench/tools/workspace.blood names another Blood than workspace.blood"; exit 1; }
sh bench/dom.sh check
bench/out/tools-dev natives | cmp - js/natives.blood
blood check
say "checked"
blood test
say "tests ran"

# The jobs, one file each, in the order they are taken up: the long ones first.
jobs="$out/jobs"; rm -rf "$jobs"; mkdir "$jobs"; count=1000
job() { count=$((count + 1)); echo "$*" > "$jobs/$count"; }
# seeds NAME FROM COUNT PIECES [OPTION..]: a sweep in pieces, which together try exactly what one would.
seeds() {
    name=$1; from=$2; all=$3; pieces=$4; shift 4; k=0
    while [ $k -lt "$pieces" ]; do
        a=$((from + all * k / pieces)); b=$((from + all * (k + 1) / pieces)); k=$((k + 1))
        job "blood test $* --seeds $a:$((b - a)) --engine native -k \"$name\""
    done
}
job "sh bench/built.sh"
job "cd bench/tools && BLOOD_DB='$stores/0-tools' blood test"
if [ "${1:-}" = wide ]; then
    seeds "frames that only paint" 1500 1000 3 --release
    seeds "a picture brought up to date" 600 3000 2 --release
    for name in "styles that were kept are" "styles that are shared are" "a page changed by scripts is" "damaged values of every type"; do seeds "$name" 0 1000 2 --release; done
fi
# Frames that change only what is painted beside new layouts, and layouts that take over what did not change; half of these in a frame.
seeds "frames that only paint" 0 200 4
seeds "damaged live pages" 0 500 6
# One of these waits for the clock some 17 seconds long, and longer on a busy computer.
seeds "workers in any order" 0 100 4 "--timeout='fleam.workers in any order do no harm=120'"
seeds "damaged motion" 0 1500 3
seeds "damaged letters in colour" 0 2000 1
seeds "damaged headers of films" 0 1000 1
seeds "damaged films draw something" 0 500 1
seeds "random bytes never stop a decoder" 0 3000 1
seeds "that takes over" 0 200 4
seeds "random boxes that a script" 0 600 2
seeds "a style asked between layouts" 0 200 4
seeds "a style that is asked for often is told" 0 200 2
seeds "a new style that only paints" 0 300 2
# Pictures that are brought up to date beside whole drawings.
seeds "a picture brought up to date" 0 600 2 --release
seeds "damaged layouts" 0 2000 4
seeds "damaged pages" 0 2000 2
# Texts for scripts and pages with letters that are longer than a byte where nobody expects them.
seeds "letters of more than a byte" 0 400 2 --release
# Styles that are shared, and pages that scripts change, beside the same worked out from nothing.
seeds "styles that are shared" 0 1000 2
seeds "a page changed by scripts" 0 200 2
seeds "a changed page has nothing" 0 200 2
seeds "damaged drawings on a canvas" 0 300 2
seeds "damaged scripts" 0 3000 1
job 'blood test --fuzz 10s -k "damaged input"'
job 'blood test --fuzz 10s -k "damaged values"'
seeds "damaged modules" 0 5000 1 wasm
seeds "damaged files end with" 0 3000 1 avif
seeds "damaged films end with" 0 2000 1 h264
seeds "damaged shadows" 0 1000 1
for name in films animations profiles labels pictures names errands; do seeds "damaged $name" 0 2000 1; done
for name in markup substitutions places fonts collections Brotli; do seeds "damaged $name" 0 5000 1; done

# A lane takes the next job nobody has, until there is none or one failed.
lane() {
    export BLOOD_DB="$stores/$1"
    for one in "$jobs"/[0-9]*[0-9]; do
        [ ! -e "$jobs/failed" ] || return 1
        mkdir "$one.taken" 2> /dev/null || continue
        at=$(date +%s); how=0
        sh -c "$(cat "$one")" > "$one.said" 2>&1 || how=$?
        # A sweep that picked nothing has tested nothing.
        if [ $how -eq 0 ] && grep -q '^ok .*picked=0' "$one.said"; then how=1; fi
        if [ $how -ne 0 ]; then
            echo "$one" >> "$jobs/failed"
            { echo "FAILED: $(cat "$one")"; cat "$one.said"; } > "$one.why"; cat "$one.why"
            return 1
        fi
        say "$(cat "$one") took $(($(date +%s) - at)) s"
    done
}
lanes=
n=0
while [ $n -lt "${LANES:-4}" ]; do
    n=$((n + 1)); rm -rf "$stores/$n"; cp -a --reflink=auto "$stores/0" "$stores/$n"
    lane $n & lanes="$lanes $!"
done
bad=0
for one in $lanes; do wait "$one" || bad=1; done
n=0
while [ $n -lt "${LANES:-4}" ]; do n=$((n + 1)); rm -rf "$stores/$n"; done
# Every job has to have ended well: one that nobody took up, or that was killed, counts as failed.
for one in "$jobs"/[0-9]*[0-9]; do [ -e "$one.said" ] || bad=1; done
[ $bad -eq 0 ] && [ ! -e "$jobs/failed" ] || { echo "check.sh: failed"; exit 1; }
say "all $((count - 1000)) jobs passed"
