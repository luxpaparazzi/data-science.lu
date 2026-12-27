"""Optional authorised private inventory. No network activity on import."""
import os
from urllib.parse import urlsplit
from home_ml import inventory

if __name__ == "__main__":
    url = os.environ["HA_URL"]
    if urlsplit(url).scheme != "https":
        raise ValueError("Use the HTTPS base URL for your authorised instance")
    inventory(url, os.environ["HA_TOKEN"])
