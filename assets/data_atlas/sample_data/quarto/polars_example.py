import polars as pl

def plan(year):
    return (
        pl.scan_csv("population.csv")
        .filter(pl.col("year") == year)
        .group_by("canton")
        .agg(pl.col("residents").sum())
        .sort("residents", descending=True)
    )

if __name__ == "__main__":
    query = plan(2026)
    print(query.explain())
    print(query.collect().head(5))
