temp = [21.5, 21.5, 21.4, 21.5, 21.4, 21.4, 21.4, 21.5, 21.4, 21.4, 21.1, 20.5, 19.9, 19.5, 19.1, 19.0, 19.3, 19.6, 19.9, 20.2, 20.4, 20.6, 20.8, 20.9, 21.0, 21.1, 21.2, 21.3, 21.3, 21.4]
opened, closed = 10, 15
baseline = temp[opened - 1]
hit = next((i for i in range(closed, len(temp))
            if abs(round(temp[i]*100) - round(baseline*100)) <= 50), None)
print("Baseline:", baseline, "°C")
if hit is None:
    print("Recovery not observed")
else:
    print(f"09:{hit:02d} UTC · {hit-closed} minutes")
