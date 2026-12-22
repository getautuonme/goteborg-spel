"""Signed road edges for anti-aliased asphalt and path boundaries at any zoom."""
import json,math
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
import shapely as S
from scipy.ndimage import distance_transform_edt
from osm import tags,nodes
world=Path('public/world')
d=json.loads((world/'map.json').read_text());roads=d['r']
axes=[S.LineString(r['p']) for r in roads]
tree=S.STRtree(axes)
shapes=[a.buffer(r['w']/2,quad_segs=8) for a,r in zip(axes,roads)]
paint=[]
for a,r in zip(axes,roads):
 if r['k']=='tertiary' or r['w']>=6.8 and r['n']:
  for u in range(0,int(a.length)-1,9):
   paint.append(S.LineString([a.interpolate(u),a.interpolate(u+3)]).buffer(.075,cap_style=2))
for id,t in tags.items():
 if t.get('highway')!='crossing':continue
 p=S.Point(nodes[id]);idx=tree.query(p,predicate='dwithin',distance=3.5)
 if not len(idx):continue
 j=max(idx,key=lambda i:roads[i]['w']);line=axes[j];s=line.project(p)
 x,z=line.interpolate(s).coords[0];a=line.interpolate(max(0,s-.3));b=line.interpolate(s+.3)
 th=math.atan2(b.x-a.x,b.y-a.y);c=math.cos(th);v=math.sin(th)
 w=roads[j]['w']
 for u in np.arange(-w/2+.4,w/2,.88):
  paint.append(S.LineString([(x+c*u+v*l,z-v*u+c*l) for l in (-1.5,1.5)]).buffer(.215,cap_style=2))
# A coverage field interpolates *between* texel centres instead of snapping to
# a 25 cm raster. Store separate soft contact occlusion in the alpha channel.
from PIL.Image import Resampling
bases=[S.Polygon(p).buffer(0) for b in d['b'] for p in b.get('base',[b['p']]) if len(p)>2]
walls=[S.LineString(points) for _,points in d['f'] if len(points)>1]
for i in range(-2,2):
 for j in range(-2,2):
  target=world/f'edge_{i}_{j}.png';size=2000;pad=12
  x0=i*500-250;z0=j*500-250;box=S.box(x0-4,z0-4,x0+504,z0+504)
  def draw(a,canvas,factor,fill):
   def pts(p):return [(round(((x-x0)*4+pad)*factor-.5),round(((z-z0)*4+pad)*factor-.5)) for x,z in p.coords]
   canvas.polygon(pts(a.exterior),fill)
   for hole in a.interiors:canvas.polygon(pts(hole),0)
  n=size+2*pad
  factor=6
  mask=Image.new('L',(n,n));pen=ImageDraw.Draw(mask)
  cover=Image.new('L',(n*factor,n*factor));brush=ImageDraw.Draw(cover)
  for r,a in sorted(zip(roads,shapes),key=lambda e:e[0]['w']):
   if not box.intersects(a):continue
   material=64 if r['k'] in ('path','track') or r['surface']=='gravel' else 132 if r['drive'] or r['k']=='platform' else 236
   draw(a,pen,1,material)
   draw(a,brush,factor,255)
  # Blur in linear coverage space before thresholding in the fragment shader.
  coverage=cover.resize((n,n),Resampling.BOX).filter(ImageFilter.GaussianBlur(.66))
  del brush,cover
  lines=Image.new('L',(n*factor,n*factor));ink=ImageDraw.Draw(lines)
  for a in paint:
   if box.intersects(a):draw(a,ink,factor,255)
  lines=lines.resize((n,n),Resampling.LANCZOS)
  del ink
  pixels=np.asarray(mask)
  if not pixels.any():
   Image.new('RGBA',(2,2),(0,0,0,255)).save(target);continue
  dist,index=distance_transform_edt(pixels==0,return_indices=True)
  kind=pixels[tuple(index)]
  kind[dist>4.5]=0
  del index,dist
  shade=Image.new('L',(n,n),255);shadePen=ImageDraw.Draw(shade)
  for shape in bases:
   if box.intersects(shape):
    for part in S.get_parts(shape):draw(part,shadePen,1,25)
  def px(x,z):
   return (round((x-x0)*4+pad-.5),round((z-z0)*4+pad-.5))
  for fence in walls:
   if box.intersects(fence):shadePen.line([px(*pair) for pair in fence.coords],86,4)
  for x,z,k,h in d['t']:
   u,v=px(x,z)
   if 0<=u<n and 0<=v<n:
    radius=2 if k==4 else max(2,h/30)
    shadePen.ellipse([u-radius,v-radius,u+radius,v+radius],83)
  occlusion=Image.blend(shade.filter(ImageFilter.GaussianBlur(1.25)),shade.filter(ImageFilter.GaussianBlur(5.3)),.49)
  img=Image.merge('RGBA',(coverage,Image.fromarray(kind),lines,occlusion))
  img.crop((pad,pad,2000+pad,2000+pad)).save(target)
  print(target,flush=True)
