# src/patient_tools/summary.py
import numpy as np


def mean_days(values):
    """Return mean stay length."""
    # An empty group has no mean. Report the missing input explicitly.
    if len(values) == 0:
        raise ValueError("Empty sample")
    return float(np.mean(values))
