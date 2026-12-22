"""Build-time branding only. Never request a tile or an ion token here."""
import http.client
import io
import json
import re
import struct
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
import zlib
from pathlib import Path, PurePosixPath

# https://developers.google.com/maps/documentation/tile/policies#logo
GOOGLE = "https://developers.google.com/static/maps/documentation/images/Google_Maps_Attribution_Assets.zip"
# https://cesium.com/press/ (colour logo for a light background)
ION = "https://cesium.com/logo-kit/cesium-ion/Cesium_ion_dark_color.svg"
LIMIT = 2_000_000


def download(url):
    with urllib.request.urlopen(url, timeout=20) as response:
        data = response.read(8 * LIMIT + 1)
        if not response.url.startswith("https://") or len(data) > 8 * LIMIT:
            raise ValueError("Unexpected logo response")
        return data


def svg(data):
    if len(data) > LIMIT or b"<!entity" in data.lower():
        raise ValueError("Invalid SVG")
    root = ET.fromstring(data)
    if root.tag != "{http://www.w3.org/2000/svg}svg":
        raise ValueError("Not an SVG")
    for element in root.iter():
        if element.tag.rsplit("}", 1)[-1].lower() in {"script", "foreignobject", "iframe"}:
            raise ValueError("Active SVG content")
        for name, value in element.attrib.items():
            key = name.rsplit("}", 1)[-1].lower()
            if key.startswith("on") or (key == "href" and not value.startswith("#")):
                raise ValueError("Invalid SVG reference")
    return data  # Preserve the original bytes.


def google_logo(archive):
    # Choose the official full colour, unoutlined version for a white footer.
    candidates = []
    with zipfile.ZipFile(io.BytesIO(archive)) as files:
        if sum(item.file_size for item in files.infolist()) > 32 * LIMIT:
            raise ValueError("Unexpected logo archive size")
        for item in files.infolist():
            path = PurePosixPath(item.filename)
            ext = path.suffix.lower()
            if (ext not in {".svg", ".png"} or item.file_size > LIMIT
                    or any(p.startswith((".", "__")) for p in path.parts)):
                continue
            name = re.sub(r"[^a-z0-9]", "", item.filename.lower())
            name = re.sub(r"(non|no|without)outline[d]?", "", name)
            if re.search("outline|dark(bg|background|mode)|on(dark|black)|white(text|logo)|icononly", name):
                continue
            data = files.read(item)
            if ext == ".png":
                if not data.startswith(b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR") or len(data) < 24:
                    continue
                width, height = struct.unpack(">II", data[16:24])
                if height < 16 or width < height * 3:
                    continue
            else:
                svg(data)
                width = 0
            color = bool(re.search("color|colour|onwhite|onlight|lightbg|lightmode", name))
            candidates.append(((color, width >= 200, ext == ".svg", width), ext, data))
    if not candidates:
        raise ValueError("No suitable Google Maps logo")
    return max(candidates, key=lambda c: c[0])[1:]


def build(folder, fetch=download):
    folder.mkdir(parents=True, exist_ok=True)
    manifest = folder / "credits.json"
    manifest.write_text("null", encoding="utf-8")
    try:
        ext, google = google_logo(fetch(GOOGLE))
        ion = svg(fetch(ION))
    except (OSError, ValueError, http.client.HTTPException, zipfile.BadZipFile,
            zlib.error, ET.ParseError, RuntimeError) as exc:
        print(f"Loggor saknas ({type(exc).__name__}). Spelet använder reservgrafik.")
        return
    paths = {"google": "credits-google" + ext, "ion": "credits-ion.svg"}
    (folder / paths["google"]).write_bytes(google)
    (folder / paths["ion"]).write_bytes(ion)
    manifest.write_text(json.dumps(paths), encoding="utf-8")


if __name__ == "__main__":
    build(Path(__file__).resolve().parents[1] / "public/world")
