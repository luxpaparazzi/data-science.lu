"""Validate companion placement, browser targets and fixed checks without a server."""
from pathlib import Path
import json
from urllib.parse import urlsplit

root = Path(__file__).resolve().parents[1]
def nodes(value):
    if isinstance(value, dict):
        yield value
        for child in value.values():
            yield from nodes(child)
    elif isinstance(value, list):
        for child in value:
            yield from nodes(child)

catalogue = json.loads((root / 'atlas-content.json').read_text(encoding='utf8'))
samples = {e['id']: (page, e) for page in nodes(catalogue) if 'editorial' in page
           for e in page.get('examples', [])}
actions = companions = 0
for key, (page, e) in samples.items():
    if 'companion_to' in e:
        companions += 1
        parent = e['companion_to']
        assert samples[parent][0] is page and e['browser_runnable'] and e['saved_text'], key
        boxes = [box for box in page['example_boxes']
                    if any(key in g.get('example_ids',[]) for g in box['groups'])]
        assert len(boxes) == 1, key
        order = [i for g in boxes[0]['groups'] for i in g.get('example_ids',[])]
        assert order.index(key) < order.index(parent), key
    if e.get('registration_check'):
        assert e['runner'] == 'duckdb-register-csv' and key == 'duckdb-registration'
        assert 'atlas_annual.csv' in e['registration_check'] and e['saved_rows']
    if 'browser_action' not in e:
        continue
    actions += 1
    a = e['browser_action']
    dest = a['destination']
    assert a['label'] and (bool(e.get('browser_runnable')) == ('git_lab' in e)), key
    if a['mode'] == 'example':
        target = samples[dest][1]
        assert target['example_anchor'] and target['browser_runnable'], key
    else:
        u = urlsplit(dest)
        assert a['mode'] in ('link', 'embed') and not (u.scheme or u.netloc or u.query), key
        path = (root / u.path).resolve()
        assert path.is_relative_to(root) and path.suffix == '.html' and path.is_file(), key
        if 'git_lab' in e:
            assert a['mode']=='embed' and u.fragment==key and 'git-lab' in u.path
labs = sorted((e for _,e in samples.values() if 'git_lab' in e),key=lambda e:e['git_lab']['number'])
records = json.loads((root/'sample_data/git-lab/exercises.js').read_text(encoding='utf8').split(' = ',1)[1].strip()[:-1])
assert len(labs)==len(records)==13
for i,(e,rec) in enumerate(zip(labs,records),1):
    assert rec==dict(id=e['id'],title=e['title'],guide=e['guide'],meaning=e['interpretation'],source=e['local_source'],**e['git_lab'])
    assert rec['number']==i and (rec['transfer']=='simulated')==(i>=11)
assert samples["v325-api-weather-live"][1]["browser_action"]["destination"] == "api-weather"
assert (actions, companions) == (21, 5)
print('Verified', actions, 'browser destinations and', companions, 'companion placements')
