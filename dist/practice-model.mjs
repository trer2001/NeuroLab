import {Network} from './network.mjs';

export const revision='0.5.0';
export const groupNames=[['Вход','Input'],['Таламус','Thalamus'],['Зрительная кора','Visual cortex'],['Ассоциативная кора','Association cortex']];
const bounded=(x,low,high)=>Math.max(low,Math.min(high,x));
export function runCircuit({strength=16,inhibition=1,seed=42}={}){
  const n=new Network(seed);n.strength=strength;n.inhibition=inhibition;
  const rows=[],first=[null,null,null,null];
  for(let i=1;i<=360;i++){
    const c=n.step();
    c.forEach((v,g)=>{if(v&&first[g]===null)first[g]=i;});
    rows.push({x:i,counts:c});
  }
  return {rows,first,counts:[...n.spikeCounts]};
}
// A teaching gamma-difference HRF, unit positive peak before convolution.
// This illustrates lag and temporal blur; it is not fitted to an acquisition.
export function simulateBold({gap=2,duration=1}={}){
  const dt=.1,N=551,second=5+duration+gap,f=(t,a,b)=>t>0?t**(a-1)*Math.exp(-t/b):0;
  const norm=(a,b)=>f((a-1)*b,a,b);
  const h=Array.from({length:321},(_,i)=>f(i*dt,6,1)/norm(6,1)-.16*f(i*dt,16,1)/norm(16,1));
  const neural=Array.from({length:N},(_,i)=>{
    const t=i*dt;return +(t>=5&&t<5+duration||t>=second&&t<second+duration);
  });
  const rows=neural.map((drive,i)=>{
    let bold=0;
    for(let k=0;k<=i&&k<h.length;k++)bold+=neural[i-k]*h[k]*dt;
    return {x:Number((i*dt).toFixed(1)),drive,bold};
  });
  const peak=rows.reduce((a,b)=>b.bold>a.bold?b:a);
  const peaks=rows.filter((p,i)=>i>0&&i<N-1&&p.bold>.05&&p.bold>rows[i-1].bold&&p.bold>=rows[i+1].bold).map(p=>p.x);
  return {rows,peak,peaks};
}
export function simulatePlasticity({delta=10,pairs=45}={}){
  // Δt=t_post−t_pre. Opposite signs on either side, with 0 excluded.
  // Nonlinear bounds avoid negative weights. This is not a fit to animal data.
  const rate=delta===0?0:(delta>0?.037:-.047)*Math.exp(-Math.abs(delta)/20);
  let weight=.5;
  const rows=[{x:0,weight}];
  for(let x=1;x<=pairs;x++){
    weight=bounded(weight+rate*(delta>0?1-weight:weight),0,1);
    rows.push({x,weight});
  }
  return {rows,weight,change:weight-.5};
}
export function runPair(key,{value,n,seed=42}){
  if(key==='stimulus')return {a:runCircuit({seed,strength:0}),b:runCircuit({seed,strength:value}),key,value,n,seed};
  if(key==='inhibition')return {a:runCircuit({seed,strength:n,inhibition:1}),b:runCircuit({seed,strength:n,inhibition:value}),key,value,n,seed};
  if(key==='bold')return {a:simulateBold({gap:14,duration:n}),b:simulateBold({gap:value,duration:n}),key,value,n,seed};
  if(key==='stdp')return {a:simulatePlasticity({delta:-value,pairs:n}),b:simulatePlasticity({delta:value,pairs:n}),key,value,n,seed};
  throw new Error('Unknown protocol');
}
export function resultCsv(p){
  let fields=p.key==='bold'?['drive','bold']:p.key==='stdp'?['weight']:['input','thalamus','visual','association'];
  let axis=p.key==='bold'?'time_s':p.key==='stdp'?'pair_number':'time_ms';
  return ['variant,protocol,value,secondary_parameter,seed,'+axis+','+fields.join(','),...['a','b'].flatMap(which=>p[which].rows.map(r=>
    [which.toUpperCase(),p.key,p.value,p.n??'',p.key==='inhibition'||p.key==='stimulus'?p.seed:'',r.x,...(r.counts??fields.map(f=>r[f]))].join(',')
  ))].join('\n')+'\n';
}
