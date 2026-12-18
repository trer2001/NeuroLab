export const meshVersion='H01-20210601';
export function unpackSkeleton(bytes){
  if(bytes.byteLength<4)throw Error('Missing header');
  const n=new DataView(bytes).getUint32(0,true);
  if(!n||bytes.byteLength!==4+n*24)throw Error('Invalid H01 size');
  return {n,xyzr:new Float32Array(bytes,4,4*n),parents:new Int32Array(bytes,4+16*n,n),types:new Int32Array(bytes,4+20*n,n)};
}
function rng(seed){let s=seed>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);}
export function buildHypothesis({seed=42,n=360,lambda=85,base=.18,glia=.30}={}){
  if(!Number.isInteger(n)||n<2||n>1000||!Number.isInteger(seed)||!Number.isFinite(lambda)||lambda<=0||!(base>=0&&base<=1)||!(glia>=0&&glia<=1))throw Error('Invalid block parameters');
  const side=500,pick=rng(seed), links=rng(seed^0xa3ef27a1);
  const nodes=Array.from({length:n},(_,i)=>({id:i,x:pick()*side,y:pick()*side,z:pick()*side,type:pick()<glia?'G':pick()<.2?'I':'E'}));
  const edges=[],degree=Array(n).fill(0);
  let length=0,neurons=0;
  for(const a of nodes){
    if(a.type==='G')continue;
    neurons++;
    for(const b of nodes){
      if(a.id===b.id||b.type==='G')continue;
      const d=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),p=base*Math.exp(-d/lambda);
      if(links()<p){edges.push([a.id,b.id,d]);degree[a.id]++;length+=d;}
    }
  }
  return {kind:'synthetic-not-anatomical',model:'distance-exp-v1',side,units:'micrometer',seed,n,lambda,base,glia,nodes,edges,degree,neurons,meanLength:edges.length?length/edges.length:0,density:neurons>1?edges.length/(neurons*(neurons-1)):0};
}
