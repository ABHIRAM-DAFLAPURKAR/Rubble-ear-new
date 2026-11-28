"""Export an audio manifest as a clip-level MFCC feature CSV."""
from __future__ import annotations

import argparse

from rubble_ear.data import export_manifest_features


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", default="data/manifest.csv")
    parser.add_argument("--output", default="data/features.csv")
    args = parser.parse_args()
    count = export_manifest_features(args.manifest, args.output)
    print(f"Wrote {count} feature rows to {args.output}")


if __name__ == "__main__":
    main()
