"""Generate EPSG:3007 geometry, terrain, and road textures. No runtime map API."""
from osm import *
from heights import heights
import numpy as np, json,random,math
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter
from collections import defaultdict
random.seed(26)
out=Path('public/world');out.mkdir(parents=True,exist_ok=True)
assert len(list(Path('data').glob('*.osm.gz')))==4
B=[];R=[];F=[];T=[];L=[];P=[];zones=[];forest=[];signs=[];cars=[];cross=[]
def poly(g):
 if g.geom_type=='Polygon':
  if not g.is_empty:yield g
 elif hasattr(g,'geoms'):
  for part in g.geoms:yield from poly(part)
def zone(t,g):
 k=t.get('landuse') or t.get('natural') or t.get('amenity') or t.get('leisure')
 if k not in ('forest','wood','scrub','parking','parking_space','water','grass','pitch','playground','swimming_pool','park','bare_rock','allotments','school','kindergarten'):return
 for a in poly(g.intersection(view)):
  zones.append((k,a))
  if k in ('forest','wood','scrub'):forest.append(a)
  if k in ('school','kindergarten','playground') and ('name' in t or k=='playground'):
   P.append([k,*a.representative_point().coords[0],t.get('name','')])
for i,(t,m) in rels.items():
 if t.get('type')!='multipolygon': continue
 def rings(role):
  return S.polygonize([S.LineString(pts(j)) for r,j in m if r==role and j in ways])
 outside=S.union_all(list(rings('outer').geoms))
 holes=S.union_all(list(rings('inner').geoms))
 # Close clipped forest rings only along the data boundary. An OSM inner
 # ring identifies which side of the outer boundary is forest.
 if outside.is_empty and not holes.is_empty and t.get('landuse')=='forest':
  lines=S.union_all([S.LineString(pts(j)) for role,j in m if j in ways and role=='outer'])
  edges=S.union_all([area.boundary,lines])
  pieces=[g for g in S.polygonize(list(S.get_parts(edges))).geoms if area.contains(g.representative_point())]
  seed=holes.intersection(area).representative_point()
  if not seed.is_empty:
   chosen=[]
   for part in pieces:
    test=S.LineString([seed,part.representative_point()])
    if part.contains(seed) or test.intersection(lines).is_empty or len(list(S.get_parts(test.intersection(lines))))%2==0:chosen.append(part)
   outside=S.union_all(chosen)
   print('Boundary clip',i,outside.area,len(chosen))
 zone(t,outside.difference(holes))
def num(v,d):
 try:return float(v.split(';')[0].replace(' m',''))
 except:return d
widths={'path':1.3,'steps':1.7,'footway':2.35,'platform':2.2,'service':3.3,'living_street':4.8,'residential':5.8,'unclassified':6.2,'tertiary':7.4,'track':3.4}
for i,(t,ids) in ways.items():
 p=pts(i);g=S.LineString(p)
 if not g.intersects(view):continue
 if 'highway' in t:
  k=t['highway'];n=t.get('name','');drive=t.get('service')=='driveway'
  w=num(t.get('width',''),3.15 if drive else 3.15*num(t['lanes'],2) if 'lanes' in t else widths[k])
  R.append(dict(id=i,k=k,p=p,w=max(.6,w),passage=t.get('tunnel')=='building_passage',n=n,v=t.get('maxspeed',''),one=t.get('oneway',''),drive=drive,side=t.get('sidewalk',''),surface=t.get('surface','')))
 if t.get('barrier') in ['hedge','fence']:F.append([t['barrier'],p])
 if t.get('natural')=='tree_row':
  for d in np.arange(0,g.length,6):T.append(list(g.interpolate(d).coords[0]))
 if p[0]!=p[-1]:continue
 a=S.Polygon(p).buffer(0)
 if a.is_empty:continue
 if 'building' in t:
  k=t['building'];low=k in ['garage','garages','carport','shed','service'] or (k=='yes' and a.area<72)
  h=num(t.get('height',''),num(t.get('building:levels',''),3 if k=='apartments' else 2 if k in ('terrace','school') or a.area>220 and not low else 1)*2.95+.28)
  if low:h=num(t.get('height',''),2.55)
  B.append(dict(id=i,k=k,p=p[:-1],n=t.get('addr:housenumber',''),street=t.get('addr:street',''),h=h,low=low,style=i%9,roof=t.get('roof:shape',''),c=list(a.centroid.coords[0])))
 elif t.get('amenity')=='shelter':
  P.append(['shelter',*a.centroid.coords[0],''])
 else:zone(t,a)
singles=[]
for i,t in tags.items():
 x,z=nodes[i]
 if not view.contains(S.Point(x,z)):continue
 if t.get('natural')=='tree':T.append([x,z]);singles.append([x,z])
 if t.get('highway')=='street_lamp':L.append([x,z])
 if t.get('highway')=='crossing':cross.append([x,z])
 if t.get('highway')=='bus_stop':P.append(['bus',x,z,t.get('name','')])
 if t.get('amenity') in ('bench','post_box','waste_basket'):P.append([t['amenity'],x,z,''])
builds=[S.Polygon(b['p']).buffer(0) for b in B]
roads=[S.LineString(r['p']) for r in R]
rt=S.STRtree(roads);bt=S.STRtree(builds)
# Ground texture and collision footprints share road widths.
paving=[a.buffer(r['w']/2,quad_segs=3) for a,r in zip(roads,R)]
passages=S.union_all([a.buffer(r['w']/2+.25,cap_style=3) for a,r in zip(roads,R) if r['passage']])
for b,a in zip(B,builds):
 if a.intersects(passages):
  b['base']=[list(part.exterior.coords)[:-1] for part in poly(a.difference(passages))]
paved=S.union_all(paving)
lots=S.union_all(builds)
for i,b in enumerate(B):
 if b['k'] in ('house','terrace','semidetached_house','residential','yes') and not b['low']:
  nears=bt.query(builds[i],predicate='dwithin',distance=.4)
  if len(nears)>1:b['style']=sum(map(ord,b['street']))%9
# Skip procedural vegetation near every path, building, platform and open space.
openland=[a for k,a in zones if k in ('parking','water','playground','pitch','grass','school','kindergarten')]
blocked=S.union_all([paved.buffer(1.6),lots.buffer(1.4)]+openland)
woods=S.union_all(forest).difference(blocked)
S.prepare(woods)
xx=np.random.default_rng(98).uniform([-950,-1210],[735,705],size=(82000,2))
trees=[]
S.prepare(paved);S.prepare(lots)
osm_trees=[[x,z] for x,z in singles if not S.contains_xy(paved,x,z) and not S.contains_xy(lots,x,z)]
for x,z in T:
 if not S.contains_xy(paved,x,z) and not S.contains_xy(lots,x,z):trees.append([x,z,random.randrange(4),random.randint(45,102)])
for x,z in xx[S.contains_xy(woods,*xx.T)]:
 trees.append([round(x,2),round(z,2),random.randrange(5),random.randint(55,130)])
# Terrain under road corridors and buildings. Grid vertices shared across seams.
H=heights()
roadmask=Image.new('L',(601,601));draw=ImageDraw.Draw(roadmask)
for a in poly(paved):draw.polygon([(300+x/5,300+y/5) for x,y in a.exterior.coords],255)
mix=gaussian_filter(np.array(roadmask)/255.,1.4)
H+=(gaussian_filter(H,2.4)-H)*mix
for b,a in zip(B,builds):
 x,z=b['c'];u=round(x/5)+300;v=round(z/5)+300
 if not (0<=u<601 and 0<=v<601):continue
 l,t,r,d=a.bounds
 j=slice(max(0,int(t/5)+298),min(601,int(d/5)+304));k=slice(max(0,int(l/5)+298),min(601,int(r/5)+304))
 Z,Xm=np.mgrid[j,k]
 amp=np.clip((9-S.distance(a,S.points((Xm-300)*5,(Z-300)*5)))/6,0,1)
 H[j,k]+=(H[v,u]-H[j,k])*amp
# Shared level at house and drive, gently blended with the road.
Z,Xm=np.mgrid[-1500:1501:5,-1500:1501:5]
H+=(H[299,300]-H)*np.clip((38-np.hypot(Xm-5,Z+3))/17,0,1)
np.rint(H*100).astype('<i2').tofile(out/'ground.bin')
major=[i for i,r in enumerate(R) if r['k'] in ('residential','tertiary','unclassified','living_street')]
mr=S.STRtree([roads[i] for i in major])
def tangent(a,u):
 x,z=a.interpolate(max(0,u-.25)).coords[0];X,Z=a.interpolate(min(a.length,u+.25)).coords[0]
 return math.atan2(X-x,Z-z)
def nextroad(x,z):
 q=S.Point(x,z);idx=major[mr.nearest(q)];a=roads[idx];d=a.project(q)
 return a.interpolate(d).coords[0],tangent(a,d),R[idx]
for p in P:
 k,x,z,n=p
 (u,v),yaw,r=nextroad(x,z)
 if k=='bus':
  platforms=[a for a,r1 in zip(roads,R) if r1['k']=='platform' and a.distance(S.Point(x,z))<22]
  if platforms:
   a=min(platforms,key=lambda a:a.distance(S.Point(x,z)));p[1:3]=list(a.interpolate(.5,normalized=True).coords[0])
  else:p[1:3]=[u+math.cos(yaw)*(r['w']/2+1.1),v-math.sin(yaw)*(r['w']/2+1.1)]
 p.append(yaw)
for i in major:
 a=roads[i];r=R[i]
 if not r['n'] or a.length<38:continue
 for d in np.arange(min(7,a.length*.2),a.length,170):
  x,z=a.interpolate(d).coords[0];yaw=tangent(a,d)
  for side in [1,-1]:
   u=x+side*math.cos(yaw)*(r['w']/2+.83);v=z-side*math.sin(yaw)*(r['w']/2+.83)
   if view.contains(S.Point(u,v)) and not S.contains_xy(paved,u,v) and not S.contains_xy(lots,u,v):
    signs.append([u,v,yaw,r['n'],r['v']]);break
for k,a in zones:
 if k=='parking_space' and a.area>10 and len(cars)<9 and random.random()<.05:
  x,z=a.centroid.coords[0]
  if all(math.hypot(x-c[0],z-c[1])>9 for c in cars) and not S.contains_xy(paved,x,z):
   edges=list(a.minimum_rotated_rectangle.exterior.coords);m,n=max(zip(edges,edges[1:]),key=lambda e:math.dist(*e))
   cars.append([x,z,math.atan2(m[0]-n[0],m[1]-n[1])])
print('B R F trees lamps points cars woods',len(B),len(R),len(F),len(trees),len(L),len(P),len(cars),woods.area,flush=True)
(out/'map.json').write_text(json.dumps(dict(b=B,r=R,f=F,t=trees,osmTrees=osm_trees,l=L,p=P,s=signs,cars=cars,bounds=list(area.exterior.coords)),ensure_ascii=False,separators=(',',':')))
from bake import bake
bake(out,zones,R,roads,B,builds,F,trees,cross,nextroad)
