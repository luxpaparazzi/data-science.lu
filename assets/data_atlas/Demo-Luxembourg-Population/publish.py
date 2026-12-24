"""Combine the independent sources into one offline Quarto output."""

from html import escape
import json
from pathlib import Path
from string import Template
from indicators import snapshot, check


def panel():
    base = Path(__file__).resolve().parent
    template = Template((base / "panel.html").read_text(encoding="utf-8"))
    data = json.dumps(snapshot, ensure_ascii=False, separators=(",", ":"))
    markup = template.substitute(snapshot=escape(data), check=escape(check))
    # Bundling is the only point where the separate languages meet.
    layout = Template((base / "source" / "report.html").read_text(encoding="utf-8"))
    return layout.substitute(
        css=(base / "present.css").read_text(encoding="utf-8"),
        markup=markup,
        data="",
        js=(base / "present.js").read_text(encoding="utf-8"),
    )
