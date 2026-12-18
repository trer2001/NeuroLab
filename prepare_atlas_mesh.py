"""Generate intermediate surface geometry from the existing 2009c 2 mm atlas bytes."""
import json, pathlib, sys
import numpy as np
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
root=pathlib.Path(__file__).parent
d=root/'dist'
m=json.loads((d/'mri.json').read_text())
out=pathlib.Path(sys.argv[1]);out.mkdir(exist_ok=True,parents=True)
def load(name):
    return np.fromfile(d/name,dtype='u1').reshape(m['shape'],order='F')
def write(id,x,level):
    padded=np.pad(x,1)
    v,f,_,_=marching_cubes(padded,level=level,spacing=m['spacing'],allow_degenerate=False,gradient_direction='ascent')
    v+=np.array(m['origin'])-np.array(m['spacing'])
    # Confirm winding by signed volume. All inputs are closed by zero padding.
    a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]]
    if np.einsum('ij,ij->',a,np.cross(b,c))<0:f=f[:,::-1]
    (out/f'{id}.mesh.json').write_text(json.dumps({'v':v.tolist(),'f':f.tolist()},separators=(',',':')))
    print(id,len(v),len(f),flush=True)
g=load('tissue-GM.bin').astype('f4')/255
w=load('tissue-WM.bin').astype('f4')/255
write(0,gaussian_filter(g+w,.56),.48)
labels=load('subcortical.bin')
for i in range(1,13):
    write(i,labels==i,.5)
