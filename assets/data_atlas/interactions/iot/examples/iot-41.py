scheduled = [0, None, 2, 1, None]

observed = [value for value in scheduled if value is not None]
print("Expected", len(scheduled))
print("Observed", len(observed))
print("Missing", len(scheduled) - len(observed))
