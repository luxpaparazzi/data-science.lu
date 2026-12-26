SELECT region, AVG(age) AS average_age
FROM patients
GROUP BY region
ORDER BY region;
