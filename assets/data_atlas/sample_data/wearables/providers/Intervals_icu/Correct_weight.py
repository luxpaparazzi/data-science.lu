import os
import requests
from datetime import date


def update(day, expected, proposed, *, send=False, check=False):
    day = date.fromisoformat(day).isoformat()
    url = f"https://intervals.icu/api/v1/athlete/0/wellness/{day}"
    if check and send:
        raise ValueError("Choose check or send")
    if not (send or check):
        return "Preview", url, "weight", proposed

    auth = ("API_KEY", os.environ["INTERVALS_API_KEY"])

    def read():
        reply = requests.get(url, auth=auth, timeout=30)
        reply.raise_for_status()
        return reply.json()["weight"]

    current = read()
    if check:
        return "Matches" if current == expected else "Changed"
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
