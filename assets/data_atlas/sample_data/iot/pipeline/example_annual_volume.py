def annual(seconds=10, size=180, days=365):
    daily = 30 * 1440 + 5 * 86400 / seconds + 10 * 20
    rows = daily * days
    return f"{rows:,.0f} rows | {rows * size / 1e9:.2f} GB"

print(annual())
print(annual(seconds=1))
print(annual(size=500))
