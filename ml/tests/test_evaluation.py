import numpy as np

from rubble_ear.evaluation import classification_metrics


def test_classification_metrics_reports_per_class_and_confusion_matrix():
    metrics = classification_metrics(
        np.array([0, 1, 1, 2]), np.array([0, 1, 2, 2]),
        ("tap_knock", "shout", "rubble_settling"),
    )

    assert metrics["accuracy"] == 0.75
    assert metrics["per_class"]["tap_knock"]["recall"] == 1.0
    assert metrics["per_class"]["shout"]["recall"] == 0.5
    assert metrics["confusion_matrix"] == [[1, 0, 0], [0, 1, 1], [0, 0, 1]]
