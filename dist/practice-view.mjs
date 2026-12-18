import {runPair,resultCsv,revision,groupNames} from './practice-model.mjs';
const catalog={
 stimulus:{title:['Порог передачи сигнала','Signal propagation threshold'],param:['Сила стимула B, усл. ед.','B stimulus strength, a.u.'],range:[0,24,16,1],
  arms:[['Без стимула','No stimulus'],['Со стимулом','With stimulus']],
  question:['Дойдёт ли один и тот же стимул до последней группы при малой и большой амплитуде?','Will a pulse reach the last group at low and high amplitude?'],
  limits:['Четыре синтетические группы. Их названия помогают ориентироваться, но связи не взяты из коннектома.','Four synthetic groups; labels are mnemonic, not connectome-derived.'],ref:['Izhikevich, 2003','https://www.izhikevich.org/publications/spikes.htm'],target:['lab','Открыть сеть','Open network']},
 inhibition:{title:['Возбуждение и торможение','Excitation and inhibition'],param:['Торможение B, множитель','B inhibition multiplier'],range:[0,3,2.6,.1],param2:['Сила стимула в A и B','Stimulus strength in A and B'],range2:[0,24,16,1],
  arms:[['Торможение 1×','Inhibition 1×'],['Изменённое торможение','Modified inhibition']],
  question:['Что изменится на выходе, если менять только торможение и оставить одинаковые стимул, сеть и случайные числа?','What changes at the output when only inhibition varies, with the same input, network and random sequence?'],
  limits:['Меняется вес тормозных связей в модели. Это не симуляция лекарства или заболевания.','Only inhibitory weights in the model change. This does not simulate a drug or disorder.'],ref:['Izhikevich, 2003','https://www.izhikevich.org/publications/spikes.htm'],target:['lab','Открыть сеть','Open network']},
 bold:{title:['Нейронный сигнал и фМРТ','Neural drive and fMRI'],param:['Пауза между стимулами B, с','B gap between stimuli, s'],range:[0,14,2,.5],param2:['Длительность каждого импульса, с','Duration of each pulse, s'],range2:[.5,4,1,.5],
  arms:[['Пауза 14 с','14 s gap'],['Изменённая пауза','Modified gap']],
  question:['Сможет ли медленный отклик различить два коротких события, если они идут почти подряд?','Can a slow response distinguish two short events that occur close together?'],
  limits:['Пунктир: модельный вход. Сплошная линия: свёртка с условной гемодинамической функцией. Шкала нормирована для показа, это не %BOLD и не МРТ человека.','Dashed: model input. Solid: convolution with an illustrative hemodynamic response. Display scaling is not %BOLD or a human scan.'],ref:['Boynton et al., 1996','https://pubmed.ncbi.nlm.nih.gov/8753882/'],target:['research','Открыть опубликованные исследования','Open published studies']},
 stdp:{title:['Порядок спайков и сила синапса','Spike order and synaptic strength'],param:['Разница во времени, мс','Absolute timing difference, ms'],range:[0,70,10,1],param2:['Количество пар спайков','Number of spike pairs'],range2:[1,100,45,1],
  arms:[['Постспайк раньше','Postsynaptic spike first'],['Преспайк раньше','Presynaptic spike first']],
  question:['Что изменится, если поменять порядок спайков, но сохранить расстояние между ними и число повторов?','What changes if you reverse spike order but keep the interval and number of pairs?'],
  limits:['Это учебная версия STDP. Правило не универсально. Источник описывает культуру клеток гиппокампа крысы, а не мозг человека. Вес 0–1 условный.','An illustrative STDP rule, not universal. The source studied cultured rat hippocampal neurons, not the human brain. Weight 0–1 is arbitrary.'],ref:['Bi & Poo, 1998','https://pubmed.ncbi.nlm.nih.gov/9852584/'],target:['plastic','Открыть модель пластичности','Open plasticity model']}
};
const NS='http://www.w3.org/2000/svg',COL=['#71eddb','#ffca7b'];
const el=(tag,attrs={},txt)=>{const a=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))a.setAttribute(k,v);if(txt!==undefined)a.textContent=txt;return a;};
const storageKey='neurolab-runs-05';
function valid(p){
  if(!p||!Object.hasOwn(catalog,p.key)||!Number.isInteger(p.seed)||p.seed<1||p.seed>99999)return false;
  const c=catalog[p.key],ok=(v,r)=>typeof v==='number'&&v>=r[0]&&v<=r[1];
  return ok(p.value,c.range)&&(!c.range2||ok(p.n,c.range2));
}
function load(){try{const value=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(value)?value.filter(valid).slice(0,12):[];}catch{return [];}}
function download(name,data,type){
  const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
export function createPractice({lang,jump}){
  const $=s=>document.getElementById(s),L=(...v)=>v[lang()==='ru'?0:1],say=(s,t)=>{$(s).textContent=t;};
  let key='stimulus', result, history=load(), group=3;
  const fmt=(n,d=1)=>n.toLocaleString(lang()==='ru'?'ru-RU':'en-GB',{maximumFractionDigits:d});
  const svg=$('trialChart');
  function labelAxis(x,y,str,anchor='middle'){svg.append(el('text',{x,y,fill:'#a6b8cf','font-size':16,'text-anchor':anchor},str));}
  function plot(){
    if(!result)return;
    const c=catalog[result.key],type=result.key,isNet=type==='inhibition'||type==='stimulus';
    svg.replaceChildren(el('title',{},L(...c.title)));
    const X0=63,X1=732,Y0=29,Y1=210,maxX=result.b.rows.at(-1).x;
    const maxY=isNet?Math.max(4,...['a','b'].flatMap(k=>result[k].rows.map(r=>r.counts[group]))):type==='stdp'?1:Math.max(.5,result.a.peak.bold,result.b.peak.bold)*1.12;
    const minY=type==='bold'?Math.min(-.12,...result.a.rows.map(r=>r.bold),...result.b.rows.map(r=>r.bold))*1.12:0;
    const X=x=>X0+(X1-X0)*x/maxX,Y=y=>Y1-(Y1-Y0)*(y-minY)/(maxY-minY);
    for(let i=0;i<=4;i++){const y=minY+(maxY-minY)*i/4;svg.append(el('line',{x1:X0,y1:Y(y),x2:X1,y2:Y(y),stroke:'#344359'}));labelAxis(X0-8,Y(y)+5,fmt(y),'end');}
    for(let i=0;i<=5;i++){const x=maxX*i/5;labelAxis(X(x),Y1+26,fmt(x));}
    if(isNet)svg.append(el('rect',{x:X(90),y:Y0,width:X(195)-X(90),height:Y1-Y0,fill:'#619ab4',opacity:.13}));
    ['a','b'].forEach((ab,i)=>{
      const rows=result[ab].rows;
      if(type==='bold')svg.append(el('path',{d:rows.map((r,j)=>(j?'L':'M')+X(r.x)+' '+Y(r.drive*maxY*.22)).join(' '),fill:'none',stroke:COL[i],'stroke-width':1.4,'stroke-dasharray':'4 5',opacity:.8}));
      if(isNet){
        svg.append(el('path',{d:rows.filter(r=>r.counts[group]).map(r=>'M '+(X(r.x)+(i?1:-1))+' '+Y(0)+' V '+Y(r.counts[group])).join(' '),fill:'none',stroke:COL[i],'stroke-width':1.9,opacity:.8}));
      } else {
        const f=type==='bold'?'bold':'weight';
        svg.append(el('polyline',{points:rows.map(p=>X(p.x)+','+Y(p[f])).join(' '),fill:'none',stroke:COL[i],'stroke-width':2.8,'stroke-dasharray':i===0?'7 3':'none'}));
      }
    });
    labelAxis((X0+X1)/2,266,type==='bold'?L('Время, с','Time, s'):type==='stdp'?L('Число пар','Number of pairs'):L('Время, мс','Time, ms'));
    say('trialUnit',isNet?L('Спайки за 1 мс','Spikes per millisecond'):type==='bold'?L('Модельный отклик, усл. ед.','Model response, a.u.'):L('Вес синапса, усл. ед.','Synaptic weight, a.u.'));
  }
  function metrics(){
    const c=catalog[key], net=key==='stimulus'||key==='inhibition';
    say('trialLegendA','A · '+L(...c.arms[0]));say('trialLegendB','B · '+L(...c.arms[1]));
    $('trialGroupBox').hidden=!net;
    $('trialGroup').replaceChildren(...groupNames.map((x,i)=>new Option(L(...x),String(i))));
    $('trialGroup').value=String(group);
    const table=$('trialMetrics');table.replaceChildren();
    function row(tag,txt){const n=document.createElement('tr');txt.forEach((v,i)=>{const cell=document.createElement(i===0?'th':tag);if(i===0)cell.scope=tag==='th'?'col':'row';else if(tag==='th')cell.scope='col';cell.textContent=v;n.append(cell);});return n;}
    table.append(row('th',[L('Показатель','Outcome'),'A','B']));
    const pair=(t,f)=>table.append(row('td',[t,f(result.a),f(result.b)]));
    if(net){
      groupNames.forEach((g,i)=>pair(L(...g),r=>String(r.counts[i])));
      pair(L('Первый спайк выбранной группы, мс','First spike in selected group, ms'),r=>r.first[group]===null?L('нет','none'):String(r.first[group]));
    } else if(key==='bold'){
      pair(L('Максимальный отклик, усл. ед.','Maximum response, a.u.'),r=>fmt(r.peak.bold,3));pair(L('Время максимума, с','Time to maximum, s'),r=>fmt(r.peak.x));
      pair(L('Различимые максимумы модели','Resolved model peaks'),r=>String(r.peaks.length));
    } else {
      pair(L('Вес после пар, усл. ед.','Weight after pairings, a.u.'),r=>fmt(r.weight,3));pair(L('Изменение веса','Weight change'),r=>(r.change>0?'+':'')+fmt(r.change,3));
    }
  }
  function options(){
    const c=catalog[key], net=key==='stimulus'||key==='inhibition';
    say('trialQuestion',L(...c.question));say('trialLimits',L(...c.limits));
    say('trialLbl',L(...c.param));say('trialLbl2',c.param2?L(...c.param2):'');
    $('trialParam2').hidden=!c.range2;$('seedBox').hidden=!net;
    const ref=$('trialRef');ref.href=c.ref[1];ref.textContent=c.ref[0]+' ↗';
    say('trialRelated',L(c.target[1],c.target[2]));
    say('trialValue',fmt(Number($('trialRange').value)));say('trialValue2',fmt(Number($('trialRange2').value)));
  }
  function applyRange(node,r,v){[node.min,node.max,,node.step]=r;node.value=String(v??r[2]);}
  function historyUI(){
    const list=$('trialHistory');list.replaceChildren();let counter=history.length;
    for(const h of history){
      const b=document.createElement('button');b.type='button';b.textContent=counter+' · '+L(...catalog[h.key].title)+' · '+fmt(h.value);
      b.onclick=()=>configure(h.key,h);list.append(b);counter--;
    }
    $('trialClear').hidden=!history.length;
    $('trialHistoryEmpty').hidden=!!history.length;
  }
  function refresh(){
    $('trialMode').replaceChildren(...Object.entries(catalog).map(([k,v])=>new Option(L(...v.title),k)));
    $('trialMode').value=key;options();metrics();plot();historyUI();
  }
  function execute(){
    const s=Math.trunc(Number($('trialSeed').value)),seed=Number.isInteger(s)&&s>=1&&s<=99999?s:42,c=catalog[key];
    $('trialSeed').value=String(seed);
    result=runPair(key,{seed,value:Number($('trialRange').value),n:c.range2?Number($('trialRange2').value):null});
    options();metrics();plot();say('trialStatus','');
  }
  function configure(k,p){
    key=k;const c=catalog[key];
    $('trialMode').value=k;applyRange($('trialRange'),c.range,p?.value);
    if(c.range2)applyRange($('trialRange2'),c.range2,p?.n);
    if(p)$('trialSeed').value=String(p.seed);
    execute();
  }
  $('trialMode').onchange=e=>configure(e.target.value);
  for(const id of ['trialRange','trialRange2'])$(id).oninput=()=>{options();say('trialStatus',L('Параметры изменились. Нажмите «Запустить A/B».','Parameters changed. Run A/B to apply.'));};
  $('trialSeed').oninput=()=>say('trialStatus',L('Для нового seed запустите A/B.','Run A/B to apply the new seed.'));
  $('trialRun').onclick=execute;
  $('trialGroup').onchange=e=>{group=Number(e.target.value);metrics();plot();};
  $('trialRelated').onclick=()=>jump(catalog[key].target[0]);
  $('trialCSV').onclick=()=>download('neurolab-'+result.key+'.csv',resultCsv(result),'text/csv;charset=utf-8');
  $('trialJSON').onclick=()=>download('neurolab-'+result.key+'.json',JSON.stringify({revision,...result},null,2),'application/json');
  $('trialSave').onclick=()=>{
    const {key,value,n,seed}=result,x={key,value,n,seed};
    history=[x,...history.filter(h=>JSON.stringify(h)!==JSON.stringify(x))].slice(0,12);
    try{localStorage.setItem(storageKey,JSON.stringify(history));say('trialStatus',L('Условия последнего запуска сохранены в этом браузере.','Last run settings saved in this browser.'));}
    catch{say('trialStatus',L('Хранилище недоступно: настройки останутся только на этой странице.','Storage is unavailable: settings remain on this page only.'));}
    historyUI();
  };
  $('trialClear').onclick=()=>{history=[];try{localStorage.removeItem(storageKey);}catch{}historyUI();say('trialStatus',L('Журнал очищен.','Notebook cleared.'));};
  configure(key);refresh();return {refresh};
}
