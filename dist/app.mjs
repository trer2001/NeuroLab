import * as T from './three.mjs';
import {Network,names} from './network.mjs';
import {CanvasRenderer} from './software-render.mjs';
import {regions,lobes,tips,majority} from './regions.mjs';
import {createResearch} from './research.mjs';
import {functions,deep} from './functions.mjs';
import {createPlastic} from './plastic-view.mjs';
import {attachRoute} from './route-view.mjs';
import {createCourse} from './course-view.mjs';
import {createPractice} from './practice-view.mjs';
import {createCells} from './cells-view.mjs';
import {createEEG} from './eeg-view.mjs';
import {createEffects} from './effects.mjs';
import {createAnatomy} from './anatomy3d.mjs';
import {neuronLab} from './cell-dynamics-view.mjs';
import {axis as dsi,sameGrid,pixelToIndices as coordsAt,projectPixel,toWorld,distanceMm,stops} from './mri-tools.mjs';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let lang='ru', page='atlas', brain, scan, plane='z', net=new Network(), running=false, started=false;
net.onset=Infinity;
let selected='plain', selectedHemi=null, pendingPeak=null, mriPoint=null;
const tissueCache={}, tissueColors={GM:[235,125,124],WM:[108,221,222],CSF:[156,140,246]};
const tr=(a,b)=>lang==='ru'?a:b;
const setActive=(selector,el)=>$$(selector).forEach(b=>{b.classList.toggle('active',b===el);b.setAttribute('aria-pressed',String(b===el));});
function textLang(){document.documentElement.lang=lang;
  $$('[data-ru][data-en]').forEach(x=>x.textContent=x.dataset[lang]);
  $('#en').textContent=tr('EN','RU');
  $('#en').setAttribute('aria-label',tr('English interface','Русский интерфейс'));
  updateLab();rebuildRois();research.refresh();plastic.refresh();course.refresh();routeView.render();practice.refresh();cells.refresh();eeg.refresh();effects.refresh();anatomy3d.refresh();dynamics.refresh();rebuildDeep();refreshTour();if(scan){mriCaption();drawSlice();}
}
$('#en').onclick=()=>{lang=tr('en','ru');textLang();};
$$('#tabs button').forEach(b=>b.onclick=()=>{
  page=b.dataset.page;if(location.hash!=='#'+page)history.replaceState(null,'','#'+page);$$('.view').forEach(p=>p.hidden=p.id!==page);setActive('#tabs button',b);
  if(page==='atlas'&&brain)brain.draw();if(page==='mri'){initMRI();if(scan)drawSlice();}if(page==='lab')updateLab();if(page==='research')research.draw();if(page==='plastic')plastic.draw();if(page==='courses')course.render();if(page==='cells')cells.init();if(page==='eeg')eeg.init();if(page==='anatomy3d')anatomy3d.init();if(page==='dynamics')dynamics.init();if(page==='route')routeView.render();routeView.showReturn();
});

function option(select,v,t){const o=document.createElement('option');o.value=v;o.textContent=t;select.append(o);}
function rebuildRois(){
  const s=$('#region');s.replaceChildren();
  option(s,'plain',tr('Без разметки','Unlabeled anatomy'));
  option(s,'lobes',tr('Доли и области: по цветам','Lobes and regions: colors'));
  regions.forEach((v,i)=>{if(v)option(s,String(i),v[lang==='ru'?0:1]);});s.value=selected;
  const r=regions[+selected];
  $('#roiInfo').textContent=r?(selectedHemi?tr(selectedHemi==='L'?'Слева. ':'Справа. ',selectedHemi==='L'?'Left. ':'Right. '):'')+(functions[+selected]?.[lang==='ru'?0:1]??(tr('Атласная область: ','Atlas region: ')+lobes[r[2]][lang==='ru'?0:1])):
       selected==='lobes'?Object.values(lobes).map(l=>l[lang==='ru'?0:1]).join(' · '):tr('Выберите область, либо щёлкните по коре.','Select an area, or click the cortex.');
  const leg=$('#lobeLegend');leg.hidden=selected!=='lobes';
  if(!leg.hidden){leg.replaceChildren();for(const l of Object.values(lobes)){const tag=document.createElement('span');const dot=document.createElement('i');dot.style.background=l[2];tag.append(dot,l[lang==='ru'?0:1]);leg.append(tag);}}
}
function chooseRegion(v,hemi=null){selected=v;selectedHemi=hemi;rebuildRois();if(brain)brain.color();}
$('#region').onchange=e=>chooseRegion(e.target.value);
async function getBytes(file){
  const res=await fetch(file);if(!res.ok)throw Error('Missing asset: '+file);return new Uint8Array(await res.arrayBuffer());
}
async function geom(file){
  const res=await fetch(file);if(!res.ok)throw Error('Missing cortical mesh');
  const bytes=await res.arrayBuffer(),d=new DataView(bytes);
  const nv=d.getUint32(0,true),ni=d.getUint32(4,true);
  if(!((nv===10242&&ni===61440)||(nv===40962&&ni===245760))||bytes.byteLength!==8+nv*12+ni*2)throw Error('Invalid cortical mesh');
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes,8,nv*3),3));
  g.setIndex(new T.BufferAttribute(new Uint16Array(bytes,8+nv*12,ni),1));
  g.computeVertexNormals();return g;
}
async function initBrain(){
  const mount=$('#mount');
  try {
    const [left,right,wl,wr,dl,dr]=await Promise.all([geom('cortex-L.bin'),geom('cortex-R.bin'),geom('white-L.bin'),geom('white-R.bin'),getBytes('dk-L.bin'),getBytes('dk-R.bin')]);
    if(dl.length!==10242||dr.length!==10242)throw Error('Atlas labels do not match the mesh');
    let renderer;
    const trial=document.createElement('canvas'), gl=trial.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
    renderer=gl?new T.WebGLRenderer({canvas:trial,context:gl,alpha:true,antialias:true}):new CanvasRenderer();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.8));renderer.setClearColor(0,0);
    renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.19;
    mount.append(renderer.domElement);
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,1800);
    const target=new T.Vector3(0,9,16);
    const hemisphere=(g,color)=>new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.7,metalness:.07,side:T.DoubleSide}));
    const lh=hemisphere(left,0x88afc6),rh=hemisphere(right,0x8e9dcf);
    const meshes=[lh,rh], hemisphereNames=['L','R'], base=['#b5cddb','#aeb9d8'];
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
    $('#quality').onchange=()=>{if($('#quality').value==='hd')initHD();applyMesh();};
    const color=()=>{
      for(let j=0;j<2;j++){const m=meshes[j],g=m.geometry,ri=rois[j],active=selected!=='plain';
        const hex=k=>selected==='lobes'?(regions[k]?lobes[regions[k][2]][2]:'#485472'):
          (k===+selected&&(!selectedHemi||selectedHemi===hemisphereNames[j]))?'#71efda':'#384968';
        m.material.vertexColors=active;m.material.color.set(active?'#ffffff':base[j]);m.material.needsUpdate=true;
        if(!active){delete m.userData.faceColors;continue;}
        const cache=Array.from({length:36},(_,k)=>new T.Color(hex(k))), v=new Float32Array(ri.length*3);
        for(let i=0;i<ri.length;i++){const c=cache[ri[i]];v.set([c.r,c.g,c.b],i*3);}
        g.setAttribute('color',new T.BufferAttribute(v,3));
        const indices=g.index.array;
        m.userData.faceColors=Array.from({length:indices.length/3},(_,f)=>{const a=f*3;return hex(majority(ri[indices[a]],ri[indices[a+1]],ri[indices[a+2]]));});
      }
      draw();
    };
    $('#surface').onchange=applyMesh;
    scene.add(lh,rh,new T.HemisphereLight(0xc0eaff,0x221f4f,1.53));
    const key=new T.DirectionalLight(0xe4f7ff,2.1);key.position.set(-121,153,41);scene.add(key);
    const rim=new T.DirectionalLight(0x739cfc,1.4);rim.position.set(105,20,-90);scene.add(rim);
    let yaw=-1.24,pitch=.38,zoom=1, ptrs=new Map(), gap=0, start=null, label='L • A • S';
    const draw=()=>{
      if(page!=='atlas'||mount.clientWidth<1||mount.clientHeight<1)return;
      const w=mount.clientWidth,h=mount.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
      const dist=(w<h?392:334)*Math.max(1,.95/(w/h))/zoom;
      camera.position.set(target.x+dist*Math.cos(pitch)*Math.sin(yaw),target.y+dist*Math.sin(pitch),target.z+dist*Math.cos(pitch)*Math.cos(yaw));
      camera.lookAt(target);renderer.render(scene,camera);renderer.domElement.dataset.rendered='true';renderer.domElement.dataset.hemispheres=String(Number(lh.visible)+Number(rh.visible));$('#orient').textContent=label;
    };
    const Z=f=>{zoom=Math.min(2.7,Math.max(.63,zoom*f));draw();};
    const view=(y,p,l)=>{yaw=y;pitch=p;zoom=1;label=l;draw();};
    mount.addEventListener('pointerdown',e=>{if(ptrs.size===0)start=[e.clientX,e.clientY];else start=null;ptrs.set(e.pointerId,[e.clientX,e.clientY]);mount.setPointerCapture(e.pointerId);if(ptrs.size===2){const [a,b]=[...ptrs.values()];gap=Math.hypot(a[0]-b[0],a[1]-b[1]);}});
    mount.addEventListener('pointermove',e=>{
      if(!ptrs.has(e.pointerId))return;
      if(!dragging&&(ptrs.size>1||!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)){dragging=true;if(!gl)applyMesh();}
      const old=ptrs.get(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);
      if(ptrs.size===2){const [a,b]=[...ptrs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap>0)Z(d/gap);gap=d;return;}
      yaw-=(e.clientX-old[0])*.009;pitch=Math.max(-1.54,Math.min(1.54,pitch+(e.clientY-old[1])*.009));label='L / R';draw();
    });
    const ray=new T.Raycaster();
    mount.addEventListener('pointerup',e=>{
      if(dragging||!start||ptrs.size!==1||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
      const r=mount.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),camera);
      const h=ray.intersectObjects(meshes.filter(m=>m.visible),false)[0];if(!h)return;
      const j=meshes.indexOf(h.object),a=rois[j],f=h.face,k=majority(a[f.a],a[f.b],a[f.c]);if(regions[k])chooseRegion(String(k),hemisphereNames[j]);
    });
    ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>mount.addEventListener(ev,e=>{ptrs.delete(e.pointerId);if(!ptrs.size&&dragging){dragging=false;applyMesh();}}));
    mount.addEventListener('wheel',e=>{if(!e.ctrlKey){e.preventDefault();if(!gl&&!dragging){dragging=true;applyMesh();}Z(Math.exp(-e.deltaY*.0012));clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>{if(!ptrs.size){dragging=false;applyMesh();}},160);}},{passive:false});
    $('#plus').onclick=()=>Z(1.2);$('#minus').onclick=()=>Z(1/1.2);
    $('#resetCam').onclick=()=>{$$('#views button').forEach(b=>{b.classList.remove('active');b.setAttribute('aria-pressed','false');});view(-1.24,.38,'L • A • S');};
    $$('#hemis button').forEach(b=>b.onclick=()=>{setActive('#hemis button',b);lh.visible=b.dataset.hemi!=='R';rh.visible=b.dataset.hemi!=='L';draw();});
    $$('#views button').forEach(b=>b.onclick=()=>{setActive('#views button',b);const v=b.dataset.view;view(...({front:[Math.PI,0,'A'],top:[Math.PI,1.56,'S'],side:[-Math.PI/2,0,'L']}[v]));});
    new ResizeObserver(draw).observe(mount);brain={draw,color};applyMesh();initHD();
  } catch(e){
    $('#atlas-error').hidden=false;$('#atlas-error').textContent=tr('3D не загрузилось. Проверьте WebGL или откройте вкладку МРТ.','3D could not load. Check WebGL or use the MRI tab.');console.error(e);
  }
}
let mriLoading=false, volumeSD=null, volumeHD=null, deepMask=null, deepIndex=null, deepSelected=0, linkedMRI=false, standaloneMRI=false, prefetch={};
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

const slicePos={};
let sectionRequest=null;
let compareVolume=null,scanMode='sd',hdPending=null,measureOn=false,measure=null,tour=0;
async function getHD(){if(volumeHD)return volumeHD;if(hdPending)return hdPending;hdPending=fetchVolume('-hd');try{return volumeHD=await hdPending;}finally{hdPending=null;}}
function mriCaption(){const m=scanMode;$('#mriQualityInfo').textContent=m==='compare'?tr('Один срез, сетка 2009c, шаг 1 мм. Яркость T1 и T2 нормирована отдельно: сравнивайте вид тканей, а не значения сигнала.','Same 2009c slice and 1 mm grid. T1 and T2 were normalized separately: compare tissue appearance, not signal values.'):m==='uhd'?tr('Нативная сетка 0,5 мм. Метки 2009c здесь не накладываются.','Native 0.5 mm grid. The 2009c overlays are not applied here.'):m==='t2'?tr('Другой контраст МРТ: ликвор обычно выглядит светлее.','Different MRI contrast: cerebrospinal fluid is generally brighter.'):'';}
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
  const label=$('#mriQualityInfo'),mode=$('#mriQuality').value;
  label.textContent=tr('Загрузка выбранного объёма…','Loading selected volume…');
  try{
    let next,pair=null;
    if(mode==='sd')next=volumeSD;
    else if(mode==='hd')next=await getHD();
    else if(mode==='compare'){
      [next,pair]=await Promise.all([getHD(),fetchPacked('t2')]);
      if(!sameGrid(next.meta,pair.meta))throw Error('T1 and T2 grids do not match');
    }else next=await fetchPacked(mode);
    if($('#mriQuality').value!==mode)return;
    compareVolume=pair;scanMode=mode;scan=next;standaloneMRI=mode==='uhd';
    $('.scan').classList.toggle('compare',!!pair);$('#scanPair').hidden=$('#scanAName').hidden=!pair;
    $('#mriRes').textContent=mode==='compare'?'• T1w + T2w / 1 mm':mode==='uhd'?'• ICBM 2009b · T1w / 0.5 mm':('• '+(mode==='t2'?'T2w':'T1w')+' / '+scan.meta.spacing[0]+' mm');
    $('#tissue').disabled=$('#deep').disabled=standaloneMRI;
    mriCaption();
    if(sectionRequest&&mode==='hd'){
      const {p,mm}=sectionRequest;sectionRequest=null;
      const pos=nearest(mm,scan.meta,dsi[p]);
      slicePos[p]=pointAt(scan.meta,p,pos);mriPoint=null;measure=null;
      setActive('#planes button',$(`#planes button[data-plane="${p}"]`));setPlane(p);
    }else setPlane(plane);
  }catch(e){if($('#mriQuality').value!==mode)return;label.textContent=tr('Не удалось загрузить этот объём. Сохранил прежнее изображение.','Could not load this volume; the previous image is retained.');$('#mriQuality').value=scanMode;console.error(e);}
}
$('#mriQuality').onchange=()=>{sectionRequest=null;switchMRI();};
function setPlane(p){plane=p;if(!scan)return;const i=dsi[p],d=scan.meta.shape[i],s=$('#slice');s.max=d-1;s.value=slicePos[p]===undefined?Math.floor(d/2):nearest(slicePos[p],scan.meta,i);drawSlice();}
$$('#planes button').forEach(b=>b.onclick=()=>{setActive('#planes button',b);setPlane(b.dataset.plane);});
$('#slice').oninput=()=>{const i=dsi[plane];slicePos[plane]=scan.meta.origin[i]+Number($('#slice').value)*scan.meta.spacing[i];if(mriPoint)mriPoint[i]=slicePos[plane];drawSlice();};
function rebuildDeep(){const s=$('#deep');s.replaceChildren();option(s,'0',tr('Без разметки','No structure overlay'));deep.forEach((r,i)=>{if(r)option(s,String(i),tr(r[0],r[1]));});s.value=String(deepSelected);$('#deepInfo').textContent=deepSelected?tr(deep[deepSelected][2],deep[deepSelected][3]):tr('Области из атласа DKT31.','Regions from the DKT31 atlas.');}
$('#deep').onchange=async e=>{
  deepSelected=+e.target.value;rebuildDeep();
  if(!deepSelected){mriPoint=null;drawSlice();return;}
  try{
    if(!deepMask||!deepIndex){const [a,b]=await Promise.all([getBytes('subcortical.bin'),fetch('subcortical.json').then(r=>r.json())]);if(a.length!==volumeSD.bytes.length)throw Error('Structure overlay shape mismatch');deepMask=a;deepIndex=b;}
    if(deepSelected)jumpToPeak(deepIndex[deepSelected],false);
  }catch{ $('#deepInfo').textContent=tr('Маска не загрузилась.','Mask could not load.'); }
};
$('#tissue').onchange=async e=>{
  const key=e.target.value, out=$('#tissueInfo');
  if(key==='none'){out.textContent='';drawSlice();return;}
  out.textContent=tr('Загрузка…','Loading…');
  try{const b=tissueCache[key]??await getBytes('tissue-'+key+'.bin');if(!scan||b.length!==volumeSD.bytes.length)throw Error('Wrong volume dimensions');tissueCache[key]=b;
    if(e.target.value===key){out.textContent=tr('Цвет ярче там, где вероятность этой ткани выше. Это карта шаблона, не диагноз.','Brighter color means higher tissue probability in the template. Not a diagnosis.');drawSlice();}
  }catch{if(e.target.value===key)out.textContent=tr('Слой не загрузился.','Overlay could not load.');}
};
$('#centerMRI').onclick=()=>{delete slicePos[plane];mriPoint=null;setPlane(plane);};
const pointAt=(meta,p,k)=>meta.origin[dsi[p]]+k*meta.spacing[dsi[p]];
const clamp=v=>Math.max(0,Math.min(255,v));
const planeNames={x:['Сагиттальная','Sagittal'],y:['Корональная','Coronal'],z:['Аксиальная','Axial']};
function planeKey(v,p,k){return [v.meta.origin.join(','),v.meta.spacing.join(','),p,k].join(':');}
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
  if(measure?.key===planeKey(v,p,k)){
    const pos=measure.points.map(q=>projectPixel(p,q.map((n,i)=>nearest(n,meta,i)),meta.shape));
    ctx.strokeStyle='#ffbd60';ctx.fillStyle='#ffbd60';ctx.lineWidth=Math.max(1,1.3/meta.spacing[0]);
    if(pos.length===2){ctx.beginPath();ctx.moveTo(pos[0][0]+.5,pos[0][1]+.5);ctx.lineTo(pos[1][0]+.5,pos[1][1]+.5);ctx.stroke();}
    for(const [x,y] of pos){ctx.beginPath();ctx.arc(x+.5,y+.5,2.6/meta.spacing[0],0,Math.PI*2);ctx.fill();}
  }
}
function drawSlice(){
  if(!scan)return;const {meta}=scan,k=+$('#slice').value;
  paintSlice($('#scan'),scan,plane,k);
  if(compareVolume)paintSlice($('#scanB'),compareVolume,plane,k);
  const pts=measure?.key===planeKey(scan,plane,k)?measure.points:[];
  $('#mriClearMeasure').hidden=!measure;
  $('#mriLength').textContent=pts.length===2?distanceMm(...pts).toFixed(1)+' '+tr('мм · по шаблону','mm · template distance'):measureOn?(pts.length?tr('Отметьте вторую точку.','Mark the second point.'):tr('Отметьте две точки на одном основном срезе.','Mark two points on one main slice.')):'';

  $('#sliceno').textContent=(k+1)+' / '+meta.shape[dsi[plane]]+' · '+pointAt(meta,plane,k).toFixed(1)+' '+tr('мм','mm');
  const axes=plane==='z'?'L ← · A ↑ · → R':plane==='y'?'L ← · S ↑ · → R':'P ← · S ↑ · → A';
  $('#directions').textContent=axes+(mriPoint?'   ·   MNI XYZ ['+mriPoint.map(x=>x.toFixed(1)).join(', ')+'] '+tr('мм','mm'):'');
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
for(const id of ['#scan','#scanB','#compA','#compB'])$(id).addEventListener('click',ev=>{
  if(!scan)return;const c=ev.currentTarget,r=c.getBoundingClientRect();
  const scale=Math.min(r.width/c.width,r.height/c.height);
  const x=Math.floor((ev.clientX-r.left-(r.width-c.width*scale)/2)/scale),y=Math.floor((ev.clientY-r.top-(r.height-c.height*scale)/2)/scale);
  if(x<0||y<0||x>=c.width||y>=c.height)return;
  const point=toWorld(coordsAt(c.dataset.plane,x,y,+c.dataset.slice,scan.meta.shape),scan.meta);
  if(measureOn){
    if(c.id!=='scan'&&c.id!=='scanB')return;
    const key=planeKey(scan,plane,+$('#slice').value);
    if(measure?.key!==key||measure.points.length===2)measure={key,points:[]};
    measure.points.push(point);drawSlice();return;
  }
  mriPoint=point;
  ['x','y','z'].forEach((p,i)=>slicePos[p]=mriPoint[i]);setPlane(plane);
});
$('#mriThree').onclick=e=>{linkedMRI=!linkedMRI;e.currentTarget.classList.toggle('active',linkedMRI);e.currentTarget.setAttribute('aria-pressed',linkedMRI);$('#mriComp').hidden=!linkedMRI;$('.scan').classList.toggle('linked',linkedMRI);drawSlice();};
$('#mriCenter').oninput=$('#mriWindow').oninput=drawSlice;
$('#mriDefault').onclick=()=>{$('#mriCenter').value=128;$('#mriWindow').value=255;drawSlice();};
$('#mriPNG').onclick=()=>{
  if(!scan)return;
  const left=$('#scan'),k=+$('#slice').value;
  let output=left;
  if(compareVolume){
    const right=$('#scanB'),x=left.width,y=left.height,scale=Math.max(1,Math.ceil(480/(2*x+8)));
    const f=document.createElement('canvas');f.width=(x*2+8)*scale;f.height=(y+34)*scale;
    const c=f.getContext('2d');c.scale(scale,scale);c.fillStyle='#091321';c.fillRect(0,0,x*2+8,y+34);c.imageSmoothingEnabled=false;
    c.drawImage(left,0,20);c.drawImage(right,x+8,20);c.fillStyle='#c9efe9';c.font='11px monospace';
    c.fillText('T1w · 1 mm',6,14);c.fillText('T2w · 1 mm',x+14,14);
    c.font='9px monospace';c.fillText('ICBM 2009c · '+plane.toUpperCase()+' = '+pointAt(scan.meta,plane,k).toFixed(1)+' mm',6,y+31);output=f;
  }
  const filename='NeuroLab-MRI-'+scanMode+'-'+plane+'-'+k+'.png';
  output.toBlob(blob=>{if(!blob)return;const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2500);},'image/png');
};
$('#mriRuler').onclick=e=>{measureOn=!measureOn;e.currentTarget.classList.toggle('active',measureOn);e.currentTarget.setAttribute('aria-pressed',String(measureOn));drawSlice();};
$('#mriClearMeasure').onclick=()=>{measure=null;drawSlice();};
function refreshTour(){
  const o=$('#mriStop');o.replaceChildren();
  stops.forEach(([id],i)=>option(o,String(i),(i+1)+' · '+tr(deep[id][0],deep[id][1])));
  o.value=String(tour);
  $('#mriTourText').textContent=tr(stops[tour][1],stops[tour][2]);
  $('#mriPrev').disabled=tour===0;$('#mriNext').disabled=tour===stops.length-1;
}
async function goTour(){
  if(!scan)return;
  if(scanMode==='uhd'||$('#mriQuality').value==='uhd'){
    $('#mriQuality').value='hd';await switchMRI();
    if(standaloneMRI)return;
  }
  const id=stops[tour][0];
  $('#deep').value=String(id);await $('#deep').onchange({target:$('#deep')});
  if(id===9||id===10)setActive('#planes button',$('#planes button[data-plane="y"]')),setPlane('y');
  if(id===8)setActive('#planes button',$('#planes button[data-plane="x"]')),setPlane('x');
}
$('#mriStop').onchange=e=>{tour=+e.target.value;refreshTour();};
$('#mriShow').onclick=goTour;
$('#mriPrev').onclick=()=>{tour=Math.max(0,tour-1);refreshTour();goTour();};
$('#mriNext').onclick=()=>{tour=Math.min(stops.length-1,tour+1);refreshTour();goTour();};
const NS='http://www.w3.org/2000/svg',svg=$('#circuit');
const add=(tag,attrs,p=svg)=>{const a=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))a.setAttribute(k,v);p.append(a);return a;};
const groups=[],nodes=[],links=[];
const center=g=>96+g*190;
const xy=i=>[center(i>>4)+(i%4-1.5)*22,84+(Math.floor((i%16)/4))*26];
for(let g=0;g<4;g++){
  const x=center(g);
  add('rect',{x:x-73,y:42,width:146,height:151,rx:14,fill:'#131f32',stroke:'#344861'});
  if(g<3)add('path',{d:'M'+(x+75)+' 119 h36 l-6 -5 m6 5 l-6 5',fill:'none',stroke:'#68aab0','stroke-width':2});
  const label=add('text',{x,y:218,'text-anchor':'middle',fill:'#e5efff','font-family':'system-ui','font-size':15});
  const value=add('text',{x,y:235,'text-anchor':'middle',fill:'#8debd9','font-family':'monospace','font-size':12});
  groups.push([label,value]);
}
for(const n of net.n)for(const e of n.edges){
  if(e.j>>4===n.g||n.i%3!==0)continue;const [x,y]=xy(n.i),[u,v]=xy(e.j);
  links.push({i:n.i,dt:e.dt,el:add('line',{x1:x,y1:y,x2:u,y2:v,stroke:'#8cf4e4','stroke-width':1.2,opacity:.025})});
}
for(const n of net.n){const [cx,cy]=xy(n.i);const c=add('circle',{cx,cy,r:5.7,fill:n.inhib?'#f2b27a':'#63cabc','fill-opacity':.53,stroke:'#1b334d','stroke-width':1.1});const label=add('title',{},c);label.textContent='Neuron '+(n.i+1);nodes.push(c);}
const labelsEN=['Input','Thalamus','Visual cortex','Association cortex'];
function updateLab(){
  $('#time').textContent=net.t+' '+tr('мс','ms');$('#total').textContent=tr('Спайки: ','Spikes: ')+net.total;
  $('#pause').disabled=!started;$('#pause').textContent=(running||!started)?tr('Пауза','Pause'):tr('Продолжить','Resume');
  for(let g=0;g<4;g++){groups[g][0].textContent=(lang==='ru'?names:labelsEN)[g];groups[g][1].textContent=net.spikeCounts[g];}
  nodes.forEach((c,i)=>{const n=net.n[i],age=net.t-n.last,hot=age<22;c.setAttribute('fill',hot?'#edffff':n.inhib?'#f2b27a':'#63cabc');c.setAttribute('fill-opacity',hot?1-age/49:.53);c.setAttribute('r',hot?7:5.7);});
  for(const l of links){const age=net.t-net.n[l.i].last;l.el.setAttribute('opacity',age<l.dt+13?.57:.025);}
  if(page!=='lab')return;
  const c=$('#trace'),w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
  const d=Math.min(2,window.devicePixelRatio);if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d);}
  const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);x.font='10px monospace';
  const y=v=>9+(35-Math.max(-90,Math.min(35,v)))*(h-23)/125;
  for(const v of [30,0,-40,-80]){x.strokeStyle='#2d405b';x.beginPath();x.moveTo(29,y(v));x.lineTo(w-3,y(v));x.stroke();x.fillStyle='#a8b7cc';x.fillText(String(v),1,y(v)+3);}
  x.strokeStyle='#78e5d5';x.lineWidth=1.5;x.beginPath();net.signal.forEach(({v},i)=>{const px=29+(240-net.signal.length+i)*(w-34)/239;i?x.lineTo(px,y(v)):x.moveTo(px,y(v));});x.stroke();
}
function params(){net.strength=+$('#strength').value;net.inhibition=+$('#inhibit').value;$('#strengthLabel').textContent=net.strength;$('#inhibitLabel').textContent=net.inhibition+'×';}
$('#strength').oninput=params;$('#inhibit').oninput=params;
$('#stim').onclick=()=>{net.pulse();running=true;started=true;updateLab();};
$('#pause').onclick=()=>{if(!started)return;running=!running;updateLab();};
$('#resetSim').onclick=()=>{net=new Network();net.onset=Infinity;running=false;started=false;params();updateLab();};
$('#export').onclick=()=>{const csv='time_ms,neuron_id,group\n'+net.spikes.map(({t,i,g})=>[t,i+1,labelsEN[g]].join(',')).join('\n');const a=document.createElement('a'),u=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.href=u;a.download='neuro-lab-spikes.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);};
let last=0, carry=0, paint=0;
function frame(t){if(last&&running&&page==='lab'){carry+=Math.min(66,t-last)*.13*(+$('#speed').value);while(carry>=1){net.step();carry--;}if(t-paint>32){updateLab();paint=t;}}last=t;requestAnimationFrame(frame);}
window.addEventListener('resize',()=>{if(page==='lab')updateLab();});
async function jumpToPeak(peak,fromResearch=true){pendingPeak=peak;if(fromResearch&&($('#mriQuality').value==='uhd'||standaloneMRI)){$('#mriQuality').value='hd';await switchMRI();}if(fromResearch&&deepSelected){deepSelected=0;rebuildDeep();}
  if(!scan){$('#tabs button[data-page="mri"]').click();return;}
  mriPoint=peak;
  ['x','y','z'].forEach((p,i)=>slicePos[p]=peak[i]);pendingPeak=null;
  $('#tabs button[data-page="mri"]').click();setActive('#planes button',$('#planes button[data-plane="z"]'));setPlane('z');
}
const research=createResearch({tr,jumpToPeak,visible:()=>page==='research'});
const plastic=createPlastic({tr,visible:()=>page==='plastic'});
const course=createCourse({tr,visible:()=>page==='courses'});

function openSection(key){$$('#tabs button').find(b=>b.dataset.page===key)?.click();}
const routeView=attachRoute({tr,open:openSection,visible:()=>page==='route'});
const dynamics=neuronLab({tr,visible:()=>page==='dynamics'});
function openAtlasMRI(p,mm){
  sectionRequest={p,mm};
  $('#mriQuality').value='hd';
  openSection('mri');
  if(scan)switchMRI();
}
const anatomy3d=createAnatomy({tr,visible:()=>page==='anatomy3d',showMRI:openAtlasMRI});
const effects=createEffects({tr,open:(key,group)=>{if(group&&key==='anatomy3d')anatomy3d.choose(group);openSection(key);}});
const eeg=createEEG({tr,jump:openSection});
const cells=createCells({tr,visible:()=>page==='cells'});
const practice=createPractice({lang:()=>lang,jump:openSection});
function syncHash(){const key=location.hash.slice(1);if(key&&key!==page)openSection(key);}
textLang();initBrain();requestAnimationFrame(frame);
window.addEventListener('hashchange',syncHash);
syncHash();
