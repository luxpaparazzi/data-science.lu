from datetime import time

opened = time(9, 2)
readings = {
    time(9, 0): 842,
    time(9, 3): 816,
    time(9, 7): 725,
}

before = sorted(t for t in readings if t < opened)
after = sorted(t for t in readings if t > opened)

if before:
    t = before[-1]
    print(f"Before  {t:%H:%M}  {readings[t]} ppm")
if opened in readings:
    print(f"At      {opened:%H:%M}  {readings[opened]} ppm")
else:
    print(f"At      {opened:%H:%M}  no sample")
if after:
    t = after[0]
    print(f"After   {t:%H:%M}  {readings[t]} ppm")

if len(after) >= 2:
    first, second = after[:2]
    change = readings[second] - readings[first]
    print(f"{first:%H:%M}–{second:%H:%M}  {change:+d} ppm")
