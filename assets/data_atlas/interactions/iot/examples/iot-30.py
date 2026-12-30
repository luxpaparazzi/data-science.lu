states = [
    ('06:00', '420', 'W'),
    ('06:05', '0.62', 'kW'),
    ('06:10', 'unavailable', 'W'),
    ('06:15', '800', 'W'),
]

to_kw = {"W": 0.001, "kW": 1.0}
for timestamp, state, unit in states:
    if state in (None, "unknown", "unavailable"):
        print(timestamp, state, "→ missing")
        continue
    if unit not in to_kw:
        raise ValueError(f"Unknown power unit {unit}")

    power_kw = float(state) * to_kw[unit]
    print(f"{timestamp} {state} {unit} → {power_kw:.2f} kW")
