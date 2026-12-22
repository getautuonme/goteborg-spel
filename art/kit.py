"""Architecture tools. Plan coordinates in local east, south, elevation metres."""
import bpy,bmesh,os,json,random,math,sys
from math import sin,cos,pi,tau,sqrt,atan2
from mathutils import Vector as V
from collections import defaultdict
from pathlib import Path
root=Path.cwd()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
random.seed(2026)
rand=random.uniform
db=json.loads((root/'public/world/map.json').read_text())
def vec(p):return (p[0],-p[1],p[2])
def col(c):return tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
M={};groups={};current='Site'
def mat(name,c,rough=.65,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=col(c);m.roughness=rough;m.metallic=metal
 m.use_nodes=True
 node=m.node_tree.nodes.get('Principled BSDF')
 for k,v in [('Base Color',col(c)),('Roughness',rough),('Metallic',metal)]:node.inputs[k].default_value=v
 M[name]=m
for name,c in dict(Brick='fff4dc',Ivory='f5f1e6',Clay='4b4846',Eaves='e3e1d7',Lawn='a6b784',Paver='dfd8cf',Street='83847f',Granite='afa99e',Joint='343431',Flax='ddd0b3',Slate='34383d',Umber='715540',Oak='756346',Ochre='c4aa67',Earth='473329',BrickFar='c99572',BrickPale='ebe0c1',RoofFar='874d3a').items():mat(name,c)
for n,c,r,m in [('Zinc','565956',.43,.72),('Steel','adb2b2',.26,.87),('Glass','728598',.13,.36),('Frame','f7f4ea',.36,.12),('Night','161c21',.35,.42)]:mat(n,c,r,m)
def group(name):
 global current
 current=name
def mesh(m,points,faces,bevel=0,smooth=False):
 key=(current,m,bevel,smooth)
 ps,fs=groups.setdefault(key,([],[]));start=len(ps)
 ps.extend(vec(p) for p in points);fs.extend([tuple(start+v for v in reversed(f)) for f in faces])
def quad(m,a,b,c,d):mesh(m,[a,b,c,d],[(0,1,2,3)])
def cub(m,x,z,h,w,d,t,r=.0,a=0):
 u,v=cos(a),sin(a)
 pts=[(x+i*u-j*v,z+i*v+j*u,h+k) for k in (-t/2,t/2) for i,j in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]
 mesh(m,pts,[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)],r)
def tube(m,a,b,r,r2=None,n=8,soft=True):
 a,b=V(a),V(b);w=(b-a).normalized();u=w.orthogonal().normalized();v=w.cross(u)
 pts=[p+rad*(u*cos(tau*i/n)+v*sin(tau*i/n)) for p,rad in [(a,r),(b,r if r2 is None else r2)] for i in range(n)]
 mesh(m,pts,[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],0,soft)
def wire(m,p,r,n=7):
 for a,b in zip(p,p[1:]):tube(m,a,b,r,n=n)
def oval(m,c,r,n=12,t=8):
 x,z,h=c;w,d,u=r
 pts=[(x+w*cos(a)*cos(b),z+d*sin(a)*cos(b),h+u*sin(b)) for b in [pi*((i+.001)/(t+.002)-.5) for i in range(t+1)] for a in [tau*j/n for j in range(n)]]
 grid(m,pts,n,t+1,True)
def grid(m,pts,n,k,wrap=False,smooth=True):
 mesh(m,pts,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(k-1) for j in range(n if wrap else n-1)],0,smooth)
def create():
 objs=[]
 for (name,m,r,smooth),(ps,fs) in groups.items():
  geo=bpy.data.meshes.new(name+'_'+m);geo.from_pydata(ps,[],fs);geo.update()
  obj=bpy.data.objects.new(name+'_'+m,geo);scene.collection.objects.link(obj)
  geo.materials.append(M[m]);obj['part']=name;obj['finish']=m
  if r:
   mod=obj.modifiers.new('Frästa kanter','BEVEL');mod.width=r;mod.segments=2;mod.limit_method='ANGLE'
   mod.harden_normals=True
   w=obj.modifiers.new('Kantnormaler','WEIGHTED_NORMAL');w.keep_sharp=True
  scale={'Brick':1.95,'Street':4.04,'Lawn':2.51,'Paver':2,'Clay':2.5,'Cloth':.42,'Pants':.37,'Oak':1.1}.get(m,1.65)
  uv=geo.uv_layers.new(name='UVMap')
  for f in geo.polygons:
   if smooth:f.use_smooth=True
   nx,ny,nz=map(abs,f.normal)
   for j,i in enumerate(f.loop_indices):
    if m in ('Bough','Needles'):
     uv.data[i].uv=[(0,0),(1,0),(1,1),(0,1)][j]
     continue
    x,y,z=ps[geo.loops[i].vertex_index]
    if name in ('Ground','Roof') or nz>max(nx,ny): s,t=x,y
    else:s,t=(x if ny>nx else -y),z
    uv.data[i].uv=(s/scale,t/scale)
  objs.append(obj)
 return objs
def export(name):
 bpy.ops.object.select_all(action='SELECT')
 bpy.ops.export_scene.gltf(filepath=str(root/f'public/bleks/{name}.glb'),export_format='GLB',export_apply=True,export_animations=False,export_extras=True,export_image_format='NONE')
