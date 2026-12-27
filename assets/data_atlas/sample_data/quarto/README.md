# Population totals and Quarto publication

From this extracted folder use Python 3.12 in a clean virtual environment and the Quarto CLI. The comparison uses the STATEC DF_X021 extract in population.csv. Codes are text identifiers. Each municipality has one row on 1 January of each year.

    python -m pip install -r requirements.txt
    python pandas_example.py
    python polars_example.py
    python verify.py
    python prepare.py
    quarto render report.qmd

The first two examples display five rows. verify.py checks all 192 canton-year groups with the parameterised DuckDB query in reference.sql. The question mark is the year parameter. prepare.py writes _figures.md and report.qmd includes this table in report.html. Change the year in prepare.py to 2025, repeat the final two commands and check that the total changes to 681,973. The supplied report uses 2026 and shows 690,959. The two larger Luxembourg demos run Python inside Quarto documents. This compact project uses a separate preparation command.
