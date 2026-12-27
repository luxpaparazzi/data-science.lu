SELECT COUNT(*) AS cases,
       AVG(ABS(observed - "average")) AS mae
FROM backtest
WHERE year = 2026
