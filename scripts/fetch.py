"""One serial, cached OSM snapshot. Strip editor metadata before storing."""
import gzip,subprocess,time
import xml.etree.ElementTree as ET
from pathlib import Path
root=Path('data');root.mkdir(exist_ok=True)
failed=[]
for k,box in enumerate(['11.9560,57.7525,11.9675,57.75975','11.9675,57.7525,11.9790,57.75975','11.9560,57.75975,11.9675,57.7670','11.9675,57.75975,11.9790,57.7670']):
 dest=root/f'{k}.osm.gz'
 if dest.exists():continue
 try:
  raw=subprocess.check_output(['curl','-fsSL','--max-time','90','--retry','1','-A','GoteborgSpel/1.0 (backatorp build; github.com/getautuonme/goteborg-spel)','https://api.openstreetmap.org/api/0.6/map?bbox='+box])
  tree=ET.fromstring(raw)
  assert len(tree.findall('way'))>10
  for e in tree:
   for key in ['user','uid','changeset','timestamp']:e.attrib.pop(key,None)
  dest.write_bytes(gzip.compress(ET.tostring(tree,encoding='utf-8'),mtime=0))
  print(dest,len(tree),flush=True);time.sleep(2)
 except Exception as e: print(e,flush=True);failed.append(k)
if failed: raise RuntimeError(f'Saknade rutor {failed}')
