export const steps=160;
function random(seed){let s=seed>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);}
const add=(a,b)=>a.map((v,i)=>v+b[i]), times=(a,s)=>a.map(v=>v*s);
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const unit=a=>times(a,1/(Math.hypot(...a)||1));
export const paths=[], sites=[];
const rng=random(20262);
function branch(start,dir,len,r,level,group,reveal,axon=false,parent=null,attach=0){
  const ev=[start];dir=unit(dir);
  const side=unit([-dir[1],dir[0],.25]);
  const count=5+level;
  for(let i=1;i<=count;i++){
    const t=i/count;
    ev.push(add(add(start,times(dir,len*t)),times(side,len*(Math.sin(t*2.7)*.12+(rng()-.5)*.11))));
    ev[i][2]+=(rng()-.5)*len*.27;
  }
  const id=paths.length;paths.push({id,ev,r,group,reveal,axon,level,parent,attach});
  if(!axon&&level>0){
    for(let i=1;i<count;i++){
      const sign=rng()<.5?1:-1;const tw=unit(add(times(side,sign),[0,0,(rng()-.5)*1.5]));
      sites.push({id:sites.length,branch:id,group,t:(i+.45)/count,dir:tw,len:2.5+rng()*2.9});
    }
  }
  if(level>0)for(let k=0;k<2;k++){
    const t=.67+.31*k,j=Math.floor(t*count),orig=lerp(ev[j],ev[Math.min(j+1,count)],t*count-j);
    const u=unit(add(dir,times(side,(k===0?1:-1)*(.5+rng()*.52))));
    u[2]+=(rng()-.5)*.93;
    branch(orig,u,len*(.51+rng()*.16),r*.63,level-1,group,reveal+16+k*6,axon,id,t);
  }
}
branch([0,5,0],[.07,1,.05],43,4.0,3,0,0);
branch([0,10,0],[-.65,.91,-.45],29,2.7,2,0,8);
branch([1,0,0],[1,.49,.25],37,3.8,2,1,1);
branch([-2,0,1],[-1,.3,.28],40,3.3,2,1,6);
branch([0,-3,0],[.75,-.53,-.42],35,2.9,2,2,8);
branch([-1,-4,-1],[-.7,-.39,-.5],38,2.8,2,2,7);
branch([2,-6,1],[.18,-1,.13],64,1.9,2,3,0,true);
export function spinePoint(s){const ev=paths[s.branch].ev,t=s.t*(ev.length-1),i=Math.floor(t);return lerp(ev[i],ev[i+1],t-i);}
export const scenarios={
 motor:{focus:1,birth:.065,loss:.037,stabilize:.18,about:['Тренировка новой моторной задачи увеличивает перестройку шипиков в модели. Реальный аналог наблюдали у мышей, не в этом нейроне.','Novel motor training increases spine turnover in the model. The real analogue was observed in mice, not in this neuron.'],source:'https://doi.org/10.1038/nature08389'},
 sensory:{focus:0,birth:.058,loss:.042,stabilize:.15,about:['Новый сенсорный опыт меняет то, на каких ветвях шипики чаще появляются и сохраняются. Аналог наблюдали у мышей.','Novel sensory experience changes which branches more often gain and retain spines. An analogue was observed in mice.'],source:'https://doi.org/10.1038/nature08577'},
 rest:{focus:-1,birth:.008,loss:.021,stabilize:.075,about:['Контроль: фоновые образование и исчезновение отдельных шипиков. Это условная модель, а не измеренный темп.','Control: background formation and loss of individual spines. Rates are illustrative, not empirical.'],source:'https://doi.org/10.1038/nature08389'},
 development:{focus:0,birth:.040,loss:.026,stabilize:.14,about:['Здесь отрастают и ветвятся сами дендриты. Это отдельный сценарий развития, вдохновлённый экспериментом на головастиках Xenopus, не обычное мышление взрослого человека.','This separate development scenario grows dendritic branches. It is inspired by an experiment in Xenopus tadpoles, not ordinary adult human cognition.'],source:'https://doi.org/10.1038/nature00987'}
};
export function extent(branch,scenario,frame){
  if(scenario!=='development'||branch.axon)return 1;
  if(branch.parent!==null&&extent(paths[branch.parent],scenario,frame)<branch.attach)return 0;
  return Math.max(0,Math.min(1,(frame-branch.reveal+7)/(18+branch.level*6)));
}
export function simulate(scenario='motor',seed=73691){
  const R=random(seed),p=scenarios[scenario];
  const initial=sites.map(s=>R()<.33&&((scenario!=='development')||s.t<extent(paths[s.branch],scenario,0))?1:0);
  let live=[...initial], age=live.map(x=>x?100:0), cohort=live.map(()=>false);
  let born=0,lost=0;
  const frames=[];
  for(let t=0;t<=steps;t++){
    if(t>0&&t%2===0)for(let i=0;i<sites.length;i++){
      const s=sites[i],v=R(),u=R(),phase=t<110?1:.27,inFocus=s.group===p.focus;
      if(s.t>extent(paths[s.branch],scenario,t))continue;
      if(!live[i]){
        if(v<.002+p.birth*phase*(inFocus?1:.23)){live[i]=2;age[i]=0;cohort[i]=true;born++;}
      }else if(live[i]===2){
        age[i]+=2;if(v<p.loss*(inFocus?.9:1.55)){live[i]=0;cohort[i]=false;lost++;}
        else if(age[i]>=8&&u<p.stabilize*(inFocus?1:.45))live[i]=3;
      }else if(v<(live[i]===3?.003:.004+(.008*phase*(inFocus?1:0)))){live[i]=0;cohort[i]=false;lost++;}
    }
    frames.push({t,live:Uint8Array.from(live),age:Uint8Array.from(age),born,lost,active:live.filter(Boolean).length,stable:live.filter((x,i)=>x===3&&cohort[i]).length,branches:paths.filter(path=>!path.axon&&extent(path,scenario,t)>.05).length});
  }
  return frames;
}
