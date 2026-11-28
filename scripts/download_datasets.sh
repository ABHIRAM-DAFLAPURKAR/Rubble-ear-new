#!/usr/bin/env bash
# Usage: scripts/download_datasets.sh [esc50|ucihar|fsd50k|urbansound8k|mimii|ravdess|stead|all]
# Downloads sources with public, automation-friendly endpoints. Gated or large sources
# are not silently fabricated or scraped.
set -euo pipefail
cd "$(dirname "$0")/.."
RAW=data/raw
mkdir -p "$RAW"

get() {
  echo ">> $1"
  case "$1" in
    esc50)
      [ -d "$RAW/ESC-50/.git" ] || git clone --depth 1 https://github.com/karolpiczak/ESC-50 "$RAW/ESC-50"
      ;;
    ucihar)
      mkdir -p "$RAW/UCI_HAR"
      curl -L --fail --retry 3 -o "$RAW/UCI_HAR.zip" \
        "https://archive.ics.uci.edu/static/public/240/human+activity+recognition+using_smartphones.zip"
      unzip -oq "$RAW/UCI_HAR.zip" -d "$RAW/UCI_HAR"
      ;;
    fsd50k)
      echo "FSD50K is ~24 GB and per-clip licences must be checked: https://zenodo.org/records/4060432"
      ;;
    urbansound8k)
      echo "UrbanSound8K official download: https://urbansounddataset.weebly.com/urbansound8k.html"
      ;;
    mimii)
      echo "MIMII Zenodo download: https://zenodo.org/records/3384388"
      ;;
    ravdess)
      echo "RAVDESS licence-gated download: https://zenodo.org/records/1188976"
      ;;
    stead)
      [ -d "$RAW/STEAD/.git" ] || git clone --depth 1 https://github.com/smousavi05/STEAD "$RAW/STEAD"
      echo "STEAD waveform binaries are downloaded separately according to the repository README."
      ;;
    *)
      echo "unknown dataset: $1" >&2
      exit 1
      ;;
  esac
}

if [ "${1:-all}" = "all" ]; then
  get esc50
  get ucihar
  get fsd50k
  get urbansound8k
  get mimii
  get ravdess
  get stead
else
  get "$1"
fi
