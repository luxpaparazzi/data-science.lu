"""Rebuild v320 review files and the offline mirror from the current catalogue."""
import json,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
raw=(root/'atlas-content.json').read_text(encoding='utf-8')
data=json.loads(raw)
(root/'atlas-offline.js').write_text('// Generated from atlas-content.json for offline viewing.\nwindow.atlasOffline = '+raw.rstrip()+';\n',encoding='utf-8')
for key in data['review_units']:
 name='review/'+key+'.html'
 value=data['source_previews'][name]
 value=re.sub(r'@@asset:([a-z0-9-]+\.txt)@@',lambda m:(root/'review'/m[1]).read_text(encoding='utf-8'),value)
 (root/name).write_text(value,encoding='utf-8')
