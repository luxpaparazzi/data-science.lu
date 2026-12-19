-- Open sales.sqlite using a writable copy. Run one example at a time.

-- Compare the net gain and return of each option
SELECT
    option_id,
    benefit - cost AS net_gain,
    ROUND(1.0 * (benefit - cost) / NULLIF(cost, 0), 3) AS roi
FROM options
ORDER BY net_gain DESC, option_id
LIMIT 5;

-- Normalize join keys and flag unmatched records
SELECT
    o.id,
    UPPER(TRIM(o.region)) AS region,
    c.id AS matched_id
FROM raw_orders o
LEFT JOIN customers c
    ON o.customer_id = c.id
WHERE c.id IS NULL
ORDER BY o.id
LIMIT 5;

-- Benchmarking — regional average revenue versus the overall mean
SELECT region AS region, ROUND(AVG(revenue), 3) AS avg_revenue,
       ROUND(AVG(revenue) - (SELECT AVG(revenue) FROM sales), 3) AS gap
FROM sales GROUP BY region ORDER BY region LIMIT 5;

-- Month-to-month revenue change with LAG
SELECT
    month,
    revenue,
    revenue - LAG(revenue) OVER (
        ORDER BY month
    ) AS change
FROM monthly_sales
ORDER BY month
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

-- Cohort analysis — active customers by month since signup
SELECT
    cohort_month,
    months_since_signup,
    COUNT(DISTINCT customer_id) AS active_customers
FROM activity
GROUP BY cohort_month,
    months_since_signup
ORDER BY cohort_month, months_since_signup
LIMIT 5;

-- Revenue drivers — units sold and weighted average price
SELECT
    product AS product,
    SUM(quantity) AS units,
    ROUND(SUM(revenue) / NULLIF(SUM(quantity) * 1.0, 0), 3) AS avg_price
FROM sales
GROUP BY product
ORDER BY product
LIMIT 5;

-- Primary and foreign keys — relate customers to orders
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS Customer (
    CustomerID INTEGER PRIMARY KEY, Name TEXT
);
CREATE TABLE IF NOT EXISTS Orders (
    OrderID INTEGER PRIMARY KEY,
    CustomerID INTEGER REFERENCES Customer(CustomerID)
);
SELECT 'Customer' AS TABLE_NAME, name AS COLUMN_NAME
FROM pragma_table_info('Customer')
UNION ALL
SELECT 'Orders', name FROM pragma_table_info('Orders');

-- One-to-many relationships — count orders per customer with LEFT JOIN
SELECT
    c.CustomerID,
    COUNT(o.OrderID) AS orders
FROM Customer c
LEFT JOIN Orders o
    ON c.CustomerID = o.CustomerID
GROUP BY c.CustomerID
ORDER BY c.CustomerID
LIMIT 5;

-- Resolve many-to-many with a unique bridge pair
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS Enrollment (
    student_id INTEGER NOT NULL REFERENCES Students(id),
    course_id INTEGER NOT NULL REFERENCES Courses(id),
    PRIMARY KEY (student_id, course_id)
);
SELECT 'Enrollment' AS TABLE_NAME, name AS COLUMN_NAME
FROM pragma_table_info('Enrollment')
ORDER BY pk;

-- Star schema — join sales facts to the customer dimension by region
SELECT
    d.Region,
    SUM(f.Revenue) AS Revenue
FROM FactSales f
JOIN DimCustomer d
    ON f.CustomerKey = d.CustomerKey
GROUP BY d.Region
ORDER BY d.Region
LIMIT 5;

-- Filter and grouping context — regional revenue from a start date
SELECT
    Region,
    SUM(Revenue) AS Revenue
FROM FactSales
WHERE SaleDate >= '2026-01-01'
GROUP BY Region
ORDER BY Region
LIMIT 5;

-- Keep filters and change group context
WITH filtered AS (
    SELECT region, product, revenue FROM sales WHERE year_no = 2026
)
SELECT region, product, SUM(revenue) AS sales
FROM filtered GROUP BY region, product
UNION ALL
SELECT region, NULL, SUM(revenue) FROM filtered GROUP BY region
UNION ALL
SELECT NULL, NULL, SUM(revenue) FROM filtered
ORDER BY region, product LIMIT 5;

-- Non-additive measures — weighted unit price from revenue and quantity
SELECT
    ROUND(SUM(Revenue) / NULLIF(SUM(Quantity) * 1.0, 0), 3) AS weighted_unit_price
FROM FactSales;

-- Semi-additive balances — select one snapshot per account
-- Sum across accounts only after choosing one snapshot
WITH last_row AS (
    SELECT
        account_id, balance,
        ROW_NUMBER() OVER (
            PARTITION BY account_id
            ORDER BY snapshot_date DESC
        ) rn
    FROM balances
    WHERE snapshot_date <= '2026-02-28'
)
SELECT
    SUM(balance) closing_balance
FROM last_row
WHERE rn = 1;

-- Historical lookup — find the customer version valid on a date
SELECT
    CustomerKey
FROM DimCustomer
WHERE CustomerID = 42
    AND ValidFrom <= '2026-01-01'
    AND (ValidTo > '2026-01-01'
    OR ValidTo IS NULL);

-- Slowly changing dimensions — derive Type 2 end dates with LEAD
-- Type 2 history with exclusive end dates
SELECT
    customer_id,
    region AS region,
    changed_at AS valid_from,
    LEAD(changed_at) OVER (
        PARTITION BY customer_id
        ORDER BY changed_at
    ) valid_to
FROM region_changes
ORDER BY customer_id, valid_from
LIMIT 5;

-- Incremental loading — select changes between two watermarks
-- Preview only. Process the entire batch before advancing the watermark.
SELECT
    OrderID, ModifiedAt
FROM SourceOrders
WHERE ModifiedAt > '2026-01-01'
    AND ModifiedAt <= '2026-02-01'
ORDER BY ModifiedAt, OrderID
LIMIT 5;

-- Reduce partial totals across partitions
WITH partial AS (
    SELECT
        shard,
        region,
        SUM(revenue) subtotal
    FROM partitioned_sales
    GROUP BY shard,
        region
)
SELECT
    region,
    SUM(subtotal) total
FROM partial
GROUP BY region
ORDER BY region
LIMIT 5;

-- Covering index — filter by date and read revenue
CREATE INDEX IF NOT EXISTS IX_FactSales_Date
    ON FactSales(SaleDate, Revenue);

EXPLAIN QUERY PLAN
SELECT SUM(Revenue) AS revenue
FROM FactSales WHERE SaleDate >= '2026-01-01';

-- KPI attainment — divide total actuals by total targets
SELECT
    SUM(Actual) AS Actual,
    SUM(Target) AS Target,
    ROUND(SUM(Actual) / NULLIF(SUM(Target) * 1.0, 0), 3) AS Attainment
FROM KPI;

-- Distinguish percentage points from relative change
SELECT ROUND(100 * (actual_rate - target_rate), 3) AS gap_pp,
       ROUND(100 * (actual_rate - target_rate)
             / NULLIF(target_rate, 0), 3) AS relative_pct
FROM rates ORDER BY gap_pp LIMIT 5;

-- Year-to-date revenue — sum sales through the reporting date
WITH report(as_of) AS (VALUES ('2026-05-20'))
SELECT SUM(Revenue) AS YTD
FROM FactSales CROSS JOIN report
WHERE SaleDate BETWEEN date(as_of, 'start of year') AND as_of;

-- Month, quarter and previous-year comparison
WITH report(as_of) AS (VALUES ('2026-05-20')),
bounds AS (
    SELECT as_of, date(as_of, 'start of month') AS month_start,
           date(as_of, 'start of month',
                printf('-%d months', (strftime('%m', as_of)-1) % 3)) AS q_start
    FROM report
)
SELECT SUM(CASE WHEN day_date BETWEEN month_start AND as_of
                THEN revenue END) AS mtd,
       SUM(CASE WHEN day_date BETWEEN q_start AND as_of
                THEN revenue END) AS qtd,
       SUM(CASE WHEN day_date BETWEEN date(as_of, 'start of year', '-1 year')
                AND date(as_of, '-1 year') THEN revenue END) AS prior_ytd
FROM daily CROSS JOIN bounds;
