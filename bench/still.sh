#!/bin/sh
# Builds the C library without scripts: only what `cabi/abi.blood` has, for hosts that draw pages and run nothing in them.
#   sh bench/still.sh OUT [more for blood build, such as --opt s or --emit staticlib]
set -eu
out=$(realpath -m "$1"); shift
cd "$(dirname "$0")/.."
dir=$(mktemp -d); trap 'rm -rf "$dir"' EXIT
cp --parents $(git ls-files '*.blood' '*.lock' | grep -v '^cabi/live\.blood$\|_tests\.blood$') "$dir"
cd "$dir"
case " $* " in *" --emit "*) ;; *) set -- --emit cdylib "$@" ;; esac
blood build cabi --rt-prefix leech -o "$out" "$@"
