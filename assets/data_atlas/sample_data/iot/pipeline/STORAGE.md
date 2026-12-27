# Storage measurements
Run *home_ml.py* once in a fresh copy. Use *compare_local.py* for CSV, SQLite and Snappy Parquet. The input is hours.parquet, 1,008 hourly records with one UTC time and seven nullable doubles. Pandas 2.2.3, PyArrow 25.0.1 and Python 3.12 on Linux x86-64. No extra indexes, server logs, backups or query timings. File sizes are logical byte lengths.

For the other engines use the same rows in timestamp order. Store UTC as a timezone-free timestamp (MySQL DATETIME), treating missing values as NULL. Compare all sorted rows after reading back, allowing 1e-10 absolute and relative numerical tolerance.

* DuckDB 2.0.1. Open a new file, run CREATE TABLE hours AS SELECT * FROM df with the UTC timestamp made timezone-free, then close and measure the file.
* PostgreSQL 16.2. One multi-row INSERT into a new table. SELECT pg_total_relation_size('hours') includes auxiliary forks. The main relation alone was 98,304 bytes.
* MySQL Community 8.4.13. InnoDB, one file per table, default 16 KiB pages, one INSERT per row during local database initialization. Measure hours.ibd after shutdown.

Allocation depends on engine versions and write patterns. Do not extrapolate these small-table sizes to a full year.
