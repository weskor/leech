#!/bin/sh
# Everything that must pass before a change lands. Needs blood.
set -eu
cd "$(dirname "$0")"
blood check
blood test
blood test --fuzz 10s
blood build -o leech
for page in bench/pages/*.html; do ./leech check "$page"; done
