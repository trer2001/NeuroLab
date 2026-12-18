"""Repack the official H01 proofread SWCs. No geometry is interpolated.
Usage: python3 prepare_h01.py 104_proofread_neurons_swc.zip
Source: https://h01-release.storage.googleapis.com/data.html (CC BY 4.0).
"""
import collections,gzip,json,pathlib,re,struct,sys,zipfile
from array import array
source=pathlib.Path(sys.argv[1]);out=pathlib.Path(__file__).parent/'dist'/'h01'
out.mkdir(exist_ok=True)
groups=collections.defaultdict(list)
with zipfile.ZipFile(source) as z:
    for f in z.infolist():
        m=re.fullmatch(r'(\d+)\.(\d+)\.swc',f.filename)
        if m: groups[m[1]].append((int(m[2]),f))
    assert len(groups)==104
    catalog=[]
    for cid,parts in sorted(groups.items(),key=lambda x:int(x[0])):
        coord=array('f');parents=array('i');types=array('i')
        for _,f in sorted(parts):
            ids={};entries=[]
            with z.open(f) as f0:
                for line in f0:
                    row=line.split()
                    if not row or row[0].startswith(b'#'): continue
                    assert len(row)==7
                    idx=int(row[0]);assert idx not in ids
                    ids[idx]=len(types);entries.append(int(row[6]))
                    types.append(int(row[1]));coord.extend(map(float,row[2:6]))
            parents.extend(-1 if n==-1 else ids[n] for n in entries)
        n=len(types)
        assert n and (len(coord),len(parents))==(4*n,n)
        if sys.byteorder!='little':coord.byteswap();parents.byteswap();types.byteswap()
        file=cid+'.bin.gz'
        with (out/file).open('wb') as fp:
            fp.write(gzip.compress(struct.pack('<I',n)+coord.tobytes()+parents.tobytes()+types.tobytes(),compresslevel=5,mtime=0))
        catalog.append({'id':cid,'nodes':n,'components':len(parts),'file':file})
(out/'index.json').write_text(json.dumps(catalog,separators=(',',':'))+'\n')
