"""Extract the 0.5 m RH 2000 raster for Backatorp. No Google data enters this program."""
import argparse
import hashlib
import http.client
import io
import json
import tempfile
import urllib.request
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
URL = "https://opengeodata.goteborg.se/downloads/hojdmodell/2022/hojdmodell_2022_640_14.zip"
SWEN = "c5160019c9d2f64e0379e7725be795952b5005759e6f51e5322f6607af92a5a3"
# City raster pixel edges. Covers the EPSG:3007 play boundary plus camera margin.
WEST, NORTH, WIDTH, HEIGHT = 147300, 6405400, 2800, 3500
NODATA = -32768


def swen_grid(source):
    if hashlib.sha256(source.read_bytes()).hexdigest() != SWEN:
        raise ValueError("Fel geoidfil")
    with Image.open(source) as raster:
        assert raster.tag_v2[33550][:2] == (.02, .01)
        assert raster.tag_v2[33922][3:5] == (10., 70.)
        points = [[round(raster.getpixel((x, y)), 4) for x in range(96, 102)]
                  for y in range(1221, 1228)]
    return dict(model="SWEN17_RH2000", sha256=SWEN, lon=11.92, lat=57.79, dx=.02, dy=.01, points=points)


def copy_raster(image, mosaic):
    tags = image.tag_v2
    if 33550 not in tags or 33922 not in tags or tags[33550][:2] != (.5, .5):
        return
    i, j, _, e, n, _ = tags[33922][:6]
    keys = tags.get(34735, ())
    codes = {keys[k]: keys[k+3] for k in range(4, len(keys)-3, 4)}
    if codes.get(3072, 3007) not in (3007, 32767):
        return
    shift = .5 if codes.get(1025) == 2 else 0
    left, top = round(2*(e-WEST)-i-shift), round(2*(NORTH-n)-j-shift)
    x, y = max(left, 0), max(top, 0)
    right, bottom = min(left+image.width, WIDTH), min(top+image.height, HEIGHT)
    if right <= x or bottom <= y:
        return
    region = np.asarray(image.crop((x-left, y-top, right-left, bottom-top)), dtype=np.float64)
    nodata = float(str(tags.get(42113, "nan")).strip("\x00"))
    valid = np.isfinite(region) & (region != nodata) & (region > -20) & (region < 300)
    mosaic[y:bottom, x:right][valid] = np.rint(region[valid]*100).astype('<i2')


def extract(archive):
    grid = np.full((HEIGHT, WIDTH), NODATA, dtype='<i2')
    with zipfile.ZipFile(archive) as z:
        for member in z.infolist():
            if not member.filename.lower().endswith(('.tif', '.tiff')) or member.file_size > 40_000_000:
                continue
            with Image.open(io.BytesIO(z.read(member))) as image:
                copy_raster(image, grid)
    return grid


def download():
    with tempfile.TemporaryFile() as tmp:
        with urllib.request.urlopen(URL, timeout=80) as response:
            while chunk := response.read(1024*1024):
                if tmp.tell() + len(chunk) > 1_700_000_000:
                    raise ValueError("Oväntad arkivstorlek")
                tmp.write(chunk)
        return extract(tmp)


def build(args):
    data = ROOT/'data'/'SWEN17_RH2000-Backatorp.json'
    if args.swen:
        data.write_text(json.dumps(swen_grid(args.swen), indent=1)+'\n')
    grid = json.loads(data.read_text())
    if grid['sha256'] != SWEN or grid['model'] != 'SWEN17_RH2000':
        raise ValueError('Fel geoidmodell')
    world = ROOT/'public'/'world'
    world.mkdir(parents=True, exist_ok=True)
    meta = dict(geoid=grid, city=None)
    target = world/'city.bin'
    target.unlink(missing_ok=True)
    if args.city or args.download:
        try:
            raster = extract(args.city) if args.city else download()
            valid = int(np.count_nonzero(raster != NODATA))
            if valid:
                raster.tofile(target)
                meta['city'] = dict(west=WEST, north=NORTH, width=WIDTH, height=HEIGHT, valid=valid)
            print('Giltiga höjdpunkter från Göteborg:', valid, '/', WIDTH*HEIGHT)
        except (OSError, ValueError, zipfile.BadZipFile, RuntimeError, SyntaxError, http.client.HTTPException) as e:
            print('Göteborgs höjdmodell kunde inte läsas', type(e).__name__)
    if not meta['city']:
        print('Reserv för marken: befintlig AWS Terrarium.')
    (world/'geo.json').write_text(json.dumps(meta))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--swen', type=Path)
    parser.add_argument('--city', type=Path)
    parser.add_argument('--download', action='store_true')
    build(parser.parse_args())
