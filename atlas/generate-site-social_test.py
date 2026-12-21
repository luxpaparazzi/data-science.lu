import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from PIL import Image


SOURCE = Path(__file__).with_name("generate-site-social.py")
spec = importlib.util.spec_from_file_location("generate_site_social", SOURCE)
assert spec and spec.loader
generator = importlib.util.module_from_spec(spec)
spec.loader.exec_module(generator)


class SocialCardTests(unittest.TestCase):
    def test_text_only_card_does_not_add_illustration(self):
        record = {"title": "Experiments", "description": "Practical data explorations.", "image": "test.png"}
        with tempfile.TemporaryDirectory() as directory, patch.object(generator, "OUTPUT", Path(directory)):
            generator.generate(record, None)
            with Image.open(Path(directory) / "test.png") as card:
                self.assertEqual(card.size, (1200, 630))
                self.assertEqual(card.getpixel((800, 100)), (241, 246, 250))
            generator.generate(record, Image.new("RGB", (780, 570), "magenta"))
            with Image.open(Path(directory) / "test.png") as card:
                self.assertEqual(card.getpixel((800, 100)), (255, 0, 255))

    def test_pages_without_an_infographic_do_not_use_atlas_artwork(self):
        records = json.loads(generator.METADATA.read_text(encoding="utf-8"))
        for path, record in records.items():
            if path == "/atlas-topics.html" or any(
                marker in path for marker in ("/blog.html", "/demo.html", "/experiments.html", "_notebook.html")
            ):
                with self.subTest(path=path):
                    self.assertNotIn("illustration", record)
        images = [record["image"] for record in records.values()]
        self.assertEqual(len(images), len(set(images)))


if __name__ == "__main__":
    unittest.main()
