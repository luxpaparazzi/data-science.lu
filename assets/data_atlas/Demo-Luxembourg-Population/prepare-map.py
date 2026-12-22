"""Generate compact SVG paths from the public ACT boundaries (CC0)."""
from pathlib import Path
import json,urllib.request,shapely
from pyproj import Transformer
from shapely.ops import transform
p=Path(__file__).parent/'data'
url='https://download.data.public.lu/resources/limites-administratives-du-grand-duche-de-luxembourg/20231123-101528/communes4326.geojson'
source=p/'communes4326.geojson'
if not source.exists():urllib.request.urlretrieve(url,source)
f=json.loads(source.read_text())['features']
areas={r['code']:r['municipality'] for r in json.loads((p/'rows.json').read_text())}
assert len(f)==len(areas)==100
proj=Transformer.from_crs(4326,2169,always_xy=True).transform
geo=[transform(proj,shapely.geometry.shape(r['geometry'])) for r in f]
x,y,X,Y=shapely.total_bounds(geo)
s=600/(Y-y)
def path(ring):return 'M'+' '.join(f'{(a-x)*s+4:.2f},{(Y-b)*s+4:.2f}' for a,b,*_ in ring.coords)+'Z'
out={}
for r,g in zip(f,geo):
 c=r['properties']['LAU2']
 assert areas[c]==r['properties']['COMMUNE']
 out[c]=''.join(path(poly.exterior)+''.join(map(path,poly.interiors)) for poly in shapely.get_parts(g))
assert set(out)==set(areas)
(p/'map.json').write_text(json.dumps(dict(width=int((X-x)*s+9),paths=out)))
