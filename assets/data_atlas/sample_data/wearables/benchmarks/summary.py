from pathlib import Path
folder = Path(__file__).parent
import pandas as pd,sys
raw=pd.concat([pd.read_json(x,lines=True) for x in (sys.argv[1:] or [folder/'native.jsonl',folder/'idb.jsonl'])])
assert len(raw)==21 and raw.seconds.eq(1114844).all()
assert raw.groupby("mode").trial.nunique().eq(3).all()
print(raw.groupby('mode').median().round(4).to_string())
