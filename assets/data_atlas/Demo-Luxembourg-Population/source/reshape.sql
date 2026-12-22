-- 1. One Parquet row holds 16 annual counts.
CREATE TABLE wide AS
SELECT * FROM read_parquet('population.parquet');

-- 2. Stack the year columns into observations.
-- The app generates these SELECTs in query.js.
-- This equivalent SQL uses DuckDB's UNPIVOT.
CREATE TABLE observations AS
SELECT code, municipality, canton,
       CAST(substr(label, 2) AS INTEGER) AS yr,
       residents
FROM (
  UNPIVOT wide
  ON COLUMNS('^y[0-9]{4}$')
  INTO NAME label VALUE residents
);

-- 3. Check that 100 places × 16 years = 1,600.
SELECT count(*) FROM observations;
