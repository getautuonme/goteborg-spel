import gzip,xml.etree.ElementTree as ET
from pathlib import Path
import shapely as S
from heights import forward,X,Y
def project(lon,lat):
 x,y=forward(float(lon),float(lat))
 return round(x-X,2),round(Y-y,2)
area=S.Polygon([project(x,y) for x,y in [(11.956,57.7525),(11.979,57.7525),(11.979,57.767),(11.956,57.767)]])
view=area.buffer(145)
nodes={};ways={};rels={};tags={}
for path in sorted(Path('data').glob('*.osm.gz')):
 for el in ET.fromstring(gzip.decompress(path.read_bytes())):
  if 'id' not in el.attrib:continue
  i=int(el.get('id'));t={a.get('k'):a.get('v') for a in el.findall('tag')}
  if el.tag=='node':
   nodes[i]=project(el.get('lon'),el.get('lat'))
   if t:tags[i]=t
  if el.tag=='way':ways[i]=(t,[int(a.get('ref')) for a in el.findall('nd')])
  if el.tag=='relation':rels[i]=(t,[(a.get('role'),int(a.get('ref'))) for a in el.findall('member') if a.get('type')=='way'])
def pts(i):return [nodes[n] for n in ways[i][1]]
if __name__=='__main__':
 from collections import Counter
 print(len(nodes),len(ways),len(rels))
 for i,(t,m) in rels.items():
  if t.get('type')=='multipolygon' or 'Backatorp' in str(t): print(i,t,len(m),len([q for r,q in m if q not in ways]))
 for k in ['natural','highway','amenity','barrier','public_transport']:
  print(k,Counter(t[k] for t in tags.values() if k in t))
 for i,t in tags.items():
  if 'Backatorp' in str(t) or t.get('highway')=='bus_stop':print(i,nodes[i],t.get('name'))
 for i,(t,m) in ways.items():
  if 'Backatorp' in str(t) or t.get('landuse')=='forest':print(i,t.get('name'),S.LineString(pts(i)).bounds)
