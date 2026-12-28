#!/bin/sh
# tool.sh WORD ..: builds the tools of bench/tools and runs one; `tool.sh` by itself says which there are, and `tool.sh build`
# only builds what dom.sh and check.sh need. Building costs next to nothing when nothing changed.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$here/out"
# What only reads sources is built without optimizing: that takes 4 s the first time in place of 15, and it has little to do.
case "${1:-}" in
    build|dom|natives) how=--dev; program=tools-dev ;;
    *) how=--release; program=tools ;;
esac
# A Blood store belongs to one workspace: who names one with BLOOD_DB gets another beside it for the tools.
(cd "$here/tools" && { [ -z "${BLOOD_DB:-}" ] || export BLOOD_DB="$BLOOD_DB-tools"; } && blood build . $how -o ../out/$program > ../out/$program.txt 2>&1) || { cat "$here/out/$program.txt" >&2; exit 1; }
case "${1:-}" in
    build) ;;
    # These read the sources, from the folder of the project.
    dom|natives) cd "$here/.."; exec "bench/out/$program" "$@" ;;
    *) exec "$here/out/$program" "$@" ;;
esac
