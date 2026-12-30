polls = [
    ("09:02", "09:00", 21.4),
    ("09:07", "09:00", 21.4),
    ("09:12", "09:10", 21.6),
]  # arrival, platform update (UTC), °C

seen = set()
for arrival, updated, temperature in polls:
    if updated in seen:
        print(f"{arrival} repeated the {updated} update")
    seen.add(updated)

print("Polls", len(polls))
print("Distinct update times", len(seen))
