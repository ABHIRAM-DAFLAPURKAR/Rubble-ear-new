"""Metrics written only from held-out model predictions."""
from __future__ import annotations

from collections.abc import Sequence

import numpy as np


def classification_metrics(
    y_true: np.ndarray, y_pred: np.ndarray, class_names: Sequence[str],
) -> dict[str, object]:
    """Return JSON-serializable held-out classification metrics."""
    if y_true.shape != y_pred.shape:
        raise ValueError("y_true and y_pred must have identical shapes.")
    n_classes = len(class_names)
    matrix = np.zeros((n_classes, n_classes), dtype=int)
    for actual, predicted in zip(y_true.astype(int), y_pred.astype(int)):
        if not 0 <= actual < n_classes or not 0 <= predicted < n_classes:
            raise ValueError("Class indices are outside class_names.")
        matrix[actual, predicted] += 1

    per_class: dict[str, dict[str, float | int]] = {}
    f1_scores = []
    for index, name in enumerate(class_names):
        tp = int(matrix[index, index])
        fp = int(matrix[:, index].sum() - tp)
        fn = int(matrix[index, :].sum() - tp)
        support = int(matrix[index, :].sum())
        precision = tp / (tp + fp) if tp + fp else 0.0
        recall = tp / (tp + fn) if tp + fn else 0.0
        f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
        per_class[name] = {"precision": precision, "recall": recall, "f1": f1, "support": support}
        f1_scores.append(f1)
    return {
        "accuracy": float(np.mean(y_true == y_pred)) if len(y_true) else 0.0,
        "macro_f1": float(np.mean(f1_scores)) if f1_scores else 0.0,
        "per_class": per_class,
        "confusion_matrix": matrix.tolist(),
    }
