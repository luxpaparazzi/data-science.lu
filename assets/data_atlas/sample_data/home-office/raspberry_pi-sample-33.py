import board
import adafruit_sht4x

bus = board.I2C()
sensor = adafruit_sht4x.SHT4x(bus)
temp, rh = sensor.measurements
print(f"{temp:.2f} °C, {rh:.1f} % RH")
