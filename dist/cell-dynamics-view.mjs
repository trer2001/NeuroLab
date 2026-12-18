import {growCell,simulateCell,trainSurrogate,traceCsv} from './cell-dynamics.mjs';
import {Vector3,PerspectiveCamera} from './three.mjs';
const col=['#7ff0cf','#ffae69','#ac9afe'];
const ns='http://www.w3.org/2000/svg';
function S(tag,props={},txt){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(props))el.setAttribute(k,v);if(txt!==undefined)el.textContent=txt;return el;}
function download(name,data,type){
  const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2200);
}
export function neuronLab({tr,visible}){
  const $=id=>document.getElementById(id),canvas=$('dynamicCanvas'),ctx=canvas.getContext('2d');
  let cell=null,result=null,surrogate=null,frame=0,probe=0,mode='voltage',yaw=-.34,pitch=.34,zoom=1,drag=null,coords=[],play=false,last=0,elapsed=0,runTag=0;
  const camera=new PerspectiveCamera(35,1,.1,1800);
  const target=new Vector3(0,20,0),point=new Vector3();
  const say=(id,s)=>{$(id).textContent=s;};
  const fm=(n,d=1)=>n.toLocaleString(document.documentElement.lang,{maximumFractionDigits:d});
  function knob(){
    say('dynAmpValue',fm(+$('dynAmp').value,0));say('dynNaValue',fm(+$('dynNa').value,2)+'×');say('dynKValue',fm(+$('dynK').value,1)+' mM');
  }
  function params(){
    return {amp:+$('dynAmp').value,na:+$('dynNa').value,kOut:+$('dynK').value,input:$('dynInput').value};
  }
  function meta(){
    if(!result)return;
    const r=result,p=r.parameters;
    say('dynMeta',cell.nodes.length+' '+tr('отсеков','compartments')+' · '+tr('импульс','pulse')+' '+p.amp+' μA/cm² · Na '+fm(p.na,2)+'× · K⁺ '+fm(p.kOut)+' mM');
    say('dynENa',fm(r.Ena)+' mV');say('dynEK',fm(r.Ek)+' mV');
    say('dynSoma',r.first===null?tr('нет спайка','no spike'):fm(r.first,2)+' ms');
    say('dynAxon',r.tipFirst===null?tr('нет спайка','no spike'):fm(r.tipFirst,2)+' ms');
    say('dynPeak',fm(r.somaPeak)+' mV');
  }
  function tick(){
    if(!result)return;
    const f=result.frames[frame],typ=cell.nodes[probe].type;
    const n=typ==='soma'?tr('сома','soma'):typ==='axon'?tr('аксон','axon'):tr('дендрит','dendrite');
    $('dynTime').value=String(frame);say('dynFrameTime',fm(f.t)+' ms');
    say('dynProbe',tr('Отсек ','Compartment ')+probe+' · '+n+' · '+fm(f.v[probe])+' mV');
    $('dynIndicator').setAttribute('x1',X(f.t));$('dynIndicator').setAttribute('x2',X(f.t));
  }
  const X=t=>73+(t/44)*662;
  function graph(){
    if(!result)return;
    const g=$('dynamicChart'),f=result.frames;
    g.replaceChildren(S('title',{},mode==='voltage'?tr('Напряжение модели','Model voltage'):tr('Ионные токи сомы','Somatic ionic currents')));
    let min=-86,max=46;
    const yy=[mode==='voltage'?r=>r.v[0]:r=>r.ina,mode==='voltage'?r=>r.v[cell.terminal]:r=>r.ik,
      mode==='voltage'?r=>r.v[probe||cell.near]:r=>r.ileak];
    if(mode==='current'){
      const vals=f.flatMap(x=>yy.map(a=>a(x)));min=Math.min(-10,...vals)*1.12;max=Math.max(10,...vals)*1.12;
    }else{
      min=Math.min(min,...f.flatMap(x=>yy.map(a=>a(x))))-3;max=Math.max(max,...f.flatMap(x=>yy.map(a=>a(x))))+3;
    }
    const Y=v=>184-(v-min)/(max-min)*160;
    g.append(S('rect',{x:X(8),y:24,width:X(12)-X(8),height:160,fill:'#98bedb',opacity:.14}));
    for(let i=0;i<5;i++){
      const v=min+(max-min)*i/4,y=Y(v);g.append(S('line',{x1:73,y1:y,x2:735,y2:y,stroke:'#314866'}),S('text',{x:66,y:y+4,'text-anchor':'end',fill:'#acc2db','font-size':14},fm(v,0)));
    }
    if(min<0&&max>0)g.append(S('line',{x1:73,y1:Y(0),x2:735,y2:Y(0),stroke:'#a9b5b8','stroke-dasharray':'4 5',opacity:.55}));
    for(let i=0;i<=44;i+=4)g.append(S('text',{x:X(i),y:207,'text-anchor':'middle',fill:'#acc2db','font-size':14},String(i)));
    g.append(S('text',{x:400,y:229,fill:'#acc2db','text-anchor':'middle','font-size':14},tr('Время, мс','Time, ms')));
    yy.forEach((v,i)=>g.append(S('polyline',{points:f.map(x=>X(x.t).toFixed(2)+','+Y(v(x)).toFixed(2)).join(' '),fill:'none',stroke:col[i],'stroke-width':i===2?1.8:2.4,'stroke-dasharray':i===2?'5 3':'none'})));
    g.append(S('line',{id:'dynIndicator',y1:24,y2:184,stroke:'#eedeb3','stroke-width':1.2,opacity:.88}));
    say('dynUnits',mode==='voltage'?tr('Потенциал, мВ','Potential, mV'):tr('Плотность тока, μA/cm² · минус = входящий','Current density, μA/cm² · negative = inward'));
    const ls=mode==='voltage'?[tr('Сома','Soma'),tr('Конец аксона','Axon end'),probe?tr('Отсек ','Compartment ')+probe:tr('Дендрит','Dendrite')]:['Iₙₐ','Iₖ',tr('Утечка','Leak')];
    for(let i=0;i<3;i++)say('dynLegend'+i,ls[i]);
    tick();
  }
  function draw(){
    if(!visible()||!ctx||!result)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const d=Math.min(1.7,devicePixelRatio||1);if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);}
    camera.aspect=w/h;
    const dist=(w/h<1?660:555)/zoom;
    camera.position.set(Math.sin(yaw)*Math.cos(pitch)*dist,Math.sin(pitch)*dist+20,Math.cos(yaw)*Math.cos(pitch)*dist);
    camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    coords=cell.nodes.map(({xyz})=>{point.set(...xyz).project(camera);return [(point.x+1)*w/2,(1-point.y)*h/2,point.z];});
    ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
    const v=result.frames[frame].v;
    ctx.lineJoin=ctx.lineCap='round';
    const rows=cell.nodes.slice(1).sort((a,b)=>coords[b.id][2]-coords[a.id][2]);
    for(const n of rows){
      const a=coords[n.p],b=coords[n.id],t=Math.max(0,Math.min(1,(v[n.id]+61)/72));
      const base=n.type==='axon'?[181,124,224]:[91,217,198];
      const hot=[255,179,93],co=base.map((x,i)=>Math.round(x+(hot[i]-x)*t));
      const width=Math.max(n.type==='axon'?1.5:.65, n.radius*(h/475)*2.1*zoom);
      if(t>.55){ctx.shadowBlur=15*t;ctx.shadowColor='#fcb57f';}
      ctx.strokeStyle=n.id===probe?'#fff5b4':`rgba(${co.join(',')},${.72+.28*t})`;
      ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.shadowBlur=0;
    }
    const [x,y]=coords[0],r=Math.max(5,15*h/500*zoom);
    const fill=ctx.createRadialGradient(x-r*.35,y-r*.35,r*.11,x,y,r);
    fill.addColorStop(0,v[0]>-30?'#fff0c9':'#c6fbec');fill.addColorStop(.58,v[0]>-30?'#ff8c56':'#458d92');fill.addColorStop(1,'#182d48');
    ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    const [p,q]=coords[probe];ctx.strokeStyle='#ffe0a2';ctx.lineWidth=1.1;ctx.beginPath();ctx.arc(p,q,probe===0?r+4:6,0,Math.PI*2);ctx.stroke();
  }
  function playLabel(){$('dynPlay').textContent=play?tr('Пауза','Pause'):tr('Проиграть','Play');}
  function event(ts){
    if(!play||!visible()){play=false;last=0;playLabel();return;}
    if(!last)last=ts;
    elapsed+=Math.min(70,ts-last)/1000*11;last=ts;
    frame=Math.min(result.frames.length-1,Math.floor(elapsed/.1+.00001));
    tick();draw();
    if(frame===result.frames.length-1){play=false;last=0;playLabel();return;}
    requestAnimationFrame(event);
  }
  function seek(i){play=false;last=0;frame=Math.max(0,Math.min(result.frames.length-1,i));elapsed=result.frames[frame].t;playLabel();tick();draw();}
  function start(){
    if(play){play=false;last=0;playLabel();return;}
    if(frame>=result.frames.length-1)seek(0);
    play=true;last=0;playLabel();requestAnimationFrame(event);
  }
  function reset(){
    runTag++;play=false;last=elapsed=0;probe=frame=0;
    const seed=Math.max(1,Math.min(99999,Math.floor(Number($('dynSeed').value)||42)));
    $('dynSeed').value=String(seed);
    cell=growCell({seed,kind:$('dynShape').value});result=simulateCell(cell,params());
    $('dynTime').max=String(result.frames.length-1);
    surrogate=null;renderFit();say('dynStatus','');$('dynTrain').disabled=false;
    knob();meta();graph();draw();playLabel();
  }
  function renderFit(){
    const s=surrogate,g=$('dynAIChart');g.replaceChildren();
    const drawLabel=(x,y,t,anchor='middle')=>g.append(S('text',{x,y,fill:'#acc2db','font-size':14,'text-anchor':anchor},t));
    const describe=s?tr('Круги — отложенные точки, квадраты — обучение; цвет показывает класс биофизической модели, красная рамка — ошибка простого классификатора.','Circles are held-out points, squares are training points; color represents the biophysical label, a red border is a readout error.'):tr('После обучения появится сетка примеров.','The example grid appears after training.');
    g.append(S('title',{},tr('Обучение искусственного нейрона','Artificial neuron training')),S('desc',{},describe));
    if(!s){say('dynAIStats','');say('dynAIDescription',describe);return;}
    say('dynAIStats',s.trainCount+' '+tr('обучение','training')+' · '+s.testCount+' '+tr('проверка','held out')+' · '+tr('точность ','accuracy ')+fm(s.accuracy*100,0)+'% · '+tr('класс большинства ','majority baseline ')+fm(s.baseline*100,0)+'%');
    const [tn,fp,fn,tp]=s.confusion;
    say('dynAIDescription',describe+' '+tr('Проверка: верных без спайка ','Held-out: correct no-spike ')+tn+tr(', верных со спайком ',', correct spike ')+tp+tr(', ложных спайков ',', false spikes ')+fp+tr(', пропущено ',', missed ')+fn+'.');
    const X=a=>70+a*11.7,Y=k=>158-(k-.34)*156;
    const held=new Map(s.evidence.map(q=>[q.amp+':'+q.na,q]));
    for(const r of s.rows){const x=X(r.amp),y=Y(r.na),h=held.get(r.amp+':'+r.na),p=s.predict(r.amp,r.na);
      const common={fill:r.y?col[1]:col[0],stroke:h&&Number(p>=.5)!==r.y?'#ff5e88':'#647597','stroke-width':h?2.5:.5,opacity:h?1:.6};
      g.append(h?S('circle',{cx:x,cy:y,r:6,...common}):S('rect',{x:x-5,y:y-5,width:10,height:10,rx:1,...common}));
    }
    for(let x=0;x<=45;x+=5)drawLabel(X(x),180,String(x));
    for(const k of [.34,.59,.84,1.09])drawLabel(54,Y(k)+4,fm(k,2),'end');
    drawLabel(330,206,tr('Сила стимула, μA/cm²','Stimulus intensity, μA/cm²'));drawLabel(50,20,'Na×','end');
  }
  $('dynTrain').onclick=()=>{
    if(!cell)return;
    const tag=runTag;$('dynTrain').disabled=true;
    say('dynAIStats',tr('Считаю 80 примеров и обучаю один искусственный нейрон…','Computing 80 examples and training one artificial neuron…'));
    // Yield to the browser so that the busy status paints before the calculation.
    requestAnimationFrame(()=>setTimeout(()=>{
      if(tag!==runTag)return;
      try{surrogate=trainSurrogate(cell,result.parameters.kOut);renderFit();}
      catch{say('dynAIStats',tr('Не удалось выполнить обучение.','Training failed.'));}
      $('dynTrain').disabled=false;
    },0));
  };
  $('dynRun').onclick=()=>{reset();start();};
  $('dynPlay').onclick=start;$('dynStep').onclick=()=>seek(frame+1);
  $('dynTime').oninput=e=>seek(+e.target.value);
  $('dynPlot').onchange=e=>{mode=e.target.value;graph();};
  $('dynPlus').onclick=()=>{zoom=Math.min(3,zoom*1.25);draw();};
  $('dynMinus').onclick=()=>{zoom=Math.max(.56,zoom*.8);draw();};
  for(const id of ['dynAmp','dynNa','dynK','dynShape','dynSeed','dynInput'])$(id).oninput=()=>{knob();say('dynStatus',tr('Параметры изменены. Нажмите «Рассчитать».','Parameters changed. Select Recompute.'));};
  $('dynPreset').onchange=e=>{
    const f={weak:[6,1,10],spike:[32,1,10],sodium:[32,.42,10],potassium:[22,1,13]}[e.target.value];if(!f)return;
    ['dynAmp','dynNa','dynK'].forEach((id,i)=>{$(id).value=String(f[i]);});$('dynInput').value='soma';reset();start();
  };
  $('dynCSV').onclick=()=>download('NeuroLab-neuron-traces.csv',traceCsv(result,cell),'text/csv;charset=utf-8');
  $('dynJSON').onclick=()=>{
    const {frames,...rest}=result;
    download('NeuroLab-neuron-model.json',JSON.stringify({cell,result:rest,ai:surrogate?{weights:surrogate.w,accuracy:surrogate.accuracy,baseline:surrogate.baseline,heldOut:surrogate.evidence,loss:surrogate.loss}:null},null,2),'application/json');
  };
  canvas.onpointerdown=e=>{if(e.button!==0)return;drag=[e.clientX,e.clientY,e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.009;pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-drag[1])*.009));drag[0]=e.clientX;drag[1]=e.clientY;draw();};
  canvas.onpointerup=e=>{
    if(drag&&Math.hypot(drag[2]-e.clientX,drag[3]-e.clientY)<5){
      const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.x,y=e.clientY-rect.y;let best=17;
      for(let i=0;i<coords.length;i++){const p=coords[i],d=Math.hypot(x-p[0],y-p[1]);if(d<best){best=d;probe=i;}}
      graph();draw();
    }drag=null;
  };
  canvas.onpointercancel=()=>{drag=null;};
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.56,Math.min(3,zoom*Math.exp(-e.deltaY*.001)));draw();},{passive:false});
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();
    yaw+=e.key==='ArrowLeft'?-.20:e.key==='ArrowRight'?.2:0;pitch+=e.key==='ArrowUp'?.2:e.key==='ArrowDown'?-.2:0;pitch=Math.max(-1.5,Math.min(1.5,pitch));draw();
  };
  new ResizeObserver(draw).observe(canvas);knob();renderFit();
  return {init:()=>{if(!result)reset();else draw();},refresh:()=>{knob();meta();graph();renderFit();playLabel();}};
}
