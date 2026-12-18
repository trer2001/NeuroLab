"""Convert actual ICBM 2009b 0.5 mm T1 (cropped) and 2009c 1 mm T2 into byte assets."""
import gzip,struct,pathlib,json,numpy as np
root=pathlib.Path(__file__).parent; d=root/'data'; out=root/'dist'
def convert(src,tag,spacing,extent=None):
    raw=gzip.decompress((d/src).read_bytes());assert struct.unpack_from('<I',raw)[0]==348
    shape=struct.unpack_from('<8h',raw,40)[1:4];off=int(struct.unpack_from('<f',raw,108)[0])
    dt=struct.unpack_from('<h',raw,70)[0]
    affine=np.array(struct.unpack_from('<12f',raw,280)).reshape(3,4)
    assert np.allclose(affine[:,:3],np.eye(3)*spacing)
    vox=np.frombuffer(raw,{2:'u1',4:'<i2',16:'<f4',64:'<f8',512:'<u2'}[dt],np.prod(shape),off).reshape(shape,order='F')
    origin=affine[:,3].copy()
    if extent:
        lo=np.asarray([int(np.ceil((v[0]-origin[i])/spacing)) for i,v in enumerate(extent)])
        hi=np.asarray([int(np.floor((v[1]-origin[i])/spacing))+1 for i,v in enumerate(extent)])
        assert np.all(lo>=0) and np.all(hi<=shape)
        vox=vox[tuple(slice(x,y) for x,y in zip(lo,hi))];origin+=lo*spacing
    sample=vox[::3,::3,::3]
    p=float(np.percentile(sample[sample>0],99.78))
    arr=np.clip(vox.astype(np.float32)/p*255,0,255).astype('u1')
    files=[]
    for i in range(0,arr.shape[2],48):
        bb=arr[:,:,i:i+48].tobytes(order='F')
        path=f'mri-{tag}-{i//48}.bin.gz'
        (out/path).write_bytes(gzip.compress(bb,compresslevel=5,mtime=0));files.append(path)
    meta={'shape':arr.shape,'spacing':[spacing]*3,'origin':origin.tolist(),'files':files}
    (out/f'mri-{tag}.json').write_text(json.dumps(meta))
    print(tag,arr.shape,origin,round(sum((out/p).stat().st_size for p in files)/1e6,2),'MB (compressed)',flush=True)
convert('mriT2.nii.gz','t2',1)
# Keep native 0.5 mm voxels in a region spanning the brain rather than the neck and padding.
convert('mri05.nii.gz','uhd',.5,[(-83,83),(-114,77),(-70,83)])
