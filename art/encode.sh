#!/usr/bin/env bash
set -eu
export PATH="$PWD/.cache/kt/usr/bin:$PATH"
for name in yellow_brick asphalt_04 leafy_grass rectangular_paving fine_grained_wood bark_brown_02 clay_roof_tiles_02 denim_fabric_03; do
 for k in diff nor rough;do
  n=$name-$k
  [[ -s public/bleks/$n.ktx2 ]] && continue
  echo "$n"
  convert .cache/assets/$n.jpg -resize 2048x2048! -strip PNG24:.cache/$n.png
  flags="--encode etc1s --qlevel 175 --clevel 1 --assign_oetf srgb"
  if [[ $k == nor ]];then flags="--encode uastc --uastc_quality 0 --zcmp 5 --assign_oetf linear";fi
  if [[ $k == rough ]];then flags="--encode etc1s --qlevel 100 --clevel 1 --assign_oetf linear";fi
  toktx --t2 --threads 5 --genmipmap $flags public/bleks/$n.ktx2 .cache/$n.png
 done
done
