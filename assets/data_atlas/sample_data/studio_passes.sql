-- Run the queries separately with studio_passes.sqlite.

-- Revenue against three benchmarks
SELECT reference, baseline, current, current - baseline AS gap
FROM benchmarks
ORDER BY baseline DESC;

-- Month-to-month revenue change with LAG
SELECT
    month,
    revenue,
    revenue - LAG(revenue) OVER (
        ORDER BY month
    ) AS change
FROM monthly_sales
ORDER BY month DESC
LIMIT 5;

-- Moving average and year-over-year comparison
-- Smooth monthly noise and compare with last year
-- Supply one row per calendar month, including missing months
SELECT
    month,
    ROUND(AVG(revenue) OVER (
        ORDER BY month
        ROWS 2 PRECEDING
    ), 3) AS ma3,
    revenue - LAG(revenue, 12) OVER (
        ORDER BY month
    ) yoy_gap
FROM monthly_sales
ORDER BY month DESC
LIMIT 5;

-- Active pass buyers by month since first purchase
SELECT
    cohort_month,
    months_since_signup,
    COUNT(DISTINCT customer_id) AS active_customers
FROM activity
GROUP BY cohort_month,
    months_since_signup
ORDER BY cohort_month, months_since_signup
LIMIT 10;

-- Revenue drivers — units sold and weighted average price
SELECT
    period,
    SUM(quantity) AS units,
    ROUND(SUM(revenue) / NULLIF(SUM(quantity) * 1.0, 0), 3) AS avg_price
FROM december_sales
GROUP BY period
ORDER BY period
LIMIT 5;

-- Compare the net gain and return of each option
-- Compare the net gain and return of each option
SELECT
    option_id,
    benefit - cost AS net_gain,
    ROUND(1.0 * (benefit - cost) / NULLIF(cost, 0), 3) AS roi
FROM options
ORDER BY net_gain DESC, option_id
LIMIT 5;

-- Compare two metrics on the same orders
SELECT
    month,
    SUM(price) AS order_value,
    SUM(CASE WHEN status = 'Paid' THEN price ELSE 0 END) AS paid_sales
FROM pass_orders
WHERE month = '2025-12'
GROUP BY month;

-- KPI attainment — divide total actuals by total targets
SELECT
    SUM(paid) AS Actual,
    SUM(Target) AS Target,
    ROUND(SUM(paid) / NULLIF(SUM(Target) * 1.0, 0), 3) AS Attainment
FROM studio_kpi
WHERE month = '2025-12';

-- Distinguish percentage points from relative change
SELECT ROUND(100 * (actual_rate - target_rate), 3) AS gap_pp,
       ROUND(100 * (actual_rate - target_rate)
             / NULLIF(target_rate, 0), 3) AS relative_pct
FROM rates WHERE month = '2025-12';

-- Year-to-date revenue — sum sales through the reporting date
-- Use a month-end cutoff for this monthly dataset.
WITH report(as_of) AS (VALUES ('2025-12-31'))
SELECT SUM(Revenue) AS YTD
FROM monthly_sales CROSS JOIN report
WHERE date(month || '-01') BETWEEN date(as_of, 'start of year') AND as_of;

-- Month, quarter and previous-year comparison
-- Use a month-end cutoff for this monthly dataset.
WITH report(as_of) AS (VALUES ('2025-12-31')),
monthly AS (
    SELECT date(month || '-01') AS month_start_date, revenue
    FROM monthly_sales
),
bounds AS (
    SELECT as_of, date(as_of, 'start of month') AS month_start,
           date(as_of, 'start of month',
                printf('-%d months', (strftime('%m', as_of)-1) % 3)) AS q_start
    FROM report
)
SELECT SUM(CASE WHEN month_start_date BETWEEN month_start AND as_of
                THEN revenue END) AS mtd,
       SUM(CASE WHEN month_start_date BETWEEN q_start AND as_of
                THEN revenue END) AS qtd,
       SUM(CASE WHEN month_start_date BETWEEN date(as_of, 'start of year', '-1 year')
                AND date(as_of, '-1 year') THEN revenue END) AS prior_ytd
FROM monthly CROSS JOIN bounds;
