"""Optional local collector template, for a documented JSON/UTF-8 publisher."""
import os
import json
from datetime import datetime, timezone

def to_record(msg, arrival_time):
    # Preserve the topic and message metadata; store payload without interpretation.
    return {"arrival_time": arrival_time, "topic": msg.topic,
            "retained": msg.retain, "payload": msg.payload.decode("utf-8")}

def main():
    import paho.mqtt.client as mqtt
    def on_connect(client, userdata, flags, reason_code, properties):
        if not reason_code.is_failure:
            client.subscribe(os.environ["MQTT_TOPIC"], qos=1)

    def on_message(client, userdata, msg):
        now = datetime.now(timezone.utc).isoformat()
        try:
            record = to_record(msg, now)
        except UnicodeDecodeError:
            print("Non-UTF-8 message on", msg.topic)
            return
        with open("mqtt_messages.jsonl", "a", encoding="utf-8") as file:
            file.write(json.dumps(record) + "\n")

    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
    client.username_pw_set(os.environ["MQTT_USER"], os.environ["MQTT_PASSWORD"])
    client.tls_set()
    client.on_connect = on_connect
    client.on_message = on_message
    client.connect(os.environ["MQTT_HOST"], port=8883)
    client.loop_forever()

if __name__ == "__main__":
    main()
