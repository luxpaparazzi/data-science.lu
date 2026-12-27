import pandas as pd

def by_canton(year):
    data = pd.read_csv("population.csv", dtype={"code": "string"})
    annual = data.loc[data["year"] == year, ["code", "canton", "residents"]]
    if annual.empty or annual.isna().any().any() or not annual.code.is_unique:
        raise ValueError("Check the year, municipality codes and missing values")
    totals = annual.groupby("canton")["residents"].sum()
    return totals.sort_values(ascending=False)

if __name__ == "__main__":
    print(by_canton(2026).head(5))
