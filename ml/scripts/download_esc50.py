"""Download real ESC-50 WAVs selected for RubbleEar, or the full 2,000-clip set."""
from __future__ import annotations

import argparse
import csv
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from time import sleep
from urllib.error import URLError
from urllib.request import urlopen

METADATA_URL = "https://raw.githubusercontent.com/karolpiczak/ESC-50/master/meta/esc50.csv"
AUDIO_URL = "https://raw.githubusercontent.com/karolpiczak/ESC-50/master/audio/{filename}"
PROJECT_CATEGORIES = {
    "door_wood_knock",
    "keyboard_typing",
    "mouse_click",
    "footsteps",
    "engine",
    "wind",
    "chainsaw",
}


def _download_one(filename: str, destination: Path) -> None:
    if destination.is_file() and destination.stat().st_size > 44:
        return
    url = AUDIO_URL.format(filename=filename)
    for attempt in range(5):
        try:
            with urlopen(url, timeout=90) as response:
                data = response.read()
            break
        except (URLError, TimeoutError, ConnectionError):
            if attempt == 4:
                raise
            sleep(2 ** attempt)
    if not data.startswith(b"RIFF") or data[8:12] != b"WAVE":
        raise ValueError(f"Downloaded file is not a valid WAV: {filename}")
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(data)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all", action="store_true", help="Download all 2,000 ESC-50 clips.")
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--metadata", default="data/raw/ESC-50/meta/esc50.csv")
    parser.add_argument("--audio-root", default="data/raw/ESC-50/audio")
    args = parser.parse_args()
    if args.workers < 1:
        parser.error("--workers must be at least one.")

    metadata_path = Path(args.metadata)
    metadata_path.parent.mkdir(parents=True, exist_ok=True)
    if not metadata_path.is_file():
        with urlopen(METADATA_URL, timeout=60) as response:
            metadata_path.write_bytes(response.read())

    with metadata_path.open(newline="", encoding="utf-8") as metadata_file:
        metadata = list(csv.DictReader(metadata_file))
    selected = metadata if args.all else [
        row for row in metadata if row["category"] in PROJECT_CATEGORIES
    ]
    audio_root = Path(args.audio_root)
    with ThreadPoolExecutor(max_workers=args.workers) as executor:
        futures = [
            executor.submit(_download_one, row["filename"], audio_root / row["filename"])
            for row in selected
        ]
        for index, future in enumerate(futures, start=1):
            future.result()
            if index % 20 == 0 or index == len(futures):
                print(f"Downloaded/verified {index}/{len(futures)} ESC-50 clips")

    print(f"Selected {len(selected)} of {len(metadata)} ESC-50 clips in {audio_root}")


if __name__ == "__main__":
    main()
