"""Dataset builders for synthetic smoke tests and downloaded manifest audio."""
from __future__ import annotations

import csv
from pathlib import Path

import numpy as np

from . import features as F
from . import synth as S
from .config import load
from .manifest import CLASSES, SPLITS, load_audio16k, read_manifest

CFG = load()
N_CLASSES = len(CFG["classes"])
N_MFCC = 13


def _manifest_audio_path(manifest: Path, row: dict[str, str]) -> Path:
    entry_path = Path(row["path"])
    if entry_path.is_absolute():
        audio_path = entry_path
    elif (manifest.parent / entry_path).is_file():
        audio_path = manifest.parent / entry_path
    else:
        audio_path = manifest.parent.parent / entry_path
    if not audio_path.is_file():
        raise FileNotFoundError(
            f"Manifest audio is missing for {row['source']} {row['recording_id']}: {audio_path}"
        )
    return audio_path


def export_manifest_features(manifest_path: str | Path, output_path: str | Path) -> int:
    """Write one real-audio MFCC summary row per manifest clip."""
    manifest = Path(manifest_path).resolve()
    output = Path(output_path)
    rows = read_manifest(manifest)
    if not rows:
        raise ValueError(f"Manifest is empty: {manifest}")

    metadata_fields = ("label", "source", "licence", "split", "recording_id", "path")
    feature_fields = [
        f"mfcc_{stat}_{index:02d}"
        for stat in ("mean", "std")
        for index in range(N_MFCC)
    ]
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("w", newline="", encoding="utf-8") as feature_file:
        writer = csv.DictWriter(feature_file, fieldnames=[*metadata_fields, *feature_fields])
        writer.writeheader()
        for row in rows:
            audio = load_audio16k(_manifest_audio_path(manifest, row))
            coefficients = F.mfcc(audio)
            summary = np.concatenate((coefficients.mean(axis=0), coefficients.std(axis=0)))
            writer.writerow({
                **{field: row[field] for field in metadata_fields},
                **{field: float(value) for field, value in zip(feature_fields, summary)},
            })
    return len(rows)


def validate_classifier_manifest(manifest_path: str | Path) -> None:
    """Require every project class in train, validation, and test before scoring."""
    split_labels = {split: set() for split in SPLITS}
    for row in read_manifest(manifest_path):
        split_labels[row["split"]].add(row["label"])
    for split in SPLITS:
        missing = [label for label in CLASSES if label not in split_labels[split]]
        if missing:
            raise ValueError(f"{split} split is missing required classes: {', '.join(missing)}")


def range_features(clean_or_noisy: np.ndarray) -> np.ndarray:
    """4-d vector for the range MLP: [log rms, log centroid(Hz), log mean mel, periodicity]."""
    lm = F.log_mel(clean_or_noisy)
    pw = F.stft_power(clean_or_noisy)
    cen = np.mean([F.spectral_centroid(p) for p in pw])
    return np.array([np.log(F.rms(clean_or_noisy) + 1e-9), np.log(cen + 1.0), lm.mean(),
                     F.periodicity_score(F.onset_envelope(lm))])


def build_classifier_set(n, seed):
    rng = np.random.default_rng(seed)
    X, y = [], []
    for i in range(n):
        noisy, _, meta = S.make_example(i % N_CLASSES, rng)
        X.append(F.mfcc(noisy)); y.append(meta["label"])
    return np.stack(X).astype("float32"), np.array(y)


def build_denoiser_set(n, seed):
    rng = np.random.default_rng(seed)
    noisy_l, clean_l = [], []
    for _ in range(n):
        lab = int(rng.integers(0, 3))  # never "background": denoiser needs a signal to keep
        noisy, clean, _ = S.make_example(lab, rng)
        noisy_l.append(np.sqrt(F.mel_power(noisy))); clean_l.append(np.sqrt(F.mel_power(clean)))
    return np.stack(noisy_l).astype("float32"), np.stack(clean_l).astype("float32")


def build_range_set(n, seed):
    rng = np.random.default_rng(seed)
    X, y = [], []
    for _ in range(n):
        noisy, _, meta = S.make_example(S.LABELS["tap_knock"], rng)
        X.append(range_features(noisy)); y.append(meta["depth_m"])
    return np.stack(X).astype("float32"), np.array(y, dtype="float32")[:, None]


def build_classifier_set_from_manifest(manifest_path: str | Path, split: str, clip_seconds: float = 4.0):
    """Load a fixed-length, recording-safe split from real downloaded WAVs."""
    manifest = Path(manifest_path).resolve()
    samples, labels = [], []
    wanted = int(CFG["audio"]["sr"] * clip_seconds)
    for row in read_manifest(manifest):
        if row["split"] != split:
            continue
        audio = load_audio16k(_manifest_audio_path(manifest, row))
        clip = np.zeros(wanted, dtype=np.float32)
        clip[: min(wanted, len(audio))] = audio[:wanted]
        samples.append(F.mfcc(clip))
        labels.append(CLASSES.index(row["label"]))
    if not samples:
        raise ValueError(f"No {split!r} rows found in {manifest_path}.")
    return np.stack(samples).astype("float32"), np.asarray(labels, dtype=np.int64)
