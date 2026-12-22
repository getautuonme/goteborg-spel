from osm import *
import json,random,math
data=json.loads(Path('public/world/map.json').read_text())
for key,kind in [('b','building'),('r','highway')]:
 expected={i for i,(t,m) in ways.items() if kind in t and S.LineString(pts(i)).intersects(area)}
 actual={x['id']:x for x in data[key]}
 assert not expected-set(actual),expected-set(actual)
 print(kind,len(expected),'inside,',len(actual),'including fringe')
 errors=[]
 for i in random.Random(1994).sample(sorted(expected),40):
  a=actual[i]['p'];b=pts(i)
  if key=='b':b=b[:-1]
  assert len(a)==len(b)
  errors.extend(map(math.dist,a,b))
 assert max(errors)<1
 print('40 samples, max deviation',max(errors))
lots=S.union_all([S.Polygon(b['p']).buffer(0) for b in data['b']])
road=S.union_all([S.LineString(r['p']).buffer(r['w']/2,quad_segs=3) for r in data['r']])
base=S.union_all([S.Polygon(p).buffer(0) for b in data["b"] for p in b.get("base",[b["p"]])])
assert not base.contains(S.Point(14.25,-8.1))
assert not base.contains(S.Point(16.43,-7.42))
print("Drivable surface excludes polygons at ground level. Trimmed m2",round(road.intersection(base).area,1))
assert not any(S.contains_xy(road,*zip(*[t[:2] for t in data['t']])))
for r in data['r']:
 assert base.intersection(S.LineString(r['p'])).length<.1,r['id']
print("No mapped road centre runs through a solid wall. No tree stem on a road.")
