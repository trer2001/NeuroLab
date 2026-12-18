"""Convert fsaverage6 atlas-native meshes and ICBM T1 1 mm / DKT31 structures."""
import base64,zlib,xml.etree.ElementTree as ET,numpy as np,gzip,struct,pathlib,json
root=pathlib.Path(__file__).parent; d=root/'data'; out=root/'dist'
for h in 'LR':
    indices=None
    for layer in ('pial','white'):
        a=ET.parse(d/f'tpl-fsaverage_hemi-{h}_den-41k_{layer}.surf.gii').getroot().findall('DataArray')
        p=np.frombuffer(zlib.decompress(base64.b64decode(a[0].findtext('Data'))),'<f4').reshape(-1,3)
        t=np.frombuffer(zlib.decompress(base64.b64decode(a[1].findtext('Data'))),'<i4')
        assert len(p)==40962 and len(t)//3==81920 and np.isfinite(p).all()
        assert indices is None or np.array_equal(indices,t);indices=t
        xyz=p[:,[0,2,1]].copy();xyz[:,2]*=-1
        (out/f'hd-{layer}-{h}.bin').write_bytes(struct.pack('<II',len(xyz),len(t))+xyz.astype('<f4').tobytes()+t.astype('<u2').tobytes())
    g=ET.parse(d/f'tpl-fsaverage_hemi-{h}_den-41k_atlas-Desikan2006_seg-aparc_dseg.label.gii').getroot()
    labels=np.frombuffer(zlib.decompress(base64.b64decode(g.find('DataArray').findtext('Data'))),'<i4')
    assert len(labels)==40962 and set(labels)-{0,4}==set(range(1,36))-{4}
    (out/f'hd-dk-{h}.bin').write_bytes(labels.astype('u1').tobytes())
def nifti(file):
    raw=gzip.decompress((d/file).read_bytes());assert struct.unpack_from('<I',raw)[0]==348
    shape=struct.unpack_from('<8h',raw,40)[1:4];off=int(struct.unpack_from('<f',raw,108)[0])
    dt=struct.unpack_from('<h',raw,70)[0]
    aff=np.array(struct.unpack_from('<12f',raw,280)).reshape(3,4)
    vox=np.frombuffer(raw,{2:'u1',4:'<i2',16:'<f4',64:'<f8',512:'<u2'}[dt],np.prod(shape),off).reshape(shape,order='F')
    assert np.allclose(aff[:,:3],np.diag(np.diag(aff[:,:3])))
    for k in range(3):
        if aff[k,k]<0:
            vox=np.flip(vox,k);aff[k,3]+=aff[k,k]*(vox.shape[k]-1);aff[k,k]*=-1
    return vox,aff
m,aff=nifti('mri1mm.nii.gz');assert m.shape==(193,229,193)
v=np.clip(m/np.percentile(m[m>0],99.7)*255,0,255).astype('u1')
(out/'mri-hd.bin').write_bytes(v.tobytes(order='F'))
(out/'mri-hd.json').write_text(json.dumps({'shape':m.shape,'spacing':list(np.diag(aff[:,:3])),'origin':aff[:,3].tolist(),'name':'ICBM 152 2009c Nonlinear Asymmetric (MNI152NLin2009cAsym)'}))
seg,a=nifti('dkt.nii.gz');meta=json.loads((out/'mri.json').read_text())
assert list(seg.shape)==meta['shape'] and np.allclose(a,np.column_stack([np.diag(meta['spacing']),meta['origin']]))
groups=[[4,43],[14,15],[6,7,45,46,630,631,632],[10,49],[11,50],[12,51],[13,52],[16],[17,53],[18,54],[26,58],[91,92]]
output=np.zeros(seg.shape,dtype='u1')
for i,codes in enumerate(groups,1):
    sel=np.isin(seg,codes);assert sel.any();output[sel]=i
(out/'subcortical.bin').write_bytes(output.tobytes(order='F'))
print('HD:',len(labels)*2,'vertices;',m.shape,'MRI;',len(groups),'MRI masks')
center={}
for i in range(1,len(groups)+1):
    vox=np.argwhere(output==i); mid=vox.mean(axis=0)
    representative=vox[np.argmin(np.sum((vox-mid)**2,axis=1))]
    center[str(i)]=(a[:,:3].dot(representative)+a[:,3]).tolist()
(out/'subcortical.json').write_text(json.dumps(center))
