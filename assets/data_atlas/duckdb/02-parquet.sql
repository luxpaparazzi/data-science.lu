SELECT canton, SUM(y2026 - y2025)::INTEGER AS gain
FROM read_parquet('atlas_population.parquet')
GROUP BY canton
ORDER BY gain DESC, canton
LIMIT 3;
