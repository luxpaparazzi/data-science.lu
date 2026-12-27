from collectors import weather_archive

def show_request(url, params):
    print(url)
    print(params["hourly"], params["timezone"])
    return params

request = weather_archive(49.61, 6.13, "2026-01-15",
                          "2026-01-15", get=show_request)
