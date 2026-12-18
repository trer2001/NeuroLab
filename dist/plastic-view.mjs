import {paths,sites,spinePoint,extent,scenarios,steps,simulate} from './plastic-model.mjs';
export function createPlastic({tr,visible}){
  const $=s=>document.querySelector(s),c=$('#neuronCanvas'),ctx=c.getContext('2d');
  let kind='motor',frames=simulate(kind),i=0,running=false,last=0,carry=0,drag=null,yaw=.17,pitch=.23,scale=1;
  const srs=sites.map(s=>({s,p:spinePoint(s)})),time=$('#plasticTime');
  const elems=['#plasticRun','#plasticReset','#plasticStep','#plasticZoom','#plasticScenario','#plasticTime'].map($);
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const tip=(a,b,len)=>a.map((q,i)=>q+b[i]*len);
  function sphere(x,y,r,light,dark,alpha=1){
    const glow=ctx.createRadialGradient(x-.32*r,y-.32*r,.05*r,x,y,r);glow.addColorStop(0,light);glow.addColorStop(1,dark);
    ctx.globalAlpha=alpha;ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  }
  function draw(){
    if(!visible()||!ctx)return;const b=c.getBoundingClientRect(),w=b.width,h=b.height;if(w<1||h<1)return;
    const d=Math.min(2,window.devicePixelRatio);
    if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d);}
    ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
    const cy=Math.cos(yaw),ay=Math.sin(yaw),cp=Math.cos(pitch),ap=Math.sin(pitch),k=Math.min(w/200,h/230)*scale;
    const cloud=ctx.createRadialGradient(w*.49,h*.46,0,w*.5,h*.47,w*.56);
    cloud.addColorStop(0,'#1c3c4b77');cloud.addColorStop(1,'#0b132500');ctx.fillStyle=cloud;ctx.fillRect(0,0,w,h);
    function project([x,y,z]){const r=x*ay+z*cy,depth=y*ap+r*cp,p=1+depth*.0015;
      return [w*.5+(x*cy-z*ay)*k*p,h*.45-(y*cp-r*ap)*k*p,depth];}
    for(let j=0;j<90;j++){const v=project([Math.sin(j*51.19)*117,Math.cos(j*16.3)*95,Math.sin(j*21)*81]);ctx.fillStyle=j%11===0?'#84c4db63':'#739ab23b';ctx.fillRect(v[0],v[1],j%11===0?1.7:1,j%11===0?1.7:1);}
    const drawables=[];
    for(const p of paths){
      const ext=extent(p,kind,i);if(!ext)continue;const n=p.ev.length-1;
      for(let j=0;j<n;j++){
        const f=Math.min(1,ext*n-j);if(f<=0)break;
        const a=project(p.ev[j]),b=project(mix(p.ev[j],p.ev[j+1],f)),radius=(p.r*(1-.64*j/n))*k;
        drawables.push({z:(a[2]+b[2])/2,a,b,p,radius});
      }
    }
    const model=frames[i];
    for(const {s,p} of srs){
      const state=model.live[s.id];if(!state||s.t>extent(paths[s.branch],kind,i))continue;
      const len=s.len*(state===2?Math.min(1,.37+model.age[s.id]*.08):1);
      const a=project(p),b=project(tip(p,s.dir,len));
      drawables.push({z:b[2],a,b,state,s});
    }
    drawables.push({z:0,soma:true,a:project([0,0,0])});
    drawables.sort((a,b)=>a.z-b.z);
    ctx.lineCap='round';
    const line=(a,b,w,stroke)=>{ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.stroke();};
    for(const o of drawables){
      const {a,b,p,state,radius}=o;
      if(o.soma){
        sphere(a[0],a[1],10.4*k,'#b3ffdc','#154456');
        sphere(a[0]-1.4*k,a[1]+.3*k,4.8*k,'#5d7fd2','#223d68',.87);
        sphere(a[0]-2*k,a[1]-.7*k,1.6*k,'#b3f1ff','#4668a0',.87);continue;
      }
      if(state){
        const palette=state===2?['#ffdc9b','#d8843f']:state===3?['#d7ffe3','#57bc99']:['#8fcbd5','#467687'];
        line(a,b,Math.max(1,k*.44),palette[1]);sphere(b[0],b[1],Math.max(1.3,k*(state===3?1.1:.88)),...palette);continue;
      }
      const q=ctx.createLinearGradient(a[0],a[1],b[0]+.01,b[1]+.01);
      if(p.axon){q.addColorStop(0,'#e391b8');q.addColorStop(1,'#ae548f');}else {q.addColorStop(0,'#70c6bd');q.addColorStop(1,'#387e87');}
      line(a,b,Math.max(1.4,radius*1.95),p.axon?'#542c56':'#1c4859');line(a,b,Math.max(.7,radius*1.40),q);
      const offset=radius*.29;line([a[0]-offset,a[1]-offset],[b[0]-offset,b[1]-offset],Math.max(.5,radius*.32),p.axon?'#ffbad166':'#b0fbe366');
    }
    const ref=project([0,0,0]);ctx.fillStyle='#92b1c2';ctx.font='11px ui-monospace, monospace';ctx.fillText(tr('Перетащите для вращения · колесо для масштаба','Drag to rotate · scroll to zoom'),14,56);
    if(i===0&&scale<=1.05){
      const labels=[[[-55,22,3],tr('Дендрит','Dendrite')],[[-30,-14,0],tr('Тело клетки','Cell body')],[[14,-44,5],tr('Аксон','Axon')]];
      for(let j=0;j<labels.length;j++){const [x,label]=labels[j],to=project(x),from=j===1?ref:project(j===0?[-38,15,7]:[10,-39,6]);line(from,to,.8,'#a5c7da77');ctx.fillStyle='#c9e8ed';ctx.fillText(label,to[0]+3,to[1]-2);}
    }
  }
  function stats(){
    const m=frames[i];time.value=i;
    $('#plasticStats').textContent=tr('Шаг ','Step ')+i+'/'+steps+' · '+tr('шипики ','spines ')+m.active+' · '+tr('новые +','formed +')+m.born+' · '+tr('утрачены −','lost −')+m.lost+' · '+tr('закрепились ','stabilized ')+m.stable+(kind==='development'?' · '+tr('ветви ','branches ')+m.branches:'');
    $('#plasticRun').textContent=running?tr('⏸ Пауза','⏸ Pause'):tr('▷ Запустить','▷ Run');
    const chart=$('#growthChart');const cap=Math.max(15,...frames.map(f=>f.active))*1.12;
    const path=(vals)=>vals.map((n,j)=>(j?'L':'M')+(3+j/steps*244).toFixed(1)+' '+(60-53*n/cap).toFixed(1)).join(' ');
    chart.innerHTML='<path d="M3 60H247 M3 35H247 M3 10H247" stroke="#30455b" fill="none"/><path d="'+path(frames.map(f=>f.active))+'" stroke="#547282" fill="none"/><path d="'+path(frames.slice(0,i+1).map(f=>f.active))+'" stroke="#7ee1d0" stroke-width="2" fill="none"/><path d="M'+(3+i/steps*244)+' 8V60" stroke="#edb980" fill="none"/>';
  }
  function refresh(){const p=scenarios[kind];$('#plasticAbout').textContent=tr(...p.about);$('#plasticStudy').href=p.source;stats();draw();}
  function set(t){i=Math.max(0,Math.min(steps,t));stats();draw();}
  elems[0].onclick=()=>{if(i===steps)i=0;running=!running;stats();};
  elems[1].onclick=()=>{running=false;set(0);};
  elems[2].onclick=()=>{running=false;set(i+1);};
  elems[3].onclick=()=>{scale=scale>=1.8?1:scale*1.15;draw();};
  elems[4].onchange=e=>{kind=e.target.value;i=0;running=false;frames=simulate(kind);refresh();};
  elems[5].oninput=e=>{running=false;set(+e.target.value);};
  c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];});
  c.addEventListener('pointermove',e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.009;pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-drag[1])*.009));drag=[e.clientX,e.clientY];draw();});
  ['pointerup','pointercancel'].forEach(s=>c.addEventListener(s,()=>drag=null));
  c.addEventListener('wheel',e=>{if(!e.ctrlKey){e.preventDefault();scale=Math.max(.56,Math.min(3,scale*Math.exp(-e.deltaY*.0012)));draw();}},{passive:false});
  new ResizeObserver(draw).observe(c);
  function frame(t){if(last&&visible()&&running){carry+=Math.min(75,t-last);if(carry>=130){carry%=130;set(i+1);if(i===steps){running=false;stats();}}}last=t;requestAnimationFrame(frame);}
  requestAnimationFrame(frame);
  refresh();return {draw,refresh};
}
