import {unpackSkeleton,buildHypothesis} from './cells-model.mjs';
import {buildAtlasGraph} from './population-model.mjs';
const col={'E':'#8ef0d2','I':'#ffc268','G':'#b59dff','1':'#ffdba2','2':'#ff9b88','3':'#73e3cf','4':'#81adfc'};
export function createCells({tr,visible}){
  const $=id=>document.getElementById(id),canvas=$('cellPlot'),ctx=canvas.getContext('2d');
  let ready=false,catalog=[],measured=null,guess=null,mode='real',urlID='',req=0,yaw=-.48,pitch=.29,zoom=1,selected=-1,drag=null,projection=null;
  let atlasData=null, atlasOutline=null,pop=null,atlasFetch=null;
  const settings={guess:{seed:42,n:360,lambda:85,base:.18,glia:.30},atlas:{seed:42,n:1800,lambda:12,base:.18,glia:.30}};
  const current=()=>mode==='atlas'?pop:guess;
  async function loadAtlas(){
    if(atlasData)return atlasData;
    if(!atlasFetch)atlasFetch=Promise.all(['mri.json','tissue-GM.bin','tissue-WM.bin','tissue-CSF.bin','mni-outline.bin'].map(async f=>{
      const r=await fetch(f);if(!r.ok)throw Error('Missing atlas asset '+f);
      return f.endsWith('.json')?await r.json():await r.arrayBuffer();
    })).then(([meta,g,w,c,o])=>{
      atlasOutline=new Int16Array(o);
      return atlasData={meta,gray:new Uint8Array(g),white:new Uint8Array(w),csf:new Uint8Array(c)};
    }).finally(()=>{atlasFetch=null;});
    return atlasFetch;
  }
  const say=(id,v)=>{$(id).textContent=v;};
  function params(){
    return {seed:Math.min(99999,Math.max(1,Math.floor(+$('cellSeed').value)||42)),n:+$('cellN').value,lambda:+$('cellLambda').value,base:+$('cellP').value,glia:+$('cellG').value};
  }
  function displayParams(){
    const a=params();
    for(const [id,v] of [['cellNValue',a.n],['cellLambdaValue',a.lambda+(mode==='atlas'?' mm':' μm')],['cellPValue',a.base.toFixed(2)],['cellGValue',Math.round(a.glia*100)+'%']])say(id,v);
  }
  function summarize(){
    const num=v=>v.toLocaleString(document.documentElement.lang);
    if(mode==='real'){
      say('cellStats',measured?('ID '+measured.id+' · '+num(measured.n)+' '+tr('узлов','nodes')+' · '+measured.components+' '+tr('компонентов SWC','SWC components')):'');
      if(selected>=0&&measured){const a=selected*4;say('cellSelected','XYZ ['+Array.from(measured.xyzr.subarray(a,a+3)).map(x=>x.toFixed(1)).join(', ')+'] · '+tr('код SWC','SWC code')+' '+measured.types[selected]);}
      else say('cellSelected',tr('Щёлкните по скелету, чтобы прочитать координаты узла в исходной системе.','Click the trace to read a node in source coordinates.'));
    }else{
      const m=current(),atlas=mode==='atlas',noun=atlas?tr('модельных узлов','model proxies'):tr('клеток','cells');
      say('cellStats',m?(num(m.n)+' '+noun+' · '+num(m.edges.length)+' '+tr('направленных связей','directed edges')+' · '+(100*m.density).toFixed(2)+'% '+(atlas?tr('пар нейронных узлов','of neural proxy pairs'):tr('пар нейронов','of neuron pairs'))):'');
      const n=m?.nodes[selected];
      say('cellSelected',n?('#'+(n.id+1)+' · '+(atlas?'XYZ ['+[n.x,n.y,n.z].map(x=>x.toFixed(1)).join(', ')+'] mm · ':'')+({E:atlas?tr('возбуждающий узел','excitatory proxy'):tr('возбуждающий нейрон','excitatory neuron'),I:atlas?tr('тормозный узел','inhibitory proxy'):tr('тормозный нейрон','inhibitory neuron'),G:tr('глия','glia')})[n.type]+' · '+tr('исходящих: ','outgoing: ')+m.degree[n.id]):atlas?tr('Контур атласа 2009c. Выберите точку, чтобы увидеть координаты и её рёбра.','2009c atlas outline. Select a point to see its coordinates and edges.'):tr('Блок 500 × 500 × 500 мкм. Щёлкните клетку, чтобы выделить её связи.','500 × 500 × 500 μm block. Click a cell to highlight its links.'));
    }
  }
  function reset(){yaw=-.48;pitch=.29;zoom=1;selected=-1;}
  async function makeGuess(){
    const p=params(),kind=mode;if(kind==='real')return;
    $('cellSeed').value=String(p.seed);settings[kind]=p;selected=-1;displayParams();
    if(kind==='atlas'){
      say('cellStatus',tr('Загрузка карт тканей…','Loading tissue maps…'));
      try{
        const data=await loadAtlas();if(mode!==kind)return;
        pop=buildAtlasGraph(data,p);
      }catch{if(mode===kind)say('cellStatus',tr('Карты тканей не загрузились.','Could not load the tissue maps.'));return;}
    }else guess=buildHypothesis(p);
    say('cellStatus','');summarize();draw();
  }
  async function pickCell(id){
    const row=catalog.find(c=>c.id===id);if(!row)return;
    const token=++req;urlID=id;
    say('cellStatus',tr('Загрузка скелета H01…','Loading H01 skeleton…'));
    try{
      const r=await fetch('h01/'+row.file);if(!r.ok||!r.body)throw Error('Skeleton unavailable');
      const model=unpackSkeleton(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
      if(model.n!==row.nodes)throw Error('Unexpected skeleton size');
      if(token!==req)return;
      const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
      for(let j=0;j<model.n;j++)for(let d=0;d<3;d++){const v=model.xyzr[j*4+d];bounds[d]=Math.min(bounds[d],v);bounds[d+3]=Math.max(bounds[d+3],v);}
      measured={...row,...model,center:bounds.slice(0,3).map((v,d)=>(v+bounds[d+3])/2),extent:Math.hypot(...bounds.slice(0,3).map((v,d)=>bounds[d+3]-v))};
      if(mode==='real'){reset();say('cellStatus','');summarize();draw();}
    }catch{if(token===req&&mode==='real')say('cellStatus',tr('Скелет не загрузился. Предыдущий показан с его собственным ID.','Skeleton could not load. The previous trace retains its own ID.'));}
  }
  async function init(){
    if(!ready){ready=true;
      try{
        const r=await fetch('h01/index.json');if(!r.ok)throw Error('Catalog unavailable');catalog=await r.json();
        $('cellPick').replaceChildren(...catalog.map(c=>new Option('H01 '+c.id+' · '+c.nodes.toLocaleString(),c.id)));
        // Start on a medium trace so opening its view is fast even on a phone.
        const first=catalog.find(c=>c.nodes>=14000&&c.nodes<=20000)??catalog[0];
        $('cellPick').value=first.id;await pickCell(first.id);
      }catch{say('cellStatus',tr('Каталог H01 не загрузился.','Could not load the H01 catalog.'));}
    }
    draw();
  }
  function draw(){
    if(!visible()||!ctx)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const src=mode==='real'?measured:current();if(!src){projection=null;return;}
    const real=mode==='real',atlas=mode==='atlas',C=real?src.center:atlas?[0,16,10]:[250,250,250],scale=Math.min(w,h)*.86*zoom/(real?Math.max(1,src.extent):atlas?215:760);
    const ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(pitch),sb=Math.sin(pitch);
    function rot(A,B,D){
      const x=A-C[0],y=B-C[1],z=D-C[2], b=-x*sa+z*ca;
      return [w/2+scale*(x*ca+z*sa),h/2-scale*(y*cb-b*sb),y*sb+b*cb];
    }
    const world=(x,y,z)=>atlas?rot(x,z,-y):rot(x,y,z);
    const N=src.n, XY=new Float32Array(N*2);projection={XY,N};
    for(let i=0;i<N;i++){const k=i*4,a=real?rot(src.xyzr[k],src.xyzr[k+1],src.xyzr[k+2]):world(src.nodes[i].x,src.nodes[i].y,src.nodes[i].z);XY[2*i]=a[0];XY[2*i+1]=a[1];}
    if(real){
      const paths=new Map();
      for(let i=0;i<N;i++){const p=src.parents[i];if(p<0)continue;
        const t=src.types[i],c=col[String(t)]??'#abbad3';
        let path=paths.get(c);if(!path)paths.set(c,path=new Path2D());
        path.moveTo(XY[2*p],XY[2*p+1]);path.lineTo(XY[2*i],XY[2*i+1]);
      }
      ctx.lineWidth=.85;ctx.lineCap='round';for(const [c,p] of paths){ctx.strokeStyle=c;ctx.stroke(p);}
    }else{
      if(atlas&&atlasOutline){
        ctx.fillStyle='#7794c650';
        for(let i=0;i<atlasOutline.length;i+=3){const q=world(atlasOutline[i]/2,atlasOutline[i+1]/2,atlasOutline[i+2]/2);ctx.fillRect(q[0],q[1],1.3,1.3);}
      }
      const frame=new Path2D();
      for(let i=0;!atlas&&i<8;i++)for(let bit=1;bit<=4;bit*=2)if(!(i&bit)){
        const q=i|bit,F=j=>rot((j&1)*500,((j>>1)&1)*500,((j>>2)&1)*500);
        const a=F(i),b=F(q);frame.moveTo(a[0],a[1]);frame.lineTo(b[0],b[1]);
      }
      ctx.strokeStyle='#4b6182';ctx.lineWidth=1;ctx.stroke(frame);
      if($('cellEdges').checked){
        const p=new Path2D(),focused=new Path2D();
        const stride=Math.max(1,Math.ceil(src.edges.length/7000));
        src.edges.forEach(([a,b],i)=>{const hit=selected===a||selected===b;
          if(!hit&&(selected>=0||i%stride))return;
          const path=hit?focused:p;path.moveTo(XY[2*a],XY[2*a+1]);path.lineTo(XY[2*b],XY[2*b+1]);});
        ctx.strokeStyle='#86b0f232';ctx.stroke(p);ctx.strokeStyle='#ffe598';ctx.stroke(focused);
      }
      for(let i=0;i<N;i++){const a=src.nodes[i];ctx.fillStyle=col[a.type];ctx.globalAlpha=(selected<0||selected===i)?1:.69;ctx.beginPath();ctx.arc(XY[i*2],XY[i*2+1],a.type==='G'?(atlas?1.5:2.1):(atlas?1.9:2.6),0,6.284);ctx.fill();}
      ctx.globalAlpha=1;
    }
    if(selected>=0&&selected<N){ctx.strokeStyle='#fff3b6';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(XY[2*selected],XY[2*selected+1],7,0,6.284);ctx.stroke();}
  }
  canvas.onpointerdown=e=>{if(e.button!==0)return;drag=[e.clientX,e.clientY,e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.009;pitch+=(e.clientY-drag[1])*.009;drag[0]=e.clientX;drag[1]=e.clientY;draw();};
  canvas.onpointerup=e=>{
    if(drag&&projection&&Math.hypot(e.clientX-drag[2],e.clientY-drag[3])<5){
      const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top,{N,XY}=projection;
      let best=12*12;selected=-1;
      for(let i=0;i<N;i++){const q=(XY[i*2]-x)**2+(XY[i*2+1]-y)**2;if(q<best){best=q;selected=i;}}
      summarize();draw();
    }drag=null;
  };
  canvas.onpointercancel=()=>{drag=null;};
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.4,Math.min(8,zoom*Math.exp(-e.deltaY*.001)));draw();},{passive:false});
  function changeZoom(r){zoom=Math.max(.4,Math.min(8,zoom*r));draw();}
  $('cellPlus').onclick=()=>changeZoom(1.25);$('cellMinus').onclick=()=>changeZoom(.8);
  $('cellReset').onclick=()=>{reset();summarize();draw();};
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;e.preventDefault();
    if(e.key==='ArrowLeft')yaw-=.18;if(e.key==='ArrowRight')yaw+=.18;if(e.key==='ArrowUp')pitch+=.18;if(e.key==='ArrowDown')pitch-=.18;
    if(e.key==='+')changeZoom(1.25);if(e.key==='-')changeZoom(.8);draw();
  };
  $('cellMode').onchange=e=>{
    if(mode!=='real')settings[mode]=params();
    mode=e.target.value;const real=mode==='real',atlas=mode==='atlas';
    $('cellReal').hidden=!real;$('cellGuess').hidden=real;reset();
    $('cellBlockText').hidden=$('cellBlockRule').hidden=atlas;
    $('cellAtlasText').hidden=$('cellAtlasRule').hidden=!atlas;
    if(!real){
      const p=settings[mode];
      Object.assign($('cellN'),{min:'60',max:atlas?'2500':'900',step:atlas?'10':'10',value:String(p.n)});
      Object.assign($('cellLambda'),{min:atlas?'1':'15',max:atlas?'40':'225',step:'1',value:String(p.lambda)});
      $('cellSeed').value=String(p.seed);$('cellP').value=String(p.base);$('cellG').value=String(p.glia);
    }
    say('cellStatus','');if(!real&&!current())makeGuess();if(real&&!measured&&urlID)pickCell(urlID);
    refresh();
  };
  $('cellPick').onchange=e=>pickCell(e.target.value);
  $('cellRun').onclick=makeGuess;$('cellEdges').onchange=draw;
  for(const id of ['cellN','cellLambda','cellP','cellG','cellSeed'])$(id).oninput=()=>{displayParams();say('cellStatus',tr('Параметры изменены. Пересчитайте модель.','Parameters changed. Recompute the model.'));};
  $('cellExport').onclick=()=>{
    const m=current();if(!m)return;
    const b=new Blob([JSON.stringify(m,null,2)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');
    a.href=u;a.download='NeuroLab-'+(mode==='atlas'?'atlas-proxies':'synthetic-block')+'-'+m.seed+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);
  };
  new ResizeObserver(draw).observe(canvas);
  function refresh(){displayParams();say('cellNLabel',mode==='atlas'?tr('МОДЕЛЬНЫХ УЗЛОВ','MODEL PROXIES'):tr('КЛЕТОК','CELLS'));say('cellBadge',mode==='real'?tr('ЭЛЕКТРОННАЯ МИКРОСКОПИЯ · H01','ELECTRON MICROSCOPY · H01'):tr('РАСЧЁТ · НЕ ИЗМЕРЕНИЕ','SIMULATION · NOT MEASUREMENT'));summarize();draw();}
  refresh();return {init,refresh};
}
