WITH test AS (
  SELECT declineProbability >= 0.15 AS alert,
         observed < 0 AS decline
  FROM backtest
  WHERE year BETWEEN 2024 AND 2026
)
SELECT COUNT(*) AS cases,
  COUNT(*) FILTER (WHERE alert AND decline) AS tp,
  COUNT(*) FILTER (WHERE alert AND NOT decline) AS fp,
  COUNT(*) FILTER (WHERE NOT alert AND decline) AS fn,
  COUNT(*) FILTER (WHERE NOT alert AND NOT decline) AS tn
FROM test
