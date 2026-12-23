PRAGMA foreign_keys = ON;

-- Define the keys before loading the related orders and lines.
CREATE TABLE customer (
    customer_id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL
);
CREATE TABLE product (
    product_id TEXT PRIMARY KEY NOT NULL,
    product TEXT NOT NULL
);
CREATE TABLE orders (
    order_id INTEGER PRIMARY KEY,
    customer_id TEXT NOT NULL REFERENCES customer,
    sale_date TEXT NOT NULL
);
CREATE TABLE order_line (
    order_id INTEGER NOT NULL REFERENCES orders,
    line_no INTEGER NOT NULL,
    product_id TEXT NOT NULL REFERENCES product,
    units INTEGER NOT NULL CHECK(units>0),
    unit_price INTEGER NOT NULL,
    line_cost INTEGER NOT NULL,
    PRIMARY KEY(order_id,line_no)
);
CREATE TABLE offer (
    offer TEXT PRIMARY KEY NOT NULL
);
CREATE TABLE product_offer (
    product_id TEXT NOT NULL REFERENCES product,
    offer TEXT NOT NULL REFERENCES offer,
    PRIMARY KEY(product_id,offer)
);
CREATE TABLE stock (
    month_end TEXT NOT NULL,
    product_id TEXT NOT NULL REFERENCES product,
    units INTEGER NOT NULL,
    PRIMARY KEY(month_end,product_id)
);
CREATE TABLE customer_version (
    version_key INTEGER PRIMARY KEY,
    customer_id TEXT NOT NULL REFERENCES customer,
    region TEXT NOT NULL,
    valid_from TEXT NOT NULL,
    valid_until TEXT,
    UNIQUE(customer_id, valid_from),
    CHECK(valid_until IS NULL OR valid_from<valid_until)
);

-- Load the small example, including a change in customer region.
INSERT INTO customer VALUES ('C1','Alice'),('C2','Ben');
INSERT INTO product VALUES ('P1','Monitor'),('P2','Keyboard');
INSERT INTO orders VALUES (101,'C1','2026-01-15'),(102,'C1','2026-02-01'),(103,'C2','2026-02-20');
INSERT INTO order_line VALUES (101,1,'P1',2,100,140),(101,2,'P2',1,50,30),(102,1,'P1',1,100,70),(103,1,'P2',1,50,30);
INSERT INTO offer VALUES ('Spring'),('Loyalty');
INSERT INTO product_offer VALUES ('P1','Spring'),('P1','Loyalty'),('P2','Loyalty');
INSERT INTO stock VALUES ('2026-01-31','P1',12),('2026-01-31','P2',20),('2026-02-28','P1',10),('2026-02-28','P2',18);
INSERT INTO customer_version VALUES (11,'C1','North','2026-01-01','2026-02-01'),(12,'C1','South','2026-02-01',NULL),(21,'C2','North','2026-01-01',NULL);
CREATE TABLE dim_date (
    date_key TEXT PRIMARY KEY NOT NULL,
    month TEXT NOT NULL
);
INSERT INTO dim_date SELECT DISTINCT sale_date, substr(sale_date,1,7) FROM orders;

-- Match each order to the region in force on its sale date.
CREATE VIEW sales_fact AS
SELECT l.*, o.sale_date AS date_key, v.version_key, l.units*l.unit_price AS revenue
FROM order_line l
JOIN orders o USING(order_id)
JOIN customer_version v ON o.customer_id=v.customer_id
    AND o.sale_date >= v.valid_from
    AND (o.sale_date<v.valid_until OR v.valid_until IS NULL);
