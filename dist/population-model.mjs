const count=m=>m.shape.reduce((a,b)=>a*b);
function rng(seed){let s=seed>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);}
function weighted(cdf,u){let a=0,b=cdf.length-1;while(a<b){const m=(a+b)>>>1;if(cdf[m]<=u)a=m+1;else b=m;}return a;}
export function buildAtlasGraph({meta,gray,white,csf},{seed=42,n=1800,lambda=12,base=.18,glia=.30}={}){
  const [X,Y,Z]=meta.shape,L=count(meta);
  if(![gray,white,csf].every(a=>a.length===L)||!Number.isInteger(n)||n<2||n>2500||
    !(lambda>=1&&lambda<=40)||!(base>=0&&base<=1)||!(glia>=0&&glia<=1)||!Number.isInteger(seed))throw Error('Invalid atlas or parameters');
  const g=new Float64Array(L),h=new Float64Array(L);
  let G=0,H=0;
  for(let i=0;i<L;i++){
    const inside=1-csf[i]/255;
    G+=gray[i]*inside;H+=(gray[i]+white[i])*inside;
    g[i]=G;h[i]=H;
  }
  if(!G||!H)throw Error('Empty tissue weights');
  const a=rng(seed),b=rng(seed^0xad1f003f),nodes=[],edges=[],degree=Array(n).fill(0);
  let neurons=0,length=0;
  for(let i=0;i<n;i++){
    const type=a()<glia?'G':a()<.2?'I':'E';
    const j=type==='G'?weighted(h,a()*H):weighted(g,a()*G), ix=j%X,iy=Math.floor(j/X)%Y,iz=Math.floor(j/(X*Y));
    const [x,y,z]=[ix,iy,iz].map((v,d)=>meta.origin[d]+meta.spacing[d]*(v+a()-.5));
    nodes.push({id:i,x,y,z,type,atlasVoxel:j});if(type!=='G')neurons++;
  }
  const max=3*lambda,max2=max*max;
  for(const s of nodes){if(s.type==='G')continue;
    for(const t of nodes){
      if(s.id===t.id||t.type==='G')continue;
      const u=b(),ds=(s.x-t.x)**2+(s.y-t.y)**2+(s.z-t.z)**2;
      if(ds>max2)continue;
      const d=Math.sqrt(ds);
      if(u<base*Math.exp(-d/lambda)){edges.push([s.id,t.id,d]);degree[s.id]++;length+=d;}
    }
  }
  return {kind:'synthetic-population-proxies-not-cells',atlas:'ICBM152NLin2009cAsym',model:'tissue-weighted-proxy-v1',units:'millimeter',seed,n,lambda,base,glia,neurons,edges,nodes,degree,maxDistance:max,meanLength:edges.length?length/edges.length:0,density:neurons>1?edges.length/(neurons*(neurons-1)):0};
}
