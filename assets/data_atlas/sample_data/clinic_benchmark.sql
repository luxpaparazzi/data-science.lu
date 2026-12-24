-- Use clinic_benchmark.py to supply the fixed source, file and format parameters.

-- name: Open
SELECT clinic, COUNT(*) AS visits, SUM(wait_min) AS minutes
FROM {source}
GROUP BY clinic
ORDER BY clinic;

-- name: Filter
SELECT month, COUNT(*) AS visits, SUM(wait_min) AS minutes
FROM {source}
WHERE clinic = 'B'
GROUP BY month
ORDER BY month;

-- name: Drill
SELECT visit_id, wait_min
FROM {source}
WHERE clinic = 'B' AND month = 4
ORDER BY visit_id
LIMIT 20;

-- name: CreateSample
CREATE TABLE raw AS
SELECT (200 * i + visit_id)::INTEGER AS visit_id,
       month::INTEGER AS month, clinic,
       (wait_min + (i % 5) - 2)::INTEGER AS wait_min
FROM range({copies}) AS series(i)
CROSS JOIN read_csv({file}, header=true)
ORDER BY visit_id;

-- name: Totals
SELECT COUNT(*), SUM(wait_min) FROM raw;

-- name: Sort
CREATE TABLE ordered AS SELECT * FROM raw ORDER BY clinic, month, visit_id;

-- name: CreateTable
CREATE TABLE saved.visits AS SELECT * FROM ordered;

-- name: SQLiteSchema
CREATE TABLE visits (visit_id INTEGER, month INTEGER, clinic TEXT, wait_min INTEGER);

-- name: Rows
SELECT * FROM ordered;

-- name: Insert
INSERT INTO visits VALUES (?,?,?,?);

-- name: Index
CREATE INDEX clinic_lookup ON visits(clinic, month, visit_id, wait_min);

-- name: Detach
DETACH saved;

-- name: Export
COPY {relation} TO {file} ({options});

-- name: Attach
ATTACH {file} AS saved;
