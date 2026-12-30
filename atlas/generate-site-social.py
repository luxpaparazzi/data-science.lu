import json
import os
import re
import xml.etree.ElementTree as ET
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent.parent
METADATA = ROOT / "atlas" / "site-social.json"
OUTPUT = ROOT / "assets" / "social"
LOGO = ROOT / "assets" / "site-logo-social.png"
ATLAS = ROOT / "assets" / "data_atlas"
# Mirrors CATALOGUE_FILE in atlas/catalogue.js (checked by atlas/catalogue_test.js).
CATALOGUE_FILE = "atlas-content.json"


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    windows = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"
    names = (
        [windows / ("arialbd.ttf" if bold else "arial.ttf")]
        + [Path("/usr/share/fonts/truetype/dejavu") / ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf")]
    )
    for path in names:
        if path.is_file():
            return ImageFont.truetype(str(path), size)
    raise FileNotFoundError("Arial or DejaVu Sans is required to generate site social cards")


def wrap(draw: ImageDraw.ImageDraw, text: str, face: ImageFont.FreeTypeFont, width: int) -> list[str]:
    lines: list[str] = []
    current = ""
    for word in text.split():
        candidate = f"{current} {word}".strip()
        if draw.textbbox((0, 0), candidate, font=face)[2] <= width:
            current = candidate
        elif current and draw.textbbox((0, 0), word, font=face)[2] <= width:
            lines.append(current)
            current = word
        else:
            raise ValueError(f"Text does not fit the social card: {word}")
    if current:
        lines.append(current)
    return lines


def generate(record: dict[str, str], illustration: Image.Image | None) -> None:
    canvas = Image.new("RGB", (1200, 630), "#f1f6fa")
    ImageDraw.Draw(canvas).rectangle((0, 0, 1199, 9), fill="#009d9b")
    with Image.open(LOGO) as source:
        logo = source.convert("RGBA")
        logo.thumbnail((325, 90), Image.Resampling.LANCZOS)
        canvas.paste(logo, (38, 32), logo)
    draw = ImageDraw.Draw(canvas)

    text_width = 320 if illustration is not None else 1124
    for title_size in range(42 if illustration is not None else 56, 23, -2):
        title_font = font(title_size, True)
        body_font = font((23 if illustration is not None else 30) if title_size >= 34 else 20)
        try:
            title_lines = wrap(draw, record["title"], title_font, text_width)
            body_lines = wrap(draw, record["description"], body_font, text_width)
        except ValueError:
            continue
        title_step = title_size + 6
        body_step = body_font.size + 7
        content_height = len(title_lines) * title_step + 20 + len(body_lines) * body_step
        if content_height <= 445:
            break
    else:
        raise ValueError(f"Title and description do not fit: {record['title']}")

    title_y = 145 + (445 - content_height) // 2
    body_y = title_y + len(title_lines) * title_step + 20
    for index, line in enumerate(title_lines):
        draw.text((38, title_y + index * title_step), line, fill="#102d4c", font=title_font)
    for index, line in enumerate(body_lines):
        draw.text((38, body_y + index * body_step), line, fill="#3c5770", font=body_font)

    if illustration is not None:
        illustration = illustration.convert("RGBA")
        scale = min(780 / illustration.width, 570 / illustration.height)
        illustration = illustration.resize(
            (round(illustration.width * scale), round(illustration.height * scale)), Image.Resampling.LANCZOS
        )
        canvas.paste(illustration, (388 + (780 - illustration.width) // 2, 30 + (570 - illustration.height) // 2), illustration)
    canvas.save(OUTPUT / record["image"], format="PNG", optimize=True)


def atlas_topics(catalog: dict) -> list[dict]:
    topics = list(catalog["root_pages"])
    for chapter in catalog["chapters"]:
        topics.append(chapter.get("landing_page"))
        if chapter.get("groups"):
            for group in chapter["groups"]:
                topics.extend([group.get("landing_page"), *group["infographics"], group.get("further")])
        else:
            topics.extend(chapter.get("infographics", []))
        topics.append(chapter.get("other_tools") or chapter.get("further"))
    return [topic for topic in topics if topic]


def atlas_artwork(topic: dict, by_id: dict[str, dict]) -> Image.Image:
    og = topic["open_graph"]
    source = by_id[og["source_subject"]]
    root = ET.parse(ATLAS / source["path"]).getroot()
    view_x, view_y, view_width, _ = map(float, root.attrib["viewBox"].split())
    with Image.open(ATLAS / source["png_path"]) as image:
        scale = image.width / view_width
        x, y, width, height = og["source_crop_px"]
        box = tuple(round(value * scale) for value in (
            view_x + x, view_y + y, view_x + x + width, view_y + y + height,
        ))
        if box[0] < 0 or box[1] < 0 or box[2] > image.width or box[3] > image.height:
            raise ValueError(f"Invalid illustration crop for {topic['id']}: {box}")
        return image.crop(box)


def main() -> None:
    records: dict[str, dict[str, str]] = json.loads(METADATA.read_text(encoding="utf-8"))
    images = [record["image"] for record in records.values()]
    if len(set(images)) != len(images) or any(Path(image).name != image or not image.endswith(".png") for image in images):
        raise ValueError("Social image filenames must be unique PNG names")
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for record in records.values():
        if "illustration" in record:
            with Image.open(ROOT / record["illustration"]) as illustration:
                generate(record, illustration)
        else:
            generate(record, None)
    catalog = json.loads((ATLAS / CATALOGUE_FILE).read_text(encoding="utf-8"))
    topics = atlas_topics(catalog)
    by_id = {topic["id"]: topic for topic in topics}
    if len(by_id) != len(topics) or any(not re.fullmatch(r"[a-z0-9_-]+", topic["id"]) for topic in topics):
        raise ValueError("Atlas topic IDs must be unique and safe for filenames")
    (OUTPUT / "atlas").mkdir(exist_ok=True)
    for topic in topics:
        record = {
            "title": topic["open_graph"]["title"],
            "description": topic["open_graph"]["description"],
            "image": f"atlas/{topic['id']}.png",
        }
        generate(record, atlas_artwork(topic, by_id))
    print(f"Generated {len(records)} site and {len(topics)} Atlas social cards in {OUTPUT}")


if __name__ == "__main__":
    main()
