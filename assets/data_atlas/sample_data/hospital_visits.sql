-- Keep the original visit rows separate from the verified measurements.
BEGIN TRANSACTION;
CREATE TABLE "raw" (
"visit" TEXT,
  "patient" TEXT,
  "ward" TEXT,
  "days" INTEGER,
  "discharge" TEXT,
  "admission" TEXT
);
INSERT INTO "raw" VALUES('A','P1','North',2,'2025-01-05','2025-01-03');
INSERT INTO "raw" VALUES('B','P2','South',4,'2025-02-07','2025-02-03');
INSERT INTO "raw" VALUES('C','P3','North',3,'2025-02-11','2025-02-08');
INSERT INTO "raw" VALUES('D','P4','South',6,'2025-02-17','2025-02-11');
INSERT INTO "raw" VALUES('E','P5','North',5,'2025-02-25','2025-02-20');
INSERT INTO "raw" VALUES('F','P2','South',20,'2025-03-21','2025-03-01');
INSERT INTO "raw" VALUES('F','P2','South',20,'2025-03-21','2025-03-01');
CREATE TABLE "scale" (
"reading" TEXT,
  "grams" INTEGER
);
INSERT INTO "scale" VALUES('S11',50000);
INSERT INTO "scale" VALUES('S12',60000);
INSERT INTO "scale" VALUES('S13',70000);
INSERT INTO "scale" VALUES('S14',80000);
INSERT INTO "scale" VALUES('S15',140000);
CREATE TABLE "verified" (
"reading" TEXT,
  "visit" TEXT
);
INSERT INTO "verified" VALUES('S11','A');
INSERT INTO "verified" VALUES('S12','B');
INSERT INTO "verified" VALUES('S13','C');
INSERT INTO "verified" VALUES('S14','D');
INSERT INTO "verified" VALUES('S15','E');
CREATE TABLE "visits" (
"visit" TEXT,
  "patient" TEXT,
  "ward" TEXT,
  "days" INTEGER,
  "discharge" TEXT,
  "admission" TEXT
);
INSERT INTO "visits" VALUES('A','P1','North',2,'2025-01-05','2025-01-03');
INSERT INTO "visits" VALUES('B','P2','South',4,'2025-02-07','2025-02-03');
INSERT INTO "visits" VALUES('C','P3','North',3,'2025-02-11','2025-02-08');
INSERT INTO "visits" VALUES('D','P4','South',6,'2025-02-17','2025-02-11');
INSERT INTO "visits" VALUES('E','P5','North',5,'2025-02-25','2025-02-20');
INSERT INTO "visits" VALUES('F','P2','South',20,'2025-03-21','2025-03-01');
COMMIT;

-- Count repeated imports before computing stay lengths.
SELECT visit, COUNT(*) AS imported_rows, MAX(days) AS stay_days
FROM raw
GROUP BY visit
ORDER BY visit;

-- Match the verified reading before converting grams to kilograms.
SELECT v.visit, s.reading, s.grams / 1000.0 AS kg
FROM visits v
LEFT JOIN verified m ON v.visit=m.visit
LEFT JOIN scale s ON m.reading=s.reading
WHERE v.patient='P2' ORDER BY v.visit;

-- Compare the original mean with the mean after removing duplicates.
WITH cleaned AS (SELECT DISTINCT * FROM raw)
SELECT 'Before' AS stage, COUNT(*) AS rows, ROUND(AVG(days),1) AS mean_days FROM raw
UNION ALL
SELECT 'After', COUNT(*), ROUND(AVG(days),1) FROM cleaned;

-- Use earlier discharges only to describe visit F.
SELECT
    v.visit,
    v.days,
    CAST(julianday(v.discharge)-julianday(MAX(p.discharge)) AS INTEGER) AS recency,
    COUNT(CASE WHEN p.discharge>=date(v.discharge,'-1 year') THEN 1 END) AS prior_visits
FROM visits v
LEFT JOIN visits p ON v.patient=p.patient AND p.discharge<v.discharge
WHERE v.visit='F' GROUP BY v.visit,v.days,v.discharge;

-- Learn the scaling bounds and median from the training measurements.
WITH training AS (SELECT grams/1000.0 AS kg FROM scale),
stats AS (SELECT MIN(kg) AS low, MAX(kg) AS high,
(SELECT kg FROM training ORDER BY kg LIMIT 1 OFFSET 2) AS median_kg FROM training)
SELECT v.visit, median_kg, ROUND((median_kg-low)/(high-low),2) AS scaled_weight,
v.ward='North' AS north, v.ward='South' AS south
FROM visits v CROSS JOIN stats WHERE visit='F' ;
