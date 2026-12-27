SELECT canton, SUM(residents) AS residents
FROM read_csv_auto('population.csv')
WHERE year = ?
GROUP BY canton
ORDER BY residents DESC;
