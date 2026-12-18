from pathlib import Path
p=Path('dist/app.mjs');s=p.read_text()
s=s.replace("import {CanvasRenderer} from './software-render.mjs';","import {CanvasRenderer} from './software-render.mjs';\nimport {regions,lobes,tips,majority} from './regions.mjs';\nimport {createResearch} from './research.mjs';")
s=s.replace("const tr=(a,b)=>", """let selected='plain', selectedHemi=null, pendingPeak=null, mriPoint=null;
const tissueCache={}, tissueColors={GM:[235,125,124],WM:[108,221,222],CSF:[156,140,246]};
const tr=(a,b)=>""")
s=s.replace("updateLab();if(scan)drawSlice();","updateLab();rebuildRois();research.refresh();if(scan)drawSlice();")
s=s.replace("if(page==='lab')updateLab();\n});","if(page==='lab')updateLab();if(page==='research')research.draw();\n});",1)
s=s.replace("async function geom(file)", """function option(select,v,t){const o=document.createElement('option');o.value=v;o.textContent=t;select.append(o);}
function rebuildRois(){
  const s=$('#region');s.replaceChildren();
  option(s,'plain',tr('Без разметки','Unlabeled anatomy'));
  option(s,'lobes',tr('Доли и области: по цветам','Lobes and regions: colors'));
  regions.forEach((v,i)=>{if(v)option(s,String(i),v[lang==='ru'?0:1]);});s.value=selected;
  const r=regions[+selected];
  $('#roiInfo').textContent=r?(selectedHemi?tr(selectedHemi==='L'?'Слева. ':'Справа. ',selectedHemi==='L'?'Left. ':'Right. '):'')+(tips[+selected]?.[lang==='ru'?0:1]??(tr('Атласная область: ','Atlas region: ')+lobes[r[2]][lang==='ru'?0:1])):
       selected==='lobes'?Object.values(lobes).map(l=>l[lang==='ru'?0:1]).join(' · '):tr('Выберите область, либо щёлкните по коре.','Select an area, or click the cortex.');
  const leg=$('#lobeLegend');leg.hidden=selected!=='lobes';
  if(!leg.hidden){leg.replaceChildren();for(const l of Object.values(lobes)){const tag=document.createElement('span');const dot=document.createElement('i');dot.style.background=l[2];tag.append(dot,l[lang==='ru'?0:1]);leg.append(tag);}}
}
function chooseRegion(v,hemi=null){selected=v;selectedHemi=hemi;rebuildRois();if(brain)brain.color();}
$('#region').onchange=e=>chooseRegion(e.target.value);
async function getBytes(file){
  const res=await fetch(file);if(!res.ok)throw Error('Missing asset: '+file);return new Uint8Array(await res.arrayBuffer());
}
async function geom(file)""")
s=s.replace("const [left,right]=await Promise.all([geom('cortex-L.bin'),geom('cortex-R.bin')]);","""const [left,right,wl,wr,dl,dr]=await Promise.all([geom('cortex-L.bin'),geom('cortex-R.bin'),geom('white-L.bin'),geom('white-R.bin'),getBytes('dk-L.bin'),getBytes('dk-R.bin')]);
    if(dl.length!==10242||dr.length!==10242)throw Error('Atlas labels do not match the mesh');""")
s=s.replace("scene.add(lh,rh,new", """const meshes=[lh,rh], rois=[dl,dr], hemisphereNames=['L','R'], base=['#88afc6','#8e9dcf'];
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
    $('#surface').onchange=()=>{const p=$('#surface').value==='pial';lh.geometry=p?left:wl;rh.geometry=p?right:wr;renderer.domElement.dataset.layer=p?'pial':'white';color();};
    scene.add(lh,rh,new""")
s=s.replace("let yaw=-1.24,pitch=.38,zoom=1, ptrs=new Map(), gap=0, label=", "let yaw=-1.24,pitch=.38,zoom=1, ptrs=new Map(), gap=0, start=null, label=")
s=s.replace("ptrs.set(e.pointerId,[e.clientX,e.clientY]);mount.setPointerCapture", "if(ptrs.size===0)start=[e.clientX,e.clientY];else start=null;ptrs.set(e.pointerId,[e.clientX,e.clientY]);mount.setPointerCapture")
s=s.replace("['pointerup','pointercancel','lostpointercapture'].forEach", """const ray=new T.Raycaster();
    mount.addEventListener('pointerup',e=>{
      if(!start||ptrs.size!==1||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
      const r=mount.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),camera);
      const h=ray.intersectObjects(meshes.filter(m=>m.visible),false)[0];if(!h)return;
      const j=meshes.indexOf(h.object),a=rois[j],f=h.face,k=majority(a[f.a],a[f.b],a[f.c]);if(regions[k])chooseRegion(String(k),hemisphereNames[j]);
    });
    ['pointerup','pointercancel','lostpointercapture'].forEach""")
s=s.replace("brain={draw};draw();","brain={draw,color};renderer.domElement.dataset.layer='pial';color();")
s=s.replace("scan={meta,bytes};$('#loadingMRI').hidden=true;setPlane(plane);","scan={meta,bytes};$('#loadingMRI').hidden=true;setPlane(plane);if(pendingPeak)jumpToPeak(pendingPeak);")
s=s.replace("$('#slice').oninput=()=>{slicePos[plane]=Number($('#slice').value);drawSlice();};","""$('#slice').oninput=()=>{slicePos[plane]=Number($('#slice').value);drawSlice();};
$('#tissue').onchange=async e=>{
  const key=e.target.value, out=$('#tissueInfo');
  if(key==='none'){out.textContent='';drawSlice();return;}
  out.textContent=tr('Загрузка…','Loading…');
  try{const b=tissueCache[key]??await getBytes('tissue-'+key+'.bin');if(!scan||b.length!==scan.bytes.length)throw Error('Wrong volume dimensions');tissueCache[key]=b;
    if(e.target.value===key){out.textContent=tr('Цвет ярче там, где вероятность этой ткани выше. Это карта шаблона, не диагноз.','Brighter color means higher tissue probability in the template. Not a diagnosis.');drawSlice();}
  }catch{if(e.target.value===key)out.textContent=tr('Слой не загрузился.','Overlay could not load.');}
};""")
s=s.replace("const ctx=c.getContext('2d'),im=ctx.createImageData(w,h);","const ctx=c.getContext('2d'),im=ctx.createImageData(w,h),kT=$('#tissue').value;const tissue=tissueCache[kT],tColor=tissueColors[kT];")
s=s.replace("const value=bytes[x+X*(y+Y*z)],i=4*(row*w+col);\n    im.data.set([value,value,value,255],i);","const idx=x+X*(y+Y*z), value=bytes[idx],i=4*(row*w+col),a=tissue?(tissue[idx]/255)*.72:0;\n    for(let b=0;b<3;b++)im.data[i+b]=a?value*(1-a)+tColor[b]*a:value;im.data[i+3]=255;")
s=s.replace("ctx.putImageData(im,0,0);","""ctx.putImageData(im,0,0);
  if(mriPoint&&mriPoint[dsi[plane]]===k){
    const [x,y,z]=mriPoint;
    const [cx,cy]=plane==='z'?[x,Y-1-y]:plane==='y'?[x,Z-1-z]:[y,Z-1-z];
    ctx.strokeStyle='#ffcf80';ctx.lineWidth=.55;
    ctx.beginPath();ctx.moveTo(cx-7,cy+.5);ctx.lineTo(cx+7,cy+.5);ctx.moveTo(cx+.5,cy-7);ctx.lineTo(cx+.5,cy+7);ctx.stroke();
    ctx.beginPath();ctx.arc(cx+.5,cy+.5,2.4,0,2*Math.PI);ctx.stroke();
  }""")
s=s.replace("textLang();initBrain();requestAnimationFrame(frame);","""function jumpToPeak(peak){pendingPeak=peak;
  if(!scan){$('#tabs button[data-page="mri"]').click();return;}
  mriPoint=peak.map((x,i)=>Math.max(0,Math.min(scan.meta.shape[i]-1,Math.round((x-scan.meta.origin[i])/scan.meta.spacing[i]))));
  ['x','y','z'].forEach((p,i)=>slicePos[p]=mriPoint[i]);pendingPeak=null;
  $('#tabs button[data-page="mri"]').click();setActive('#planes button',$('#planes button[data-plane="z"]'));setPlane('z');
}
const research=createResearch({tr,jumpToPeak,visible:()=>page==='research'});
textLang();initBrain();requestAnimationFrame(frame);""")
p.write_text(s)
p=Path('dist/index.html');s=p.read_text().replace('id="roiInfo" aria-live="polite"></p>','id="roiInfo" aria-live="polite"></p><div id="lobeLegend" hidden></div>');p.write_text(s)
