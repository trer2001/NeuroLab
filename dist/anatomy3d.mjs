import * as T from './three.mjs';
import {CanvasRenderer} from './software-render.mjs';
import {deep} from './functions.mjs';
import {directions,toMNI,clipSurface} from './atlas-cuts.mjs';
export function meshBinary(rb){
  const d=new DataView(rb),nv=d.getUint32(0,true),ni=d.getUint32(4,true);
  if(!nv||ni%3||8+12*nv+4*ni!==rb.byteLength)throw Error('Invalid 3D atlas mesh');
  return {positions:new Float32Array(rb,8,nv*3),indices:new Uint32Array(rb,8+nv*12,ni)};
}
export function createAnatomy({tr,visible,showMRI}){
  const $=id=>document.getElementById(id),root=$('anatomyMount');
  let renderer=null,camera,scene,models=[],pending=false,ready=false,focus=9,mode='inside',yaw=-1.05,pitch=.30,zoom=1,drag=null,paintPending=false;
  const target=new T.Vector3(0,8,17),ray=new T.Raycaster(),uv=new T.Vector2();
  const overlay=$('anatomyOverlay'),oc=overlay.getContext('2d'),proj=new T.Vector3();
  let selectedHit=null,axis='y',slice=-20,side=-1,lastCut='',cutEdge=[],cutRAF=false;
  const modeNames={x:['Сагиттальная','Sagittal'],y:['Корональная','Coronal'],z:['Аксиальная','Axial']};
  function cutUI(){
    const d=directions[axis],input=$('anatomyPosition');
    input.min=d.min;input.max=d.max;input.value=String(slice);
    $('anatomyCutBox').hidden=mode!=='cut';
    $('anatomyCutMode').setAttribute('aria-pressed',String(mode==='cut'));
    $('anatomyCutValue').textContent=axis.toUpperCase()+' = '+slice+' '+tr('мм','mm');
    $('anatomySide').textContent=side<0?tr('Оставлена сторона ниже координаты','Keeping the lower-coordinate side'):tr('Оставлена сторона выше координаты','Keeping the higher-coordinate side');
  }
  function fromData(data){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(data.positions,3));
    g.setAttribute('normal',new T.BufferAttribute(data.normals,3));
    g.setIndex(new T.BufferAttribute(data.indices,1));
    return g;
  }
  function realCut(){
    cutRAF=false;if(!ready||mode!=='cut')return;
    if(lastCut!==[axis,slice,side].join(':')){
      lastCut=[axis,slice,side].join(':');
      const d=directions[axis];cutEdge=[];
      for(const a of models){
        if(a.cutGeo&&a.cutGeo!==a.original)a.cutGeo.dispose();
        const g=a.original;
        const data=clipSurface(g.attributes.position.array,g.index.array,g.attributes.normal.array,d.index,d.sign*slice,side*d.sign);
        a.cutGeo=!data?null:data.unchanged?g:fromData(data);
        if(data?.edges.length)cutEdge.push({id:a.id,edges:data.edges,color:a.color});
      }
    }
    apply();
  }
  function scheduleCut(){if(!cutRAF){cutRAF=true;requestAnimationFrame(realCut);}}
  function orient(kind){
    if(kind==='front'){yaw=0;pitch=.03;}
    if(kind==='side'){yaw=-Math.PI/2;pitch=.07;}
    if(kind==='top'){yaw=0;pitch=1.53;}
    schedule();
  }
  function faceCut(){
    const d=directions[axis],removed=-side*d.sign;
    if(d.index===0){yaw=removed*Math.PI/2;pitch=.13;}
    if(d.index===1){yaw=0;pitch=removed*1.50;}
    if(d.index===2){yaw=removed>0?.23:Math.PI-.23;pitch=.16;}
  }
  function sectionOverlay(w,h){
    const d=Math.min(window.devicePixelRatio||1,1.8);
    if(overlay.width!==Math.round(w*d)||overlay.height!==Math.round(h*d)){overlay.width=Math.round(w*d);overlay.height=Math.round(h*d);}
    oc.setTransform(d,0,0,d,0,0);oc.clearRect(0,0,w,h);
    const get=(x,y,z)=>{proj.set(x,y,z).project(camera);return [(proj.x+1)*w/2,(1-proj.y)*h/2];};
    if(mode==='cut'&&$('anatomyEdge').checked){
      oc.lineWidth=1.0;oc.lineCap='round';
      for(const {id,edges,color} of cutEdge){
        oc.globalAlpha=id===0?.85:id===focus?1:.64;oc.strokeStyle=id===0?'#99b6d2':id===focus?'#9bffe6':color;oc.beginPath();
        for(let i=0;i<edges.length;i+=6){
          const a=get(edges[i],edges[i+1],edges[i+2]),b=get(edges[i+3],edges[i+4],edges[i+5]);
          oc.moveTo(...a);oc.lineTo(...b);
        }
        oc.stroke();
      }
    }
    oc.globalAlpha=1;
    if(selectedHit&&mode!=='shell'&&(mode!=='cut'||side*(selectedHit.mni['xyz'.indexOf(axis)]-slice)>=-1e-5)){
      const q=get(...selectedHit.xyz);oc.beginPath();oc.arc(q[0],q[1],5,0,Math.PI*2);oc.strokeStyle='#ffdc99';oc.lineWidth=1.6;oc.stroke();
    }
  }
  function opt(id,label){return new Option(label,String(id));}
  function refresh(){
    $('anatomyStructure').replaceChildren(...deep.flatMap((d,i)=>d?[opt(i,tr(d[0],d[1]))]:[]));
    $('anatomyStructure').value=String(focus);
    $('anatomyNote').textContent=tr(deep[focus][2],deep[focus][3]);
    $('anatomyStructure').disabled=mode==='shell';
    $('anatomyInside').setAttribute('aria-pressed',String(mode==='inside'));
    $('anatomyShell').setAttribute('aria-pressed',String(mode==='shell'));
    $('anatomyFocus').setAttribute('aria-pressed',String(mode==='focus'));
    $('anatomyPicked').textContent=selectedHit?
      tr('Точка на поверхности','Surface point')+' · MNI ['+selectedHit.mni.map(x=>x.toFixed(1)).join(', ')+'] '+tr('мм','mm'):
      tr('Нажмите на структуру для выбора и координат.','Click a structure to select it and read coordinates.');
    cutUI();
  }
  function draw(){
    paintPending=false;
    if(!renderer||!visible()||!root.clientWidth||!root.clientHeight)return;
    const w=root.clientWidth,h=root.clientHeight;
    camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
    const dist=(mode==='focus'?198:324)/zoom,c=Math.cos(pitch);
    const o=mode==='focus'?models.find(m=>m.id===focus):null;
    const t=o?.center??target;
    camera.position.set(t.x+Math.sin(yaw)*c*dist,t.y+Math.sin(pitch)*dist,t.z+Math.cos(yaw)*c*dist);
    camera.lookAt(t);
    renderer.render(scene,camera);sectionOverlay(w,h);
  }
  function schedule(){if(!paintPending){paintPending=true;requestAnimationFrame(draw);}}
  function apply(){
    if(!ready){refresh();return;}
    let v=0,f=0;
    for(const a of models){
      const cut=mode==='cut',show=mode==='shell'?a.id===0:mode==='focus'?a.id===focus:cut?!!a.cutGeo&&(a.id!==0||$('anatomyEnvelope').checked):a.id!==0;
      a.mesh.geometry=cut&&a.cutGeo?a.cutGeo:a.original;
      a.mesh.visible=show;
      const alpha=cut&&a.id===0?.29:1;
      a.mesh.material.opacity=alpha;if(a.mesh.material.transparent!==(alpha!==1)){a.mesh.material.transparent=alpha!==1;a.mesh.material.needsUpdate=true;}a.mesh.material.depthWrite=alpha===1;
      a.mesh.userData.previewAlpha=alpha;
      const col=a.id===focus?'#58efd1':a.color;
      a.mesh.material.color.set(col);a.mesh.userData.flatColor=col;
      if(show){v+=a.mesh.geometry.attributes.position.count;f+=a.mesh.geometry.index.count/3;}
    }
    $('anatomyCount').textContent=v.toLocaleString(document.documentElement.lang)+' '+tr('вершин','vertices')+' · '+f.toLocaleString(document.documentElement.lang)+' '+tr('треугольников','triangles');
    refresh();schedule();
  }
  function choose(id){if(!deep[id])return;focus=+id;mode='focus';zoom=1.5;apply();}
  async function init(){
    if(ready){apply();return;}if(pending)return;pending=true;
    $('anatomyStatus').textContent=tr('Загрузка 13 поверхностей из Blender…','Loading 13 surfaces exported from Blender…');
    try{
      const data=await fetch('atlas3d.json');if(!data.ok)throw Error('Missing 3D index');
      const rows=await data.json();
      const resolved=await Promise.all(rows.map(async a=>{
        const rb=await fetch(a.file);if(!rb.ok)throw Error('Missing 3D mesh');
        const {positions,indices}=meshBinary(await rb.arrayBuffer());if(positions.length!==a.vertices*3||indices.length!==a.triangles*3)throw Error('Mesh length does not match');
        const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));g.setIndex(new T.BufferAttribute(indices,1));g.computeVertexNormals();g.computeBoundingBox();
        const material=new T.MeshStandardMaterial({color:a.color,roughness:.65,metalness:.04,side:T.DoubleSide});
        const mesh=new T.Mesh(g,material);mesh.userData.flatColor=a.color;mesh.userData.atlasId=a.id;
        return {...a,mesh,original:g,center:g.boundingBox.getCenter(new T.Vector3())};
      }));
      const c=document.createElement('canvas'),gl=c.getContext('webgl2',{alpha:true,antialias:true});
      if(gl)try{renderer=new T.WebGLRenderer({canvas:c,context:gl,alpha:true,antialias:true});}catch{renderer=null;}
      if(!renderer)renderer=new CanvasRenderer();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));renderer.setClearColor(0,0);
      renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
      scene=new T.Scene();camera=new T.PerspectiveCamera(36,1,.1,1100);
      scene.add(...resolved.map(a=>a.mesh),new T.HemisphereLight(0xddedff,0x2a233e,1.55));
      for(const [color,power,x,y,z] of [[0xb7d8ff,1.8,-90,105,135],[0x9d8aff,1.55,55,18,-110],[0xffd0ad,.79,110,35,12]]){
        const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);
      }
      root.replaceChildren(renderer.domElement);
      renderer.domElement.tabIndex=0;
      renderer.domElement.setAttribute('aria-label','Atlas 3D surface');
      renderer.domElement.onkeydown=e=>{
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;e.preventDefault();
        if(e.key==='ArrowLeft')yaw-=.18;if(e.key==='ArrowRight')yaw+=.18;if(e.key==='ArrowUp')pitch+=.18;if(e.key==='ArrowDown')pitch-=.18;
        if(e.key==='+')zoomBy(1.2);if(e.key==='-')zoomBy(.83);pitch=Math.max(-1.51,Math.min(1.51,pitch));schedule();
      };
      models=resolved;ready=true;$('anatomyStatus').textContent='';
      $('anatomyBackend').textContent=gl&&!(renderer instanceof CanvasRenderer)?'THREE.JS · WEBGL':'THREE.JS · CANVAS';
      if(mode==='cut')realCut();else apply();
    }catch(e){$('anatomyStatus').textContent=tr('3D не загрузилось. Проверьте соединение и откройте вкладку ещё раз.','3D data unavailable. Check your connection and reopen this tab.');console.error(e);}
    finally{pending=false;}
  }
  function zoomBy(n){zoom=Math.max(.65,Math.min(3.1,zoom*n));schedule();}
  root.onpointerdown=e=>{if(e.button!==0)return;drag=[e.clientX,e.clientY,e.clientX,e.clientY];root.setPointerCapture(e.pointerId);};
  root.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.009;pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-drag[1])*.009));drag[0]=e.clientX;drag[1]=e.clientY;schedule();};
  root.onpointerup=e=>{
    if(drag&&Math.hypot(e.clientX-drag[2],e.clientY-drag[3])<=5&&ready&&mode!=='shell'){
      const r=root.getBoundingClientRect();
      uv.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);
      scene.updateMatrixWorld(true);camera.updateMatrixWorld();
      ray.setFromCamera(uv,camera);
      const h=ray.intersectObjects(models.filter(a=>a.id!==0&&a.mesh.visible).map(a=>a.mesh),false)[0];
      if(h){
        focus=h.object.userData.atlasId;
        selectedHit={xyz:h.point.toArray(),mni:toMNI(h.point.x,h.point.y,h.point.z)};
      }else selectedHit=null;
      apply();
    }
    drag=null;
  };
  root.onpointercancel=()=>{drag=null;};
  root.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.001));},{passive:false});
  $('anatomyPlus').onclick=()=>zoomBy(1.2);$('anatomyMinus').onclick=()=>zoomBy(.83);
  $('anatomyReset').onclick=()=>{yaw=-1.05;pitch=.30;zoom=mode==='focus'?1.5:1;selectedHit=null;apply();};
  for(const [id,value] of [['anatomyInside','inside'],['anatomyShell','shell'],['anatomyFocus','focus']])$(id).onclick=()=>{mode=value;zoom=value==='focus'?1.5:1;selectedHit=null;apply();};
  $('anatomyStructure').onchange=e=>{focus=+e.target.value;selectedHit=null;apply();};
  for(const [id,value] of [['anatomyFront','front'],['anatomySideView','side'],['anatomyTop','top']])$(id).onclick=()=>orient(value);
  $('anatomyCutMode').onclick=()=>{mode='cut';zoom=1;selectedHit=null;faceCut();realCut();};
  $('anatomyPlane').onchange=e=>{axis=e.target.value;slice=directions[axis].home;selectedHit=null;faceCut();cutUI();scheduleCut();};
  $('anatomyPosition').oninput=e=>{slice=+e.target.value;cutUI();scheduleCut();};
  $('anatomyFlip').onclick=()=>{side=-side;faceCut();cutUI();scheduleCut();};
  $('anatomyEnvelope').onchange=apply;$('anatomyEdge').onchange=schedule;
  $('anatomyMRI').onclick=()=>showMRI(axis,slice);

  new ResizeObserver(schedule).observe(root);refresh();return {init,choose,refresh:apply};
}
