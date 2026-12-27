from building import building, at, ENTITY, TOKEN
from collectors import ha_history

with building() as url:
    groups = ha_history(url, TOKEN, ENTITY, at(6), at(9))
for group in groups:
    for row in group:
        print(row["last_updated"][11:16], row["state"], "kWh")
