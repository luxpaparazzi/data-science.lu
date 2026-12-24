"""Build the complete source, saved results and portable DS/ML dashboard."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from notebook_builder import publish

if __name__ == "__main__":
    publish(HERE)
