from os import environ as env
import requests
from requests.auth import HTTPDigestAuth

auth = HTTPDigestAuth("admin", env["SHELLY_PASSWORD"])
url = "http://" + env["SHELLY_HOST"] + "/rpc/Switch.GetStatus"
r = requests.get(url, params={"id": 0}, auth=auth, timeout=10)
r.raise_for_status()
data = r.json()
print(data["apower"], "W")
print(data["aenergy"]["total"], "Wh")
