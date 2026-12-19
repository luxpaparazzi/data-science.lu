import { sqlSetup } from "./atlas-sql-data.js";

const database = `# Fictional data shared with the SQL examples.
import sqlite3
import pandas as pd
db = sqlite3.connect(":memory:")
db.executescript("""
${sqlSetup}
""")`;

const customers = `${database}
customers = pd.read_sql_query("SELECT id AS customer_id, region FROM customers", db)
# Restrict this example to orders with a matching customer.
orders = pd.read_sql_query("""
    SELECT OrderID AS order_id, customer_id FROM Orders
    WHERE customer_id IN (SELECT id FROM customers)
""", db)`;

const monthlySales = `${database}
df = pd.read_sql_query("SELECT month AS date, revenue FROM monthly_sales", db, parse_dates=["date"])`;

const setups = {
  "Data Quality, Integration and Harmonization": {
    "One-to-many joins — validate customer and order keys": customers,
  },
  "Relational Data Modelling": {
    "Validate parent and child keys": `${customers}
customers = customers.rename(columns={"customer_id": "id"})`,
  },
  "Relationships and Cardinality": {
    "Check join multiplicity": customers,
  },
  "Segmentation and Cohort Analysis": {
    "Compute cohort retention against month zero": `${database}
activity = pd.read_sql_query("SELECT * FROM activity", db)`,
  },
  "Dimensional and Semantic Data Modelling": {
    "Join dimension attributes at fact grain": `${database}
facts = pd.read_sql_query("""
    SELECT Product AS product_key, CustomerKey AS customer_key, Revenue AS revenue FROM FactSales
""", db)
products = pd.read_sql_query("SELECT DISTINCT Product AS product_key, Product AS category FROM FactSales", db)
customers = pd.read_sql_query("SELECT CustomerKey AS customer_key, Region AS region FROM DimCustomer", db)`,
  },
  "Time Series": {
    "Monthly sales — trailing average and year-over-year change": monthlySales,
  },
  "Time Intelligence": {
    "Year-to-date and year-over-year totals": monthlySales,
  },
  "Analytical Architecture and Performance": {
    "Compare plans against the same indexed filter": database,
  },
};

export function sharedPythonSetup(topic, title) {
  return setups[topic]?.[title] || "";
}
