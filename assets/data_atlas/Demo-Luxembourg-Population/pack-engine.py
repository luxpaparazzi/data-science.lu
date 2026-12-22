"""Compress the unchanged MVP engine for generic static hosts. Run when upgrading DuckDB."""
from pathlib import Path
import gzip,hashlib,json,sys
p=Path(__file__).parent/'vendor'
# Pass an upstream file outside the published folder.
source=Path(sys.argv[1]) if len(sys.argv)>1 else p/'duckdb-mvp.wasm'
raw=source.read_bytes()
if not raw.startswith(b'\x00asm'):raise ValueError('Expected the DuckDB WebAssembly module')
data=gzip.compress(raw,compresslevel=9,mtime=0)
assert gzip.decompress(data)==raw
name='engine-'+hashlib.sha256(data).hexdigest()[:12]+'.bin'
(p/name).write_bytes(data)
(p/'engine.json').write_text(json.dumps(dict(path=name,size=len(data),unpacked=len(raw)))+'\n')
