"""Build the small EEG reading set from PhysioNet eegmmidb v1.0.0.
Usage: python3 prepare_eeg.py /path/to/edf_dir
Use the original EDF files and official SHA256SUMS.txt in that directory.
"""
import gzip, hashlib, json, pathlib, sys
import numpy as np
root=pathlib.Path(sys.argv[1])
out=pathlib.Path(__file__).parent/'dist'/'eeg'
out.mkdir(exist_ok=True)
subjects=['S001','S002','S003','S004']
channels=['O1','Oz','O2','Pz','C3','Cz','C4','Fpz']
catalog={}
expected={}
for line in (root/'SHA256SUMS.txt').read_text().splitlines():
    digest,name=line.split(maxsplit=1)
    expected[pathlib.Path(name.lstrip('*')).name]=digest
def extract(raw):
    head=int(raw[184:192])
    nrec=int(raw[236:244]); sec=float(raw[244:252]); n=int(raw[252:256])
    assert nrec>=1 and sec>0 and head==256+256*n and n==65
    p=256
    def cols(k):
        nonlocal p
        a=[raw[i:i+k].decode('ascii').strip() for i in range(p,p+n*k,k)]
        p+=n*k
        return a
    label=cols(16);cols(80);units=cols(8);pmin=cols(8);pmax=cols(8)
    dmin=cols(8);dmax=cols(8);cols(80);samples=list(map(int,cols(8)));cols(32)
    pos=np.cumsum([0]+samples)
    a=np.frombuffer(raw,dtype='<i2',offset=head).reshape(nrec,int(pos[-1]))
    spans=[];fs=160
    for ch in channels:
        idx=[v.strip('. ').casefold() for v in label].index(ch.casefold())
        assert units[idx]=='uV' and fs==samples[idx]/sec, (label[idx],units[idx],samples[idx],sec)
        v=a[:,pos[idx]:pos[idx+1]].reshape(-1).astype(np.float64)
        low,high,lo,hi=map(float,[pmin[idx],pmax[idx],dmin[idx],dmax[idx]])
        v=(v-lo)*(high-low)/(hi-lo)+low
        spans.append(v.astype('<f4'))
    return np.stack(spans),fs
for s in subjects:
    settings={}
    for run,name in [('R01','open'),('R02','closed')]:
        file=s+run+'.edf';raw=(root/file).read_bytes()
        digest=hashlib.sha256(raw).hexdigest();assert expected[file]==digest,(file,digest,expected[file])
        v,fs=extract(raw)
        outname=s+'-'+name+'.f32.gz'
        (out/outname).write_bytes(gzip.compress(v.tobytes(),5,mtime=0))
        settings[name]={'file':outname,'edf':file,'samples':int(v.shape[1]),'sha256':digest}
    catalog[s]=settings
(out/'catalog.json').write_text(json.dumps({'channels':channels,'sampleRate':fs,'subjects':catalog},indent=2)+'\n')
