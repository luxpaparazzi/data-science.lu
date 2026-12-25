SELECT canton, SUM(residents)::INTEGER AS population
FROM read_csv('atlas_annual.csv')
WHERE year = 2026
GROUP BY canton
ORDER BY population DESC, canton
LIMIT 3;
