#!/bin/bash
# Makes the tiny films of the tests with ffmpeg and libx264 and writes samples_tests.blood: `sh bench/tests.sh PROGRAM > samples_tests.blood`,
# where PROGRAM is the built `run`. Each film is first held against ffmpeg; one that differs stops the script.
set -e
p=$(realpath "$1")
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
cd "$d"
names=()
lines=()
# make NAME SOURCE SIZE FRAMES OPTIONS..
make() {
    local name=$1 source=$2 size=$3 frames=$4
    shift 4
    ffmpeg -v error -y -nostdin -f lavfi -i "$source=size=$size:rate=10" -frames:v "$frames" -pix_fmt yuv420p -c:v libx264 -threads 1 "$@" -bsf:v filter_units=remove_types=6 "$name.mp4"
    keep "$name"
}
keep() {
    local name=$1 said sum count
    said=$(ffmpeg -v error -nostdin -noautorotate -i "$name.mp4" -fps_mode passthrough -f rawvideo - | "$p" cmp "$name.mp4")
    case "$said" in *" differ 0,"*) ;; *) echo "$name: $said" >&2; exit 1 ;; esac
    read -r sum count <<<"$("$p" sum "$name.mp4" < /dev/null)"
    names+=("$name")
    lines+=("    (\"$name\", \"$(base64 -w0 "$name.mp4")\", $sum, $count),")
}
# refuse NAME OPTIONS..: a film of a kind that is not read.
refused=()
refuse() {
    local name=$1
    shift
    ffmpeg -v error -y -nostdin -f lavfi -i "testsrc2=size=64x48:rate=10" -frames:v 1 -pix_fmt yuv420p -c:v libx264 -threads 1 "$@" -bsf:v filter_units=remove_types=6 "$name.mp4"
    refused+=("    (\"$name\", \"$(base64 -w0 "$name.mp4")\"),")
}
. "$OLDPWD/bench/films.sh"
echo "/// Tiny films for the tests, written by bench/tests.sh: name, file, a sum over the planes of all pictures, their number."
echo "namespace fleam.h264"
echo
echo "const SAMPLES: [(str, str, u64, u64); ${#names[@]}] = ["
printf '%s\n' "${lines[@]}"
echo "]"
echo
echo "const REFUSED: [(str, str); ${#refused[@]}] = ["
printf '%s\n' "${refused[@]}"
echo "]"
