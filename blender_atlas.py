"""Build Blender/GLB projects and export the same mesh data to Three.js."""
import bpy, json, math, mathutils, pathlib,struct,sys
argv=sys.argv[sys.argv.index('--')+1:]
input_dir,web,export=map(pathlib.Path,argv[:3])
web.mkdir(exist_ok=True,parents=True);export.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'
sc.world=bpy.data.worlds.new('Night slate')
sc.world.use_nodes=True
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.025,.041,.08,1)
sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.39
def group(name):
    c=bpy.data.collections.new(name);sc.collection.children.link(c);return c
shell=group('01 | Outer brain tissue envelope (GM + WM)')
detail=group('02 | DKT31 structures (2 mm atlas masks)')
stage=group('03 | Presentation camera and lights')
names=['Brain tissue envelope','Lateral ventricles','Third and fourth ventricles','Cerebellum','Thalamus','Caudate nucleus','Putamen','Globus pallidus','Brainstem','Hippocampus','Amygdala','Nucleus accumbens','Basal forebrain']
colors=['#a2bed9','#82dbfa','#159cf3','#e19e78','#febc6b','#bac8ff','#b2f6d8','#ff947d','#b2a1ed','#44ebc6','#ff85b4','#ffd78c','#8edda5']
def lin(v):return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def color(hex):return [lin(int(hex[i:i+2],16)/255) for i in [1,3,5]]
items=[];objs=[]
for i in range(len(names)):
    m=json.loads((input_dir/f'{i}.mesh.json').read_text())
    verts=[[x*.001 for x in v] for v in m['v']]
    mesh=bpy.data.meshes.new(names[i]);mesh.from_pydata(verts,[],m['f']);mesh.update()
    o=bpy.data.objects.new(names[i],mesh);(detail if i else shell).objects.link(o);objs.append(o)
    o['source']='ICBM152NLin2009cAsym spatial template; '+('GM + WM probability envelope' if i==0 else 'DKT31 grouped mask')
    o['atlas_grid_mm']=2; o['not_patient_data']=True
    mat=bpy.data.materials.new(names[i]);mat.use_nodes=True
    p=mat.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color(colors[i]),1)
    p.inputs['Roughness'].default_value=.58
    mat.diffuse_color=(*color(colors[i]),1)
    if i==0:p.inputs['Alpha'].default_value=.32;mat.surface_render_method='DITHERED'
    mesh.materials.append(mat)
    if len(mesh.polygons)>26000:
        bpy.context.view_layer.objects.active=o;o.select_set(True)
        dec=o.modifiers.new('Display mesh reduction','DECIMATE');dec.ratio=26000/len(mesh.polygons)
        bpy.ops.object.modifier_apply(modifier=dec.name);o.select_set(False)
        mesh=o.data
    mesh.validate(verbose=False,clean_customdata=False);mesh.update()
    assert not mesh.validate(verbose=False,clean_customdata=False)
    for f in mesh.polygons:f.use_smooth=True
    mesh.calc_loop_triangles()
    vp=[];fx=[]
    for p0 in mesh.vertices:
        x,y,z=p0.co;vp.extend([1000*x,1000*z,-1000*y])
    for tri in mesh.loop_triangles:fx.extend(tri.vertices)
    name=f'atlas3d-{i}.bin'
    with (web/name).open('wb') as f:
        f.write(struct.pack('<II',len(mesh.vertices),len(fx)))
        f.write(struct.pack(f'<{len(vp)}f',*vp));f.write(struct.pack(f'<{len(fx)}I',*fx))
    items.append({'id':i,'name':names[i],'color':colors[i],'file':name,'vertices':len(mesh.vertices),'triangles':len(fx)//3})
(web/'atlas3d.json').write_text(json.dumps(items,indent=2)+'\n')
def look(o,target):o.rotation_euler=(mathutils.Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(name,point, watts,radius,c):
    data=bpy.data.lights.new(name,type='AREA');data.energy=watts;data.shape='DISK';data.size=radius;data.color=c
    o=bpy.data.objects.new(name,data);stage.objects.link(o);o.location=point;look(o,(0,-.015,.014))
lamp('Large cool key',(.23,-.33,.27),8,.23,(.68,.84,1))
lamp('Warm bounce',(-.25,.04,.05),3,.25,(1,.69,.50))
lamp('Rim',(.08,.27,.25),8,.18,(.43,.57,1))
camera=bpy.data.cameras.new('Atlas camera');o=bpy.data.objects.new('Atlas camera',camera);stage.objects.link(o)
o.location=(.27,-.32,.16);look(o,(0,-.025,.012));sc.camera=o;camera.type='ORTHO';camera.ortho_scale=.23
sc.render.resolution_x=960;sc.render.resolution_y=720;sc.render.resolution_percentage=100
sc['coordinates']='MNI RAS × .001 in Blender meters; 3D surfaces are derived from group template voxels, not a person.'
sc['data']='McGill ICBM 152 2009c / DKT31 TemplateFlow; see source README.'
for o in bpy.context.scene.objects:o.select_set(False)
for o in objs:o.select_set(True)
bpy.context.view_layer.objects.active=objs[9]
bpy.ops.export_scene.gltf(filepath=str(export/'NeuroLab_MNI_Atlas.glb'),export_format='GLB',use_selection=True)
for o in objs:o.select_set(False)
objs[0].hide_set(True);objs[0].hide_render=True
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active;space.clip_start=.0008;space.clip_end=10;space.shading.color_type='MATERIAL'
        rv=space.region_3d;rv.view_location=(0,-.021,.012);rv.view_distance=.30
        rv.view_rotation=sc.camera.rotation_euler.to_quaternion();rv.view_perspective='ORTHO'
        space.overlay.show_floor=False;space.overlay.show_axis_x=False;space.overlay.show_axis_y=False
bpy.ops.wm.save_as_mainfile(filepath=str(export/'NeuroLab_MNI_Atlas.blend'),compress=True)
