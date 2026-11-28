"""Generate only the open-dataset catalogue; never invent downloaded WAV rows."""

import csv
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
CATALOG_FILE = ROOT / "data" / "datasets_catalog.csv"

CATALOG_HEADERS = [
    "dataset_name", "publisher", "category", "size_content",
    "relevance", "licence", "source_link",
]

CATALOG_ROWS = [
    ["AudioSet", "Google Research", "Acoustic / Audio", "632 labelled classes", "YAMNet pretraining origin; audio is not redistributable", "CC BY 4.0 annotations; YouTube audio", "https://research.google.com/audioset/"],
    ["ESC-50", "K. J. Piczak", "Acoustic / Audio", "2,000 clips in 50 classes", "Knocks, footsteps, wind, engine and chainsaw negatives", "CC BY-NC 3.0; verify source clip terms", "https://github.com/karolpiczak/ESC-50"],
    ["FSD50K", "Freesound / MTG-UPF", "Acoustic / Audio", "51,197 clips in 200 classes", "Tap, knock, bang, shout and rubble-like positives", "CC0 / CC BY / CC BY-NC per clip", "https://zenodo.org/record/4060432"],
    ["UrbanSound8K", "NYU MARL", "Acoustic / Audio", "8,732 clips in 10 folds", "Drilling, jackhammer and engine noise", "CC BY-NC 3.0", "https://urbansounddataset.weebly.com/urbansound8k.html"],
    ["MIMII", "Hitachi", "Acoustic / Audio", "Machine operating sounds", "Pump, fan and valve machinery negatives", "CC BY-SA 4.0", "https://zenodo.org/record/3384388"],
    ["RAVDESS", "Ryerson University", "Acoustic / Audio", "Emotional speech and song", "Acted fearful/angry shout samples; not real distress", "CC BY-NC-SA 4.0", "https://zenodo.org/record/1188976"],
    ["Google Speech Commands", "Google", "Acoustic / Audio", "105,000+ one-second spoken clips", "Human voice negatives", "CC BY 4.0", "https://www.tensorflow.org/datasets/catalog/speech_commands"],
    ["STEAD", "Stanford University", "Vibration / Seismic", "1.2M+ seismic waveforms", "Structural vibration priors", "CC BY 4.0", "https://github.com/smousavi05/STEAD"],
    ["UCI HAR", "UCI", "Vibration / IMU", "10,299 recordings", "Phone accelerometer and gyroscope noise floor", "CC BY 4.0", "https://archive.ics.uci.edu/dataset/240/human+activity+recognition+using_smartphones"],
    ["WISDM", "Fordham WISDM Lab", "Vibration / IMU", "Smartphone accelerometer and gyroscope traces", "Real-device motion and sensor-noise reference", "CC BY 4.0", "https://www.cis.fordham.edu/wisdm/dataset.php"],
]


def main() -> None:
    CATALOG_FILE.parent.mkdir(parents=True, exist_ok=True)
    with CATALOG_FILE.open("w", newline="", encoding="utf-8") as catalog:
        writer = csv.writer(catalog)
        writer.writerow(CATALOG_HEADERS)
        writer.writerows(CATALOG_ROWS)
    print(f"Wrote source catalogue: {CATALOG_FILE}")


if __name__ == "__main__":
    main()
