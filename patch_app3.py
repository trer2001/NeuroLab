from pathlib import Path
p=Path('dist/app.mjs');s=p.read_text()
s=s.replace("import {createResearch} from './research.mjs';","import {createResearch} from './research.mjs';\nimport {functions,deep} from './functions.mjs';\nimport {createPlastic} from './plastic-view.mjs';")
s=s.replace("updateLab();rebuildRois();research.refresh();if(scan)drawSlice();","updateLab();rebuildRois();research.refresh();plastic.refresh();rebuildDeep();if(scan)drawSlice();")
s=s.replace("if(page==='research')research.draw();","if(page==='research')research.draw();if(page==='plastic')plastic.draw();",1)
s=s.replace("tips[+selected]?.","functions[+selected]?.")
s=s.replace("if(nv!==10242||ni!==61440||","if(!((nv===10242&&ni===61440)||(nv===40962&&ni===245760))||")
s=s.replace("const meshes=[lh,rh], rois=[dl,dr], hemisphereNames=['L','R'], base=['#88afc6','#8e9dcf'];","""const meshes=[lh,rh], hemisphereNames=['L','R'], base=['#b5cddb','#aeb9d8'];
    const std={pial:[left,right],white:[wl,wr],labels:[dl,dr]};
    let rois=std.labels, hd=null, loading=false, dragging=false, wheelTimer;
    let prevPaint='';
    async function initHD(){if(hd||loading)return;loading=true;$('#qualityInfo').textContent=tr('Загрузка детальной сетки…','Loading detailed mesh…');
      try{const [l,r,wl,wr,dl,dr]=await Promise.all([geom('hd-pial-L.bin'),geom('hd-pial-R.bin'),geom('hd-white-L.bin'),geom('hd-white-R.bin'),getBytes('hd-dk-L.bin'),getBytes('hd-dk-R.bin')]);if(dl.length!==40962||dr.length!==40962)throw Error('Invalid HD labels');
        hd={pial:[l,r],white:[wl,wr],labels:[dl,dr]};$('#qualityInfo').textContent='';applyMesh();}
      catch(e){$('#quality').value='sd';$('#qualityInfo').textContent=tr('Высокое разрешение недоступно.','High resolution is unavailable.');}finally{loading=false;}
    }
    function applyMesh(){
      const d=(hd&&$('#quality').value==='hd'&&(gl||!dragging))?hd:std,l=$('#surface').value;
      if(meshes[0].geometry!==d[l][0]||prevPaint!==l){meshes.forEach((m,i)=>m.geometry=d[l][i]);rois=d.labels;prevPaint=l;color();}
      else draw();
      renderer.domElement.dataset.layer=l;
      renderer.domElement.dataset.density=d===hd?'41k':'10k';
      $('#meshTag').textContent='• '+l.toUpperCase()+' / '+(d===hd?'41K':'10K');
      $('#meshCount').textContent=d===hd?'81 924':'20 484';
    }
    $('#quality').onchange=()=>{if($('#quality').value==='hd')initHD();applyMesh();};""")
st=s.index("    $('#surface').onchange="); fin=s.index("\n    scene.add",st)
s=s[:st]+"    $('#surface').onchange=applyMesh;"+s[fin:]
s=s.replace("if(ptrs.size===0)start=[e.clientX,e.clientY];else start=null;", "if(ptrs.size===0)start=[e.clientX,e.clientY];else start=null;")
s=s.replace("if(!ptrs.has(e.pointerId))return;const old=", """if(!ptrs.has(e.pointerId))return;
      if(!dragging&&(ptrs.size>1||!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)){dragging=true;if(!gl)applyMesh();}
      const old=""")
s=s.replace("if(!start||ptrs.size!==1||", "if(dragging||!start||ptrs.size!==1||")
s=s.replace("e=>ptrs.delete(e.pointerId)", "e=>{ptrs.delete(e.pointerId);if(!ptrs.size&&dragging){dragging=false;applyMesh();}}")
s=s.replace("e.preventDefault();Z(Math.exp(-e.deltaY*.0012));","e.preventDefault();if(!gl&&!dragging){dragging=true;applyMesh();}Z(Math.exp(-e.deltaY*.0012));clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>{if(!ptrs.size){dragging=false;applyMesh();}},160);")
s=s.replace("brain={draw,color};renderer.domElement.dataset.layer='pial';color();","brain={draw,color};applyMesh();initHD();")
start=s.index('let mriLoading=false;');end=s.index("$('#tissue').onchange",start)
s=s[:start]+'''let mriLoading=false, volumeSD=null, volumeHD=null, deepMask=null, deepIndex=null, deepSelected=0;
const dsi={x:0,y:1,z:2}, slicePos={};
const nearest=(mm,m,i)=>Math.max(0,Math.min(m.shape[i]-1,Math.round((mm-m.origin[i])/m.spacing[i])));
async function fetchVolume(suffix){const [m,b]=await Promise.all(['mri'+suffix+'.json','mri'+suffix+'.bin'].map(x=>fetch(x)));
  if(!m.ok||!b.ok)throw Error('MRI template missing');const meta=await m.json(),bytes=new Uint8Array(await b.arrayBuffer());
  if(meta.shape.reduce((a,b)=>a*b,1)!==bytes.length)throw Error('MRI size mismatch');return {meta,bytes};}
async function initMRI(){
  if(scan||mriLoading)return;mriLoading=true;
  try{volumeSD=await fetchVolume('');scan=volumeSD;$('#loadingMRI').hidden=true;setPlane(plane);if(pendingPeak)jumpToPeak(pendingPeak);switchMRI();}
  catch(e){$('#loadingMRI').textContent=tr('Не удалось загрузить шаблон МРТ.','Could not load the MRI template.');console.error(e);}finally{mriLoading=false;}
}
async function switchMRI(){
  if(!volumeSD)return;
  const label=$('#mriQualityInfo');
  if($('#mriQuality').value==='hd'&&!volumeHD){label.textContent=tr('Загрузка МРТ 1 мм…','Loading 1 mm MRI…');
    try{volumeHD=await fetchVolume('-hd');}catch{label.textContent=tr('МРТ 1 мм недоступно.','1 mm MRI unavailable.');$('#mriQuality').value='sd';return;}}
  scan=$('#mriQuality').value==='hd'?volumeHD:volumeSD;
  $('#mriRes').textContent='• T1w / '+scan.meta.spacing[0]+' mm';label.textContent='';setPlane(plane);
}
$('#mriQuality').onchange=switchMRI;
function setPlane(p){plane=p;if(!scan)return;const i=dsi[p],d=scan.meta.shape[i],s=$('#slice');s.max=d-1;s.value=slicePos[p]===undefined?Math.floor(d/2):nearest(slicePos[p],scan.meta,i);drawSlice();}
$$('#planes button').forEach(b=>b.onclick=()=>{setActive('#planes button',b);setPlane(b.dataset.plane);});
$('#slice').oninput=()=>{const i=dsi[plane];slicePos[plane]=scan.meta.origin[i]+Number($('#slice').value)*scan.meta.spacing[i];drawSlice();};
function rebuildDeep(){const s=$('#deep');s.replaceChildren();option(s,'0',tr('Без разметки','No structure overlay'));deep.forEach((r,i)=>{if(r)option(s,String(i),tr(r[0],r[1]));});s.value=String(deepSelected);$('#deepInfo').textContent=deepSelected?tr(deep[deepSelected][2],deep[deepSelected][3]):tr('Области из атласа DKT31.','Regions from the DKT31 atlas.');}
$('#deep').onchange=async e=>{
  deepSelected=+e.target.value;rebuildDeep();
  if(!deepSelected){mriPoint=null;drawSlice();return;}
  try{
    if(!deepMask||!deepIndex){const [a,b]=await Promise.all([getBytes('subcortical.bin'),fetch('subcortical.json').then(r=>r.json())]);if(a.length!==volumeSD.bytes.length)throw Error('Structure overlay shape mismatch');deepMask=a;deepIndex=b;}
    if(deepSelected)jumpToPeak(deepIndex[deepSelected],false);
  }catch{ $('#deepInfo').textContent=tr('Маска не загрузилась.','Mask could not load.'); }
};
''' + s[end:]
s=s.replace("b.length!==scan.bytes.length","b.length!==volumeSD.bytes.length")
s=s.replace("const tissue=tissueCache[kT],tColor=tissueColors[kT];","""const tissue=tissueCache[kT],tColor=tissueColors[kT], ov=volumeSD.meta, [GX,GY]=ov.shape;
  const ix=meta.shape.map((len,i)=>Array.from({length:len},(_,j)=>nearest(meta.origin[i]+j*meta.spacing[i],ov,i)));""")
s=s.replace("i=4*(row*w+col),a=tissue?(tissue[idx]/255)*.72:0;\n    for(let b=0;b<3;b++)im.data[i+b]=a?value*(1-a)+tColor[b]*a:value;im.data[i+3]=255;", """i=4*(row*w+col),ti=ix[0][x]+GX*(ix[1][y]+GY*ix[2][z]),a=tissue?(tissue[ti]/255)*.72:0;
    const mark=deepSelected&&deepMask?.[ti]===deepSelected;
    for(let b=0;b<3;b++)im.data[i+b]=mark?value*.32+[109,244,198][b]*.68:a?value*(1-a)+tColor[b]*a:value;im.data[i+3]=255;""")
s=s.replace("  if(mriPoint&&mriPoint[dsi[plane]]===k){\n    const [x,y,z]=mriPoint;","  const points=mriPoint?.map((q,i)=>nearest(q,meta,i));\n  if(points&&points[dsi[plane]]===k){\n    const [x,y,z]=points;")
s=s.replace("ctx.strokeStyle='#ffcf80';ctx.lineWidth=.55;","ctx.strokeStyle='#ffcf80';ctx.lineWidth=meta.spacing[0]===1?.9:.55;")
s=s.replace("function jumpToPeak(peak){pendingPeak=peak;","function jumpToPeak(peak,fromResearch=true){pendingPeak=peak;if(fromResearch&&deepSelected){deepSelected=0;rebuildDeep();}")
s=s.replace("  mriPoint=peak.map((x,i)=>Math.max(0,Math.min(scan.meta.shape[i]-1,Math.round((x-scan.meta.origin[i])/scan.meta.spacing[i]))));\n  ['x','y','z'].forEach((p,i)=>slicePos[p]=mriPoint[i]);pendingPeak=null;","  mriPoint=peak;\n  ['x','y','z'].forEach((p,i)=>slicePos[p]=peak[i]);pendingPeak=null;")
s=s.replace("textLang();initBrain();requestAnimationFrame(frame);","const plastic=createPlastic({tr,visible:()=>page==='plastic'});\ntextLang();initBrain();requestAnimationFrame(frame);")
p.write_text(s)
