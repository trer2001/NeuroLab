"""Append cutaway scenes to editable NeuroLab atlas without changing original meshes.
blender -b NeuroLab_MNI_Atlas.blend --python blender_atlas_cutaways.py -- OUT.blend
"""
import bpy,bmesh,sys
from mathutils import Vector
base=bpy.context.scene
base.name='00 | Original atlas'
source=[o for o in base.objects if o.type=='MESH']
stages=[o for o in base.objects if o.type in {'LIGHT','CAMERA'}]
assert len(source)==13
def looking(it,at):it.rotation_euler=(Vector(at)-it.location).to_track_quat('-Z','Y').to_euler()
for idx,(name,axis,offset,eye,aim) in enumerate([
    ('Sagittal X 0 mm',0,0,(.39,-.06,.105),(0,-.018,.013)),
    ('Coronal Y -20 mm',1,-20,(.10,.36,.078),(0,-.020,.012)),
    ('Axial Z +18 mm',2,18,(.12,-.08,.39),(0,-.017,.010))
],1):
    sc=bpy.data.scenes.new(f'{idx:02d} | {name}')
    sc.world=base.world
    sc.unit_settings.system='METRIC'
    sc['MNI cut coordinate mm']=offset
    sc['Note']='Uncapped section of the 2009c 2 mm surfaces. Positive-axis side was removed. Zero-filled planes were not modeled.'
    sc.render.resolution_x=960;sc.render.resolution_y=720;sc.render.resolution_percentage=100
    layers=[]
    for title in ['Tissue envelope · toggle for context','Cut atlas structures','Camera and lights']:
        c=bpy.data.collections.new(f'{name} | {title}');sc.collection.children.link(c);layers.append(c)
    vec=[0.,0.,0.];vec[axis]=offset*.001;norm=[0.,0.,0.];norm[axis]=1.
    for obj in source:
        b=bmesh.new();b.from_mesh(obj.data)
        bmesh.ops.bisect_plane(b,geom=list(b.verts)+list(b.edges)+list(b.faces),
            dist=1e-8,plane_co=vec,plane_no=norm,clear_outer=True)
        if b.faces:
            mesh=bpy.data.meshes.new(f'{obj.name} | {name}');b.to_mesh(mesh)
            q=bpy.data.objects.new(obj.name+' · '+name,mesh);layers[0 if obj.name=='Brain tissue envelope' else 1].objects.link(q)
            for m in obj.data.materials:mesh.materials.append(m)
            for poly in mesh.polygons:poly.use_smooth=True
            assert max(v.co[axis] for v in mesh.vertices)<=offset*.001+2e-6
        b.free()
    for obj in stages:
        q=obj.copy();q.data=obj.data.copy();layers[2].objects.link(q)
        if obj.type=='CAMERA':
            q.location=eye;looking(q,aim);q.data.ortho_scale=.20;sc.camera=q
    if bpy.context.window:
        bpy.context.window.scene=sc
        for area in bpy.context.screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active;space.clip_start=.0008;space.clip_end=10;space.shading.color_type='MATERIAL'
                space.overlay.show_floor=False;space.overlay.show_axis_x=False;space.overlay.show_axis_y=False
                space.region_3d.view_location=Vector(aim);space.region_3d.view_rotation=sc.camera.rotation_euler.to_quaternion()
                space.region_3d.view_distance=.30;space.region_3d.view_perspective='ORTHO'
text=bpy.data.texts.new('ОБ АТЛАСЕ | ABOUT');text.write(
 'NeuroLab / ICBM152 2009c / DKT31 masks, 2 mm. These are average template surfaces.\n'
 'Select the original or one of three cutaway scenes in the scene menu. The cut is uncapped.\n'
 'https://nist.mni.mcgill.ca/icbm-152-nonlinear-atlases-2009/\n'
 'https://www.templateflow.org/templates/MNI152NLin2009cAsym/atlases/DKT31/ (CC BY 4.0)\n')
if bpy.context.window:bpy.context.window.scene=bpy.data.scenes['02 | Coronal Y -20 mm']
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index('--')+1],compress=True)
