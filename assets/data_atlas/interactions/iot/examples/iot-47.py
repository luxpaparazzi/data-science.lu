heart_rate = [
    147, 138, 145, 141, 142, 139, 141, 146, 144, 148,
    146, 144, 148, 144, 145, 142, 143, 140, 146, 139,
    145, 142, 146, 145, 148, 145, 138, 143, 139, 141,
]
threshold = 145

qualifying = sum(rate >= threshold for rate in heart_rate)
average = sum(heart_rate) / len(heart_rate)
print(f"Mean {average:.1f} bpm")
print(f"Time at or above threshold {qualifying} s")
