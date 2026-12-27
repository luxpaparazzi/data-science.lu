"""Generate the small, wholly synthetic fixtures. No network or personal data."""
import csv, json, sqlite3
from pathlib import Path
from datetime import datetime, timedelta, timezone
from xml.etree.ElementTree import Element,SubElement,ElementTree
R=Path(__file__).parent
rows=[(i*5,p,h) for i,(p,h) in enumerate(zip(
    [2.6,3,3.4,None,3.8,4.2,4.4,4,3.6,3.2,2.8,2.4],
    [110,114,118,120,124,128,132,134,133,130,126,122]))]
with (R/'activity_samples.csv').open('w',newline='') as f:
    w=csv.writer(f);w.writerow(['elapsed_s','speed_m_s','heart_rate_bpm']);w.writerows(rows)
ns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"
root=Element("TrainingCenterDatabase",xmlns=ns)
act=SubElement(SubElement(root,"Activities"),"Activity",Sport="Running")
SubElement(act,"Id").text="2026-01-01T09:00:00Z"
lap=SubElement(act,"Lap",StartTime="2026-01-01T09:00:00Z")
track=SubElement(lap,"Track")
for t,p,h in rows:
    point=SubElement(track,"Trackpoint")
    SubElement(point,"Time").text=(datetime(2026,1,1,9,tzinfo=timezone.utc)+timedelta(seconds=t)).isoformat().replace("+00:00","Z")
    SubElement(SubElement(point,"HeartRateBpm"),"Value").text=str(h)
ElementTree(root).write(R/'example_activity.tcx',encoding='utf-8',xml_declaration=True)
fixture={
    "garmin_hrv":{"hrvSummary":{"weeklyAvg":51,"lastNightAvg":49}},
    "polar_exercises":[{"id":"POL-01","sport":"RUNNING","start_time":"2026-01-01T09:00:00","duration":"PT1H","distance":10000.0}],
    "withings":{"status":0,"body":{"measuregrps":[{"date":1796083200,"measures":[{"type":1,"value":78450,"unit":-3}]}],"more":0,"offset":0}},
    "intervals_wellness":[{"id":"2026-12-01","weight":78.45,"restingHR":54}],
    "strava_activity":{"id":10001,"name":"Synthetic run"},
    "record_revisions":[{"source":"device","source_id":"A17","distance_m":12000,"revision":1},{"source":"device","source_id":"A17","distance_m":12100,"revision":2}],
    "outbound":{"external_id":"atlas-demo-001","start_date_local":"2027-01-03T00:00:00","name":"Example workout","steps":[{"minutes":10,"watts":150},{"minutes":5,"watts":200},{"minutes":5,"watts":120}]}
}
(R/'api_fixtures.json').write_text(json.dumps(fixture,indent=2)+'\n')
# Small durable SQLite input. All writes are on a disposable database.
path=R/'activity_samples.sqlite'
if path.exists():path.unlink()
with sqlite3.connect(path) as db:
    db.execute('CREATE TABLE samples(elapsed_s INTEGER PRIMARY KEY, speed_m_s REAL, heart_rate_bpm INTEGER)')
    db.executemany('INSERT INTO samples VALUES(?,?,?)',rows)
    db.commit()
