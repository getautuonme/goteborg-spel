#!/usr/bin/env bash
set -eu
blender -b -t 6 --python-exit-code 1 -P art/property.py
export PATH="$PWD/.cache/kt/usr/bin:$PATH"
toktx --t2 --threads 5 --genmipmap --encode etc1s --qlevel 170 --assign_oetf linear public/bleks/irradiance.ktx2 .cache/irradiance.png
