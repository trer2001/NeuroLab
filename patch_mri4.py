from pathlib import Path
p=Path('dist/app.mjs');s=p.read_text()
s=s.replace('let mriLoading=false, volumeSD=null, volumeHD=null, deepMask=null, deepIndex=null, deepSelected=0;',"""let mriLoading=false, volumeSD=null, volumeHD=null, deepMask=null, deepIndex=null, deepSelected=0, linkedMRI=false, standaloneMRI=false, prefetch={};
const extras=new Map();
async function fetchPacked(tag){
  if(extras.has(tag))return extras.get(tag);
  if(prefetch[tag])return prefetch[tag];
  prefetch[tag]=(async()=>{
    const r=await fetch('mri-'+tag+'.json');if(!r.ok)throw Error('Missing MRI catalogue');const meta=await r.json();
    const [X,Y,Z]=meta.shape,bytes=new Uint8Array(X*Y*Z);
    let at=0;
    for(let i=0;i<meta.files.length;i+=3){
      const res=await Promise.all(meta.files.slice(i,i+3).map(async file=>{const r=await fetch(file);
        if(!r.ok||!r.body)throw Error('Missing slab');return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}));
      for(const b of res){bytes.set(b,at);at+=b.length;}
    }
    if(bytes.length!==at)throw Error('Incomplete packed volume');
    const volume={meta,bytes};extras.set(tag,volume);return volume;
  })();
  try{return await prefetch[tag];}finally{delete prefetch[tag];}
}
const canOverlay=()=>!standaloneMRI;
""")
a=s.index('async function switchMRI(){');b=s.index('\n$(\'#mriQuality\').onchange',a)
s=s[:a]+'''async function switchMRI(){
  if(!volumeSD)return;
  const label=$('#mriQualityInfo'),mode=$('#mriQuality').value;
  label.textContent=tr('Загрузка выбранного объёма…','Loading selected volume…');
  try{
    let next;
    if(mode==='sd')next=volumeSD;
    else if(mode==='hd')next=(volumeHD??=await fetchVolume('-hd'));
    else next=await fetchPacked(mode);
    if($('#mriQuality').value!==mode)return;
    scan=next;standaloneMRI=mode==='uhd';
    $('#mriRes').textContent=mode==='uhd'?'• ICBM 2009b · T1w / 0.5 mm':('• '+(mode==='t2'?'T2w':'T1w')+' / '+scan.meta.spacing[0]+' mm');
    $('#tissue').disabled=$('#deep').disabled=standaloneMRI;
    label.textContent=standaloneMRI?tr('Нативная сетка 0,5 мм. Показан объём мозга без большей части шеи. Метки 2009c не накладываю на другой шаблон.','Native 0.5 mm grid, cropped around the brain. The 2009c overlays are not applied to this different template.'):
      mode==='t2'?tr('Другой контраст МРТ: ликвор обычно выглядит светлее.','Different MRI contrast: cerebrospinal fluid is generally brighter.'):'';
    setPlane(plane);
  }catch(e){if($('#mriQuality').value!==mode)return;label.textContent=tr('Не удалось загрузить этот объём. Сохранил прежнее изображение.','Could not load this volume; the previous image is retained.');console.error(e);}
}''' + s[b:]
a=s.index('function drawSlice(){');b=s.index("const NS=",a)
s=s[:a]+'''const pointAt=(meta,p,k)=>meta.origin[dsi[p]]+k*meta.spacing[dsi[p]];
const clamp=v=>Math.max(0,Math.min(255,v));
const planeNames={x:['Сагиттальная','Sagittal'],y:['Корональная','Coronal'],z:['Аксиальная','Axial']};
function coordsAt(p,col,row,k,d){return p==='z'?[col,d[1]-1-row,k]:p==='y'?[col,k,d[2]-1-row]:[k,col,d[2]-1-row];}
function paintSlice(c,v,p,k,overlays=true){
  const {meta,bytes}=v, [X,Y,Z]=meta.shape,[w,h]=p==='z'?[X,Y]:p==='y'?[X,Z]:[Y,Z];
  if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
  c.dataset.plane=p;c.dataset.slice=k;
  const ctx=c.getContext('2d'),im=ctx.createImageData(w,h),kT=$('#tissue').value;
  const tissue=overlays&&canOverlay()?tissueCache[kT]:null,tColor=tissueColors[kT], ov=volumeSD.meta, [GX,GY]=ov.shape;
  const hasMask=overlays&&canOverlay()&&deepSelected&&deepMask;
  const ix=tissue||hasMask?meta.shape.map((len,i)=>Array.from({length:len},(_,j)=>nearest(meta.origin[i]+j*meta.spacing[i],ov,i))):null;
  const W=+$('#mriWindow').value,C=+$('#mriCenter').value,L=C-W/2;
  const lut=Uint8Array.from({length:256},(_,i)=>clamp(Math.round((i-L)/W*255)));
  for(let row=0;row<h;row++)for(let col=0;col<w;col++){
    const [x,y,z]=coordsAt(p,col,row,k,meta.shape);
    const idx=x+X*(y+Y*z), value=lut[bytes[idx]],i=4*(row*w+col), ti=ix?ix[0][x]+GX*(ix[1][y]+GY*ix[2][z]):-1,a=tissue?(tissue[ti]/255)*.72:0;
    const mark=hasMask&&deepMask[ti]===deepSelected;
    for(let b=0;b<3;b++)im.data[i+b]=mark?value*.32+[109,244,198][b]*.68:a?value*(1-a)+tColor[b]*a:value;im.data[i+3]=255;
  }
  ctx.putImageData(im,0,0);
  const pts=mriPoint?.map((q,i)=>nearest(q,meta,i));
  if(pts&&pts[dsi[p]]===k){
    const [x,y,z]=pts,[cx,cy]=p==='z'?[x,Y-1-y]:p==='y'?[x,Z-1-z]:[y,Z-1-z];
    const len=7/meta.spacing[0];ctx.strokeStyle='#ffcf80';ctx.lineWidth=.85/meta.spacing[0];
    ctx.beginPath();ctx.moveTo(cx-len,cy+.5);ctx.lineTo(cx+len,cy+.5);ctx.moveTo(cx+.5,cy-len);ctx.lineTo(cx+.5,cy+len);ctx.stroke();
    ctx.beginPath();ctx.arc(cx+.5,cy+.5,2.4/meta.spacing[0],0,2*Math.PI);ctx.stroke();
  }
}
function drawSlice(){
  if(!scan)return;const {meta}=scan,k=+$('#slice').value;
  paintSlice($('#scan'),scan,plane,k);
  $('#sliceno').textContent=(k+1)+' / '+meta.shape[dsi[plane]]+' · '+pointAt(meta,plane,k).toFixed(1)+' '+tr('мм','mm');
  const axes=plane==='z'?'L ← · A ↑ · → R':plane==='y'?'L ← · S ↑ · → R':'P ← · S ↑ · → A';
  $('#directions').textContent=axes+(mriPoint?'   ·   XYZ ['+mriPoint.map(x=>x.toFixed(1)).join(', ')+']':'');
  $('#mriCenterText').textContent=$('#mriCenter').value;$('#mriWindowText').textContent=$('#mriWindow').value;
  if(linkedMRI){
    const p0=['x','y','z'].filter(p=>p!==plane);
    p0.forEach((p,i)=>{
      const d=dsi[p],km=mriPoint?nearest(mriPoint[d],meta,d):slicePos[p]===undefined?Math.floor(meta.shape[d]/2):nearest(slicePos[p],meta,d);
      const n=i?'B':'A';paintSlice($('#comp'+n),scan,p,km,false);
      $('#comp'+n+'T').textContent=tr(...planeNames[p])+' · '+pointAt(meta,p,km).toFixed(1);
    });
  }
}
for(const id of ['#scan','#compA','#compB'])$(id).addEventListener('click',ev=>{
  if(!scan)return;const c=ev.currentTarget,r=c.getBoundingClientRect();
  const scale=Math.min(r.width/c.width,r.height/c.height);
  const x=Math.floor((ev.clientX-r.left-(r.width-c.width*scale)/2)/scale),y=Math.floor((ev.clientY-r.top-(r.height-c.height*scale)/2)/scale);
  if(x<0||y<0||x>=c.width||y>=c.height)return;
  mriPoint=coordsAt(c.dataset.plane,x,y,+c.dataset.slice,scan.meta.shape).map((q,i)=>scan.meta.origin[i]+q*scan.meta.spacing[i]);
  ['x','y','z'].forEach((p,i)=>slicePos[p]=mriPoint[i]);setPlane(plane);
});
$('#mriThree').onclick=e=>{linkedMRI=!linkedMRI;e.currentTarget.classList.toggle('active',linkedMRI);e.currentTarget.setAttribute('aria-pressed',linkedMRI);$('#mriComp').hidden=!linkedMRI;$('.scan').classList.toggle('linked',linkedMRI);drawSlice();};
$('#mriCenter').oninput=$('#mriWindow').oninput=drawSlice;
$('#mriDefault').onclick=()=>{$('#mriCenter').value=128;$('#mriWindow').value=255;drawSlice();};
$('#mriPNG').onclick=()=>{if(!scan)return;const a=document.createElement('a');a.href=$('#scan').toDataURL('image/png');a.download='NeuroLab-MRI-'+plane+'-'+$('#slice').value+'.png';a.click();};
''' + s[b:]
s=s.replace("function jumpToPeak(peak,fromResearch=true){pendingPeak=peak;if(fromResearch&&deepSelected)", "async function jumpToPeak(peak,fromResearch=true){pendingPeak=peak;if(fromResearch&&($('#mriQuality').value==='uhd'||standaloneMRI)){$('#mriQuality').value='hd';await switchMRI();}if(fromResearch&&deepSelected)")
s=s.replace("$('#centerMRI').onclick=()=>{delete slicePos[plane];setPlane(plane);};","$('#centerMRI').onclick=()=>{delete slicePos[plane];mriPoint=null;setPlane(plane);};")
p.write_text(s)
