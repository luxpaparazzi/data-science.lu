"""Copy reusable runtime files to a new directory while preserving module-relative paths."""
import argparse, json, shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
APP=ROOT/'interactions/standalone'
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('destination',type=Path,help='New directory outside the release')
args=parser.parse_args()
out=args.destination.resolve()
if out.is_relative_to(ROOT) or out.exists():parser.error('Choose a new directory outside the release')
units=json.loads((APP/'units.json').read_text())
legacy=json.loads((ROOT/'interactions/legacy/standalone.json').read_text())
assert len(legacy)==25 and {r['unit'] for r in legacy.values()}==set(units)
files=set()
def include(source):
    source=source.resolve()
    if not source.is_relative_to(ROOT):raise ValueError(source)
    if source.is_dir():
        for f in source.rglob('*'):
            if f.is_file():include(f)
    elif source.is_file():files.add(source)
    else:raise FileNotFoundError(source)
for name in ['host.html','boot.mjs','index.mjs','units.json','images']:include(APP/name)
for unit in units.values():
    for path in [unit['markup'],*unit['inputs'].values(),*unit['dependencies']]:include(APP/path)
    for key in ['style','editor']:
        if key in unit:include(APP/unit[key])
    for path in unit.get('onActivation',[]):include((ROOT if path.startswith('Demo-') else APP)/path)
    if 'decoder' in unit:include(ROOT/unit['decoder'])
for record in legacy.values():
    assert (ROOT/'interactions/legacy'/record['script']).resolve() in files
    assert record['owner']==units[record['unit']]['owner']
    assert (ROOT/record['owner']).resolve() not in files
out.mkdir(parents=True)
for path in sorted(files):
    destination=out/path.relative_to(ROOT)
    destination.parent.mkdir(exist_ok=True,parents=True)
    shutil.copyfile(path,destination)
print(f'Staged {len(files)} runtime files for {len(units)} units. Keep existing website routes and downloads.')
