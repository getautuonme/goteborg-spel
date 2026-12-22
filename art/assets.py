from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess,json
cache=Path('.cache/assets');cache.mkdir(exist_ok=True,parents=True)
dest=Path('public/bleks');dest.mkdir(exist_ok=True,parents=True)
assets=['yellow_brick','yellow_bricks','asphalt_04','leafy_grass','rectangular_paving','bark_brown_02','fine_grained_wood','clay_roof_tiles_02','denim_fabric_03']
sky='kloofendal_38d_partly_cloudy_puresky'
def get(link,file):
 if file.exists() and file.stat().st_size>1000:return
 print(link,flush=True)
 subprocess.run(['curl','-fLsS','--retry','1','--max-time','90',link,'-o',str(file)],check=True)
def load(a):
 field=cache/(a+'.json')
 get('https://api.polyhaven.com/files/'+a,field)
 info=json.loads(field.read_text())
 if a==sky:
  get(info['hdri']['2k']['hdr']['url'],dest/'sky.hdr');return
 for k,tag in [('Diffuse','diff'),('nor_gl','nor'),('Rough','rough')]:
  if k not in info: print('Missing',k,info.keys());continue
  get(info[k]['2k']['jpg']['url'],cache/(a+'-'+tag+'.jpg'))
with ThreadPoolExecutor(4) as pool:
 jobs=[pool.submit(load,k) for k in [sky]+assets]
 for job in jobs:
  if job.exception():print('ERROR',job.exception())
