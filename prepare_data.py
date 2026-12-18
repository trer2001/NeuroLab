"""Convert public-source GIFTI pial meshes and a NIfTI T1w template to browser binary assets."""
import base64,zlib,xml.etree.ElementTree as ET,numpy as np,gzip,struct,json,pathlib
root=pathlib.Path(__file__).parent
d=root/'data'; out=root/'dist'
for h in 'LR':
    f=d/f'tpl-fsaverage_hemi-{h}_den-10k_pial.surf.gii'
    a=ET.parse(f).getroot().findall('DataArray')
    p=np.frombuffer(zlib.decompress(base64.b64decode(a[0].findtext('Data'))),'<f4').reshape(-1,3)
    t=np.frombuffer(zlib.decompress(base64.b64decode(a[1].findtext('Data'))),'<i4')
    assert len(p)==10242 and len(t)//3==20480 and t.min()==0 and t.max()==10241
    assert np.isfinite(p).all()
    xyz=p[:,[0,2,1]].copy();xyz[:,2]*=-1
    (out/f'cortex-{h}.bin').write_bytes(struct.pack('<II',len(xyz),len(t))+xyz.astype('<f4').tobytes()+t.astype('<u2').tobytes())
    print(h,p.min(0),p.max(0))
raw=gzip.decompress((d/'mri2009.nii.gz').read_bytes())
assert struct.unpack_from('<I',raw)[0]==348
_,nx,ny,nz,*_=struct.unpack_from('<8h',raw,40)
dt=struct.unpack_from('<h',raw,70)[0]
offset=int(struct.unpack_from('<f',raw,108)[0])
aff=np.array(struct.unpack_from('<12f',raw,280)).reshape(3,4)
spacing=struct.unpack_from('<8f',raw,76)[1:4]
assert np.allclose(aff[:,:3],np.diag(np.diag(aff[:,:3])))
m=np.frombuffer(raw,{2:'u1',4:'<i2',16:'<f4',64:'<f8',512:'<u2'}[dt],nx*ny*nz,offset).reshape((nx,ny,nz),order='F')
for k in range(3):
    if aff[k,k]<0:
        m=np.flip(m,k);aff[k,3]+=aff[k,k]*(m.shape[k]-1);aff[k,k]*=-1
v=np.clip(m/np.percentile(m[m>0],99.7)*255,0,255).astype('u1')
(out/'mri.bin').write_bytes(v.tobytes(order='F'))
(out/'mri.json').write_text(json.dumps({'shape':m.shape,'spacing':list(spacing),'origin':aff[:,3].tolist(),'name':'ICBM 152 2009c Nonlinear Asymmetric (MNI152NLin2009cAsym)'}))
print(m.shape,spacing,aff,np.count_nonzero(v),dt)
