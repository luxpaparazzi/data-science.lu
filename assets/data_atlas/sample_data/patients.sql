-- Open patients.sqlite using a writable copy. Run one example at a time.
-- The four examples using sqrt() require SQLite math functions.

-- Data cleaning — type conversion, duplicates and invalid ages
WITH cleaned AS (
    SELECT DISTINCT id,
        CASE WHEN trim(age) <> ''
             AND trim(age) NOT GLOB '*[^0-9]*'
             THEN CAST(trim(age) AS INTEGER) END AS age
    FROM raw_visits
)
SELECT id, age,
       CASE WHEN age BETWEEN 0 AND 120 THEN 0 ELSE 1 END AS review
FROM cleaned
ORDER BY id, age LIMIT 5;

-- Profile completeness and spread by clinic
SELECT
    clinic,
    COUNT(*) AS n,
    COUNT(*) - COUNT(wait_min) AS missing,
    MIN(wait_min) AS shortest,
    ROUND(AVG(1.0 * wait_min), 3) AS mean_wait,
    MAX(wait_min) AS longest
FROM visits
GROUP BY clinic
ORDER BY clinic
LIMIT 5;

-- Derive recency and frequency using only earlier visits
SELECT
    patient_id,
    COUNT(*) AS prior_visits,
    CAST(julianday('2026-01-01') - julianday(MAX(visit_date)) AS INTEGER) AS recency
FROM visits
WHERE visit_date < '2026-01-01'
GROUP BY patient_id
ORDER BY patient_id
LIMIT 5;

-- Apply training statistics to held-out rows
WITH training AS (
    SELECT age, AVG(age) OVER () AS m
    FROM age_split WHERE split = 'train' AND age IS NOT NULL
), fit AS (
    SELECT AVG(age) AS m,
           sqrt(SUM((age-m)*(age-m)) / NULLIF(COUNT(*)-1, 0)) AS s
    FROM training
)
SELECT id, ROUND((COALESCE(age, m) - m) / NULLIF(s, 0), 3) AS z_age
FROM age_split CROSS JOIN fit
WHERE split = 'test'
ORDER BY id LIMIT 5;

-- Mean, median, variance and standard deviation
WITH ranked AS (
    SELECT x, ROW_NUMBER() OVER (ORDER BY x) AS pos,
           COUNT(*) OVER () AS n, AVG(x) OVER () AS m
    FROM observations WHERE x IS NOT NULL
), stats AS (
    SELECT AVG(x) AS mean_x,
           SUM((x-m)*(x-m)) / NULLIF(COUNT(*)-1, 0) AS v,
           AVG(CASE WHEN pos IN ((n+1)/2, (n+2)/2) THEN x END) AS median
    FROM ranked
)
SELECT ROUND(mean_x, 3) AS mean_x, ROUND(sqrt(v), 3) AS sd,
       ROUND(v, 3) AS variance, ROUND(median, 3) AS median
FROM stats;

-- Sample covariance and Pearson correlation
WITH centered AS (
    SELECT x - AVG(x) OVER () AS dx, y - AVG(y) OVER () AS dy
    FROM observations WHERE x IS NOT NULL AND y IS NOT NULL
)
SELECT ROUND(SUM(dx*dy) / NULLIF(COUNT(*)-1, 0), 3) AS cov_xy,
       ROUND(SUM(dx*dy) / NULLIF(sqrt(SUM(dx*dx)*SUM(dy*dy)), 0), 3) AS r
FROM centered;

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

-- Estimate standard errors for a mean and a binary proportion
WITH centered AS (
    SELECT x - AVG(x) OVER () AS dx, flag FROM sample
)
SELECT ROUND(sqrt(SUM(dx*dx) / NULLIF(COUNT(dx)-1, 0)
                  / COUNT(dx)), 4) AS se_mean,
       ROUND(sqrt(AVG(flag)*(1-AVG(flag)) / COUNT(flag)), 4) AS se_p
FROM centered;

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

-- Confusion matrix — count true and false positives and negatives
-- Count classification outcomes
SELECT
    SUM(CASE WHEN actual = 1 AND pred = 1 THEN 1 ELSE 0
        END) TP,
    SUM(CASE WHEN actual = 0 AND pred = 1 THEN 1 ELSE 0
        END) FP,
    SUM(CASE WHEN actual = 1 AND pred = 0 THEN 1 ELSE 0
        END) FN,
    SUM(CASE WHEN actual = 0 AND pred = 0 THEN 1 ELSE 0
        END) TN
FROM scores;

-- Classification thresholds — compare outcomes on validation data
WITH thresholds(cutoff) AS (VALUES (0.2), (0.5), (0.8))
SELECT cutoff,
       ROUND(AVG(CASE WHEN actual = 1 THEN p >= cutoff END), 3) AS tpr,
       ROUND(AVG(CASE WHEN actual = 0 THEN p >= cutoff END), 3) AS fpr
FROM validation CROSS JOIN thresholds
GROUP BY cutoff ORDER BY cutoff DESC;

-- ELT transforms staged rows before loading the target
INSERT INTO clean_visits(id, clinic)
SELECT DISTINCT id, TRIM(clinic)
FROM stage_visits WHERE id IS NOT NULL
ON CONFLICT(id, clinic) DO NOTHING;
SELECT changes() AS inserted_rows;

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
