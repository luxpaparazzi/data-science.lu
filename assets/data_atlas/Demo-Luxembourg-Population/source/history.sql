SELECT yr, residents
FROM municipal_facts
WHERE code = '0204'
  AND yr BETWEEN 2024 AND 2026
ORDER BY yr
