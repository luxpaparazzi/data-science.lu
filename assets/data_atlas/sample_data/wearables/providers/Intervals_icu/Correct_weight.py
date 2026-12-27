import os
import requests
from datetime import date


def update(day, expected, proposed, *, send=False):
    day = date.fromisoformat(day).isoformat()
    url = f"https://intervals.icu/api/v1/athlete/0/wellness/{day}"
    if not send:
        return "Preview", url, "weight", proposed

    auth = ("API_KEY", os.environ["INTERVALS_API_KEY"])

    def read():
        reply = requests.get(url, auth=auth, timeout=30)
        reply.raise_for_status()
        return reply.json()["weight"]

    current = read()
    if current == proposed:
        return "Already applied"
    if current != expected:
        raise ValueError("Remote value changed. Review first.")
    try:
        reply = requests.put(url, auth=auth,
                             json={"weight": proposed}, timeout=30)
        reply.raise_for_status()
    except requests.RequestException:
        if read() == proposed:
            return "Verified after request error"
        raise
    if read() != proposed:
        raise ValueError("Change unconfirmed. Reconcile before retrying.")
    return "Verified"
