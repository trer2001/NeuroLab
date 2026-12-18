export const modelVersion='hh-tree-1';
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
const mag=a=>Math.hypot(...a);
const unit=a=>a.map(v=>v/mag(a));
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const mul=(a,k)=>a.map(x=>x*k);
export function growCell({seed=42,kind='pyramid'}={}){
  if(!['pyramid','radial','bipolar'].includes(kind))throw Error('Unknown morphology');
  const rand=rng(seed),noise=()=>rand()*2-1;
  const nodes=[{id:0,p:-1,xyz:[0,0,0],radius:7,type:'soma',g:0}];
  function node(parent,d,L,r,type){
    const xyz=add(nodes[parent].xyz,mul(unit(d),L)), p=parent;
    // Conductance density is a dimensioned, normalized teaching proxy, not reconstructed resistivity.
    const g=type==='axon'?2.7:cap(.22+r*r*.88/L,.22,1.1);
    nodes.push({id:nodes.length,p,xyz,radius:r,type,g});return nodes.length-1;
  }
  function twig(p,dir,length,r,depth){
    const u=unit(dir);
    for(let i=0;i<3;i++){
      const d=u.map(a=>a+.15*noise());
      p=node(p,d,length*(.8+.35*rand())/3,r*Math.pow(.86,i),'dendrite');
    }
    if(!depth)return p;
    for(const s of [-1,1]){
      const veer=[s*(.28+rand()*.32),noise()*.35,noise()*.59];
      const v=add(u,veer);
      twig(p,v,length*(.56+.21*rand()),r*(.58+.18*rand()),depth-1);
    }
    return p;
  }
  let near;
  if(kind==='pyramid'){
    near=twig(0,[.1,1,.04],83,2.9,3);
    for(let j=0;j<5;j++){const a=j*Math.PI*2/5;twig(0,[Math.cos(a),-.28+noise()*.35,Math.sin(a)],49+rand()*15,2.1,2);}
  } else if(kind==='radial'){
    for(let j=0;j<8;j++){const a=j*Math.PI*2/8, p=twig(0,[Math.cos(a),Math.sin(a),noise()*.6],63+rand()*17,2.1,2);if(j===1)near=p;}
  } else {
    near=twig(0,[.05,1,-.06],90,2.6,3);twig(0,[-.02,-1,.10],75,2.6,3);
  }
  let ax=0,terminal;
  for(let i=0;i<12;i++){
    const v=kind==='bipolar'?[.86,-.56,.18]:[.34+.20*Math.sin(i*.65),-1,.12*Math.cos(i*.55)];
    ax=node(ax,v,11,1.1-.025*i,'axon');
  }
  terminal=ax;
  for(const s of [-1,1]){let p=terminal;for(let i=0;i<3;i++)p=node(p,[s*.7,-.56,.32*s],9,.65-.11*i,'axon');}
  return {seed,kind,nodes,near,terminal};
}
export function nernst(out,inside,kelvin=279.45,z=1){
  if(!(out>0&&inside>0&&kelvin>0&&z!==0))throw Error('Invalid Nernst values');
  return 1000*8.31446261815324*kelvin/(z*96485.33212)*Math.log(out/inside);
}
const vtrap=(x,k)=>Math.abs(x)<1e-7?k+x/2:x/(-Math.expm1(-x/k));
export function rates(v){
  return [.1*vtrap(v+40,10),4*Math.exp(-(v+65)/18),.07*Math.exp(-(v+65)/20),1/(1+Math.exp(-(v+35)/10)),.01*vtrap(v+55,10),.125*Math.exp(-(v+65)/80)];
}
const gate=(g,a,b,dt)=>g+(a/(a+b)-g)*(-Math.expm1(-(a+b)*dt));
const dt0=.025;
export function simulateCell(cell,{amp=32,na=1,kOut=10,duration=44,dt=dt0,input='soma',trace=true}={}){
  if(!(amp>=0&&amp<=75&&na>=0&&na<=1.4&&kOut>=6&&kOut<=13&&dt>0&&dt<=.05&&duration>=12&&duration<=88))throw Error('Unsupported parameters');
  const {nodes,near,terminal}=cell,n=nodes.length,Ena=nernst(400,50),Ek=nernst(kOut,245),El=-54.4;
  const source=input==='dendrite'?near:0;
  let v=new Float64Array(n).fill(-65),next=new Float64Array(n);
  const a=new Float64Array(n),b=new Float64Array(n),q=new Float64Array(n);
  const cable=new Float64Array(n),active=nodes.filter(o=>o.type!=='dendrite');
  const rr=rates(-65);
  for (const {id:i} of active){a[i]=rr[0]/(rr[0]+rr[1]);b[i]=rr[2]/(rr[2]+rr[3]);q[i]=rr[4]/(rr[4]+rr[5]);}
  const out=[],t0=8,span=4,settle=14,rec=Math.max(1,Math.round(.10/dt));
  let somaPeak=-Infinity,tipPeak=-Infinity,first=null,tipFirst=null,spikes=0,tipSpikes=0;
  for(let step=-Math.round(settle/dt);step<=Math.round(duration/dt);step++){
    const t=step*dt;
    cable.fill(0);
    for(let i=1;i<n;i++){const {p,g}=nodes[i],flow=g*(v[p]-v[i]);cable[i]+=flow;cable[p]-=flow;}
    const stim=t>=t0&&t<t0+span?amp:0;
    for(let i=0;i<n;i++){
      if(nodes[i].type==='dendrite'){
        const g=.30;
        next[i]=(v[i]+dt*(g*(-65)+cable[i]+(i===source?stim:0)))/(1+dt*g);
        continue;
      }
      const rate=rates(v[i]);
      a[i]=gate(a[i],rate[0],rate[1],dt);
      b[i]=gate(b[i],rate[2],rate[3],dt);
      q[i]=gate(q[i],rate[4],rate[5],dt);
      const gNa=120*na*a[i]**3*b[i],gK=36*q[i]**4,gL=.3;
      next[i]=(v[i]+dt*(gNa*Ena+gK*Ek+gL*El+cable[i]+(i===source?stim:0)))/(1+dt*(gNa+gK+gL));
    }
    if(step>=0){
      somaPeak=Math.max(somaPeak,next[0]);tipPeak=Math.max(tipPeak,next[terminal]);
      if(step>0&&v[0]<0&&next[0]>=0){first=first??t;spikes++;}
      if(step>0&&v[terminal]<0&&next[terminal]>=0){tipFirst=tipFirst??t;tipSpikes++;}
      if(trace&&step%rec===0){
        out.push({t:Number(t.toFixed(5)),v:Float32Array.from(next),stim,
          ina:120*na*a[0]**3*b[0]*(next[0]-Ena),ik:36*q[0]**4*(next[0]-Ek),ileak:.3*(next[0]-El)});
      }
    }
    [v,next]=[next,v];
  }
  return {model:modelVersion,parameters:{amp,na,kOut,duration,dt,input,temperatureC:6.3},Ena,Ek,frames:out,somaPeak,tipPeak,first,tipFirst,spikes,tipSpikes};
}
const sigmoid=x=>1/(1+Math.exp(-x));
export function fitReadout(train,test,epochs=850){
  const features=(a,na)=>[1,(a-22)/22,(na-.75)/.55];
  const w=[0,0,0],loss=[];
  if(train.length<10||test.length<5)throw Error('Too few data');
  for(let e=0;e<epochs;e++){
    const d=[0,0,0];let sum=0;
    for(const {amp,na,y} of train){
      const x=features(amp,na),p=sigmoid(w.reduce((s,v,i)=>s+v*x[i],0));
      for(let j=0;j<3;j++)d[j]+=(p-y)*x[j];
      sum-=y*Math.log(Math.max(1e-12,p))+(1-y)*Math.log(Math.max(1e-12,1-p));
    }
    for(let j=0;j<3;j++)w[j]-=.48*(d[j]/train.length+(j?.005*w[j]:0));
    if(e%20===0||e===epochs-1)loss.push([e,sum/train.length]);
  }
  const predict=(amp,na)=>sigmoid(features(amp,na).reduce((s,x,i)=>s+x*w[i],0));
  const evidence=test.map(r=>({...r,probability:predict(r.amp,r.na)}));
  const confusion=[0,0,0,0];for(const q of evidence)confusion[2*q.y+Number(q.probability>=.5)]++;
  return {predict,w,loss,evidence,confusion,accuracy:(confusion[0]+confusion[3])/evidence.length,
    baseline:Math.max(confusion[0]+confusion[1],confusion[2]+confusion[3])/evidence.length,trainCount:train.length,testCount:test.length};
}
export function trainSurrogate(cell,kOut=10){
  const train=[],test=[],rows=[];
  for(let y=0;y<8;y++)for(let x=0;x<10;x++){
    const amp=x*5,na=Number((.34+y*.125).toFixed(3));
    const r=simulateCell(cell,{amp,na,kOut,duration:28,dt:.05,trace:false});
    const v={amp,na,y:Number(r.spikes>0)};
    rows.push(v);((x+3*y)%4===0?test:train).push(v);
  }
  return {...fitReadout(train,test),rows};
}
export function traceCsv(r,cell){
  const header='time_ms,soma_mv,axon_mv,dendrite_mv,stimulus_ua_cm2,soma_inward_outward_na_ua_cm2,soma_k_ua_cm2,soma_leak_ua_cm2';
  return [header,...r.frames.map(f=>[f.t,f.v[0],f.v[cell.terminal],f.v[cell.near],f.stim,f.ina,f.ik,f.ileak].join(','))].join('\n')+'\n';
}
