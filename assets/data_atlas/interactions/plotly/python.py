from statistics import mean
import plotly.graph_objects as go

highs = [14, 16, 15, 20, 18, 17, 22, 19, 17, 21, 24, 18, 16, 23]
windows = range(1, 8)

def rolling_mean(days):
    return [mean(highs[i-days:i])
            for i in range(days, len(highs) + 1)]

def dates(days):
    return list(range(days, len(highs) + 1))

fig = go.Figure()
fig.add_scatter(
    x=dates(1), y=highs, name="Daily high",
    mode="lines+markers",
    line=dict(color="#246898")
)
fig.add_scatter(
    x=dates(3), y=rolling_mean(3),
    name="Moving average", mode="lines",
    line=dict(color="#B7490B", dash="dash", width=3)
)

# Prepare the coordinates for each slider position.
steps = []
for days in windows:
    line = dict(x=[dates(days)], y=[rolling_mean(days)])
    steps.append(dict(label=str(days), method="restyle",
                      args=[line, [1]]))

fig.update_layout(
    xaxis_title="Day", yaxis_title="Temperature (°C)",
    sliders=[dict(active=2, steps=steps,
                  currentvalue=dict(prefix="Days  "))]
)
fig.show()
