export function displayCode(topic, title, source) {
  if (topic === "Analytical Architecture and Performance" && title === "Compare plans against the same indexed filter") {
    return `# Compare plans against the same indexed filter.
plan = "EXPLAIN QUERY PLAN SELECT admission_date FROM patients WHERE admission_date = ?"
print(db.execute(plan, ("2026-01-03",)).fetchall())
db.execute("CREATE INDEX by_day ON patients(admission_date)")
print(db.execute(plan, ("2026-01-03",)).fetchall())`;
  }
  if (topic !== "Time Series" || title !== "Monthly sales with a trailing three-month mean") return source;
  return source
    .replace('avg = np.convolve(sales', 'if len(sales) < 3:\n    raise ValueError("At least three monthly values are needed for a three-month mean.")\navg = np.convolve(sales')
    .replace('range(1,25),sales,label="Monthly sales"', 'range(1,len(sales)+1),sales,label="Monthly sales"')
    .replace('range(3,25),avg,label="Trailing mean"', 'range(3,len(sales)+1),avg,label="Trailing mean"');
}
