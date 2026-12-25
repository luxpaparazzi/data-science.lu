import duckdb
import pandas as pd

patients = pd.DataFrame({
    "region": ["North", "South", "North", "South"],
    "age": [30, 50, 40, 60]
})

result = duckdb.sql("""
    SELECT region, AVG(age) AS average_age
    FROM patients
    GROUP BY region
    ORDER BY region
""").df()

reference = patients.groupby(
    "region", as_index=False, dropna=False
).agg(average_age=("age", "mean"))

print(result)
pd.testing.assert_frame_equal(result, reference)
