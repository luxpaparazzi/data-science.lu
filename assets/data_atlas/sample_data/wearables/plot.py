import pandas as pd
import matplotlib.pyplot as plt

run = pd.read_csv("recording.csv")
minutes = run.elapsed_s / 60
fig, ax = plt.subplots(2, 1, sharex=True, figsize=(7, 4))
ax[0].plot(minutes, run.heart_rate_bpm, color="#00756c")
ax[0].set_ylabel("Heart rate (bpm)")
ax[1].plot(minutes, 3.6 * run.speed_m_s, color="#126999")
ax[1].set(xlabel="Minutes", ylabel="Speed (km/h)")
fig.tight_layout()
fig.savefig("training.png", dpi=150)
