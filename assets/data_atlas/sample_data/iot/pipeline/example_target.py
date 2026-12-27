import pandas as pd

counter = pd.Series([100, 101, 104, 105], index=[6, 7, 8, 9])
usage = counter.diff().shift(-1)  # label by start hour
previous = usage.shift(1)
print("08:00 input:", previous.loc[8], "kWh")
print("08:00 target:", usage.loc[8], "kWh")
