# Bake stationary architecture and hardscape onto an independent UV set.
scene.render.engine='CYCLES'
scene.cycles.device='CPU';scene.cycles.samples=5;scene.cycles.max_bounces=3;scene.cycles.diffuse_bounces=2
scene.world=bpy.data.worlds.new('September');scene.world.use_nodes=True
nt=scene.world.node_tree;env=nt.nodes.new('ShaderNodeTexEnvironment')
env.image=bpy.data.images.load(str(root/'public/bleks/sky.hdr'))
back=nt.nodes.get('Background');back.inputs[1].default_value=.4
nt.links.new(env.outputs[0],back.inputs[0])
bpy.ops.object.light_add(type='SUN',location=(-27,-19,23))
sun=bpy.context.object;sun.data.energy=2.15;sun.data.angle=.104
sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
# Smart project structural parts together. Small metal fittings use live HDR reflections.
targets=[o for o in objs if o['part'] in ('Masonry','Ground','Eaves','StreetDetail','Surroundings','Roof') and o['finish'] not in ('Glass','Steel','Zinc','Night','Joint','Flax','Umber') and len(o.data.polygons)<18000]
print('Lightmap',sum(len(o.data.polygons) for o in targets),len(targets),flush=True)
bpy.ops.object.select_all(action='DESELECT')
for o in targets:
 o.select_set(True);o.data.uv_layers.new(name='Irradiance');o.data.uv_layers.active_index=1;o['baked']=True
bpy.context.view_layer.objects.active=targets[0]
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=.98,island_margin=.0018,margin_method='FRACTION',rotate_method='AXIS_ALIGNED')
bpy.ops.object.mode_set(mode='OBJECT')
print('Projected',flush=True)
bakefile=str(root/'.cache/irradiance.png')
if not os.getenv('REUSE'):
 img=bpy.data.images.new('StaticRadiance',2048,2048,alpha=False,float_buffer=True)
 img.colorspace_settings.name='Non-Color'
 for m in M.values():
  nt=m.node_tree;node=nt.nodes.new('ShaderNodeTexImage');node.image=img;nt.nodes.active=node
 scene.render.bake.margin=5
 scene.render.bake.use_clear=True
 bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=5)
 img.filepath_raw=bakefile;img.file_format='PNG';img.save()
for o in targets:
 o.data.uv_layers.active_index=0;o.data.uv_layers[0].active_render=True
for m in M.values():
 for node in list(m.node_tree.nodes):
  if node.type=='TEX_IMAGE':m.node_tree.nodes.remove(node)
bpy.data.objects.remove(sun,do_unlink=True)
export('home')
