# 20 February, 18:00–19:00 UTC, kWh
actual = 4.150
estimate = 1.201246789
threshold = 0.195436626

# Day in February 2026, paired hours, absolute error totals
# for model and previous-day baseline (kWh), review count
daily = [
    (19, 24, 2.059012428, 2.35, 1),
    (20, 24, 5.375359502, 5.28, 3),
    (21, 24, 3.937547890, 5.06, 2),
    (22, 24, 1.882268992, 1.69, 1),
    (23, 24, 1.900011549, 1.81, 2),
    (24, 24, 1.841036912, 2.25, 0),
    (25, 24, 1.756771058, 2.03, 0),
]

error = abs(actual - estimate)
print(f"Hourly error {error:.3f} kWh")
print("Review", error > threshold)

hours = reviews = 0
model_total = base_total = 0.0
for day, count, model_error, base_error, flags in daily:
    hours += count
    reviews += flags
    model_total += model_error
    base_total += base_error

print(f"Model MAE    {model_total / hours:.4f} kWh")
print(f"Baseline MAE {base_total / hours:.4f} kWh")
print(f"Review flags {reviews} of {hours}")
