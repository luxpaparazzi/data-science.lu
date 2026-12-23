from patient_tools import mean_days
import pytest


def test_mean():
    assert mean_days([2, 4, 6]) == 4


def test_empty():
    with pytest.raises(ValueError):
        mean_days([])
