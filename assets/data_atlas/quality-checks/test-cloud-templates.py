"""Verify the closing fitness cloud reference using an in-process fake HTTP transport.

Run with python -B quality-checks/test-cloud-templates.py. Templates are private
references, never part of the executable browser catalogue. No real credentials,
provider data or network traffic are used.
"""
from pathlib import Path
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit
import html
import ast
from html.parser import HTMLParser
import inspect
import json
import os
import re
import sys
import requests

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / "sample_data/wearables/providers"


class Explorer(HTMLParser):
    def __init__(self):
        super().__init__()
        self.providers = []

    def handle_starttag(self, tag, attrs):
        if tag == "atlas-explorer":
            config = json.loads(dict(attrs)["data-config"])
            if config["kind"] == "wearable_sources":
                self.providers.append(config["providers"])


def find_sources(obj):
    if isinstance(obj, dict):
        if obj.get("id") == "wearables_fitness_data" and obj.get("integrated_article"):
            reader = Explorer()
            for section in obj["implementation_sections"]:
                reader.feed(section["body"])
            reader.close()
            yield from reader.providers
        else:
            for child in obj.values():
                yield from find_sources(child)
    elif isinstance(obj, list):
        for child in obj:
            yield from find_sources(child)


def response(req, data, status=200):
    obj = requests.Response()
    obj.request = req
    obj.status_code = status
    obj._content = data if isinstance(data, bytes) else json.dumps(data).encode()
    return obj


def check_read(fetch, file, sample):
    service = file.parent.name
    binary = file.stem in {"Recording", "Original_recording", "TCX", "FIT", "GPX", "Route"}
    args = ("42",) if inspect.signature(fetch).parameters else ()
    calls = []
    error = False

    def transport(session, req, **kwargs):
        calls.append(req)
        assert kwargs["timeout"] == 30
        assert req.url.startswith("https://")
        if "personalapitoken-service" in req.url:
            assert req.method == "POST"
            assert req.headers["Authorization"] == "ApiKey fake"
            return response(req, b"test-token")
        assert req.method == sample["method"] and req.method in {"GET", "POST"}
        if service == "Intervals_icu":
            assert req.headers["Authorization"].startswith("Basic ")
        elif service == "Garmin_Connect":
            assert req.headers["Authorization"] == "Bearer test-token"
        else:
            assert req.headers["Authorization"] == "Bearer fake"
        query = parse_qs(urlsplit(req.url).query)
        if service == "Polar_Flow" and "POLAR_DAY" in file.read_text():
            assert req.url.endswith("/2026-03-16")
        if service == "Intervals_icu" and file.stem == "Streams":
            assert query["types"] == ["heartrate", "cadence", "altitude"]
        if file.stem == "Runs":
            assert query == {"start": ["0"], "activityType": ["running"], "limit": ["20"]}
        if file.stem == "Original_recording":
            assert req.url.endswith("/download-service/files/activity/42")
            assert "application/zip" in req.headers["Accept"]
        if file.stem == "Route":
            assert req.url.endswith("/42:exportExerciseTcx?alt=media")
        if service == "Google_Health_Fitbit" and not binary:
            assert query == {"pageSize": ["25"]}
        if service == "Withings":
            assert parse_qs(req.body).get("action")
        if error:
            return response(req, {}, 403)
        if service == "Withings":
            return response(req, {"status": 0, "body": {"fixture": True}})
        return response(req, b"synthetic file bytes" if binary else {"fixture": True})

    with patch.object(requests.Session, "send", transport):
        assert fetch(*args) == (b"synthetic file bytes" if binary else {"fixture": True})
        assert len(calls) == (2 if service == "Garmin_Connect" else 1)
        error = True
        try:
            fetch(*args)
        except requests.HTTPError as ex:
            assert ex.response.status_code == 403
        else:
            raise AssertionError(f"Missing HTTP error check in {file}")


def check_update(update, service):
    weight = service == "Intervals_icu"
    key = "weight" if weight else "name"
    old, new = (70.1, 70.2) if weight else ("Old name", "New name")
    record = "2026-01-02" if weight else 42
    calls = []
    current = old
    timed_out = False

    def transport(session, req, **kwargs):
        nonlocal current
        calls.append(req.method)
        assert kwargs["timeout"] == 30
        assert req.url.startswith("https://") and req.url.endswith("/" + str(record))
        if req.method == "PUT":
            if service == "Wahoo":
                assert parse_qs(req.body) == {"workout[name]": [new]}
            else:
                assert json.loads(req.body) == {key: new}
            current = new
            if timed_out:
                raise requests.Timeout("Simulated interruption after commit")
        return response(req, {key: current})

    with patch.object(requests.Session, "send", transport):
        assert update(record, old, new)[0] == "Preview" and calls == []
        assert update(record, old, new, check=True) == "Matches" and calls == ["GET"]
        try:
            update(record, old, new, check=True, send=True)
        except ValueError:
            assert calls == ["GET"]
        else:
            raise AssertionError("Conflicting modes must fail without a write")
        calls.clear()
        assert update(record, old, new, send=True) == "Verified"
        assert calls == ["GET", "PUT", "GET"]
        assert update(record, old, new, send=True) == "Already applied"
        current = None
        try:
            update(record, old, new, send=True)
        except ValueError:
            pass
        else:
            raise AssertionError("A conflicting remote update was not detected")
        assert calls.count("PUT") == 1
        current = old
        timed_out = True
        calls.clear()
        assert update(record, old, new, send=True) == "Verified after request error"
        assert calls == ["GET", "PUT", "GET"]


def main():
    if len(sys.argv) > 1:
        providers = json.loads(Path(sys.argv[1]).read_text())
    else:
        providers, = find_sources(json.loads((ROOT / "atlas-content.json").read_text()))
    assert providers[0]["name"] == "Garmin Connect"
    assert providers[0]["samples"][0]["label"] == "Runs"
    assert {p["name"] for p in providers} == {
        "Garmin Connect", "Polar Flow", "Wahoo", "Strava", "Intervals.icu",
        "Withings", "Google Health / Fitbit"
    }
    reads = writes = 0
    listed = set()
    for provider in providers:
        assert provider["lang"] == "Python"
        for item in provider["samples"]:
            file = ROOT / item["path"]
            assert file.is_relative_to(FOLDER) and file.suffix == ".py" and file not in listed
            listed.add(file)
            code = file.read_text()
            # The article also includes an executable usage example after the module.
            listing = html.unescape(re.sub("<[^>]+>", "", item["highlighted"])).strip()
            tree = ast.parse(listing)
            end = max(n.end_lineno for n in tree.body if isinstance(n, ast.FunctionDef))
            assert "\n".join(listing.splitlines()[:end]) == code.strip(), file
            usage = "\n".join(listing.splitlines()[end:]).strip()
            assert usage.startswith("# Local preview" if item["method"] == "PUT" else "result = fetch(")
            assert 'print(' in usage
            compile(listing, str(file), "exec")
            assert item["browser_runnable"] is False and item["browser_blockers"]
            assert item["docs"].startswith("https://") and item["purpose"]
            namespace = {}
            env = {k: "fake" for k in re.findall(r'os.environ\["([^"]+)"\]', code)}
            env["POLAR_DAY"] = "2026-03-16"
            with patch.dict(os.environ, env, clear=True), patch.object(
                    requests.Session, "send", side_effect=AssertionError("Unexpected HTTP request")):
                exec(compile(code, str(file), "exec"), namespace)
                if item["method"] == "PUT":
                    check_update(namespace["update"], file.parent.name)
                    writes += 1
                else:
                    check_read(namespace["fetch"], file, item)
                    reads += 1
    assert {p for p in FOLDER.rglob("*") if p.is_file() and "__pycache__" not in p.parts} == listed
    assert writes == 3 and reads == 49
    print(f"Verified {reads} read templates and {writes} guarded updates across seven cloud providers.")


if __name__ == "__main__":
    main()
