# src/patient_tools/summary.py
import numpy as np


def mean_days(values):
    """Return mean stay length."""
    if len(values) == 0:
        raise ValueError("Empty sample")
    return float(np.mean(values))
