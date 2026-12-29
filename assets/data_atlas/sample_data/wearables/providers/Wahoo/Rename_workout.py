import os
import requests


def update(workout_id, expected, proposed, *, send=False, check=False):
    workout_id = int(workout_id)
    url = f"https://api.wahooligan.com/v1/workouts/{workout_id}"
    if check and send:
        raise ValueError("Choose check or send")
    if not (send or check):
        return "Preview", url, "name", proposed

    headers = {"Authorization": "Bearer " + os.environ["WAHOO_TOKEN"]}

    def read():
        reply = requests.get(url, headers=headers, timeout=30)
        reply.raise_for_status()
        return reply.json()["name"]

    current = read()
    if check:
        return "Matches" if current == expected else "Changed"
    if current == proposed:
        return "Already applied"
    if current != expected:
        raise ValueError("Remote value changed. Review first.")
    try:
        reply = requests.put(url, headers=headers,
                             data={"workout[name]": proposed}, timeout=30)
        reply.raise_for_status()
    except requests.RequestException:
        if read() == proposed:
            return "Verified after request error"
        raise
    if read() != proposed:
        raise ValueError("Change unconfirmed. Reconcile before retrying.")
    return "Verified"
