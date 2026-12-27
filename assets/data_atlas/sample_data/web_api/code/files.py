from pathlib import Path
from html.parser import HTMLParser
import csv, json
data = Path(__file__).resolve().parents[1] / "data"

class Links(HTMLParser):
    def handle_starttag(self, tag, attrs):
        if tag == "a" and "href" in dict(attrs):
            self.links.append(dict(attrs)["href"])

parser = Links()
parser.links = []
parser.feed((data / "index.html").read_text(encoding="utf-8"))
print("First links:", parser.links[:2])

with (data / "luxembourg_population.csv").open(encoding="utf-8-sig") as f:
    rows = list(csv.DictReader(f))
keys = {(r["CANTON"], r["TIME_PERIOD"]) for r in rows}
assert len(keys) == len(rows)
print("Area codes:", len({r["CANTON"] for r in rows}))
print("Reference years:", len({r["TIME_PERIOD"] for r in rows}))
print("Source rows:", len(rows))

places = json.loads((data / "rows.json").read_text(encoding="utf-8"))
print("2026 population:", sum(p["y2026"] for p in places))
