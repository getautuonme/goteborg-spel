from PIL import Image,ImageDraw,ImageFilter
import numpy as np,math,shapely as S
def bake(out,zones,R,roads,B,builds,F,trees,cross,nextroad):
 colors=dict(forest='#78a065',wood='#75925b',grass='#a5c977',scrub='#819f58',parking='#93979a',parking_space='#92969a',pitch='#74b785',playground='#dfba81',swimming_pool='#54c0d2',water='#62abb7',school='#bec2b0',kindergarten='#c5c6a9',bare_rock='#a6a4a0',allotments='#96ba6e',park='#93c076')
 for i in range(-2,2):
  for j in range(-2,2):
   x0=i*500-250;z0=j*500-250;scale=4;size=2000
   def p(x,z):return round((x-x0)*scale),round((z-z0)*scale)
   def path(line):return [p(*pt) for pt in line]
   tile=S.box(x0-45,z0-45,x0+545,z0+545)
   im=Image.new('RGB',(size,size),'#a2c478');d=ImageDraw.Draw(im)
   def line(pts,c,w):
    a=S.LineString(pts).buffer(w/2,quad_segs=5)
    d.polygon(path(a.exterior.coords),c)
    for hole in a.interiors:d.polygon(path(hole.coords),'#a2c478')
   for k,a in sorted(zones,key=lambda v:v[0]=='parking_space'):
    if not a.intersects(tile):continue
    d.polygon(path(a.exterior.coords),colors[k],outline='#eee7d6' if k=='parking_space' else None)
    for hole in a.interiors:d.polygon(path(hole.coords),'#a2c478')
   local=[(r,a) for r,a in zip(R,roads) if a.intersects(tile)]
   for r,a in local:
    if r['side'] in ('both','yes'):line(r['p'],'#c9c6bc',r['w']+3.1)
    if r['k'] not in ('path','steps','footway'):line(r['p'],'#c4c6bf',r['w']+.73)
   for r,a in sorted(local,key=lambda item:item[0]['w']):
    col='#c5b08a' if r['k'] in ('path','track') or r['surface']=='gravel' else '#b3b0a7' if r['drive'] or r['k']=='platform' else '#969793' if r['w']<3 else '#616a71'
    line(r['p'],col,r['w'])
    if r['k']=='tertiary' or r['w']>=6.8 and r['n']:
     for u in range(0,int(a.length),9):
      d.line(path([a.interpolate(u).coords[0],a.interpolate(u+3).coords[0]]),'#fff9e6',2)
   for x,z in cross:
    (u,v),th,r=nextroad(x,z)
    if math.hypot(u-x,v-z)>4:continue
    for b in np.arange(-r['w']/2+.45,r['w']/2,.86):
     d.line([p(u+math.cos(th)*b+math.sin(th)*l,v-math.sin(th)*b+math.cos(th)*l) for l in [-1.6,1.6]],'#f6f3df',2)
   for b,g in zip(B,builds):
    if g.intersects(tile):
     for ring in b.get('base',[b['p']]):d.polygon(path(ring),'#868780')
   # Sun from north-west, contact shading under hedges, homes and foliage.
   shade=Image.new('L',im.size);s=ImageDraw.Draw(shade)
   for b,g in zip(B,builds):
    if not g.intersects(tile):continue
    h=b['h']
    for off in np.arange(0,min(h,14),.55):
     s.polygon([p(x+off*.62,z+off*.46) for x,z in b['p']],83)
   for k,f in F:
    if S.LineString(f).intersects(tile):s.line(path(f),75,7)
   for x,z,k,h in trees:
    if not (x0-18<x<x0+518 and z0-18<z<z0+518):continue
    r=h*.021 if k!=4 else .8
    s.ellipse([p(x-r*.13,z-r*.34),p(x+r*2.7,z+r*1.95)],66)
   im=Image.composite(Image.new('RGB',im.size,'#202a3d'),im,shade.filter(ImageFilter.GaussianBlur(2.9)))
   im.save(out/f'{i}_{j}.webp',quality=92,method=3)
