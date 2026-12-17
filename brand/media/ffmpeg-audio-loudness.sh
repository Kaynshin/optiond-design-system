#!/usr/bin/env bash
set -euo pipefail

usage() {
  printf 'Usage: ffmpeg-audio-loudness.sh [--dry-run] [--profile social|youtube|podcast] [--] <input> <output>\n'
}

dry_run=0
profile="youtube"
positional=()

while [ "$#" -gt 0 ]; do
  case "$1" in
    --dry-run)
      dry_run=1
      ;;
    --profile)
      if [ "$#" -lt 2 ] || [ -z "$2" ]; then
        printf 'error: --profile requires a value\n' >&2
        exit 1
      fi
      profile="$2"
      shift
      ;;
    --help | -h)
      usage
      exit 0
      ;;
    --)
      shift
      while [ "$#" -gt 0 ]; do
        positional+=("$1")
        shift
      done
      break
      ;;
    -*)
      printf 'error: unknown option: %s\n' "$1" >&2
      usage >&2
      exit 1
      ;;
    *)
      positional+=("$1")
      ;;
  esac
  shift
done

case "$profile" in
  social)
    lufs="-14"
    ;;
  youtube)
    lufs="-16"
    ;;
  podcast)
    lufs="-19"
    ;;
  *)
    printf 'error: invalid profile: %s (expected social, youtube or podcast)\n' "$profile" >&2
    exit 1
    ;;
esac

if [ "${#positional[@]}" -ne 2 ] || [ -z "${positional[0]}" ] || [ -z "${positional[1]}" ]; then
  printf 'error: an input file and an output file are required\n' >&2
  usage >&2
  exit 1
fi

input="${positional[0]}"
output="${positional[1]}"

cmd=(
  ffmpeg
  -hide_banner
  -y
  -i "$input"
  -vn
  -c:a aac
  -b:a 192k
  -af "loudnorm=I=${lufs}:TP=-1:LRA=11"
  "$output"
)

if [ "$dry_run" -eq 1 ]; then
  printf '%q ' "${cmd[@]}"
  printf '\n'
  exit 0
fi

if ! command -v ffmpeg >/dev/null 2>&1; then
  printf 'error: ffmpeg is required to process audio\n' >&2
  exit 1
fi

exec ffmpeg "${cmd[@]:1}"
