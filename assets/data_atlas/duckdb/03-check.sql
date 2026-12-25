CREATE OR REPLACE TEMP TABLE atlas_year AS
SELECT code, residents FROM read_csv('atlas_annual.csv')
WHERE year = 2026;

SELECT COUNT(*)::INTEGER AS rows_checked,
       COUNT(DISTINCT code)::INTEGER AS places,
       SUM(CASE WHEN a.residents = p.y2026
                THEN 0 ELSE 1 END)::INTEGER AS mismatches
FROM atlas_year a
FULL JOIN read_parquet('atlas_population.parquet') p USING (code);
