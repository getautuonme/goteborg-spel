"""Offline build checks. No provider assets or network requests."""
import io
import json
import struct
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts.credits import GOOGLE, ION, build, google_logo

SAMPLE = b'<svg xmlns="http://www.w3.org/2000/svg"><title>Fixture</title></svg>'


def pack():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as archive:
        archive.writestr("../escape.svg", b"bad")
        archive.writestr("__MACOSX/._logo.svg", b"bad")
        archive.writestr("color/outlined.svg", SAMPLE.replace(b"Fixture", b"outlined"))
        archive.writestr("color/non-outlined.svg", SAMPLE)
    return buf.getvalue()


class Credits(unittest.TestCase):
    def test_prefer_high_resolution_light_background(self):
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as archive:
            for name, scale in [("on_dark", 4), ("on_light", 1), ("on_light@3x", 3)]:
                header = b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR" + struct.pack(">II", 96*scale, 18*scale)
                archive.writestr("color/" + name + ".png", header)
        self.assertEqual(google_logo(buf.getvalue()), (".png", header))

    def test_unmodified_payload_and_paths(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "world"
            build(out, {GOOGLE: pack(), ION: SAMPLE}.__getitem__)
            result = json.loads((out / "credits.json").read_text())
            self.assertEqual(result, {"google": "credits-google.svg", "ion": "credits-ion.svg"})
            for name in result.values():
                self.assertEqual((out / name).read_bytes(), SAMPLE)
            self.assertFalse((out.parent / "escape.svg").exists())

    def test_unavailable_or_unsafe_assets_disable_google_mode(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            manifest = out / "credits.json"
            for first, second in [(b"not a zip", SAMPLE), (pack(), b"<html/>"),
                                  (pack(), SAMPLE.replace(b"<title>", b"<script/><title>"))]:
                manifest.write_text('{"google":"old.png"}')
                build(out, {GOOGLE: first, ION: second}.__getitem__)
                self.assertIsNone(json.loads(manifest.read_text()))
            self.assertEqual(list(out.iterdir()), [manifest])


if __name__ == "__main__":
    unittest.main()
