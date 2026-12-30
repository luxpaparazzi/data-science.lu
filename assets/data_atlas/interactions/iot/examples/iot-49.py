changes = [
    (11, "10:00", 21.1),
    (12, "09:00", 20.9),
]  # sequence, observed UTC, °C
stored = {"09:00": 20.8}
checkpoint = 10

for sequence, hour, value in changes:
    if sequence > checkpoint:
        stored[hour] = value
        checkpoint = sequence

for hour in sorted(stored):
    print(hour, stored[hour], "°C")
print("Checkpoint", checkpoint)
