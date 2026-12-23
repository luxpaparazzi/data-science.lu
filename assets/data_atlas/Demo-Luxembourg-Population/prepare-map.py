"""Generate compact SVG paths from the public ACT boundaries (CC0)."""

from pathlib import Path
import json, urllib.request, shapely
from pyproj import Transformer
from shapely.ops import transform

p = Path(__file__).parent / 'data'
url = 'https://download.data.public.lu/resources/limites-administratives-du-grand-duche-de-luxembourg/20231123-101528/communes4326.geojson'
source = p / 'communes4326.geojson'
if not source.exists():
    urllib.request.urlretrieve(url, source)
f = json.loads(source.read_text())['features']
areas = {
    r['code']: r['municipality']
    for r in json.loads((p / 'rows.json').read_text())
}
assert len(f) == len(areas) == 100
# Project into Luxembourg coordinates before fitting the map to the screen.
proj = Transformer.from_crs(4326, 2169, always_xy=True).transform
geo = [transform(proj, shapely.geometry.shape(r['geometry'])) for r in f]
x, y, X, Y = shapely.total_bounds(geo)
s = 600 / (Y - y)


# Reverse the vertical axis because SVG coordinates increase downwards.
def path(ring):
    points = []
    for point in ring.coords:
        left = (point[0] - x) * s + 4
        top = (Y - point[1]) * s + 4
        points.append(f"{left:.2f},{top:.2f}")
    return "M" + " ".join(points) + "Z"


# Preserve islands and interior boundaries under the same municipality code.
out = {}
for feature, geometry in zip(f, geo):
    code = feature["properties"]["LAU2"]
    assert areas[code] == feature["properties"]["COMMUNE"]
    paths = []
    for polygon in shapely.get_parts(geometry):
        paths.append(path(polygon.exterior))
        for ring in polygon.interiors:
            paths.append(path(ring))
    out[code] = "".join(paths)
assert set(out) == set(areas)
(p / 'map.json').write_text(
    json.dumps(dict(width=int((X - x) * s + 9), paths=out))
)
