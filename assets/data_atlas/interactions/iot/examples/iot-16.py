import sqlite3

# Report ID, channel, value and unit at 09:00 UTC
batch = [
    ("desk-1", "temperature", 21.4, "°C"),
    ("desk-2", "humidity", 47, "%"),
    ("base-1", "co2", 842, "ppm"),
    ("out-1", "temperature", 6.8, "°C"),
    ("plug-1", "power", 42.6, "W"),
    ("plug-1", "energy", 1830, "Wh"),
]
later = [("desk-3", "temperature", 21.4, "°C")]

db = sqlite3.connect(":memory:")
db.execute("""
    CREATE TABLE readings (
        report_id TEXT NOT NULL, channel TEXT NOT NULL,
        observed_utc TEXT NOT NULL, value REAL, unit TEXT NOT NULL,
        PRIMARY KEY (report_id, channel)
    )
""")
insert = """
    INSERT INTO readings (report_id, channel, value, unit, observed_utc)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (report_id, channel) DO NOTHING
"""
for label, time, rows in [
    ("First", "09:00", batch), ("Retry", "09:00", batch), ("Later", "09:01", later)
]:
    before = db.total_changes
    with db:
        db.executemany(insert, [(*row, time) for row in rows])
    print(label, db.total_changes - before)
db.close()
