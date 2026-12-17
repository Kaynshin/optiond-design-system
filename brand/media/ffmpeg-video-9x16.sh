#!/usr/bin/env bash
set -euo pipefail

usage() {
  printf 'Usage: ffmpeg-video-9x16.sh [--dry-run] [--subtitles <file.ass>] [--] <input> <output>\n'
}

escape_filter_value() {
  local value="$1"
  value="${value//\\/\\\\}"
  value="${value//:/\\:}"
  value="${value//\'/\\\'}"
  value="${value//=/\\=}"
  value="${value//\\/\\\\}"
  value="${value//\'/\\\'}"
  value="${value//,/\\,}"
  value="${value//;/\\;}"
  value="${value//[/\\[}"
  value="${value//]/\\]}"
  value="${value// /\\ }"
  printf '%s' "$value"
}

dry_run=0
subtitles=""
positional=()

while [ "$#" -gt 0 ]; do
  case "$1" in
    --dry-run)
      dry_run=1
      ;;
    --subtitles)
      if [ "$#" -lt 2 ] || [ -z "$2" ]; then
        printf 'error: --subtitles requires a file path\n' >&2
        exit 1
      fi
      subtitles="$2"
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

if [ "${#positional[@]}" -ne 2 ] || [ -z "${positional[0]}" ] || [ -z "${positional[1]}" ]; then
  printf 'error: an input file and an output file are required\n' >&2
  usage >&2
  exit 1
fi

input="${positional[0]}"
output="${positional[1]}"

filter="scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920"
if [ -n "$subtitles" ]; then
  escaped_subtitles="$(escape_filter_value "$subtitles")"
  filter="${filter},ass=${escaped_subtitles}"
fi

cmd=(
  ffmpeg
  -hide_banner
  -y
  -i "$input"
  -vf "$filter"
  -c:v libx264
  -crf 18
  -pix_fmt yuv420p
  -movflags +faststart
  -c:a aac
  -b:a 192k
  -af "loudnorm=I=-14:TP=-1:LRA=11"
  "$output"
)

if [ "$dry_run" -eq 1 ]; then
  printf '%q ' "${cmd[@]}"
  printf '\n'
  exit 0
fi

if ! command -v ffmpeg >/dev/null 2>&1; then
  printf 'error: ffmpeg is required to render video\n' >&2
  exit 1
fi

exec ffmpeg "${cmd[@]:1}"
