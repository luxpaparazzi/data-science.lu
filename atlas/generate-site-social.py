import json
import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent.parent
METADATA = ROOT / "atlas" / "site-social.json"
OUTPUT = ROOT / "assets" / "social"
TEMPLATE = ROOT / "assets" / "data_atlas" / "png" / "data_disciplines_social.png"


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


def generate(record: dict[str, str], template: Image.Image) -> None:
    canvas = Image.new("RGB", (1200, 630), template.getpixel((0, 12)))
    canvas.paste(template.crop((0, 0, 1200, 10)), (0, 0))
    canvas.paste(template.crop((48, 36, 350, 103)), (48, 36))
    draw = ImageDraw.Draw(canvas)
    draw.text((54, 145), record["label"], fill="#007c7a", font=font(24, True))

    for title_size in range(54, 29, -2):
        title_font = font(title_size, True)
        body_font = font(27 if title_size >= 40 else 24)
        try:
            title_lines = wrap(draw, record["title"], title_font, 480)
            body_lines = wrap(draw, record["description"], body_font, 480)
        except ValueError:
            continue
        title_step = title_size + 8
        body_step = body_font.size + 10
        body_y = 190 + len(title_lines) * title_step + 24
        if body_y + len(body_lines) * body_step <= 605:
            break
    else:
        raise ValueError(f"Title and description do not fit: {record['title']}")

    for index, line in enumerate(title_lines):
        draw.text((54, 190 + index * title_step), line, fill="#102d4c", font=title_font)
    for index, line in enumerate(body_lines):
        draw.text((54, body_y + index * body_step), line, fill="#3c5770", font=body_font)

    illustration_path = ROOT / record["illustration"]
    draw.text((604, 104), "Illustration", fill="#3c5770", font=font(16))
    with Image.open(illustration_path) as source:
        illustration = source.convert("RGB")
        illustration.thumbnail((540, 430), Image.Resampling.LANCZOS)
        canvas.paste(illustration, (600 + (540 - illustration.width) // 2, 128 + (430 - illustration.height) // 2))
    canvas.save(OUTPUT / record["image"], format="PNG", optimize=True)


def main() -> None:
    records: dict[str, dict[str, str]] = json.loads(METADATA.read_text(encoding="utf-8"))
    images = [record["image"] for record in records.values()]
    if len(set(images)) != len(images) or any(Path(image).name != image or not image.endswith(".png") for image in images):
        raise ValueError("Social image filenames must be unique PNG names")
    OUTPUT.mkdir(parents=True, exist_ok=True)
    with Image.open(TEMPLATE) as source:
        template = source.convert("RGB")
        for record in records.values():
            generate(record, template)
    print(f"Generated {len(records)} site social cards in {OUTPUT}")


if __name__ == "__main__":
    main()
