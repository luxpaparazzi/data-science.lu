# Simplified event identifiers in two synthetic feeds.
live = {1: "off", 3: "off"}
history = {1: "off", 2: "on", 3: "off"}
missing = sorted(history.keys() - live.keys())
print("Missing IDs:", missing)
live.update(history)
print("States:", [live[k] for k in sorted(live)])
