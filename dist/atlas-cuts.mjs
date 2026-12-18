export const directions={
 x:{index:0,sign:1,min:-78,max:78,home:0},
 y:{index:2,sign:-1,min:-104,max:72,home:-20},
 z:{index:1,sign:1,min:-62,max:82,home:18}
};
export const toMNI=(x,y,z)=>[x,-z,y];
/** Single half-space intersection. The input surface is never changed. */
export function clipSurface(positions,indices,normals,axis,offset,sign=1){
  const dist=i=>sign*(positions[3*i+axis]-offset);
  const nv=positions.length/3,eps=1e-6;
  let left=false,right=false;
  for(let i=0;i<nv;i++){const d=dist(i);if(d < -eps)left=true;else right=true;if(left&&right)break;}
  if(!left)return {positions,indices,normals,unchanged:true,edges:new Float32Array()};
  if(!right)return null;
  const vp=[],vs=[],faces=[],seenEdges=new Set(),outline=[];
  const map=new Map(),orig=new Int32Array(nv).fill(-1);
  function remember(i){
    if(orig[i]>=0)return orig[i];
    const j=vp.length/3,k=i*3;
    orig[i]=j;vp.push(...positions.subarray(k,k+3));vs.push(...normals.subarray(k,k+3));return j;
  }
  function cut(a,b){
    const da=dist(a),db=dist(b);
    if(Math.abs(da)<=eps)return remember(a);
    if(Math.abs(db)<=eps)return remember(b);
    const i=Math.min(a,b),j=Math.max(a,b),key=i*nv+j;
    if(map.has(key))return map.get(key);
    const mix=da/(da-db),id=vp.length/3;
    for(let d=0;d<3;d++){
      vp.push(d===axis?offset:positions[a*3+d]+mix*(positions[b*3+d]-positions[a*3+d]));
      vs.push(normals[a*3+d]+mix*(normals[b*3+d]-normals[a*3+d]));
    }
    const l=Math.hypot(vs[id*3],vs[id*3+1],vs[id*3+2]);if(l)for(let k=0;k<3;k++)vs[id*3+k]/=l;
    map.set(key,id);return id;
  }
  const ad=(arr,v)=>{if(arr.at(-1)!==v)arr.push(v);};
  for(let f=0;f<indices.length;f+=3){
    const tri=[indices[f],indices[f+1],indices[f+2]];
    const count=tri.filter(i=>dist(i)>=-eps).length;
    if(count===3){faces.push(...tri.map(remember));continue;}
    if(count===0)continue;
    const poly=[],boundary=[];
    for(let n=0;n<3;n++){
      const a=tri[n],b=tri[(n+1)%3],da=dist(a),db=dist(b),ina=da>=-eps,inb=db>=-eps;
      if(ina)ad(poly,remember(a));
      if(ina!==inb){const j=cut(a,b);ad(poly,j);ad(boundary,j);}
      else if(ina&&Math.abs(da)<=eps)ad(boundary,remember(a));
    }
    if(poly[0]===poly.at(-1))poly.pop();
    for(let i=1;i+1<poly.length;i++)if(poly[0]!==poly[i]&&poly[0]!==poly[i+1]&&poly[i]!==poly[i+1])faces.push(poly[0],poly[i],poly[i+1]);
    if(boundary.length>=2){
      const a=boundary[0],b=boundary.find(x=>x!==a);
      if(b!==undefined){const k=[Math.min(a,b),Math.max(a,b)].join(':');
        if(!seenEdges.has(k)){seenEdges.add(k);outline.push(...vp.slice(a*3,a*3+3),...vp.slice(b*3,b*3+3));}}
    }
  }
  if(!faces.length)return null;
  return {positions:Float32Array.from(vp),indices:Uint32Array.from(faces),normals:Float32Array.from(vs),edges:Float32Array.from(outline)};
}
