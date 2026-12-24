-- A negative change contributes one to the number of declines.
SELECT
    SUM(change) AS national_gain,
    SUM(CASE WHEN change < 0 THEN 1 ELSE 0 END) AS declines
FROM municipalities
