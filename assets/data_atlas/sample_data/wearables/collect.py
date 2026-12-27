"""Optional authorised local requests. No calls on import; inject a transport for tests.
See official provider scopes and current terms before access. Strava data is NOT
part of the shared analytical dataset. The examples return one bounded response;
real tasks must handle pagination, rate limits, deletions and token renewal.
"""
def request_json(method, url, *, token=None, key=None, send=None, **kwargs):
    if send is None:
        import requests
        send = requests.request
    if token:
        kwargs["headers"]={"Authorization": f"Bearer {token}"}
    if key:
        kwargs["auth"]=("API_KEY",key)
    response=send(method,url,timeout=30,**kwargs)
    response.raise_for_status()
    return response.json()

def garmin_hrv(token, date, send=None):
    base="https://personal.connectapi.garmin.com"
    return request_json("GET",f"{base}/hrv-service/hrv/{date}",token=token,send=send)

def polar_exercises(token, send=None):
    return request_json("GET","https://www.polaraccesslink.com/v3/exercises",
                        token=token,send=send,params={"samples":"true","route":"true"})

def withings_weight(token, start, end, send=None):
    data={"action":"getmeas","meastype":1,"startdate":start,"enddate":end}
    payload=request_json("POST","https://wbsapi.withings.net/measure",
                         token=token,send=send,data=data)
    if payload["status"]!=0:
        raise ValueError(f"Withings status {payload['status']}")
    return payload

def intervals_wellness(key, oldest, newest, send=None):
    return request_json("GET","https://intervals.icu/api/v1/athlete/0/wellness",
                        key=key,send=send,params={"oldest":oldest,"newest":newest})

def strava_one_activity(token, activity_id, send=None):
    # Only for a registered application and permitted purpose.
    return request_json("GET",f"https://www.strava.com/api/v3/activities/{activity_id}",
                        token=token,send=send)

def make_calendar_event(plan):
    return {"category":"WORKOUT","type":"Ride","name":plan["name"],
            "start_date_local":plan["start_date_local"],
            "external_id":plan["external_id"],
            "description":"\n".join(f"- {s['minutes']}m {s['watts']}w"
                                     for s in plan["steps"])}

def calendar_request(event, token):
    """Prepare a reviewable request; does not transmit it."""
    return ("POST","https://intervals.icu/api/v1/athlete/0/events/bulk",
            {"headers":{"Authorization":f"Bearer {token}"},"params":{"upsert":"true"},"json":[event]})

# Optional local writes, deliberately disabled. Never upload synthetic activities.
# import os, requests
# method, url, kwargs = calendar_request(reviewed_event, os.environ["INTERVALS_CALENDAR_OAUTH_TOKEN"])
# response = requests.request(method, url, timeout=30, **kwargs)
# response.raise_for_status()
# print(response.json())  # Store the returned event ID; verify it after interruption.
#
# with open("genuine_completed_activity.fit", "rb") as file:
#     response = requests.post(
#         "https://www.strava.com/api/v3/uploads",
#         headers={"Authorization": f"Bearer {os.environ['STRAVA_ACCESS_TOKEN']}"},
#         files={"file": file}, data={"data_type": "fit", "external_id": "local-A17"},
#         timeout=30)
# response.raise_for_status()
# print(response.json()["id"])  # Poll upload status; success is asynchronous.
