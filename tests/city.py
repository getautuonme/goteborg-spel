import io
import sys
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image
from PIL.TiffImagePlugin import ImageFileDirectory_v2

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts.geo import WEST, NORTH, NODATA, extract

# Miniature independent test raster in the same projection and file format.
tags = ImageFileDirectory_v2()
tags[33550] = (.5, .5, 0.)
tags[33922] = (0., 0., 0., float(WEST+1), float(NORTH-1), 0.)
tags[42113] = "-9999"
tif = io.BytesIO()
Image.fromarray(np.array([[65.58, 44.3], [-9999, 57.21]], dtype=np.float32)).save(
    tif, format='TIFF', compression='tiff_lzw', tiffinfo=tags)
data = io.BytesIO()
with zipfile.ZipFile(data, 'w') as z:
    z.writestr('city/test.tif', tif.getvalue())
grid = extract(data)
assert grid[2:4, 2:4].tolist() == [[6558, 4430], [NODATA, 5721]]
assert np.count_nonzero(grid != NODATA) == 3
print('Godkänt rasterprov med 0,5 m, lucka och RH 2000.')
