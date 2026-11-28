# DATASETS (all free; verify licence before shipping a model trained on it)

| Dataset | Use | Licence / access | Notes |
|---|---|---|---|
| ESC-50 | env. noise + knock/click negatives | CC BY-NC 3.0 (dataset; verify source clip terms) | `git clone` works; 2,000×5 s |
| FSD50K | Knock/Tap/Bang/Thump/Speech/Shout positives & negatives | CC (per-clip: CC0/BY/BY-NC/Sampling+) — **filter by licence** | ~24 GB; use ground-truth CSV to pull only needed classes |
| UrbanSound8K | drilling, jackhammer, engine idling | CC BY-NC 3.0 | 8,732 clips, 10 folds → **use official folds as splits** |
| MIMII | pumps/fans/valves machinery noise | CC BY-SA 4.0 | use 6 dB/0 dB subsets |
| AudioSet | pretraining origin of YAMNet/VGGish | annotations CC BY 4.0; audio = YouTube clips (not redistributable) | **Do not scrape.** We use YAMNet *weights* only |
| RAVDESS | distress-like vocalisation | CC BY-NC-SA 4.0 | acted emotion, not real distress; non-commercial only |
| Speech Commands | human voice negatives | CC BY 4.0 | |
| STEAD | structural/seismic vibration shape priors | CC BY 4.0 | waveforms are 100 Hz seismometer data — resample to 50 Hz for IMU realism; subset only |
| UCI HAR | phone-IMU noise floor | CC BY 4.0 | |
| Synthetic (ours) | everything, CI-safe | MIT | `synth.py`; Eq.13 attenuation + low-pass damping |

## Honest caveats (state them in the pitch)
- **No public dataset of taps heard through rubble on a phone exists.** Real-mix + synthetic + a small self-recorded field set (M5/M9) is the plan; label results accordingly.
- Non-commercial licences (ESC-50 BY-NC, UrbanSound8K, RAVDESS) are fine for a hackathon prototype but restrict commercial deployment; prefer CC0/BY FSD50K clips, MIMII and synthetic for a shippable model.
- Split by **recording/fold**, never by clip (leakage inflates accuracy).

## Class mapping (4 classes)
`tap_knock` ← FSD50K Knock/Tap/Thump(rhythmic mixes), ESC-50 door_wood_knock · `shout` ← FSD50K Shout/Yell, RAVDESS (calm/neutral excluded; fearful/angry) · `rubble_settling` ← FSD50K Crack/Crumble/Rattle/Rock-like + synthetic · `background` ← UrbanSound8K/MIMII/ESC-50 engine/wind/chainsaw.

## Layout
`data/raw/<name>/` (git-ignored) → `data/processed/<name>/*.wav` (16 kHz mono) → `data/manifest.csv`.

## Reproducible ingestion and training

`data/esc50_metadata.csv` is the upstream ESC-50 metadata table (2,000 labels), not
audio and not a feature matrix. The project-relevant subset is currently downloaded
as real WAV files; rebuild the manifest and feature table with:

```powershell
py -3.12 ml/scripts/download_esc50.py
$env:PYTHONPATH = "ml/src"
py -3.12 ml/scripts/build_manifest.py --esc50-root data/raw/ESC-50
py -3.12 ml/scripts/export_features_csv.py --manifest data/manifest.csv --output data/features.csv
```

`data/manifest.csv` indexes locally downloaded WAVs and carries labels, licence,
official fold split, and recording ID. `data/features.csv` contains one row per real
clip, with mean and standard deviation of the 13 MFCC coefficients plus the manifest
metadata; it is a compact tabular feature export, not a substitute for the WAVs.

Train the sequence classifier on real audio using its MFCC sequences:

```powershell
$env:PYTHONPATH = "ml/src"
py -3.12 -m rubble_ear.train classifier --manifest data/manifest.csv --epochs 15
```

This writes `models/classifier.keras` and `models/classifier.metrics.json`, including
held-out accuracy, macro-F1, per-class precision/recall/F1, support, confusion matrix,
and class counts by split. A manifest is real training data only when its referenced
WAV files exist. ESC-50 has no shout or rubble-through-debris class, so ESC-50 alone
cannot validate the full four-class rescue task. Denoising SI-SDR and range MAE require
paired clean/noisy clips and distance labels, respectively.

The browser bundle under `web/public/models/` is separate from this Python training
path. It is the synthetic demonstration model bundle; its metrics files explicitly
say synthetic and not field-valid. The runtime checks the bundle status and rejects it
for inference, falling back to the heuristic pipeline. It is not YAMNet or another
open-source pretrained checkpoint.

## Local inventory (Manifests Ingested)

| Dataset | Manifest Records | Status | Source Link |
|---|---:|---|---|
| ESC-50 metadata | 2,000 rows | `data/esc50_metadata.csv`; labels only | https://github.com/karolpiczak/ESC-50 |
| ESC-50 WAVs | 280 downloaded | `data/raw/ESC-50/audio/`; excluded from Git | https://github.com/karolpiczak/ESC-50 |
| ESC-50 manifest | 280 rows | `data/manifest.csv`; 120 tap/click, 160 background | https://github.com/karolpiczak/ESC-50 |
| ESC-50 features | 280 rows × 32 columns | `data/features.csv`; real WAV MFCC summaries | https://github.com/karolpiczak/ESC-50 |
| FSD50K | 0 until downloaded | Manual licence-filtered download required | https://zenodo.org/record/4060432 |
| UrbanSound8K | 0 until downloaded | Official download page | https://urbansounddataset.weebly.com/urbansound8k.html |
| MIMII | 0 until downloaded | Manual Zenodo download | https://zenodo.org/record/3384388 |
| Unified Master | 0 | Generated from real downloaded files only | `data/manifest.csv` |

Counts describe this checkout, not the upstream dataset releases. The downloader and
manifest builder refuse to invent rows or treat missing audio as valid training data.
The ESC-50 project subset is split using official folds: train 168 rows, validation 56,
test 56. Every split has tap/click and background examples; none has shout or
rubble-settling examples, so this dataset is not sufficient to train or validate the
complete four-class model.

The Python ingestion helpers are in `ml/src/rubble_ear/manifest.py`. They accept the
datasets' metadata CSVs (and MIMII's WAV directory), map known labels to the four project
classes, retain ESC-50/UrbanSound8K official folds, require FSD50K per-clip licence values,
and group MIMII clips by machine. `build_manifest` writes the normalized CSV, assigning
recording-level splits only where an official split is absent. `load_audio16k` returns
mono float32 audio resampled to 16 kHz.
