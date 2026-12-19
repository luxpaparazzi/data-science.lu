// Adapt reviewed SQL Server examples to the SQLite dialect shown in the editor.
const adaptations = {
  "Data cleaning — type conversion, duplicates and invalid ages": `WITH cleaned AS (
  SELECT DISTINCT id,
    CASE WHEN TRIM(age) <> '' AND (
      TRIM(age) NOT GLOB '*[^0-9]*' OR
      (SUBSTR(TRIM(age), 1, 1) IN ('-', '+') AND LENGTH(TRIM(age)) > 1
        AND SUBSTR(TRIM(age), 2) NOT GLOB '*[^0-9]*'))
      THEN CAST(TRIM(age) AS INTEGER) END AS age
  FROM raw_visits
)
SELECT id, age, CASE WHEN age BETWEEN 0 AND 120 THEN 0 ELSE 1 END AS review
FROM cleaned;`,
  "Derive recency and frequency using only earlier visits": `-- The example cutoff is 1 April 2026.
SELECT patient_id, COUNT(*) AS prior_visits,
  CAST(julianday('2026-04-01') - julianday(MAX(visit_date)) AS INTEGER) AS recency
FROM visits
WHERE visit_date < '2026-04-01'
GROUP BY patient_id;`,
  "Apply training statistics to held-out rows": `WITH fit AS (
  SELECT AVG(age * 1.0) AS m,
    SQRT((SUM(age * age) - SUM(age) * SUM(age) * 1.0 / COUNT(age))
      / NULLIF(COUNT(age) - 1, 0)) AS s
  FROM patients WHERE split = 'train'
)
SELECT id, (COALESCE(age, m) - m) / NULLIF(s, 0) AS z_age
FROM patients CROSS JOIN fit;`,
  "Mean, median, variance and standard deviation": `WITH ranked AS (
  SELECT x, ROW_NUMBER() OVER (ORDER BY x) AS rn, COUNT(*) OVER () AS n
  FROM observations WHERE x IS NOT NULL
)
SELECT AVG(x) AS mean_x,
  SQRT((SUM(x*x) - SUM(x)*SUM(x)/COUNT(*)) / NULLIF(COUNT(*)-1, 0)) AS sd,
  (SUM(x*x) - SUM(x)*SUM(x)/COUNT(*)) / NULLIF(COUNT(*)-1, 0) AS variance,
  AVG(CASE WHEN rn IN ((n+1)/2, (n+2)/2) THEN x END) AS median
FROM ranked;`,
  "Estimate standard errors for a mean and a binary proportion": `SELECT
  SQRT((SUM(x*x) - SUM(x)*SUM(x)/COUNT(x)) / NULLIF(COUNT(x)-1, 0)) / SQRT(COUNT(x)) AS se_mean,
  SQRT(AVG(1.0*flag) * (1-AVG(1.0*flag)) / COUNT(flag)) AS se_p
FROM sample;`,
  "Classification thresholds — compare outcomes on validation data": `WITH thresholds(cutoff) AS (VALUES (.2), (.5), (.8))
SELECT cutoff,
  AVG(CASE WHEN actual = 1 THEN CASE WHEN p >= cutoff THEN 1.0 ELSE 0.0 END END) AS tpr,
  AVG(CASE WHEN actual = 0 THEN CASE WHEN p >= cutoff THEN 1.0 ELSE 0.0 END END) AS fpr
FROM validation CROSS JOIN thresholds
GROUP BY cutoff;`,
  "Primary and foreign keys — relate customers to orders": `CREATE TABLE ExampleCustomer (
  CustomerID INTEGER PRIMARY KEY,
  Name TEXT
);
CREATE TABLE ExampleOrders (
  OrderID INTEGER PRIMARY KEY,
  CustomerID INTEGER REFERENCES ExampleCustomer(CustomerID)
);
-- Inspect the created table.
PRAGMA table_info(ExampleOrders);`,
  "Resolve many-to-many with a unique bridge pair": `CREATE TABLE Enrollment (
  student_id INTEGER REFERENCES Students(id),
  course_id INTEGER REFERENCES Courses(id),
  PRIMARY KEY (student_id, course_id)
);
-- Inspect the bridge table.
PRAGMA table_info(Enrollment);`,
  "ELT transforms staged rows before loading the target": `INSERT INTO clean_visits(id, clinic)
SELECT DISTINCT id, TRIM(clinic)
FROM stage_visits WHERE id IS NOT NULL;

SELECT * FROM clean_visits;`,
  "Keep filters and change group context": `-- SQLite uses UNION ALL in place of GROUPING SETS.
SELECT 'region and product' AS level, region, product, SUM(revenue) AS sales
FROM sales WHERE year_no = 2026 GROUP BY region, product
UNION ALL
SELECT 'region', region, NULL, SUM(revenue)
FROM sales WHERE year_no = 2026 GROUP BY region
UNION ALL
SELECT 'total', NULL, NULL, SUM(revenue)
FROM sales WHERE year_no = 2026;`,
  "Covering index — filter by sale date and include revenue": `-- SQLite includes both columns in the index.
CREATE INDEX IX_FactSales_Date ON FactSales(SaleDate, Revenue);
-- Inspect the indexed columns.
PRAGMA index_info(IX_FactSales_Date);`,
  "Year-to-date revenue — sum sales through the reporting date": `-- The example reporting date is 30 September 2026.
SELECT SUM(Revenue) AS YTD
FROM FactSales
WHERE SaleDate >= date('2026-09-30', 'start of year')
  AND SaleDate <= '2026-09-30';`,
  "Month, quarter and previous-year comparison": `-- The example reporting date is 31 August 2026.
SELECT
  SUM(CASE WHEN strftime('%m', day_date) = strftime('%m', '2026-08-31') THEN revenue END) AS mtd,
  SUM(CASE WHEN (CAST(strftime('%m', day_date) AS INTEGER)-1)/3 =
    (CAST(strftime('%m', '2026-08-31') AS INTEGER)-1)/3 THEN revenue END) AS qtd
FROM daily
WHERE strftime('%Y', day_date) = strftime('%Y', '2026-08-31')
  AND day_date <= '2026-08-31';

SELECT SUM(revenue) AS prior_ytd FROM daily
WHERE day_date BETWEEN date('2026-08-31', 'start of year', '-1 year')
  AND date('2026-08-31', '-1 year');`,
  "CASE, NULL and date functions": `SELECT patient_id,
  CASE WHEN days > 7 THEN 'Long' ELSE 'Short' END AS stay_group,
  COALESCE(ward_id, 0) AS ward_id,
  CAST(julianday(discharge_date) - julianday(admission_date) AS INTEGER) AS day_diff,
  date(admission_date) AS admitted
FROM patients;`,
  "Conditional aggregation and APPLY": `SELECT ward_id, SUM(CASE WHEN days > 7 THEN 1 ELSE 0 END) AS n
FROM patients GROUP BY ward_id;

-- A correlated subquery replaces OUTER APPLY in SQLite.
SELECT w.ward_id, (
  SELECT p.patient_id FROM patients AS p
  WHERE p.ward_id = w.ward_id
  ORDER BY p.days DESC, p.patient_id LIMIT 1
) AS patient_id
FROM wards AS w;`,
};

export function sqliteCode(title, source) {
  if (adaptations[title]) return adaptations[title];
  return source
    .replace(/\bdbo\./gi, "")
    .replace(/\bNEWID\(\)/gi, "RANDOM()")
    .replace(/CAST\(days AS decimal\(10,\s*2\)\)/gi, "CAST(days AS REAL)")
    .replace(/'20260101'/g, "'2026-01-01'")
    .replace(/@asof\b/gi, "'2026-03-31'")
    .replace(/@last_watermark\b/gi, "'2026-01-01'")
    .replace(/@new_watermark\b/gi, "'2026-03-31'")
    .replace(/SELECT TOP \(10\)([\s\S]*?)(ORDER BY days DESC,\s*patient_id);/i, "SELECT$1$2\nLIMIT 10;");
}
