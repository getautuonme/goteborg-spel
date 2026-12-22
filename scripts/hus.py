"""Build the address register from cached OSM. Never copy private source images."""
import json, re, unicodedata, os, shutil
from pathlib import Path
from osm import ways,rels,tags,nodes,S
world=Path('public/world')
mapped=json.loads((world/'map.json').read_text())
buildings=mapped['b']
port_nodes={tuple(p):r['id'] for r in mapped['r'] if r['drive'] for p in [r['p'][0],r['p'][-1]]}
vehicle_roads=S.STRtree([S.LineString(r['p']) for r in mapped['r'] if r['k'] in ('service','residential','living_street','tertiary','unclassified')])
def entrances(b):
 if not b['low'] or b['k'] in ['shed','carport','service']:return []
 pts=b['p'];result=[]
 for j,(x,z) in enumerate(pts):
  way=port_nodes.get((x,z))
  if way is None:continue
  prev=pts[j-1];nxt=pts[(j+1)%len(pts)]
  segment=S.LineString([prev,nxt])
  if segment.distance(S.Point(x,z))>.04:continue
  length=segment.length
  clearance=min(S.Point(x,z).distance(S.Point(q)) for q in (prev,nxt))
  if length>=2.55 and clearance>1.17:
   result.append([x,z,nxt[0]-prev[0],nxt[1]-prev[1],min(3.74,clearance*2-.21),way])
 if result:return result
 # No shared driveway node. Pick a side facing a mapped vehicle road.
 choices=[]
 for a,q in zip(pts,pts[1:]+pts[:1]):
  edge=S.LineString([a,q])
  if edge.length<2.65:continue
  mid=edge.interpolate(.5,normalized=True)
  road=vehicle_roads.geometries[vehicle_roads.nearest(mid)]
  score=mid.distance(road)-min(edge.length,15)*(.25 if b['k']=='garages' else .01)
  choices.append((score,edge.length,a,q))
 if choices:
  _,length,a,q=min(choices)
  count=max(1,int(length/3.1)) if b['k']=='garages' else 1
  for j in range(count):
   dx=q[0]-a[0];dz=q[1]-a[1];f=(j+.5)/count
   result.append([a[0]+f*dx,a[1]+f*dz,dx,dz,min(3.75,length/count-.3),None])
 return result
local=Path('foton')
def slug(text):
 return re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFKD',text.lower()).encode('ascii','ignore').decode()).strip('-')
def value(v,known=False,source=None):
 return {'värde':v,'status':'känd' if known else 'antagen','källa':source or ('OSM' if known else 'modellval')}
def user(v):return value(v,True,'ägarens beskrivning')
addresses=[(nodes[i],t) for i,t in tags.items() if t.get('addr:housenumber') and t.get('addr:street')]
address_tree=S.STRtree([S.Point(pt) for pt,t in addresses])
styles=['#d09a6b','#ad5746','#efdfbf','#c7ad81','#d7dace','#c07850','#ab5541','#ebc881','#aab5ac']
records=[];manifest={}
for b in buildings:
 i=b['id'];t=ways.get(i,rels.get(i,({},[])))[0]
 poly=S.Polygon(b['p']);name=(b['street']+' '+b['n']).strip() if b['street'] and b['n'] else ''
 a=sorted(set([name] if name else [n['addr:street']+' '+n['addr:housenumber'] for j in address_tree.query(poly,predicate='covers') for n in [addresses[j][1]]]))
 kind=b['k'];known=kind!='yes'
 style=b['style']
 def tagged(key,default):return value(t.get(key,default),key in t)
 rec=dict(osm=i,grund=value(b['p'],True),adress=value(a or None,bool(a)),hustyp=value(kind if known else 'garage' if b['low'] else 'bostadshus',known),
  våningar=tagged('building:levels',max(1,round((b['h']-.2)/3))),höjd=tagged('height',round(b['h'],2)),
  tak=tagged('roof:shape','flat' if kind in ('apartments','sports_centre','service') else 'gabled'),
  fasad=tagged('building:material','tegel' if style in [0,1,3,5] else 'träpanel' if style%2 else 'puts'),
  färg=tagged('building:colour',styles[style]),fönster=value('tvåluft med karm och bleck' if not b['low'] else None),
  dörr=value('port' if b['low'] else 'spegeldörr'),garage=value(True if kind in ('garage','garages','carport') else None,kind in ('garage','garages','carport')),
  tomt=value(None),foton=value([],True,'lokalt index'),skanning=value(None,True,'lokalt index'))
 if i==1412627475:
  rec.update(hustyp=user('villa'),våningar=user(1),tak=user('låglutande sadeltak med mörka pannor'),fasad=user('tegel med vit stående träpanel upptill'),färg=user('ljust gulbrun'),dörr=user('vit med trappa och vitt räcke'),garage=user('öster om huset, infart norrifrån'),tomt=user('klippta buskar framför'))
 for folder in [local/str(i)]+[local/slug(n) for n in a]:
  if not folder.is_dir() or folder.is_symlink():continue
  for f in sorted(folder.iterdir()):
   if f.is_symlink() or not f.is_file():continue
   ext=f.suffix.lower()
   if ext in ('.jpg','.jpeg','.png','.webp'):rec['foton']['värde'].append(f.name)
   if ext in ('.ply','.spz') and rec['skanning']['värde'] is None:
    rec['skanning']['värde']=f.name
    if os.getenv('LOKAL_SKANNING')=='1':
     dest=world/'scans'/f'{i}{ext}';dest.parent.mkdir(exist_ok=True)
     shutil.copyfile(f,dest);manifest[str(i)]='scans/'+dest.name
 gates=entrances(b)
 rec['portar']=value(gates,False,'OSM-infart och antagen bredd' if gates and gates[0][-1] else 'modellval')
 records.append(rec)
out=Path('hus.json')
if not any(r['foton']['värde'] or r['skanning']['värde'] for r in records):out.write_text(json.dumps(records,ensure_ascii=False,indent=1)+'\n')
else:
 Path('.cache').mkdir(exist_ok=True)
 Path('.cache/hus-privat.json').write_text(json.dumps(records,ensure_ascii=False,indent=1))
public={r['osm']:{k:r[k]['värde'] for k in ['fasad','färg','tak','höjd','våningar','dörr','fönster','hustyp','portar']} for r in records}
(world/'hus.json').write_text(json.dumps(dict(hus=public,skanningar=manifest),ensure_ascii=False))
print(len(records),'hus,',sum(bool(r['adress']['värde']) for r in records),'med adress,',len(manifest),'lokala skanningar.')
