// Fictional data shared by the independent SQLite examples.
export const sqlSetup = `-- Fictional sample data. Each run starts with a fresh database.
CREATE TABLE patients (
  patient_id INTEGER PRIMARY KEY, id INTEGER, name TEXT, age INTEGER,
  days INTEGER, ward_id INTEGER, admission_date TEXT, discharge_date TEXT, split TEXT
);
INSERT INTO patients VALUES
  (1,1,'Anna',24,2,1,'2026-01-03','2026-01-05','train'),
  (2,2,'Ben',65,9,1,'2026-01-06','2026-01-15','train'),
  (3,3,'Chloé',41,3,1,'2026-01-12','2026-01-15','train'),
  (4,4,'David',72,7,1,'2026-02-01','2026-02-08','train'),
  (5,5,'Emma',48,5,1,'2026-02-06','2026-02-11','train'),
  (6,6,'Farid',36,4,1,'2026-02-10','2026-02-14','train'),
  (7,7,'Grace',55,8,2,'2026-03-01','2026-03-09','train'),
  (8,8,'Hugo',31,2,2,'2026-03-04','2026-03-06','train'),
  (9,9,'Ines',68,10,2,'2026-03-11','2026-03-21','train'),
  (10,10,'Jean',44,6,2,'2026-04-02','2026-04-08','test'),
  (11,11,'Kim',NULL,3,2,'2026-04-10','2026-04-13','test'),
  (12,12,'Lina',27,1,NULL,'2026-05-01',NULL,'test');
CREATE TABLE wards (ward_id INTEGER PRIMARY KEY, ward_name TEXT);
INSERT INTO wards VALUES (1,'North'),(2,'South'),(3,'West');
CREATE VIEW visits AS
  SELECT patient_id, patient_id AS id, CASE ward_id WHEN 1 THEN 'North' ELSE 'South' END AS clinic,
         admission_date AS visit_date, CASE WHEN patient_id = 11 THEN NULL ELSE days * 5 END AS wait_min FROM patients;
CREATE VIEW participants AS SELECT id, clinic FROM visits;
CREATE VIEW raw_visits AS SELECT id, CAST(age AS TEXT) AS age FROM patients
  UNION ALL SELECT 99, '-4' UNION ALL SELECT 100, 'not given' UNION ALL SELECT 101, '130';
CREATE VIEW stage_visits AS SELECT id, ' ' || clinic || ' ' AS clinic FROM visits;
CREATE TABLE clean_visits (id INTEGER, clinic TEXT);
CREATE VIEW Patients2025 AS SELECT patient_id FROM patients WHERE patient_id <= 6;
CREATE VIEW Patients2026 AS SELECT patient_id FROM patients WHERE patient_id >= 4;
CREATE TABLE observations (x REAL, y REAL);
INSERT INTO observations VALUES (2,4),(4,5),(5,7),(7,8),(9,10);
CREATE VIEW sample AS SELECT x, CASE WHEN x >= 5 THEN 1 ELSE 0 END AS flag FROM observations;
CREATE TABLE options (option_id TEXT, benefit REAL, cost REAL);
INSERT INTO options VALUES ('A',1400,1000),('B',1800,1200),('C',900,800);
CREATE TABLE customers (id INTEGER PRIMARY KEY, region TEXT);
INSERT INTO customers VALUES (42,'North'),(43,'South'),(44,'North');
CREATE VIEW Customer AS SELECT id AS CustomerID, 'Customer ' || id AS Name FROM customers;
CREATE TABLE Orders (OrderID INTEGER, CustomerID INTEGER, id INTEGER, customer_id INTEGER, region TEXT, ModifiedAt TEXT);
INSERT INTO Orders VALUES
  (1,42,1,42,'north','2026-01-03'),(2,43,2,43,'south','2026-02-12'),
  (3,42,3,42,'north','2026-03-15'),(4,NULL,4,99,'unknown','2026-04-02');
CREATE VIEW SourceOrders AS SELECT * FROM Orders;
CREATE TABLE DimCustomer (CustomerKey INTEGER, CustomerID INTEGER, Region TEXT, ValidFrom TEXT, ValidTo TEXT);
INSERT INTO DimCustomer VALUES
  (101,42,'North','2025-01-01','2026-07-01'),(102,42,'South','2026-07-01',NULL),
  (103,43,'South','2025-01-01',NULL),(104,44,'North','2025-01-01',NULL);
CREATE TABLE FactSales (CustomerKey INTEGER, Region TEXT, Product TEXT, SaleDate TEXT, Quantity INTEGER, Revenue REAL, shard INTEGER);
INSERT INTO FactSales VALUES
  (101,'North','A','2025-03-10',8,80,1),(103,'South','B','2025-05-12',4,60,2),
  (101,'North','A','2026-01-10',10,100,1),(103,'South','B','2026-02-12',5,75,1),
  (101,'North','B','2026-03-15',8,120,2),(104,'North','A','2026-04-02',12,132,2),
  (103,'South','A','2026-05-18',6,66,1),(102,'South','B','2026-08-03',4,64,2);
CREATE VIEW sales AS SELECT region, product, Revenue AS revenue, Quantity AS quantity,
  CAST(strftime('%Y', SaleDate) AS INTEGER) AS year_no, shard FROM FactSales;
CREATE TABLE monthly_sales (month TEXT, revenue REAL);
WITH RECURSIVE months(n, month) AS (
  VALUES (0,'2025-01-01') UNION ALL SELECT n+1, date(month,'+1 month') FROM months WHERE n < 15
)
INSERT INTO monthly_sales SELECT month, 100 + 10*n + (n%3)*5 FROM months;
CREATE VIEW MonthlyAdmissions AS SELECT month, CAST(revenue / 10 AS INTEGER) AS admissions FROM monthly_sales;
CREATE VIEW daily AS SELECT SaleDate AS day_date, Revenue AS revenue FROM FactSales;
CREATE TABLE activity (cohort_month TEXT, months_since_signup INTEGER, customer_id INTEGER);
INSERT INTO activity VALUES ('2026-01',0,42),('2026-01',0,43),('2026-01',1,42),('2026-02',0,44);
CREATE TABLE scores (actual INTEGER, pred INTEGER, p REAL);
INSERT INTO scores VALUES (1,1,.9),(1,0,.4),(0,1,.7),(0,0,.1),(1,1,.8),(0,0,.3);
CREATE VIEW validation AS SELECT actual, p FROM scores;
CREATE TABLE balances (account_id INTEGER, snapshot_date TEXT, balance REAL);
INSERT INTO balances VALUES (1,'2026-01-31',100),(1,'2026-03-31',130),(2,'2026-01-31',200),(2,'2026-03-31',190);
CREATE TABLE region_changes (customer_id INTEGER, region TEXT, changed_at TEXT);
INSERT INTO region_changes VALUES (42,'North','2025-01-01'),(42,'South','2026-07-01'),(43,'South','2025-01-01');
CREATE TABLE Students (id INTEGER PRIMARY KEY);
CREATE TABLE Courses (id INTEGER PRIMARY KEY);
CREATE TABLE KPI (Actual REAL, Target REAL);
INSERT INTO KPI VALUES (80,100),(135,150),(90,100);
CREATE TABLE rates (actual_rate REAL, target_rate REAL);
INSERT INTO rates VALUES (.82,.8),(.68,.75);`;
