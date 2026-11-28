"""Build a real, recording-safe manifest from downloaded dataset metadata.

Example:
PYTHONPATH=ml/src python ml/scripts/build_manifest.py --esc50-root data/raw/ESC-50
"""
from __future__ import annotations

import argparse
from pathlib import Path

import soundfile as sf

from rubble_ear.manifest import (
    build_manifest,
    load_audio16k,
    records_from_esc50,
    records_from_fsd50k,
    records_from_mimii,
    records_from_urbansound8k,
)


def main() -> None:
    parser = argparse.ArgumentParser(description="Create data/manifest.csv from downloaded audio datasets.")
    parser.add_argument("--output", default="data/manifest.csv")
    parser.add_argument("--esc50-root")
    parser.add_argument("--urbansound8k-root")
    parser.add_argument("--fsd50k-metadata")
    parser.add_argument("--fsd50k-audio-root")
    parser.add_argument("--fsd50k-split", default="")
    parser.add_argument("--mimii-root")
    args = parser.parse_args()

    records: list[dict[str, str]] = []
    if args.esc50_root:
        root = Path(args.esc50_root)
        records.extend(records_from_esc50(root / "meta" / "esc50.csv", root / "audio"))
    if args.urbansound8k_root:
        root = Path(args.urbansound8k_root)
        records.extend(records_from_urbansound8k(root / "metadata" / "UrbanSound8K.csv", root / "audio"))
    if bool(args.fsd50k_metadata) != bool(args.fsd50k_audio_root):
        parser.error("--fsd50k-metadata and --fsd50k-audio-root must be supplied together.")
    if args.fsd50k_metadata:
        records.extend(records_from_fsd50k(args.fsd50k_metadata, args.fsd50k_audio_root, args.fsd50k_split))
    if args.mimii_root:
        records.extend(records_from_mimii(args.mimii_root))
    if not records:
        parser.error("No sources supplied. Download data first, then select at least one source.")
    processed_records: list[dict[str, str]] = []
    processed_root = Path("data/processed")
    for index, record in enumerate(records):
        source_path = Path(record["path"])
        if not source_path.is_file():
            raise FileNotFoundError(f"Downloaded source audio is missing: {source_path}")
        rel = Path(record["source"]) / f"{index:06d}-{source_path.stem}.wav"
        output_path = processed_root / rel
        output_path.parent.mkdir(parents=True, exist_ok=True)
        audio = load_audio16k(source_path)
        sf.write(output_path, audio, 16000)
        processed_records.append({**record, "path": output_path.as_posix()})
    records = processed_records
    written = build_manifest(records, args.output)
    print(f"Wrote {len(written)} real metadata rows to {args.output}.")


if __name__ == "__main__":
    main()
