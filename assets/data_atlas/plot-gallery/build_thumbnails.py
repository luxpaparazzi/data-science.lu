"""Rebuild WebP thumbnails from the saved SVGs and the first Plotly frames.

Optional author tool using the same Playwright, Chromium and Pillow as the
reader checks. Run after reviewing changed output, never in the browser build.
Use --output DIR for a comparison before replacing the packaged thumbnails.
"""
import argparse
from io import BytesIO
import json
import os
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def examples(obj):
    if isinstance(obj, dict):
        for row in obj.get("examples", []):
            if row.get("section") == "plot":
                yield row
        obj = obj.values()
    elif not isinstance(obj, list):
        return
    for value in obj:
        yield from examples(value)


def snapshot(page, example):
    if example.get("saved_plot"):
        page.goto((ROOT / example["saved_plot"]).as_uri())
        page.evaluate("""() => Object.assign(document.documentElement.style, {
            width: '100vw', height: '100vh', background: 'white'
        })""")
    else:
        page.goto("about:blank")
        page.set_content('<!doctype html><meta charset="utf-8"><div id="chart" style="height:calc(100vh - 16px)"></div>')
        page.add_script_tag(path=str(ROOT / "browser-labs/plotly-basic.min.js"))
        page.add_script_tag(path=str(ROOT / "plot-gallery/interactive.js"))
        page.evaluate("""async key => {
          const {data,layout} = window.atlasPlotData[key];
          await Plotly.newPlot('chart',data,layout,{displayModeBar:false});
        }""", example["id"])
    im = Image.open(BytesIO(page.screenshot())).convert("RGB")
    ink = ImageChops.difference(im, Image.new("RGB", im.size, "white"))
    bounds = ink.point(lambda n: n if n > 8 else 0).getbbox()
    if not bounds:
        raise ValueError(f"Empty figure {example['id']}")
    return im.crop(bounds)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "plot-gallery/thumbs")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    records = list(examples(json.loads((ROOT / "atlas-content.json").read_text(encoding="utf-8"))))
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None)
        page = browser.new_page(viewport={"width": 800, "height": 432}, offline=True)
        for example in records:
            name = Path(example["gallery"]["thumbnail"]).name
            snapshot(page, example).save(args.output / name, quality=91, method=4)
        browser.close()
    print(f"Rendered {len(records)} previews")


if __name__ == "__main__":
    main()
