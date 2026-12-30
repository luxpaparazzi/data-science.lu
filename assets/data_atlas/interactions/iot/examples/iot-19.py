plug_interval_s = 10
bytes_per_row = 180
retention_days = 90

monitor_rows = 10 * 3 * 24 * 60
plug_rows = 5 * (86_400 // plug_interval_s)
contact_rows = 10 * 20
daily_rows = monitor_rows + plug_rows + contact_rows
daily_gb = daily_rows * bytes_per_row / 1_000_000_000

print(f"Rows per day  {daily_rows:,}")
print(f"Rows per year {daily_rows * 365:,}")
print(f"Annual        {daily_gb * 365:.2f} GB")
print(f"Retained      {daily_gb * retention_days:.2f} GB")
