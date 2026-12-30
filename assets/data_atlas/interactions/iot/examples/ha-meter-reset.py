from decimal import Decimal

# One import meter on 15 January 2026. Hours are UTC.
meter = {  # kWh
    17: Decimal("1211.13"),
    18: Decimal("0.00"),
    19: Decimal("2.10"),
}
price = {17: Decimal("0.24"), 18: Decimal("0.34")}  # €/kWh

replaced_at = 18
for hour in (17, 18):
    used = meter[hour + 1] - meter[hour]
    if hour < replaced_at <= hour + 1 or used < 0:
        print(f"{hour}:00   unknown")
        continue
    cost = used * price[hour]
    print(f"{hour}:00   {used:.2f} kWh   €{cost:.4f}")
