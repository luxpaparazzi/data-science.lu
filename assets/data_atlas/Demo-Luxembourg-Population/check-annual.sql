-- Compare the two January counts in each municipality before summing.
SELECT
    SUM(current) AS residents,
    SUM(current - prior) AS net_change,
    SUM(current > prior) AS increased,
    SUM(current < prior) AS decreased,
    SUM(current = prior) AS unchanged
FROM municipalities
