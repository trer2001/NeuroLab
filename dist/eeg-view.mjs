import {selectedChannel,pairSpectrum,band,peak,spectraCsv} from './eeg-model.mjs';
const col=['#7cedd4','#ffc47d'];
const ns='http://www.w3.org/2000/svg';
function svg(name,p,text){
  const n=document.createElementNS(ns,name);for(const [k,v] of Object.entries(p))n.setAttribute(k,v);
  if(text!==undefined)n.textContent=text;return n;
}
export function createEEG({tr,jump}){
  const $=id=>document.getElementById(id),report=$('eegStatus');
  let catalog=null,cache=new Map(),seq=0,pair=null,ready=null,current=null,initBusy=false;
  const say=(id,t)=>{$(id).textContent=t;};
  const locale=()=>document.documentElement.lang;
  const fmt=(n,d=2)=>Number(n).toLocaleString(locale(),{maximumFractionDigits:d});
  const timeRange=()=>[+$('eegStart').value,+$('eegDuration').value];
  const channel=()=>$('eegChannel').value;
  const name=()=>$('eegSubject').value;
  function label(root,x,y,value,anchor='middle'){
    root.append(svg('text',{x,y,fill:'#a9bfdb','font-size':'15','text-anchor':anchor},value));
  }
  function line(root,x1,y1,x2,y2,stroke='#2e435e'){
    root.append(svg('line',{x1,y1,x2,y2,stroke}));
  }
  function setGraph(root,t,desc){
    root.replaceChildren(svg('title',{},t),svg('desc',{},desc));
  }
  function convert(r,key,cond,ch){return selectedChannel(r,catalog,key,cond,ch);}
  async function origin(subject,cond){
    const key=subject+'-'+cond;
    if(!cache.has(key)){
      const r=(async()=>{
        const descriptor=catalog.subjects[subject][cond];
        const f=await fetch('eeg/'+descriptor.file);
        if(!f.ok||!f.body)throw Error('EEG file unavailable');
        return await new Response(f.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      })();
      cache.set(key,r);r.catch(()=>cache.delete(key));
    }
    return cache.get(key);
  }
  function slider(){
    if(!catalog)return;
    const o=catalog.subjects[name()],dur=+$('eegDuration').value,max=Math.floor(Math.min(o.open.samples,o.closed.samples)/catalog.sampleRate-dur);
    const s=$('eegStart');s.max=Math.max(0,max);
  }
  async function loadPair(){
    const token=++seq,id=name(),ch=channel();if(!catalog||!id||!ch)return;
    report.textContent=tr('Загрузка записи…','Loading recording…');
    pair=null;$('eegSpecCsv').disabled=$('eegRawCsv').disabled=true;
    try{
      const data=await Promise.all(['open','closed'].map(c=>origin(id,c)));
      if(token!==seq)return;
      pair=['open','closed'].map((c,i)=>convert(data[i],id,c,ch));
      slider();run();
    }catch{if(token===seq)report.textContent=tr('Не удалось загрузить запись. Выберите участника снова.','Recording could not be loaded. Select the participant again.');}
  }
  const axes={x0:78,x1:742};
  function plotRaw(data,fs,start,duration){
    const n=Math.min(Math.round(4*fs),Math.round(duration*fs)),begin=Math.round(start*fs),x0=axes.x0,x1=axes.x1;
    const raw=data.map(a=>a.subarray(begin,begin+n));let max=5;
    for(const a of raw)for(const x of a)max=Math.max(max,Math.abs(x));
    const limit=Math.ceil(max/10)*10||10;
    const root=$('eegRaw');
    setGraph(root,tr('Исходные записи: глаза открыты и закрыты','Original recordings: eyes open and eyes closed'),
      tr('Одинаковые оси времени и напряжения; записи сделаны раздельно.','Identical time and voltage axes; runs were recorded separately.'));
    for(let i=0;i<2;i++){
      const y0=i?136:20,y1=i?232:116,Y=y=>(y0+y1)/2-y/limit*(y1-y0)/2;
      for(const v of [-limit,0,limit]){line(root,x0,Y(v),x1,Y(v));label(root,x0-7,Y(v)+4,fmt(v,0),'end');}
      const path=Array.from(raw[i],(v,j)=>(j?'L':'M')+(x0+(x1-x0)*j/n).toFixed(2)+' '+Y(v).toFixed(2)).join('');
      root.append(svg('path',{d:path,fill:'none',stroke:col[i],'stroke-width':'1.4'}));
    }
    for(let i=0;i<=4;i++)label(root,x0+(x1-x0)*i/4,252,fmt(start+n/fs*i/4,1));
    label(root,410,274,tr('Время от начала каждой записи, с','Time from start of each recording, s'));
    label(root,12,16,'μV','start');
  }
  function plotPSD(a){
    const root=$('eegPSD'),x0=axes.x0,x1=axes.x1,y0=15,y1=175,maxHz=45;
    const X=x=>x0+(x1-x0)*x/maxHz;
    const log=$('eegLog').checked;
    const top=Math.max(.001,...a.flatMap(v=>v.psd)),max=log?Math.ceil(Math.log10(top)):top*1.04,min=log?max-5:0;
    const Y=y=>y1-(y1-y0)*Math.max(0,Math.min(1,((log?Math.log10(Math.max(y,10**min)):y)-min)/(max-min)));
    setGraph(root,tr('Спектральная плотность мощности','Power spectral density'),
      tr('Две кривые по измеренному сигналу. Фон выделяет диапазон альфа 8–13 Гц.','Two curves based on measured signals. Shading highlights the alpha band, 8–13 Hz.'));
    root.append(svg('rect',{x:X(8),y:y0,width:X(13)-X(8),height:y1-y0,fill:'#bca260',opacity:.19}));
    for(let i=0;i<=5;i++){const v=min+(max-min)*i/5;
      const yy=y1-(y1-y0)*i/5;line(root,x0,yy,x1,yy);
      label(root,x0-7,yy+4,log?'10^'+v.toFixed(0):fmt(v,3),'end');
    }
    for(let f=0;f<=maxHz;f+=5){line(root,X(f),y0,X(f),y1,'#243752');label(root,X(f),197,String(f));}
    a.forEach((v,i)=>root.append(svg('polyline',{points:v.freq.map((f,j)=>X(f).toFixed(2)+','+Y(v.psd[j]).toFixed(2)).join(' '),fill:'none',stroke:col[i],'stroke-width':'2.2','stroke-dasharray':i?'7 3':'none'})));
    label(root,410,219,tr('Частота, Гц','Frequency, Hz'));
    label(root,11,13,'μV²/Hz','start');
  }
  function trim(n,d){return Number(n.toFixed(d));}
  function refreshReadout(){
    if(!current)return;
    const {spectra,start,dur,id,ch}=current;
    say('eegWindow',fmt(start,1)+'–'+fmt(start+dur,1)+' '+tr('с','s'));
    document.querySelectorAll('.eegLabels text').forEach(t=>t.classList.toggle('eegActive',t.textContent===ch));
    say('eegMeta',id+' · '+ch+' · '+catalog.sampleRate+' '+tr('Гц','Hz')+' · '+spectra[0].count+' '+tr('окон Уэлча','Welch windows'));
    const o=spectra.map(v=>band(v,8,13)),p=spectra.map(v=>peak(v,8,13));
    say('eegAlphaA',fmt(o[0],3)+' μV²');say('eegAlphaB',fmt(o[1],3)+' μV²');
    say('eegPeakA',p[0]===null?'—':fmt(p[0],1)+' '+tr('Гц','Hz'));say('eegPeakB',p[1]===null?'—':fmt(p[1],1)+' '+tr('Гц','Hz'));
    say('eegRatio',o[0]>0?fmt(o[1]/o[0],2)+'×':'—');
    plotRaw(pair,catalog.sampleRate,start,dur);plotPSD(spectra);
  }
  function run(){
    if(!pair)return;
    const [start,dur]=timeRange();
    try{
      const spectra=pairSpectrum(...pair,catalog.sampleRate,start,dur);current={spectra,start,dur,id:name(),ch:channel()};
      refreshReadout();report.textContent='';$('eegSpecCsv').disabled=$('eegRawCsv').disabled=false;
    } catch {report.textContent=tr('Интервал выходит за пределы данных.','The selected interval is outside the data.');}
  }
  function init(){
    if(ready||initBusy)return;
    initBusy=true;
    (async()=>{
      try{
        const r=await fetch('eeg/catalog.json');if(!r.ok)throw Error('no catalog');catalog=await r.json();
        $('eegSubject').replaceChildren(...Object.keys(catalog.subjects).map(s=>new Option(s,s)));
        $('eegChannel').replaceChildren(...catalog.channels.map(c=>new Option(c,c)));
        $('eegChannel').value='Oz';ready=true;slider();await loadPair();
      }catch{report.textContent=tr('Каталог ЭЭГ не загрузился. Переключите вкладку и повторите.','Could not load the EEG catalog. Switch tabs to retry.');}
      finally{initBusy=false;}
    })();
  }
  function dl(suffix,csv){
    const c=current;if(!c)return;
    const a=document.createElement('a'),u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    a.href=u;a.download=['NeuroLab',c.id,c.ch,c.start+'s',c.dur+'s',suffix].join('-')+'.csv';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2200);
  }
  $('eegSubject').onchange=()=>{slider();loadPair();};$('eegChannel').onchange=loadPair;
  $('eegStart').oninput=()=>{const [s,d]=timeRange();say('eegWindow',fmt(s)+'–'+fmt(s+d)+' '+tr('с','s'));};
  $('eegStart').onchange=run;$('eegDuration').onchange=()=>{slider();run();};
  $('eegLog').onchange=()=>{if(current&&pair)plotPSD(current.spectra);};
  $('eegSpecCsv').onclick=()=>{if(current)dl('Welch',spectraCsv(current.spectra));};
  $('eegRawCsv').onclick=()=>{
    if(!current||!pair)return;
    const fs=catalog.sampleRate,i0=Math.round(current.start*fs),num=Math.round(current.dur*fs),lines=['time_from_recording_start_s,eyes_open_uv,eyes_closed_uv'];
    for(let i=i0;i<i0+num;i++)lines.push([trim(i/fs,6),trim(pair[0][i],7),trim(pair[1][i],7)].join(','));
    dl('signal',lines.join('\n')+'\n');
  };
  $('eegModel').onclick=()=>jump('practice');
  return {init,refresh:()=>{if(pair&&current)refreshReadout();}};
}
