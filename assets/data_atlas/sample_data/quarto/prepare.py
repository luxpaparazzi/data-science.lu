from pathlib import Path
from pandas_example import by_canton

year = 2026
counts = by_canton(year)
total = counts.sum()
lines = [
    f"On 1 January {year}, Luxembourg had **{total:,} residents**.",
    "", "## Five largest cantons", "",
    "| Canton | Residents | Share |", "|:-------|----------:|------:|",
]
for name, n in counts.head(5).items():
    lines.append(f"| {name} | {n:,} | {n / total:.2%} |")
Path("_figures.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
