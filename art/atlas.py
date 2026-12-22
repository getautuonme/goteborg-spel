"""Bake two orthogonal crossed-card profiles from our real plant meshes."""
import bpy,os,sys,math
from mathutils import Vector as V
sys.path.insert(0,os.getcwd()+'/art')
exec(open('art/garden.py').read().replace('create();export(\'flora\')','objects=create()'))
scene.render.engine='CYCLES'
scene.cycles.samples=4;scene.cycles.max_bounces=2;scene.cycles.use_denoising=False
scene.world=bpy.data.worlds.new('Sky');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.67,.76,.91,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.88
bpy.ops.object.light_add(type='SUN', location=(-6,-8,10));sun=bpy.context.object
sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
sun.data.energy=3.5;sun.data.angle=.187
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';scene.camera=cam
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.render.resolution_percentage=100;scene.render.resolution_x=512;scene.render.resolution_y=768
for name,h in [('Birch',10.42),('Rowan',10.42),('Spruce',10.12),('Pine',10.12),('Shrub',2.42),('Hedge',1.65)]:
 for ob in objects:ob.hide_render=ob.get('part')!=name
 cam.data.ortho_scale=h;cam.location=(0,-18,h*.477)
 cam.rotation_euler=(math.pi/2,0,0)
 scene.render.filepath=str(root/f'public/bleks/{name}.png')
 bpy.ops.render.render(write_still=True)
