# Assume the provider and delivery have already been verified.
def receive(db, delivery):
    with db:
        cur = db.execute(
            "INSERT INTO inbox VALUES (?) ON CONFLICT DO NOTHING",
            (delivery,))
    return "Stored" if cur.rowcount else "Already stored"

if __name__ == "__main__":
    import sqlite3
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE inbox (delivery TEXT PRIMARY KEY)")
    for delivery in ["evt-17", "evt-17", "evt-18"]:
        print(delivery, receive(db, delivery))
    db.close()
