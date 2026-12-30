"""Check an extracted Atlas directory without modifying it. Python standard library only."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = 'atlas-manifest.json'


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def verify(root, archive=None, strict=False):
    print('Checking', root.resolve())
    saved = (root / MANIFEST).read_bytes()
    manifest = json.loads(saved)
    version = manifest['atlas_version']
    schema = manifest['schema_version']
    files = manifest['files']
    errors = []
    if type(version) is not int or version < 1 or type(schema) is not int:
        raise ValueError('Invalid release or schema number')
    if not files or MANIFEST in files or manifest['file_count'] != len(files)+1:
        raise ValueError('Invalid file inventory')
    if len(set(k.casefold() for k in files)) != len(files):
        raise ValueError('Case collision in file inventory')
    for key in ['atlas-content.json','atlas-offline.js','SITEBUILDER.md','AGENTS.md',
                'quality-checks/verify-delivery.py','quality-checks/verify-render-contract.py']:
        if key not in files:
            errors.append('Missing inventory entry: '+key)
    for name, digest in files.items():
        path = PurePosixPath(name)
        if path.is_absolute() or '..' in path.parts or ':' in name or chr(92) in name or path.as_posix()!=name:
            raise ValueError('Invalid inventory path: '+name)
        file = root / path
        if not file.is_file():
            errors.append('Missing: '+name)
        elif sha256(file.read_bytes()) != digest:
            errors.append('Changed: '+name)
    if strict:
        extras = {p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file()}-set(files)-{MANIFEST}
        errors.extend('Unexpected: '+name for name in sorted(extras))
    if (root/'atlas-content.json').is_file():
        source = json.loads((root/'atlas-content.json').read_bytes())
        for key in ('atlas_version','schema_version'):
            if source.get(key)!=manifest[key]:
                errors.append(f'{key}: expected {manifest[key]}, got {source.get(key)}')
        if (root/'atlas-offline.js').is_file():
            mirror = (root/'atlas-offline.js').read_text(encoding='utf-8')
            if json.loads(mirror.split('window.atlasOffline = ',1)[1].strip()[:-1]) != source:
                errors.append('Offline catalogue differs from atlas-content.json')
        for key in ('demo_pages','study_pages'):
            for entry in source[key]:
                if entry['source_path'] not in files:
                    errors.append('Unlisted source: '+entry['source_path'])
    if archive:
        with zipfile.ZipFile(archive) as z:
            if len(z.namelist()) != len(files)+1 or set(z.namelist())!=set(files)|{MANIFEST}:
                errors.append('Archive file list mismatch')
            if z.read(MANIFEST)!=saved:
                errors.append('Archive manifest differs')
            for name,digest in files.items():
                if sha256(z.read(name))!=digest:
                    errors.append('Archive mismatch: '+name)
    if errors:
        raise ValueError(f'{len(errors)} discrepancies. First 20:\n'+'\n'.join(errors[:20]))
    print(f"PASS: Atlas v{version}, schema {schema}, {len(files)} verified files plus manifest.")
    return version


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--archive',type=Path,help='Optional release archive for editorial comparison')
    args.add_argument('--strict',action='store_true',help='Reject extra files in a clean supplier directory')
    options=args.parse_args()
    try:
        verify(ROOT,options.archive,options.strict)
    except (OSError,ValueError,TypeError,KeyError,IndexError,zipfile.BadZipFile) as exc:
        sys.exit(f'Incomplete or inconsistent delivery: {exc}')
