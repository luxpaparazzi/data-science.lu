from decimal import Decimal

# One import meter on 15 January 2026. Hours are UTC.
meter = {  # kWh
    17: Decimal("1211.13"),
    19: Decimal("1214.69"),
}
price = {17: Decimal("0.24"), 18: Decimal("0.34")}  # €/kWh

for hour in (17, 18):
    start = meter.get(hour)
    end = meter.get(hour + 1)
    if start is None or end is None:
        print(f"{hour}:00   unknown")

combined = meter[19] - meter[17]
if combined < 0:
    raise ValueError("Check counter continuity")
low = combined * min(price.values())
high = combined * max(price.values())
print(f"Combined   {combined:.2f} kWh")
print(f"Charge     €{low:.4f} to €{high:.4f}")
