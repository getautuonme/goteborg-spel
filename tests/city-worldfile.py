"""Verify city raster placement when the archive supplies TFW coordinates."""
import io
import sys
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts.geo import WEST, NORTH, NODATA, extract, world_origin

# Centre of column 2, row 4 in the target, not the corner of the cell.
world = f'0.5\n0\n0\n-0.5\n{WEST + 1.25}\n{NORTH - 2.25}\n'
assert world_origin(world.encode()) == (WEST + 1, NORTH - 2)
for bad in ['1\n0\n0\n-1\n0\n0', '0.5\n0\n1\n-0.5\n0\n0', 'bad', '0.5 0 0 -0.5 NaN 0']:
    assert world_origin(bad.encode()) is None
image = io.BytesIO()
Image.fromarray(np.array([[10.5, -9999], [12, 20]], dtype=np.float32)).save(
    image, format='TIFF', compression='tiff_lzw')
data = io.BytesIO()
with zipfile.ZipFile(data, 'w') as z:
    z.writestr('city/part.TFW', world)
    z.writestr('city/part.tif', image.getvalue())
    z.writestr('city/far.tfw', '0.5 0 0 -0.5 0.25 100.25')
    z.writestr('city/far.tif', image.getvalue())
grid = extract(data)
assert grid[4:6, 2:4].tolist() == [[1050, NODATA], [1200, 2000]]
assert np.count_nonzero(grid != NODATA) == 3
print('Godkänt TFW-prov med pixelcentrum, lucka och avgränsning.')
