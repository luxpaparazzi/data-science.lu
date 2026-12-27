# Web & API Data Import
Run from the extracted web API lab with Python 3.11 or newer. The offline parsing examples use the standard library. The default commands read local samples and contain no real credentials.

    python code/rest.py
    python code/response.py
    python code/weather.py
    python code/pages.py
    python code/refresh.py
    python code/events.py
    python code/topics.py
    python code/webhook.py
    python code/files.py
    python code/verify.py

The weather archive is optional. Only after choosing to contact Open-Meteo, run the following command from code/ to fetch a day of temperatures near Luxembourg City.

    python -c "from weather import download; print(download()[:2])"

The two-hour offline weather response is synthetic. The patient pages, MQTT sample, events and HTML are examples. The Luxembourg data are the Atlas STATEC CSV extract and its separate municipality demo JSON. The HTTP example uses a fictitious URL and prepares an unsent request. The event examples simulate received messages and application logic. They do not authenticate real senders or host a receiver. See Integrating Sensor Data for the separate Home Assistant Python download.

## Local WebSocket server and client
Install websockets with python -m pip install websockets==16.0 and run python code/socket_pair.py. This script uses a temporary loopback port and closes it on exit.
