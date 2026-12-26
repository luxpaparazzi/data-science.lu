CREATE OR REPLACE TEMP TABLE patients AS
SELECT * FROM (VALUES
  ('North', 30), ('South', 50),
  ('North', 40), ('South', 60)
) AS records(region, age);
