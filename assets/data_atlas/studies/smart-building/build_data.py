"""Rebuild offline study inputs from the authoritative illustrated CSV files."""
from pathlib import Path
import csv,json
root=Path(__file__).resolve().parents[2]
folder=root/'sample_data/iot'
data={}
for name in ['meter','meter_missing','weather','tariff']:
    with (folder/(name+'.csv')).open(newline='',encoding='utf-8') as file:
        rows=csv.reader(file); next(rows)
        data[name]=[[timestamp,float(value)] for timestamp,value in rows]
(Path(__file__).parent/'study-data.js').write_text(
    '/* Offline mirror of the four CSV files. Regenerate with build_data.py. */\nwindow.smartBuildingData = '
    +json.dumps(data,indent=2)+';\n',encoding='utf-8')
