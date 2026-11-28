import csv

import numpy as np
import pytest
import soundfile as sf

from rubble_ear.manifest import (
    assign_splits,
    build_manifest,
    load_audio16k,
    map_label,
    read_manifest,
    records_from_esc50,
    records_from_fsd50k,
    records_from_mimii,
)


def test_map_dataset_labels_to_project_classes():
    assert map_label("door_wood_knock", "ESC-50") == "tap_knock"
    assert map_label("Shout", "FSD50K") == "shout"
    assert map_label("Crumble", "FSD50K") == "rubble_settling"
    assert map_label("engine", "ESC-50") == "background"
    assert map_label("unmapped", "ESC-50") is None


def test_assign_splits_keeps_recordings_together_and_is_deterministic():
    recording_ids = [f"recording-{i}" for i in range(30)] + ["shared", "shared"]
    first = assign_splits(recording_ids, seed=17)
    second = assign_splits(recording_ids, seed=17)

    assert first == second
    assert first[-1] == first[-2]
    assert {"train", "validation", "test"} <= set(first)
    assert len({split for recording, split in zip(recording_ids, first) if recording == "shared"}) == 1


def test_build_and_read_manifest(tmp_path):
    records = [
        {
            "path": f"data/processed/clip-{i}.wav",
            "label": "tap_knock",
            "source": "fixture",
            "licence": "MIT",
            "recording_id": f"recording-{i // 2}",
        }
        for i in range(20)
    ]
    path = tmp_path / "manifest.csv"

    written = build_manifest(records, path, seed=5)
    loaded = read_manifest(path)

    assert len(written) == len(loaded) == len(records)
    assert all(row["recording_id"] == entry.recording_id for row, entry in zip(loaded, written))
    splits_by_recording = {}
    for row in loaded:
        splits_by_recording.setdefault(row["recording_id"], row["split"])
        assert splits_by_recording[row["recording_id"]] == row["split"]
    with path.open(newline="", encoding="utf-8") as manifest_file:
        assert next(csv.reader(manifest_file)) == [
            "path",
            "label",
            "source",
            "licence",
            "split",
            "recording_id",
        ]


def test_manifest_rejects_recording_split_leakage(tmp_path):
    records = [
        {
            "path": f"clip-{i}.wav",
            "label": "background",
            "source": "fixture",
            "licence": "MIT",
            "split": split,
            "recording_id": "shared-recording",
        }
        for i, split in enumerate(("train", "test"))
    ]

    with pytest.raises(ValueError, match="appears in multiple splits"):
        build_manifest(records, tmp_path / "manifest.csv")


def test_esc50_loader_uses_official_folds_and_skips_unmapped_classes(tmp_path):
    metadata = tmp_path / "esc50.csv"
    metadata.write_text(
        "filename,fold,category\n"
        "knock.wav,5,door_wood_knock\n"
        "engine.wav,1,engine\n"
        "dog.wav,3,dog\n",
        encoding="utf-8",
    )

    records = records_from_esc50(metadata, tmp_path / "audio")

    assert [(record["label"], record["split"]) for record in records] == [
        ("tap_knock", "test"),
        ("background", "train"),
    ]


def test_esc50_loader_groups_takes_by_original_recording(tmp_path):
    metadata = tmp_path / "esc50.csv"
    metadata.write_text(
        "filename,fold,category,src_file,take\n"
        "1-knock-A.wav,1,door_wood_knock,source-1,A\n"
        "1-knock-B.wav,1,door_wood_knock,source-1,B\n",
        encoding="utf-8",
    )

    records = records_from_esc50(metadata, tmp_path / "audio")

    assert [record["recording_id"] for record in records] == ["source-1", "source-1"]


def test_fsd50k_requires_per_clip_licence(tmp_path):
    metadata = tmp_path / "fsd.csv"
    metadata.write_text(
        "fname,labels,license\n1,Shout,CC BY 4.0\n2,Engine,\n",
        encoding="utf-8",
    )

    with pytest.raises(ValueError, match="has no licence metadata"):
        records_from_fsd50k(metadata, tmp_path / "audio")


def test_mimii_loader_groups_clips_by_machine(tmp_path):
    audio_root = tmp_path / "mimii"
    (audio_root / "pump" / "id_00" / "normal").mkdir(parents=True)
    (audio_root / "pump" / "id_00" / "normal" / "clip.wav").touch()

    records = records_from_mimii(audio_root)

    assert len(records) == 1
    assert records[0]["label"] == "background"
    assert records[0]["recording_id"] == "pump/id_00"


def test_load_audio_resamples_to_mono_float32(tmp_path):
    source = tmp_path / "stereo.wav"
    signal = np.column_stack((np.ones(160), np.zeros(160))).astype(np.float32)
    sf.write(source, signal, 8000)

    audio = load_audio16k(source)

    assert audio.dtype == np.float32
    assert audio.shape == (320,)
    assert np.isfinite(audio).all()


def test_real_manifest_rejects_missing_audio(tmp_path):
    manifest = tmp_path / "manifest.csv"
    manifest.write_text(
        "path,label,source,licence,split,recording_id\n"
        "data/raw/missing.wav,background,fixture,MIT,test,recording-1\n",
        encoding="utf-8",
    )

    from rubble_ear.data import build_classifier_set_from_manifest

    with pytest.raises(FileNotFoundError, match="Manifest audio is missing"):
        build_classifier_set_from_manifest(manifest, "test")


def test_export_manifest_features_writes_real_clip_features(tmp_path):
    from rubble_ear.data import export_manifest_features

    audio_path = tmp_path / "clip.wav"
    time = np.arange(16000, dtype=np.float32) / 16000
    sf.write(audio_path, np.sin(2 * np.pi * 440 * time), 16000)
    manifest_path = tmp_path / "manifest.csv"
    manifest_path.write_text(
        "path,label,source,licence,split,recording_id\n"
        "clip.wav,tap_knock,fixture,MIT,test,recording-1\n",
        encoding="utf-8",
    )
    output_path = tmp_path / "features.csv"

    count = export_manifest_features(manifest_path, output_path)

    with output_path.open(newline="", encoding="utf-8") as feature_file:
        rows = list(csv.DictReader(feature_file))
    assert count == len(rows) == 1
    assert rows[0]["label"] == "tap_knock"
    assert rows[0]["split"] == "test"
    assert float(rows[0]["mfcc_mean_00"])
    assert "mfcc_std_12" in rows[0]


def test_real_classifier_manifest_requires_all_classes_in_each_split(tmp_path):
    from rubble_ear.data import validate_classifier_manifest

    manifest_path = tmp_path / "manifest.csv"
    records = [
        ("tap_knock", "train"),
        ("shout", "train"),
        ("rubble_settling", "train"),
        ("background", "train"),
        ("tap_knock", "validation"),
        ("shout", "validation"),
        ("rubble_settling", "validation"),
        ("background", "validation"),
        ("tap_knock", "test"),
        ("background", "test"),
    ]
    with manifest_path.open("w", newline="", encoding="utf-8") as manifest_file:
        writer = csv.writer(manifest_file)
        writer.writerow(["path", "label", "source", "licence", "split", "recording_id"])
        for index, (label, split) in enumerate(records):
            writer.writerow([f"clip-{index}.wav", label, "fixture", "MIT", split, f"rec-{index}"])

    with pytest.raises(ValueError, match="test split is missing required classes: shout, rubble_settling"):
        validate_classifier_manifest(manifest_path)
