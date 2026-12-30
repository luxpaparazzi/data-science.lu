from decimal import Decimal

# One import meter on 15 January 2026. Hours are UTC.
# Arrival time, measurement hour and cumulative kWh
deliveries = [
    ("17:01", 17, Decimal("1211.13")),
    ("19:01", 19, Decimal("1214.69")),
    ("19:03", 18, Decimal("1212.59")),
    ("19:04", 18, Decimal("1212.59")),
]
price = {17: Decimal("0.24"), 18: Decimal("0.34")}  # €/kWh

meter = {}
for received, hour, reading in deliveries:
    if hour in meter:
        if meter[hour] != reading:
            raise ValueError(f"{received}   conflicting reading")
        continue
    meter[hour] = reading

charge = Decimal("0")
for hour in (17, 18):
    used = meter[hour + 1] - meter[hour]
    if used < 0:
        raise ValueError("Check counter continuity")
    charge += used * price[hour]
print(f"{len(deliveries)} deliveries   {len(meter)} readings")
print(f"Revised charge   €{charge:.4f} → €{charge:.2f}")
