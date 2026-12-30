from decimal import Decimal

# One import meter on 15 January 2026. Hours are UTC.
meter = {  # kWh
    17: Decimal("1211.13"),
    18: Decimal("1212.59"),
    19: Decimal("1214.69"),
}
price = {17: Decimal("0.24"), 18: Decimal("0.34")}  # €/kWh

energy = Decimal("0")
charge = Decimal("0")
for hour in (17, 18):
    used = meter[hour + 1] - meter[hour]
    if used < 0:
        raise ValueError("Check counter continuity")
    cost = used * price[hour]
    energy += used
    charge += cost
    print(f"{hour}:00   {used:.2f} kWh   €{cost:.4f}")

print(f"Total   {energy:.2f} kWh   €{charge:.4f}")
print(f"Payable €{charge:.2f}")
