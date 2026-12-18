import {lessons,bookshelf} from './lessons.mjs';
const ink='#c6dcf3', teal='#7eebdc', gold='#ffc48f';
const shapes={
 tree:'M0 29V3 M0 12L-17-2 M-17-2L-30-6 M-17-2L-27-19 M0 8L17-9 M17-9L14-24 M17-9L31-16 M0 2L-3-30',
 cell:'M0-29 C24-29 34-10 29 7 C25 25 14 29-3 28 C-28 26-35 9-27-12 C-21-26-12-29 0-29Z M1-14 A14 14 0 1 1 0 14 A14 14 0 1 1 1-14',
 axon:'M-34 0H34 M-29-8H-16V8H-29Z M-8-8H8V8H-8Z M16-8H29V8H16Z',
 glia:'M0 0L-19-9 -27-20 M0 0L-10 19-17 26 M0 0L18 17 26 15 M0 0L15-20 23-25 M0 0L-2-26 M0 0L30 0 M-5-5A7 7 0 1 1 6 6A7 7 0 1 1-5-5',
 ion:'M-31-10H31 M-31 13H31 M-15-23H-5 M-10-28V-18 M8 24H19',
 up:'M-32 19H-15L-3 13 8-24 13-27 21 11 31 18',
 down:'M-31 17H-17L-8-7 0-26 8-18 17 20 24 26 32 19',
 clock:'M0-28 A28 28 0 1 1 0 28 A28 28 0 1 1 0-28 M0-18V2L10 10',
 bubbles:'M-25 12A9 9 0 1 1-25-6A9 9 0 1 1-25 12 M-3-6A8 8 0 1 1-3-22A8 8 0 1 1-3-6 M13 16A9 9 0 1 1 13-2A9 9 0 1 1 13 16 M28-10A5 5 0 1 1 28-20A5 5 0 1 1 28-10',
 gate:'M-28-19V21M28-19V21M-28-10H-6V12H-28M28-10H6V12H28M0-27V24M-6 18L0 24 6 18',
 cycle:'M25-7A26 26 0 0 0-24-11M-25-24L-24-11-12-16M-25 7A26 26 0 0 0 24 11M24 24V11L12 16',
 eye:'M-35 0Q0-34 35 0Q0 34-35 0Z M0-13A13 13 0 1 1 0 13A13 13 0 1 1 0-13',
 cross:'M-29-20L29 20M-29 20L29-20M21 20H29V12M21-20H29V-12',
 wave:'M-35 0L-24-4 -16 8 -8-20 0 25 8-11 17 11 25-2 35 0',
 slow:'M-35 0Q-25-27-13 0T10 0T34 0',
 brain:'M-8-27Q-22-29-27-16Q-41-10-30 4Q-38 17-22 24Q-15 33-4 23M8-27Q22-29 27-16Q41-10 30 4Q38 17 22 24Q15 33 4 23M0-27V24M-30-8Q-15-12-13-1M-29 10Q-16 0-9 12M30-8Q15-12 13-1M29 10Q16 0 9 12',
 spiral:'M-32 12C-43-13-12-36 13-27C35-20 37 10 18 19C1 27-18 16-14 3C-10-11 10-11 14 0C18 10 5 15 1 7',
 reeds:'M-35 17H35M-20 17L-22-15M-7 17L-9-22M6 17L5-27M19 17V-30',
 muscle:'M-33 10Q-12 11 2-17Q10-29 19-15L30 1Q31 13 19 18L0 25Q-18 24-33 10Z M-5 17L18-8 M2 22L24-1',
 arrow:'M-32 0H30M15-14L30 0 15 14',
 scan:'M-29 24V-24H29V24Z M-14-10Q-23 0-14 13Q0 22 14 13Q23 0 14-10Q0-21-14-10Z M0-18V19M-20 0H20'
};
export function createCourse({tr,visible}){
 const $=s=>document.querySelector(s),svg=$('#lessonGraphic'),lessonNav=$('#lessonNav'),stepNav=$('#lessonSteps');
 const ns='http://www.w3.org/2000/svg';
 let current=0, step=0,running=false, timer=null;
 const make=(tag,attrs={},parent=svg)=>{const a=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))a.setAttribute(k,v);parent.append(a);return a;};
 const ts=(p,x,y,t,color=ink,size=14,anchor='middle')=>{const e=make('text',{x,y,fill:color,'font-size':size,'text-anchor':anchor,'font-family':'system-ui, sans-serif'},p);e.textContent=t;return e;};
 function wrap(t,n){const out=[''];for(const w of t.split(' ')){if(out.at(-1).length+w.length>n&&out.at(-1).length)out.push(w);else out[out.length-1]+=(out.at(-1)?' ':'')+w;}return out;}
 function diagram(L){
   svg.replaceChildren();
   const title=make('title');title.textContent=tr(...L.title)+' · '+tr(...L.steps[step].name);
   const id='lessonArrow';const defs=make('defs');const m=make('marker',{id,markerWidth:8,markerHeight:8,refX:6,refY:3,orient:'auto'},defs);make('path',{d:'M0 0L6 3L0 6',fill:'none',stroke:'#659bb5','stroke-width':1},m);
   if(L.key==='spike'){
     make('path',{d:'M65 113H716 M65 67V253',stroke:'#304963','stroke-width':1,fill:'none'});
     make('path',{d:'M65 212H716 M65 166H716 M65 100H716',stroke:'#38546b','stroke-dasharray':'4 6',fill:'none'});
     make('path',{d:'M67 212 L187 212 C208 212 233 200 245 184 C272 154 281 89 311 87 C340 85 364 166 410 219 C442 246 467 224 501 218 S609 212 705 212',stroke:'#7eebdc','stroke-width':4,fill:'none'});
     const pts=[[128,212],[281,115],[382,187],[464,231]];
     pts.forEach(([x,y],j)=>{make('circle',{cx:x,cy:y,r:step===j?10:5,fill:step===j?gold:teal,opacity:step===j?1:.6});if(j===step){make('line',{x1:x,x2:x,y1:y-13,y2:63,stroke:gold,'stroke-dasharray':'3 5'});ts(svg,x,48,tr(...L.steps[j].name),gold,17);}});
     ts(svg,30,121,'mV','#97b4ca',12);ts(svg,690,265,tr('время','time'),'#97b4ca',12);
     ts(svg,397,302,tr('Условная форма спайка · не запись с электрода','Illustrative spike shape · not an electrode recording'),'#97b4ca',14);return;
   }
   if(L.key==='sleep'){
     for(let r=0;r<4;r++){const y=65+r*62;make('line',{x1:55,x2:722,y1:y,y2:y,stroke:'#334c69','stroke-dasharray':'4 6'});ts(svg,38,y+3,['W','R','N2','N3'][r],'#a0b7ce',12);}
     const d='M64 65H97V189H128V251H215V189H250V127H280V189H330V251H379V189H434V127H477V189H521V127H580V189H613V127H690V65H720';
     make('path',{d,stroke:teal,'stroke-width':3,fill:'none'});
     const [a,b]=[[65,690],[189,305],[251,174],[127,556]][step], x=b;make('circle',{cx:x,cy:a,r:8,fill:gold});
     for(let j=0;j<5;j++)ts(svg,66+j*163,273,String(j*2),'#97b4ca',12);
     ts(svg,399,307,tr('Условная гипнограмма · часы от начала записи','Illustrative hypnogram · hours from start'),'#97b4ca',14);return;
   }
   if(L.key==='synapse'){
     make('path',{d:'M106 85Q201 65 270 94L303 129Q321 162 288 187Q228 239 106 209',stroke:teal,'stroke-width':5,fill:'#24536188'});
     make('path',{d:'M501 80Q431 103 431 144Q427 190 501 218H630',stroke:'#9baafa','stroke-width':5,fill:'none'});
     const moving=[[337,124],[350,155],[367,138],[386,159],[348,173],[397,125]];
     for(let j=0;j<6;j++){const v=[[246,111],[258,142],[228,98],[232,175],[265,163],[273,125]][j],q=step===0?v:step===1?moving[j]:step===2?[420,106+j*16]:[345,j*30+59];make('circle',{cx:q[0],cy:q[1],r:step===0?7:4,fill:step===3?'#718da5':gold,opacity:step===3?.5:1});}
     ts(svg,200,49,tr('Пресинаптическое окончание','Presynaptic terminal'),teal,17);
     ts(svg,532,49,tr('Постсинаптическая клетка','Postsynaptic cell'),'#aebcfb',17);
     ts(svg,367,276,tr(...L.steps[step].name),gold,19);return;
   }
   const n=L.steps.length, gap=174, sx=(768-gap*(n-1))/2;
   L.steps.forEach((v,j)=>{
     const x=sx+j*gap,y=146,on=j===step;
     if(j<n-1)make('path',{d:'M'+(x+58)+' '+y+'H'+(x+gap-55),stroke:'#659bb5','stroke-width':1.5,'marker-end':'url(#'+id+')',fill:'none'});
     make('circle',{cx:x,cy:y,r:on?57:47,fill:on?'#224756':'#172b41',stroke:on?teal:'#435e7a','stroke-width':on?2:1});
     const g=make('g',{transform:'translate('+x+','+y+')',stroke:on?gold:'#a6c8e3','stroke-width':2.5,fill:'none','stroke-linejoin':'round','stroke-linecap':'round'});
     make('path',{d:shapes[v.icon]},g);
     wrap(tr(...v.name),17).forEach((line,i)=>ts(svg,x,228+i*19,line,on?teal:ink,on?17:15));
     ts(svg,x,74,'0'+(j+1),on?gold:'#a4b7ca',13);
   });
   ts(svg,384,305,tr('Схема для обучения · не в масштабе','Teaching diagram · not to scale'),'#97b4ca',13);
 }
 function playButton(){$('#lessonPlay').textContent=running?tr('⏸ Пауза','⏸ Pause'):tr('▷ Проиграть','▷ Play');}
 function stop(){running=false;if(timer){clearInterval(timer);timer=null;}playButton();}
 function render(){
   const L=lessons[current];
   $('#lessonTitle').textContent=tr(...L.title);$('#lessonArea').textContent=tr(...L.area);
   $('#lessonText').textContent=L.steps[step].body[tr(0,1)];
   $('#lessonCounter').textContent=(step+1)+' / '+L.steps.length;
   $('#lessonSource').href=L.src[0];$('#lessonSource').textContent=L.src[1]+' ↗';
   $('#lessonPrev').disabled=step===0;$('#lessonNext').disabled=step===L.steps.length-1;
   $('#lessonGo').hidden=!L.go;playButton();diagram(L);
   stepNav.replaceChildren();
   L.steps.forEach((p,j)=>{const b=document.createElement('button');b.textContent=(j+1)+' · '+tr(...p.name);b.classList.toggle('active',j===step);b.setAttribute('aria-pressed',j===step);b.onclick=()=>{stop();step=j;render();};stepNav.append(b);});
   for(const [j,b] of [...lessonNav.children].entries()){b.classList.toggle('active',j===current);b.setAttribute('aria-pressed',j===current);}
 }
 function refresh(){
   lessonNav.replaceChildren();
   lessons.forEach((L,j)=>{const b=document.createElement('button');b.textContent=(j+1).toString().padStart(2,'0')+' · '+tr(...L.title);b.onclick=()=>{stop();current=j;step=0;render();};lessonNav.append(b);});
   const shelf=$('#bookShelf');shelf.replaceChildren();
   for(const [ru,en,url,tag] of bookshelf){const a=document.createElement('a');a.textContent=tr(ru,en)+' ↗';a.href=url;a.target='_blank';a.rel='noopener';const d=document.createElement('div'),t=document.createElement('small');t.textContent=tag;d.append(a,t);shelf.append(d);}
   render();
 }
 $('#lessonPrev').onclick=()=>{stop();step=Math.max(0,step-1);render();};
 $('#lessonNext').onclick=()=>{stop();step=Math.min(lessons[current].steps.length-1,step+1);render();};
 $('#lessonPlay').onclick=()=>{if(running){stop();return;}if(step>=lessons[current].steps.length-1)step=0;running=true;render();timer=setInterval(()=>{if(!visible()||step>=lessons[current].steps.length-1){stop();return;}step++;render();},2200);};
 $('#lessonGo').onclick=()=>{const L=lessons[current];if(L.go){stop();document.querySelector('#tabs button[data-page="'+L.go+'"]').click();}};
 refresh();return {refresh,render};
}
