meter = {8: 10, 9: 10, 11: 14}

for hour in range(8, 11):
    start = meter.get(hour)
    end = meter.get(hour + 1)
    if start is None or end is None:
        result = "missing boundary"
    elif end < start:
        result = "check reset"
    else:
        result = f"{end - start} kWh"
    print(f"{hour:02d}:00  {result}")
