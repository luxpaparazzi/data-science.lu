intervals = [(0.8, 15), (0.4, 30)]  # kW, minutes

energy = 0
for power, minutes in intervals:
    energy += power * minutes / 60
print(f"Imported {energy:.2f} kWh")
