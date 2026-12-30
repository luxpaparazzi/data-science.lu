pages = {
    None: ([(1, 3), (2, 5), (3, 2)], "2"),
    "2": ([(4, 7), (5, 4), (6, 1)], None),
}  # [(stay ID, days)], next cursor

cursor = None
seen = set()
stays = {}
while True:
    if cursor in seen:
        raise ValueError("Repeated cursor")
    seen.add(cursor)
    records, cursor = pages[cursor]
    for stay_id, days in records:
        if stay_id in stays:
            raise ValueError("Duplicate stay")
        stays[stay_id] = days
    if cursor is None:
        break
print(len(stays), "stays")
print(sum(stays.values()), "days")
