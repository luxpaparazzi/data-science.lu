SELECT b.year,
       COUNT(*) AS municipalities,
       SUM(b.residents) AS residents,
       SUM(b.residents - a.residents) AS change
FROM annual AS b
JOIN annual AS a
  ON a.code = b.code AND a.year = b.year - 1
WHERE b.year = 2026
-- AND b.canton = 'Capellen'
GROUP BY b.year;