import json
import plotly.io as pio

with open("population.json", encoding="utf-8") as file:
    data = json.load(file)
cases = []
for town in data.values():
    # The series starts in 2011. Compare January 2025 with January 2024.
    counts = town["counts"]
    declined = counts[2025 - 2011] < counts[2024 - 2011]
    cases.append((town["score"], declined))
positives = sum(declined for score, declined in cases)
negatives = len(cases) - positives

def rates(cutoff):
    flagged = [fell for score, fell in cases if score >= cutoff]
    hits = sum(flagged)
    false_alarms = len(flagged) - hits
    return false_alarms / negatives, hits / positives

# Start above every score, then include each distinct score in turn.
cutoffs = [1] + sorted({score for score, fell in cases}, reverse=True)
x, y = zip(*(rates(cutoff) for cutoff in cutoffs))
threshold = 10 / 100
false_rate, hit_rate = rates(threshold)
traces = [
    dict(x=x, y=y, mode="lines", name="ROC"),
    dict(x=[false_rate], y=[hit_rate], mode="markers", marker=dict(size=12),
         name=f"{false_rate:.2%} false, {hit_rate:.2%} detected"),
    dict(x=[0, 1], y=[0, 1], mode="lines", name="Chance",
         line=dict(dash="dash", color="grey"))
]
layout = dict(
    legend=dict(orientation="h", y=1.02, yanchor="bottom"),
    xaxis=dict(title=dict(text="False positive rate"), tickformat=".0%"),
    yaxis=dict(title=dict(text="True positive rate"), tickformat=".0%")
)
pio.show(dict(data=traces, layout=layout))
