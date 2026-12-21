-- Run the queries separately with patients.sqlite.

-- Summarise the 17 observations before plotting them
WITH observations_reading(x) AS (
    VALUES (-12), (-8), (0), (2), (4), (4), (4), (6), (7),
           (8), (9), (10), (10), (12), (14), (22), (34)
)
SELECT COUNT(*) AS n, ROUND(AVG(x), 2) AS mean_x,
       MIN(x) AS smallest, MAX(x) AS largest,
       MAX(x) - MIN(x) AS span
FROM observations_reading;

-- Check complete pairs before measuring association
WITH pairs(point, x, y) AS (
    VALUES ('A',1,4), ('B',2,2), ('C',3,8),
           ('D',4,5), ('E',5,10), ('F',6,7)
)
SELECT COUNT(*) AS pairs_used, AVG(x) AS mean_x, AVG(y) AS mean_y
FROM pairs
WHERE x IS NOT NULL AND y IS NOT NULL;

-- Stratified sampling — random selection within each stratum
-- Random selection within each stratum
WITH ranked AS (
    SELECT
        clinic, patient_id,
        ROW_NUMBER() OVER (
            PARTITION BY clinic
            ORDER BY random()
        ) rn
    FROM (SELECT DISTINCT clinic, patient_id FROM visits)
)
SELECT
    clinic, patient_id
FROM ranked
WHERE rn <= 10
ORDER BY rn, clinic
LIMIT 5;

-- Check the sample behind a proportion estimate
SELECT COUNT(flag) AS observed,
       COUNT(*) - COUNT(flag) AS missing,
       SUM(flag) AS positive,
       ROUND(AVG(flag), 3) AS proportion
FROM sample;

-- Block randomization by clinic
-- Randomize within clinic blocks
SELECT
    id,
    clinic,
    ROW_NUMBER() OVER (
        PARTITION BY clinic
        ORDER BY random()
    ) % 2 AS treatment
FROM participants
ORDER BY clinic, id
LIMIT 5;

-- SELECT, DISTINCT and aliases
SELECT
    patient_id,
    age,
    days AS stay_days
FROM Patients
ORDER BY patient_id
LIMIT 5;

SELECT DISTINCT 
    ward_id
FROM Patients
ORDER BY ward_id
LIMIT 5;

SELECT patient_id,
    days
FROM Patients
ORDER BY days DESC,
    patient_id
LIMIT 5;

-- WHERE and logical operators
SELECT
    patient_id, age, days
FROM Patients
WHERE age >= 65
    AND days > 3
ORDER BY patient_id
LIMIT 5;

-- Alternative filters for the query above
-- WHERE ward_id IN (1, 2, 3)
-- WHERE age BETWEEN 18 AND 64
-- WHERE name LIKE 'A%'
-- WHERE discharge_date IS NULL
-- WHERE NOT (age < 18
--     OR days = 0)

-- JOIN and relationships
SELECT
    p.patient_id,
    w.ward_name
FROM Patients AS p
INNER JOIN Wards AS w
    ON p.ward_id = w.ward_id
ORDER BY p.patient_id
LIMIT 5;

SELECT
    p.patient_id,
    w.ward_name
FROM Patients AS p
LEFT JOIN Wards AS w
    ON p.ward_id = w.ward_id
ORDER BY p.patient_id
LIMIT 5;

-- GROUP BY, aggregate and HAVING
SELECT
    ward_id,
    COUNT(*) AS records,
    COUNT(DISTINCT patient_id) AS patients,
    ROUND(AVG(days), 3) AS avg_days,
    SUM(days) AS total_days,
    MIN(days) AS min_days,
    MAX(days) AS max_days
FROM Patients
WHERE age >= 18
GROUP BY ward_id
HAVING COUNT(*) >= 5
ORDER BY avg_days DESC, ward_id
LIMIT 5;

-- CASE, NULL and date functions
SELECT
    patient_id,
    CASE WHEN days > 7 THEN 'Long' ELSE 'Short' END AS stay_group,
    COALESCE(ward_id, 0) AS ward_id,
    CAST(julianday(discharge_date) - julianday(admission_date) AS INTEGER) AS day_diff,
    date(admission_date) AS admitted
FROM Patients
ORDER BY patient_id
LIMIT 5;

-- Set operations — combine rows with UNION ALL and find differences with EXCEPT
SELECT patient_id
FROM (
    SELECT
        patient_id
    FROM Patients2025
    UNION ALL
    SELECT
        patient_id
    FROM Patients2026
) AS result
ORDER BY patient_id
LIMIT 5;

SELECT patient_id
FROM (
    SELECT
        patient_id
    FROM Patients2025
    EXCEPT
    SELECT
        patient_id
    FROM Patients2026
) AS result
ORDER BY patient_id
LIMIT 5;

-- Subqueries and EXISTS
-- Subqueries and EXISTS
SELECT
    patient_id,
    days
FROM Patients
WHERE days > (
    SELECT
        AVG(1.0 * days)
    FROM Patients
)
ORDER BY patient_id
LIMIT 5;

SELECT
    w.ward_id
FROM Wards AS w
WHERE EXISTS (
    SELECT
        1
    FROM Patients AS p
    WHERE p.ward_id = w.ward_id
)
ORDER BY ward_id
LIMIT 5;

-- Identify unusually long stays within each ward
SELECT p.ward_id, p.patient_id, p.days
FROM Patients AS p
WHERE p.days > (
    SELECT AVG(other.days)
    FROM Patients AS other
    WHERE other.ward_id = p.ward_id
)
ORDER BY p.ward_id, p.days DESC, p.patient_id
LIMIT 5;

-- CTEs and derived tables
WITH ward_stats AS (
    SELECT
        ward_id,
        ROUND(AVG(days), 3) AS avg_days
    FROM Patients
    GROUP BY ward_id
)
SELECT
    ward_id, avg_days
FROM ward_stats
WHERE avg_days > 5
ORDER BY ward_id
LIMIT 5;

SELECT
    ward_id, n
FROM (
    SELECT
        ward_id,
        COUNT(*) AS n
    FROM Patients
    GROUP BY ward_id
) AS s
WHERE n > 10
ORDER BY ward_id
LIMIT 5;

-- Window functions and OVER
SELECT
    patient_id,
    ward_id,
    days,
    ROUND(AVG(days) OVER (
        PARTITION BY ward_id
    ), 3) AS ward_avg,
    SUM(days) OVER (
        PARTITION BY ward_id
        ORDER BY admission_date,
            patient_id
        ROWS UNBOUNDED PRECEDING
    ) AS running_days
FROM Patients
ORDER BY ward_id, admission_date, patient_id
LIMIT 5;

-- Ranking and top N per group
WITH ranked AS (
    SELECT
        ward_id, patient_id, days,
        ROW_NUMBER() OVER (
            PARTITION BY ward_id
            ORDER BY days DESC,
                patient_id
        ) AS rn
    FROM Patients
)
SELECT
    ward_id, patient_id, days, rn
FROM ranked
WHERE rn <= 3
ORDER BY rn, ward_id
LIMIT 5;

-- Compare two ranking methods for ties
SELECT
    patient_id,
    days,
    RANK() OVER (
        ORDER BY days DESC
    ) AS position,
    DENSE_RANK() OVER (
        ORDER BY days DESC
    ) AS dense_position
FROM Patients
ORDER BY days DESC, patient_id
LIMIT 5;

-- LAG, LEAD and rolling windows
SELECT
    month,
    admissions,
    LAG(admissions) OVER (
        ORDER BY month
    ) AS prev,
    LEAD(admissions) OVER (
        ORDER BY month
    ) AS next_n,
    ROUND(AVG(admissions) OVER (
        ORDER BY month
        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
    ), 3) AS moving_avg_3
FROM MonthlyAdmissions
ORDER BY month
LIMIT 5;

-- Conditional aggregation and correlated subqueries
SELECT ward_id, SUM(CASE WHEN days > 7 THEN 1 ELSE 0 END) AS n
FROM Patients GROUP BY ward_id ORDER BY ward_id LIMIT 5;

SELECT w.ward_id,
       (SELECT patient_id FROM Patients AS p
        WHERE p.ward_id = w.ward_id
        ORDER BY days DESC, patient_id LIMIT 1) AS patient_id
FROM Wards AS w ORDER BY w.ward_id LIMIT 5;

-- Filter wards by the share of stays over a week
SELECT ward_id, COUNT(days) AS observed_stays,
       ROUND(100.0 * AVG(days > 7), 1) AS long_stays_pct
FROM Patients
WHERE ward_id IS NOT NULL
GROUP BY ward_id
HAVING AVG(days > 7) >= 0.25
ORDER BY long_stays_pct DESC;
