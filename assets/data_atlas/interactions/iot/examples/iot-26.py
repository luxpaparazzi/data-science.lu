temperature = [  # tenths of °C
    215, 215, 214, 215, 214, 214, 214, 215, 214, 214,
    211, 205, 199, 195, 191, 190, 193, 196, 199, 202,
    204, 206, 208, 209, 210, 211, 212, 213, 213, 214,
]

opened, closed = 10, 15
baseline = temperature[opened - 1]
tolerance = 5  # tenths of a degree
lower = baseline - tolerance
upper = baseline + tolerance
print(f"Band {lower / 10:.1f}–{upper / 10:.1f} °C")

for minute in range(closed, len(temperature)):
    value = temperature[minute]
    if lower <= value <= upper:
        print(f"09:{minute:02d} UTC  {value / 10:.1f} °C")
        print(f"Elapsed {minute - closed} min")
        break
else:
    print("Recovery unobserved")
