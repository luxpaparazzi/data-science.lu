"""Generate expected metadata outside the package once per test process."""
import os, tempfile, subprocess, sys
from pathlib import Path
from functools import lru_cache
_root=Path(__file__).resolve().parents[1]
@lru_cache(maxsize=1)
def metadata():
    tmp=tempfile.TemporaryDirectory(prefix="atlas-check-")
    import atexit
    atexit.register(tmp.cleanup)
    subprocess.run([sys.executable,"-B",str(_root/"metadata_release.py")],check=True,
                   env={**os.environ,"ATLAS_INTERNAL_REVIEW_DIR":tmp.name})
    return Path(tmp.name)/"metadata"
