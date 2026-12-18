/** Canvas renderer for the same atlas geometry when GPU/WebGL is unavailable. */
import * as T from './three.mjs';
function colors(r,g,b){
  return Array.from({length:64},(_,i)=>'rgb('+[r,g,b].map(v=>Math.min(255,Math.round(v*(.23+1.06*i/63)))).join(',')+')');
}
const palettes=new Map();
const pal=[colors(141,185,208),colors(150,162,210)];
export class CanvasRenderer {
  constructor(){this.domElement=document.createElement('canvas');this.domElement.dataset.backend='canvas';this.ctx=this.domElement.getContext('2d',{alpha:true});this.ratio=1;this.matrix=new T.Matrix4();this.cache=new WeakMap();}
  setClearColor(){}
  setPixelRatio(d){this.ratio=Math.min(d,1.35);}
  setSize(w,h){let c=this.domElement;c.style.width=w+'px';c.style.height=h+'px';w=Math.round(w*this.ratio);h=Math.round(h*this.ratio);if(c.width!==w||c.height!==h){c.width=w;c.height=h;}}
  mesh(m,ci){
    let out=this.cache.get(m);if(out&&out.g===m.geometry)return out;
    const g=m.geometry,p=g.attributes.position.array,n=g.attributes.normal.array,ix=g.index.array;
    const projected=new Float32Array(p.length),shades=new Uint8Array(ix.length/3);
    for(let i=0;i<ix.length;i+=3){const a=3*ix[i],b=3*ix[i+1],c=3*ix[i+2];
      let nx=(n[a]+n[b]+n[c])/3,ny=(n[a+1]+n[b+1]+n[c+1])/3,nz=(n[a+2]+n[b+2]+n[c+2])/3;
      let lit=.29+Math.max(0,-nx*.45+ny*.74+nz*.47)*.62+Math.max(0,nx*.64+ny*.30-nz*.64)*.21;
      shades[i/3]=Math.min(63,Math.round(lit*63));
    }
    out={g,p,ix,projected,shades,ci};this.cache.set(m,out);return out;
  }
  render(scene,camera){
    camera.updateMatrixWorld();this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const m=this.matrix.elements,c=this.domElement,w=c.width,h=c.height,ctx=this.ctx;
    ctx.clearRect(0,0,w,h);
    const buckets=Array.from({length:128},()=>[]);let ci=-1;
    const mid=Math.hypot(camera.position.x,camera.position.y-9,camera.position.z-16);
    for(const obj of scene.children){if(!obj.isMesh)continue;ci++;if(!obj.visible)continue;
      const a=this.mesh(obj,ci),{p,ix,projected:q}=a;
      for(let j=0;j<p.length;j+=3){const x=p[j],y=p[j+1],z=p[j+2],W=m[3]*x+m[7]*y+m[11]*z+m[15];
        q[j]=(m[0]*x+m[4]*y+m[8]*z+m[12])/W*w/2+w/2;
        q[j+1]=h/2-(m[1]*x+m[5]*y+m[9]*z+m[13])/W*h/2;
        q[j+2]=W;
      }
      for(let i=0;i<ix.length;i+=3){const f=3*ix[i],s=3*ix[i+1],t=3*ix[i+2],depth=(q[f+2]+q[s+2]+q[t+2])/3;
        const b=Math.max(0,Math.min(127,Math.floor((depth-mid+112)*.568)));buckets[b].push({f,s,t,a,depth,shade:a.shades[i/3],opacity:obj.userData.previewAlpha??1,color:obj.userData.faceColors?.[i/3]??obj.userData.flatColor});}
    }
    ctx.lineWidth=.72*this.ratio;ctx.lineJoin='round';
    for(let b=127;b>=0;b--){
      buckets[b].sort((a,b)=>b.depth-a.depth);
      for(const {a,f,s,t,shade,color,opacity} of buckets[b]){
        const q=a.projected; if(Math.min(q[f],q[s],q[t])>w||Math.max(q[f],q[s],q[t])<0||Math.min(q[f+1],q[s+1],q[t+1])>h||Math.max(q[f+1],q[s+1],q[t+1])<0)continue;
        if(color&&!palettes.has(color)){const n=parseInt(color.slice(1),16);palettes.set(color,colors(n>>16,n>>8&255,n&255));}
        ctx.globalAlpha=opacity;ctx.fillStyle=ctx.strokeStyle=(palettes.get(color)||pal[a.ci])[shade];ctx.beginPath();ctx.moveTo(q[f],q[f+1]);ctx.lineTo(q[s],q[s+1]);ctx.lineTo(q[t],q[t+1]);ctx.closePath();ctx.fill();ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
  }
}
