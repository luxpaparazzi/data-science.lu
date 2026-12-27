# Storage tests for three years of recordings

The 18 native and three browser measurements are in native.jsonl and idb.jsonl. medians.csv contains the per-design medians. Time fields use milliseconds. MB uses decimal megabytes. RSS is the largest sampled resident process size in MB. The trial column in the median export is the median trial number. The seconds column is the total count at or above 145 bpm. Each design must return 1,095 counts. The separate one-year file-size test and earlier CSV experiment use ../storage_benchmark.json and ../runtime_trials.json.

## Repeat the storage experiment

Use a fresh Linux environment as a regular user with at least 3 GB of temporary space. Run these commands in the benchmarks directory. The binary input is generated locally. Chromium reads it from a loopback HTTP server. The server serves the working directory for the duration of the browser test. Keep that folder free of private files.

    python -m pip install pandas numpy pyarrow duckdb psutil 'psycopg[binary]' pgserver playwright
    python prep.py
    bash run.sh > new-native.jsonl
    python browser.py /path/to/chrome > new-browser.jsonl
    python summary.py new-native.jsonl new-browser.jsonl

To run the five embedded or file designs without a server, use python loop.py SQLite DuckDB CSV Parquet Hybrid. To locate Chromium after python -m playwright install chromium use the executable path reported by Playwright. run.sh creates a disposable cluster on loopback port 54938. The distributed launcher adds password authentication and an isolated schema for local reuse. The timed database operations are unchanged. Run the wrapper only against a fresh cluster. The stored measurements used Python 3.12.16, NumPy 2.3.5, pandas 2.2.3, PyArrow 25.0.1, DuckDB 2.0.1, SQLite 3.55.0, psycopg 3.3.11, PostgreSQL 16.2 and Chromium 131.0.6778.0.

## Scope

All inputs are synthetic, seed 42. Each run has 3,600 one-second records. Import starts with a DataFrame or binary buffer already available. PostgreSQL uses COPY via local TCP, SQLite uses executemany and DuckDB reads Arrow. All three index the activity ID. Files use PyArrow writes and DuckDB reads. Each activity gets its own file. IndexedDB stores little-endian 40-byte records in one block per run. DuckDB uses two threads. Tables use default engine settings otherwise. One process per native trial. The native run order rotates and the browser trials run separately.

After loading, size is sampled after a DuckDB checkpoint or PostgreSQL ANALYZE. It includes logical file lengths, Chromium IndexedDB files or PostgreSQL relation sizes. No filesystem block rounding, recovery logs outside the stores or server installation. SQLite and Parquet in the hybrid are separate resources with no shared transaction. A file unlink and a committed database deletion have different durability and recovery guarantees. No failure injection or concurrency test was performed.

Checks use IDs 1066–1095 with one changed revision, a detail read of 548 and a full scan, followed by addition of 1096, replacement of 1095 (+5 bpm) and deletion of 1096. The code checks the corrected counts again after deletion. Database and file reads return Python rows. IndexedDB returns one binary block or scans with a cursor. Result checks are outside the timed operations. Caches stay enabled on a RAM-backed filesystem. Sub-millisecond differences and noisy browser timings deserve caution. This compares implementations, including their drivers and data conversions.

Memory samples include input generation from the binary buffer and verification, taken approximately every 20 ms. PostgreSQL adds the serving backend to Python RSS. Browser RSS sums Chromium descendants whose names include chrom. Shared pages may be counted twice. These are approximate process totals, not incremental memory overhead.
