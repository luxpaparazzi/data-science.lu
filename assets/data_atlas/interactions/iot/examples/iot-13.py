status = {"apower": 42.6, "aenergy": {"total": 1830.0}}

power_w = status.get("apower")
counter = status.get("aenergy")
energy_wh = counter.get("total") if counter else None

if power_w is None:
    print("Power missing")
else:
    print(f"Power {power_w:.1f} W")

if energy_wh is None:
    print("Counter missing")
else:
    print(f"Counter {energy_wh:.0f} Wh = {energy_wh / 1000:.3f} kWh")
