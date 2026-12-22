"""Cycles cut-outs of modelled birch leaves and spruce needles for small branch clusters."""
import os,sys
sys.path.insert(0,os.getcwd()+'/art')
from kit import *
for i,c in enumerate(['22411f','365a25','628630','93a639','314b26','4d702b','535f2b']):mat('Leaf'+str(i),c)
mat('Twig','594128')
group('Bough')
def leaf(start,end,width):
 mid=start.lerp(end,.47);v=(end-start).normalized();u=V((v.z,rand(-.4,.4),-v.x)).normalized()*width
 pts=[start,mid-u*.92-v*width*.42,mid-u,mid-u*.63+v*.018,end,mid+u*.61+v*.018,mid+u,mid+u*.86-v*width*.35,mid+V((0,-.008,0))]
 mesh('Leaf'+str(random.randrange(7)),pts,[(i,(i+1)%8,8) for i in range(8)],0,True)
 tube('Leaf3',start,end,.00048,.00009,3)
for i in range(10):
 a=(i-4.5)*.26;u=V((0,.006*i,-.16))
 v=V((sin(a)*rand(.16,.204),rand(-.02,.02),.197-.17*abs(sin(a))))
 tube('Twig',u,v,.0029,.0007,5)
 for j in range(13):
  st=u.lerp(v,(j+1)/13);b=a+(-1)**j*rand(.51,1.09)
  end=st+V((sin(b),rand(-.25,.27),cos(b)))*rand(.052,.088)
  leaf(st,end,rand(.015,.029))
group('Needles')
for i in range(16):
 a=(i-7.5)*.161;u=V((0,.005*i,-.187));v=V((sin(a)*rand(.15,.21),rand(-.02,.02),.21-.19*abs(sin(a))))
 tube('Twig',u,v,.003,.0005,5)
 for j in range(54):
  st=u.lerp(v,(j+1)/54);b=a+(-1)**j*rand(.41,1.44)
  end=st+V((sin(b),rand(-.28,.27),cos(b)))*rand(.036,.074)
  tube('Leaf'+str(random.choice([0,1,4,5,6])),st,end,.0024,.00006,3)
objects=create()
scene.render.engine='CYCLES';scene.cycles.samples=5;scene.cycles.max_bounces=2;scene.cycles.use_denoising=False
scene.world=bpy.data.worlds.new('Himmel');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.82,.88,1,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=1.28
bpy.ops.object.light_add(type='SUN',location=(-2,-4,5));sun=bpy.context.object
sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler();sun.data.energy=3.7;sun.data.angle=.2
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=.555;cam.location=(0,-2,.026);cam.rotation_euler=(pi/2,0,0);scene.camera=cam
scene.render.resolution_x=scene.render.resolution_y=512;scene.render.resolution_percentage=100
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
for k in ('Bough','Needles'):
 for ob in objects:ob.hide_render=ob['part']!=k
 scene.render.filepath=str(root/f'public/bleks/{k}.png')
 bpy.ops.render.render(write_still=True)
