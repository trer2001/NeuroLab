export const names=['Вход','Таламус','Зрительная кора','Ассоциативная кора'];
export class Network {
  constructor(seed=42){
    let s=seed>>>0;
    this.rand=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
    this.t=0; this.onset=90; this.strength=16; this.inhibition=1; this.spikeCounts=[0,0,0,0];
    this.n=Array.from({length:64},(_,i)=>({i,g:i>>4,inhib:i%16>=12,v:-65,u:-13,last:-100,edges:[]}));
    for(const n of this.n) for(const m of this.n){
      if(n===m)continue;
      const forward=!n.inhib&&m.g===n.g+1;
      const local=m.g===n.g;
      if((forward&&this.rand()<.38)||(local&&this.rand()<.17))
        n.edges.push({j:m.i,dt:forward?6+Math.floor(this.rand()*5):2+Math.floor(this.rand()*3),w:n.inhib?-4.5:forward?11.0:2.6});
    }
    this.q=Array.from({length:16},()=>new Float64Array(64));
    this.hist=[]; this.spikes=[]; this.total=0; this.signal=[];
  }
  pulse(){this.onset=this.t+1;}
  step(){
    const t=++this.t,b=this.q[t%16]; const count=[0,0,0,0];
    for(const n of this.n){
      const ext=(n.g===0&&t>=this.onset&&t<this.onset+105)?this.strength:0;
      const I=.7+ext+b[n.i]+(this.rand()-.5)*1.1;
      const a=n.inhib?.1:.02, bb=n.inhib?.20:.20, d=n.inhib?2:8;
      const f=v=>.04*v*v+5*v+140-n.u+I;
      n.v+=.5*f(n.v); n.v+=.5*f(n.v); n.u+=a*(bb*n.v-n.u);
      if(n.v>=30){n.v=-65;n.u+=d;n.last=t;count[n.g]++;this.spikeCounts[n.g]++;this.total++;
        this.spikes.push({t,i:n.i,g:n.g});for(const e of n.edges)this.q[(t+e.dt)%16][e.j]+=e.w*(n.inhib?this.inhibition:1);
      }
    }
    b.fill(0);this.hist.push(count);if(this.hist.length>220)this.hist.shift();
    if(this.spikes.length>1500)this.spikes.splice(0,200);
    this.signal.push({t,v:this.n[3].last===t?30:this.n[3].v});if(this.signal.length>240)this.signal.shift();
    return count;
  }
}
