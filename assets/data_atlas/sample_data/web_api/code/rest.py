from urllib.parse import urlencode
from urllib.request import Request

url = "https://example.invalid/devices/42/readings"
query = urlencode({"limit": 2, "unit": "kWh"})
headers = {"Accept": "application/json"}
req = Request(url + "?" + query, headers=headers)
print(req.get_method(), req.selector)
print("Accept:", req.get_header("Accept"))
