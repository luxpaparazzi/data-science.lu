"""Reproduce the local Plotly results from the reviewed Atlas Python examples.

Optional author check, run only on a trusted catalogue after reviewing the selected
examples. Both modes execute Setup and code. Neither is part of the site build.
The reader needs only interactive.js and the existing browser-labs Plotly bundle.

    python -B plot-gallery/build_interactive.py --check
    python -B plot-gallery/build_interactive.py --write

Reference versions: plotly 6.9.0, numpy 2.3.5, pandas 2.2.3, scipy 1.17.0.
"""
import argparse
import json
import os
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(__file__).with_name('interactive.js').resolve()
BANNER = """// Generated from the Atlas plot examples by build_interactive.py.
// Plotly.js basic and its MIT notice are in browser-labs/plotly-basic.min.js
// and browser-labs/notices.html. No network request or Python runtime is needed.
window.atlasPlotData = """


def interactive_examples(node):
    if isinstance(node, dict):
        for ex in node.get('examples', []):
            if (isinstance(ex, dict) and ex.get('section') == 'plot'
                    and 'plotly' in ex.get('required_packages', [])):
                yield ex
        for child in node.values():
            yield from interactive_examples(child)
    elif isinstance(node, list):
        for child in node:
            yield from interactive_examples(child)


def capture(example):
    import plotly.graph_objects as go

    results = []

    def store(figure, *args, **kwargs):
        results.append(json.loads(figure.to_json()))

    namespace = {'__name__': '__main__'}
    with patch.object(go.Figure, 'show', store):
        for field in ('setup', 'code'):
            label = f"{example['id']}/{field}"
            exec(compile(example[field], label, 'exec'), namespace)
    if len(results) != 1 or not results[0].get('data'):
        raise ValueError(f"Expected one nonempty figure for {example['id']}")
    return {key: results[0].get(key) for key in ('data', 'layout', 'frames')}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--check', action='store_true', help='Compare against the packaged data')
    mode.add_argument('--write', action='store_true', help='Update the packaged data')
    args = parser.parse_args()
    os.chdir(ROOT)
    catalogue = json.loads((ROOT / 'atlas-content.json').read_text(encoding='utf-8'))
    plots = {}
    for example in interactive_examples(catalogue):
        key = example['id']
        if not key or key in plots:
            raise ValueError(f"Missing or duplicate example ID {key!r}")
        for item in example.get('required_files', []):
            if item.get('access') != 'local' or not (ROOT / item['path']).is_file():
                raise ValueError(f"Expected a local input for {key}")
        plots[key] = capture(example)
        print(key, len(plots[key]['data']), 'traces,', len(plots[key]['frames'] or []), 'frames')
    if not plots:
        raise ValueError('No interactive results found')
    payload = json.dumps(plots, separators=(',', ':'), sort_keys=True, allow_nan=False)
    content = BANNER + payload.replace('<', r'\u003c') + ';\n'
    if args.write:
        OUT.write_bytes(content.encode('utf-8'))
    elif OUT.read_text(encoding='utf-8') != content:
        raise SystemExit('Plotly data differs. Inspect the examples and package versions.')
    print('Wrote' if args.write else 'Verified', OUT.name)


if __name__ == '__main__':
    main()
