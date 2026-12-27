import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error as mae

runs = pd.read_csv("sessions.csv").sort_values("date")
train, test = runs.iloc[:60], runs.iloc[60:]
features = ["distance_km", "climb_m"]
model = LinearRegression().fit(train[features], train.minutes)
prediction = model.predict(test[features])
pace = train.minutes.sum() / train.distance_km.sum()
baseline = pace * test.distance_km
print("Pace baseline (min):", round(mae(test.minutes, baseline), 2))
print("Regression (min):", round(mae(test.minutes, prediction), 2))
