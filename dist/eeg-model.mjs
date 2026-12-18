const memo=new Map();
function basis(fs,n,hi){
  const key=[fs,n,hi].join(':');if(memo.has(key))return memo.get(key);
  const window=Float64Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(n-1)));
  const scale=1/(fs*window.reduce((a,b)=>a+b*b,0));
  const freq=Array.from({length:Math.min(Math.floor(hi*n/fs),Math.floor(n/2))+1},(_,k)=>k*fs/n);
  const cos=freq.map(f=>Float64Array.from({length:n},(_,i)=>Math.cos(2*Math.PI*f*i/fs)));
  const sin=freq.map(f=>Float64Array.from({length:n},(_,i)=>Math.sin(2*Math.PI*f*i/fs)));
  const r={window,scale,freq,cos,sin};memo.set(key,r);return r;
}
/** One-sided Welch PSD in μV²/Hz, from measured input in μV. */
export function welch(samples,fs,{seconds=2,maxHz=45}={}){
  const n=Math.round(fs*seconds),step=Math.floor(n/2);
  if(!Number.isFinite(fs)||fs<=0||!Number.isInteger(n)||n<4||samples.length<n||!(maxHz>0))throw Error('Insufficient signal');
  const {window,scale,freq,cos,sin}=basis(fs,n,maxHz);
  const psd=new Float64Array(freq.length),block=new Float64Array(n);
  let count=0;
  for(let offset=0;offset+n<=samples.length;offset+=step){
    let dc=0;for(let i=0;i<n;i++)dc+=samples[i+offset];dc/=n;
    for(let i=0;i<n;i++)block[i]=(samples[offset+i]-dc)*window[i];
    for(let k=0;k<freq.length;k++){
      const c=cos[k],s=sin[k];let re=0,im=0;
      for(let i=0;i<n;i++){re+=block[i]*c[i];im-=block[i]*s[i];}
      psd[k]+=(re*re+im*im)*scale*(k===0||k*2===n?1:2);
    }
    count++;
  }
  return {freq,psd:Array.from(psd,x=>x/count),count};
}
export function band(p,low,high){
  let x=0,df=p.freq[1]-p.freq[0];
  for(let i=0;i<p.freq.length;i++)if(p.freq[i]>=low&&p.freq[i]<high)x+=p.psd[i]*df;
  return x;
}
export function peak(p,low,high){
  let max=-Infinity,result=null;
  for(let i=0;i<p.freq.length;i++)if(p.freq[i]>=low&&p.freq[i]<high&&p.psd[i]>max){max=p.psd[i];result=p.freq[i];}
  return max>0?result:null;
}
export function selectedChannel(buffer,catalog,key,condition,channel){
  const i=catalog.channels.indexOf(channel),n=catalog.subjects[key]?.[condition]?.samples;
  if(i<0||!n||buffer.byteLength!==n*catalog.channels.length*4)throw Error('Signal size or channel mismatch');
  return new Float32Array(buffer,i*n*4,n);
}
export function pairSpectrum(a,b,fs,start,duration){
  const i=Math.round(start*fs),len=Math.round(duration*fs);
  if(i<0||i+len>Math.min(a.length,b.length))throw Error('Window outside recording');
  return [welch(a.subarray(i,i+len),fs),welch(b.subarray(i,i+len),fs)];
}
export function spectraCsv(pair){
  return ['frequency_hz,open_uv2_per_hz,closed_uv2_per_hz',...pair[0].freq.map((f,i)=>[f,pair[0].psd[i],pair[1].psd[i]].join(','))].join('\n')+'\n';
}
