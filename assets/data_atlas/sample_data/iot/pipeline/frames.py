from building import READINGS, building, at, ENTITY, TOKEN
from collectors import ha_events, ha_history
import json

class Socket:
    """Only WebSocket frames are simulated. No live event connection."""
    def __init__(self, rows):
        self.rows = iter(rows)
    def recv(self, timeout):
        row = next(self.rows)
        return json.dumps({"id":1, "type":"event", "event":{
            "event_type":"state_changed",
            "data":{"entity_id":ENTITY,"new_state":row}}})

