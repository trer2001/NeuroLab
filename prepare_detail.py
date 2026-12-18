"""Add the matched fsaverage10k white surface / DK labels and spatially checked ICBM tissue maps."""
import base64,zlib,xml.etree.ElementTree as ET,numpy as np,gzip,struct,pathlib,json
root=pathlib.Path(__file__).parent; d=root/'data'; out=root/'dist'

for h in 'LR':
    a=ET.parse(d/f'tpl-fsaverage_hemi-{h}_den-10k_white.surf.gii').getroot().findall('DataArray')
    p=np.frombuffer(zlib.decompress(base64.b64decode(a[0].findtext('Data'))),'<f4').reshape(-1,3)
    t=np.frombuffer(zlib.decompress(base64.b64decode(a[1].findtext('Data'))),'<i4')
    assert len(p)==10242 and len(t)//3==20480 and np.array_equal(t,np.frombuffer((out/f'cortex-{h}.bin').read_bytes(),'<u2',offset=8+len(p)*12))
    assert np.isfinite(p).all()
    xyz=p[:,[0,2,1]].copy();xyz[:,2]*=-1
    (out/f'white-{h}.bin').write_bytes(struct.pack('<II',len(xyz),len(t))+xyz.astype('<f4').tobytes()+t.astype('<u2').tobytes())
    g=ET.parse(d/f'tpl-fsaverage_hemi-{h}_den-10k_atlas-Desikan2006_seg-aparc_dseg.label.gii').getroot()
    labels=np.frombuffer(zlib.decompress(base64.b64decode(g.find('DataArray').findtext('Data'))),'<i4')
    assert len(labels)==len(p) and set(labels)-{0,4}==set(range(1,36))-{4}
    (out/f'dk-{h}.bin').write_bytes(labels.astype('u1').tobytes())
    print(h,len(labels),'vertices labeled;',len(set(labels)-{0,4}),'cortical areas')

meta=json.loads((out/'mri.json').read_text())
size=np.prod(meta['shape'])
for k in ('GM','WM','CSF'):
    raw=gzip.decompress((d/f'mri-{k}.nii.gz').read_bytes())
    assert list(struct.unpack_from('<8h',raw,40)[1:4])==meta['shape']
    aff=np.array(struct.unpack_from('<12f',raw,280)).reshape(3,4)
    assert np.allclose(aff,np.column_stack([np.diag(meta['spacing']),meta['origin']]))
    assert struct.unpack_from('<h',raw,70)[0]==16
    f=np.frombuffer(raw,'<f4',size,int(struct.unpack_from('<f',raw,108)[0]))
    assert np.isfinite(f).all() and f.max()>.95 and f.min()>=-.00001 and f.max()<1.001
    v=np.round(np.clip(f,0,1)*255).astype('u1')
    (out/f'tissue-{k}.bin').write_bytes(v.tobytes())
    print(k,v.size,np.count_nonzero(v),'non-zero samples')
# Sparse outline of the MNI tissue volume, for orientation only.
fields=[np.frombuffer((out/f'tissue-{k}.bin').read_bytes(),dtype='u1').reshape(meta['shape'],order='F') for k in ('GM','WM','CSF')]
vol=sum(a.astype('uint16') for a in fields)>128
inner=np.zeros_like(vol);inner[1:-1,1:-1,1:-1]=vol[2:,1:-1,1:-1]&vol[:-2,1:-1,1:-1]&vol[1:-1,2:,1:-1]&vol[1:-1,:-2,1:-1]&vol[1:-1,1:-1,2:]&vol[1:-1,1:-1,:-2]
ijk=np.argwhere(vol&~inner);ijk=ijk[::5]
xyz=ijk*np.array(meta['spacing'])+np.array(meta['origin'])
(out/'mni-outline.bin').write_bytes(np.round(xyz*2).astype('<i2').tobytes())
print('Outline:',len(ijk),'samples')
