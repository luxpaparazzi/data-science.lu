SELECT municipality, y2026 - y2025 AS gain
FROM wide
WHERE canton = 'Esch'
ORDER BY gain DESC, municipality
LIMIT 3
