"""Extract the 0.5 m RH 2000 raster for Backatorp. No Google data enters this program."""
import argparse
import hashlib
import http.client
import io
import json
import math
from collections import Counter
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


def world_origin(raw):
    # Göteborg's companion TFW gives the *centre* of the first pixel.
    try:
        a, d, b, e, x, y = map(float, raw.decode('utf-8-sig').split())
    except ValueError:
        return None
    values = (a, d, b, e, x, y)
    if not all(map(math.isfinite, values)):
        return None
    if any(abs(v - ref) > 1e-7 for v, ref in zip(values, (.5, 0, 0, -.5))):
        return None
    return x - .25, y + .25


def copy_raster(image, mosaic, origin=None):
    tags = image.tag_v2
    keys = tags.get(34735, ())
    codes = {keys[k]: keys[k+3] for k in range(4, len(keys)-3, 4)}
    if codes.get(3072, 3007) not in (3007, 32767):
        return 'annat EPSG ' + str(codes[3072])
    if origin is None:
        scale = tags.get(33550, ())
        if len(scale) < 2 or any(abs(v - .5) > 1e-7 for v in scale[:2]) or 33922 not in tags:
            return 'saknar placering'
        i, j, _, e, n, _ = tags[33922][:6]
        shift = .25 if codes.get(1025) == 2 else 0
        origin = e - .5*i - shift, n + .5*j + shift
    left, top = round(2*(origin[0]-WEST)), round(2*(NORTH-origin[1]))
    x, y = max(left, 0), max(top, 0)
    right, bottom = min(left+image.width, WIDTH), min(top+image.height, HEIGHT)
    if right <= x or bottom <= y:
        return 'utanför'
    region = np.asarray(image.crop((x-left, y-top, right-left, bottom-top)), dtype=np.float64)
    nodata = float(str(tags.get(42113, "nan")).strip("\x00"))
    valid = np.isfinite(region) & (region != nodata) & (region > -20) & (region < 300)
    mosaic[y:bottom, x:right][valid] = np.rint(region[valid]*100).astype('<i2')
    return 'använd' if valid.any() else 'utan höjdvärden'


def extract(archive):
    grid = np.full((HEIGHT, WIDTH), NODATA, dtype='<i2')
    counts = Counter()
    with zipfile.ZipFile(archive) as z:
        worlds = {item.filename[:-4].casefold(): item for item in z.infolist()
                  if item.filename.lower().endswith('.tfw') and item.file_size < 1024}
        for member in z.infolist():
            if not member.filename.lower().endswith(('.tif', '.tiff')) or member.file_size > 40_000_000:
                continue
            sidecar = worlds.get(member.filename.rsplit('.', 1)[0].casefold())
            origin = world_origin(z.read(sidecar)) if sidecar else None
            # Each official raster is 1 km square. Do not decode distant cells.
            if origin:
                east, north = origin
                if (east + 1000 <= WEST or east >= WEST + WIDTH/2 or
                        north <= NORTH - HEIGHT/2 or north - 1000 >= NORTH):
                    counts['utanför'] += 1
                    continue
            with Image.open(io.BytesIO(z.read(member))) as image:
                if not counts['lästa TIFF']:
                    print('Rasterprov', member.filename, image.size, image.mode, 'TFW', origin,
                          'GeoTIFF', image.tag_v2.get(33550), image.tag_v2.get(33922))
                counts['lästa TIFF'] += 1
                counts[copy_raster(image, grid, origin)] += 1
        print('Höjdrutor', dict(counts), 'TFW-filer', len(worlds))
        if not counts['lästa TIFF']:
            print('Filtyper', Counter(Path(n).suffix for n in z.namelist()).most_common(10))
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
