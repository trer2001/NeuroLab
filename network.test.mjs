import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Network} from './dist/network.mjs';
function run(stim=16,inhibition=1){const n=new Network();n.strength=stim;n.inhibition=inhibition;for(let i=0;i<350;i++)n.step();return n;}
test('zero stimulus does not produce spikes',()=>assert.equal(run(0).total,0));
test('stimulus crosses the four groups with a delay',()=>{const n=run();assert.deepEqual([0,1,2,3].map(g=>n.spikes.find(s=>s.g===g)?.t),[92,100,109,118]);});
test('reproducible, finite model; changing inhibition changes output',()=>{const n=run();assert.deepEqual(n.spikes,run().spikes);assert.ok(n.n.every(a=>Number.isFinite(a.v)&&Number.isFinite(a.u)));assert.notDeepEqual(run(16,3).spikeCounts,n.spikeCounts);});

import {readFileSync} from 'node:fs';
import {regions,majority} from './dist/regions.mjs';
import {mniPeaks} from './dist/research.mjs';
test('matching label counts and all 34 cortical regions per hemisphere',()=>{
  assert.equal(regions.filter(Boolean).length,34);
  for(const h of ['L','R']){const a=readFileSync('dist/dk-'+h+'.bin');assert.equal(a.length,10242);assert.equal(new Set([...a].filter(i=>regions[i])).size,34);}
  assert.equal(majority(8,21,21),21);
});
test('all 18 cluster peaks are in MRI bounds; tissue shapes match',()=>{
  const {shape,origin,spacing}=JSON.parse(readFileSync('dist/mri.json'));
  assert.equal(mniPeaks.length,18);
  for(const p of mniPeaks){assert.ok(p[3]>200);p.slice(0,3).forEach((mm,d)=>{const index=Math.round((mm-origin[d])/spacing[d]);assert.ok(index>=0&&index<shape[d]);});}
  for(const t of ['GM','WM','CSF'])assert.equal(readFileSync('dist/tissue-'+t+'.bin').length,shape.reduce((a,b)=>a*b,1));
});

import {paths,sites,simulate,extent} from './dist/plastic-model.mjs';
import {functions,deep} from './dist/functions.mjs';
test('every DK cortical region has bilingual functional notes',()=>regions.forEach((v,i)=>{if(v)assert.equal(functions[i].length,2);}));
test('HD mesh, labels and MRI volume have matching dimensions',()=>{
  for(const h of ['L','R'])for(const p of ['white','pial']){
    const b=readFileSync('dist/hd-'+p+'-'+h+'.bin');assert.equal(b.readUInt32LE(0),40962);assert.equal(b.readUInt32LE(4),245760);
    assert.equal(b.length,8+40962*12+245760*2);assert.equal(readFileSync('dist/hd-dk-'+h+'.bin').length,40962);
  }
  assert.equal(readFileSync('dist/mri-hd.bin').length,193*229*193);
  const mask=readFileSync('dist/subcortical.bin');assert.equal(mask.length,97*115*97);assert.equal(new Set(mask).size,deep.length);
});
test('spine accounting and distinct scenarios remain deterministic',()=>{
  const motor=simulate('motor'),rest=simulate('rest');
  assert.deepEqual(motor,simulate('motor'));
  assert.ok(motor.at(-1).born>rest.at(-1).born);
  for(const f of motor){assert.equal(f.active,motor[0].active+f.born-f.lost);assert.ok(f.active<=sites.length);}
});
test('dendritic branches grow only in development and remain attached',()=>{
  assert.equal(simulate('motor')[0].branches,simulate('motor').at(-1).branches);
  assert.ok(simulate('development')[0].branches<simulate('development').at(-1).branches);
  for(let t=0;t<=160;t++)for(const p of paths.filter(a=>!a.axon&&a.parent!==null))if(extent(p,'development',t)>0)assert.ok(extent(paths[p.parent],'development',t)>=p.attach);
});

import {lessons,bookshelf} from './dist/lessons.mjs';
import {gunzipSync} from 'node:zlib';
test('the 12 illustrated bilingual lessons have complete steps and recognized sources',()=>{
  assert.equal(lessons.length,12);assert.equal(new Set(lessons.map(l=>l.key)).size,12);
  for(const l of lessons){assert.equal(l.steps.length,4);assert.ok(l.src[0].startsWith('https://'));assert.ok(l.steps.every(s=>s.name.every(Boolean)&&s.body.every(Boolean)&&s.icon));}
  assert.equal(bookshelf.filter(r=>r[3].includes('RU')).length,4);
});
test('MRI volume catalogs carry true dimensions and complete gzipped slabs',()=>{
  for(const [name,spacing] of [['t2',1],['uhd',.5]]){
    const c=JSON.parse(readFileSync('dist/mri-'+name+'.json'));assert.ok(c.spacing.every(x=>x===spacing));
    const sizes=c.files.map(f=>gunzipSync(readFileSync('dist/'+f)).length);
    assert.equal(sizes.reduce((a,b)=>a+b,0),c.shape.reduce((a,b)=>a*b,1));
  }
});

import {runPair,resultCsv,simulateBold,simulatePlasticity} from './dist/practice-model.mjs';
test('paired circuit uses identical seeds and stimulus for the inhibition control',()=>{
  let p=runPair('inhibition',{value:1,n:16,seed:42});assert.deepEqual(p.a,p.b);
  p=runPair('stimulus',{value:16,n:null,seed:42});
  assert.equal(p.a.counts.reduce((x,y)=>x+y),0);assert.ok(p.b.counts.every(x=>x>0));
  for (const q of [p.a,p.b]) for(let g=0;g<4;g++) assert.equal(q.rows.reduce((x,row)=>x+row.counts[g],0),q.counts[g]);
});
test('BOLD model is causal and close pulses merge',()=>{
  const a=simulateBold({gap:14,duration:1}),b=simulateBold({gap:2,duration:1});
  assert.deepEqual(a.rows.filter(r=>r.x<5).map(r=>r.bold),Array(50).fill(0));
  assert.equal(a.peaks.length,2);assert.equal(b.peaks.length,1);assert.ok(b.peak.x>8);
  assert.deepEqual(simulateBold({gap:14,duration:1}),a);
});
test('paired STDP has opposing effects, and a longer interval weakens both',()=>{
  assert.equal(simulatePlasticity({delta:0,pairs:99}).weight,.5);
  for (const sign of [-1,1]){
    const a=simulatePlasticity({delta:sign*10}),b=simulatePlasticity({delta:sign*55});
    assert.equal(Math.sign(a.change),sign);assert.ok(Math.abs(a.change)>Math.abs(b.change));
    assert.ok(a.rows.every(r=>r.weight>=0&&r.weight<=1));
  }
});
test('CSV captures both full trajectories, parameters and time units',()=>{
  const p=runPair('stimulus',{seed:52,value:17,n:null}),s=resultCsv(p).trim().split('\n');
  assert.equal(s.length,721);assert.match(s[0],/seed,time_ms,input/);
  assert.match(s[1],/^A,stimulus,17,,52,1,/);assert.match(s[361],/^B,stimulus,17,,52,1,/);
  assert.equal(s[0].split(',').length,s[720].split(',').length);
});

import {sameGrid,pixelToIndices,projectPixel,toWorld,distanceMm,stops} from './dist/mri-tools.mjs';
import {unpackSkeleton,buildHypothesis} from './dist/cells-model.mjs';
const catalog=name=>JSON.parse(readFileSync('dist/'+name+'.json'));
test('matched MRI grids compare; high-resolution 2009b is rejected',()=>{
  const a=catalog('mri-hd'),b=catalog('mri-t2');assert.ok(sameGrid(a,b));
  assert.equal(sameGrid(a,catalog('mri-uhd')),false);assert.equal(sameGrid(a,{...b,origin:[-97,-132,-78]}),false);
});
test('MRI pixel and world geometry are consistent across all three planes',()=>{
  const m=catalog('mri-hd');
  for(const p of ['x','y','z']){
    const q=pixelToIndices(p,26,47,63,m.shape);
    assert.deepEqual(projectPixel(p,q,m.shape),[26,47]);
    const v=pixelToIndices(p,29,51,63,m.shape);
    assert.equal(distanceMm(toWorld(q,m),toWorld(v,m)),5);
  }
  assert.equal(distanceMm([1,0,0],[4,4,0]),5);
});
test('all six MRI tour targets lie in their atlas masks',()=>{
  const {shape:[X,Y],origin,spacing}=catalog('mri'),d=catalog('subcortical'),v=readFileSync('dist/subcortical.bin');
  for(const [id] of stops){const [x,y,z]=d[id].map((c,i)=>Math.round((c-origin[i])/spacing[i]));assert.equal(v[x+X*(y+Y*z)],id);}
});
test('all 104 published H01 skeletons have their expected counts and valid local parent indices',()=>{
  const c=catalog('h01/index');assert.equal(c.length,104);assert.equal(new Set(c.map(r=>r.id)).size,104);
  for(const r of c){
    const s=unpackSkeleton(Uint8Array.from(gunzipSync(readFileSync('dist/h01/'+r.file))).buffer);
    assert.equal(s.n,r.nodes);
    let roots=0;
    for(let i=0;i<s.n;i++){const p=s.parents[i];if(p===-1)roots++;else assert.ok(p>=0&&p<s.n&&p!==i);assert.ok(Number.isFinite(s.xyzr[i*4]));}
    assert.equal(roots,r.components);
  }
});
test('calculated block reproduces, obeys zero probability, and has no glia or self-edges',()=>{
  const a=buildHypothesis({seed:71,n:120,lambda:85});
  assert.deepEqual(a,buildHypothesis({seed:71,n:120,lambda:85}));
  assert.equal(buildHypothesis({seed:71,n:120,base:0}).edges.length,0);
  assert.equal(buildHypothesis({seed:71,n:120,glia:1}).edges.length,0);
  assert.ok(buildHypothesis({seed:71,n:120,lambda:150}).edges.length>a.edges.length);
  for(const [s,t,d] of a.edges){assert.ok(s!==t&&a.nodes[s].type!=='G'&&a.nodes[t].type!=='G'&&d>0);}
});

import {buildAtlasGraph} from './dist/population-model.mjs';
test('whole-atlas proxies lie in contributing tissue voxels; model output is repeatable and has bounded links',()=>{
  const meta=catalog('mri'), [gray,white,csf]=['GM','WM','CSF'].map(k=>readFileSync('dist/tissue-'+k+'.bin'));
  const d={meta,gray,white,csf}, a=buildAtlasGraph(d);
  assert.equal(a.n,1800);assert.equal(a.edges.length,2843);assert.equal(a.units,'millimeter');
  for(const {atlasVoxel:j,type} of a.nodes){assert.ok(csf[j]<255);assert.ok(type==='G'?(gray[j]+white[j])>0:gray[j]>0);}
  for(const [s,t,d] of a.edges){assert.ok(s!==t&&a.nodes[s].type!=='G'&&a.nodes[t].type!=='G'&&d<=3*a.lambda);}
  const x={n:120,seed:77,lambda:12};assert.deepEqual(buildAtlasGraph(d,x),buildAtlasGraph(d,x));
  assert.equal(buildAtlasGraph(d,{...x,base:0}).edges.length,0);
});

import {welch,band,peak,selectedChannel,pairSpectrum,spectraCsv} from './dist/eeg-model.mjs';
test('one-sided Welch returns stationary sine variance and is insensitive to DC',()=>{
  const fs=160,signal=Float64Array.from({length:1600},(_,i)=>1234+20*Math.sin(2*Math.PI*10*i/fs));
  const result=welch(signal,fs);assert.equal(result.freq[1]-result.freq[0],.5);
  assert.equal(peak(result,8,13),10);assert.ok(Math.abs(band(result,0,45.5)-200)<.002);
  assert.equal(result.count,9);
});
test('all eight EEG files retain their calibrated channel dimensions and finite samples',()=>{
  const c=catalog('eeg/catalog');assert.equal(Object.keys(c.subjects).length,4);assert.equal(c.sampleRate,160);assert.equal(c.channels.length,8);
  for(const [id,p] of Object.entries(c.subjects))for(const k of ['open','closed']){
    const b=Uint8Array.from(gunzipSync(readFileSync('dist/eeg/'+p[k].file))).buffer;
    for(const ch of c.channels){
      const v=selectedChannel(b,c,id,k,ch);assert.equal(v.length,p[k].samples);assert.ok(v.length>=9600&&v.every(Number.isFinite));
    }
  }
});
test('recorded S001 Oz spectral result reproduces and CSV uses physical units',()=>{
  const c=catalog('eeg/catalog'),id='S001',ch='Oz',p=c.subjects[id];
  const [a,b]=['open','closed'].map(k=>selectedChannel(Uint8Array.from(gunzipSync(readFileSync('dist/eeg/'+p[k].file))).buffer,c,id,k,ch));
  const s=pairSpectrum(a,b,160,5,20);assert.equal(s[0].count,19);
  assert.ok(Math.abs(band(s[0],8,13)-185.8585287516417)<.00001);
  assert.ok(Math.abs(band(s[1],8,13)-2133.7186553816523)<.00001);
  assert.equal(peak(s[1],8,13),10);
  assert.match(spectraCsv(s),/^frequency_hz,open_uv2_per_hz,closed_uv2_per_hz\n/);
  assert.throws(()=>pairSpectrum(a,b,160,55,20),/outside/);
});

import {effects} from './dist/effects.mjs';
import {meshBinary} from './dist/anatomy3d.mjs';
test('all six plain-language factors separate measured outcomes from limits and cite sources',()=>{
  assert.equal(effects.length,6);
  for(const a of effects){assert.ok(a.refs.every(([_,u])=>u.startsWith('https://')));assert.ok(a.measured.length===2&&a.limit.length===2&&a.steps.length===3);}
  assert.equal(effects.find(a=>a.key==='exercise').group,9);
});
test('all 13 Blender-exported surfaces match browser index and stay in the atlas broad bounds',()=>{
  const a=catalog('atlas3d');assert.equal(a.length,13);
  for(const s of a){
    const rb=Uint8Array.from(readFileSync('dist/'+s.file)).buffer;
    const m=meshBinary(rb);assert.equal(m.positions.length,s.vertices*3);assert.equal(m.indices.length,s.triangles*3);
    assert.ok(m.positions.every(x=>Number.isFinite(x)&&Math.abs(x)<160));
    assert.ok(m.indices.every(x=>x<s.vertices));
  }
  const b=readFileSync('dist/NeuroLab_MNI_Atlas.glb');
  assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length);
  const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)).trim());assert.equal(j.meshes.length,13);
});

import {growCell,nernst,rates,simulateCell,trainSurrogate,traceCsv} from './dist/cell-dynamics.mjs';
test('procedural branching is rooted, tapered and reproducible across cell shapes',()=>{
  let many=new Set();
  for(const kind of ['pyramid','radial','bipolar']){
    const c=growCell({kind,seed:42});assert.deepEqual(c,growCell({kind,seed:42}));assert.notDeepEqual(c,growCell({kind,seed:43}));
    assert.ok(c.nodes.length>100);many.add(c.nodes.length);
    assert.ok(c.nodes.every((n,i)=>n.p<i&&n.xyz.every(Number.isFinite)&&n.radius>0));
    assert.equal(c.nodes[c.terminal].type,'axon');assert.equal(c.nodes[c.near].type,'dendrite');
  }
  assert.equal(many.size,3);
});
test('Nernst concentration changes shift potassium equilibrium potential and gate limits are finite',()=>{
  assert.equal(nernst(10,10),0);assert.ok(Math.abs(nernst(10,245)+77)<1);
  assert.ok(nernst(13,245)>nernst(10,245));assert.ok(rates(-40).concat(rates(-55)).every(Number.isFinite));
});
test('a standard spike propagates later in the axon, varies with chemical inputs and converges as dt shrinks',()=>{
  const c=growCell(),a=simulateCell(c),b=simulateCell(c,{dt:.0125,trace:false}),weak=simulateCell(c,{amp:6,trace:false});
  assert.equal(a.spikes,1);assert.equal(a.tipSpikes,1);assert.ok(a.tipFirst>a.first);
  assert.ok(Math.abs(a.first-b.first)<.10&&Math.abs(a.tipFirst-b.tipFirst)<.15);
  assert.equal(weak.spikes,0);assert.equal(simulateCell(c,{na:.42,trace:false}).spikes,0);
  assert.ok(a.frames.every(f=>Array.from(f.v).every(Number.isFinite)));
  assert.match(traceCsv(a,c),/^time_ms,soma_mv,axon_mv,dendrite_mv,/);
});
test('artificial readout uses a strictly held-out set and beats the baseline on the default model',()=>{
  const a=trainSurrogate(growCell());
  assert.equal(a.trainCount,60);assert.equal(a.testCount,20);assert.equal(a.accuracy,.9);assert.equal(a.baseline,.7);
  assert.ok(a.loss.at(-1)[1]<a.loss[0][1]);
  assert.ok(a.evidence.every(v=>v.probability>=0&&v.probability<=1));
});

import {clipSurface,directions,toMNI} from './dist/atlas-cuts.mjs';
import {CanvasRenderer} from './dist/software-render.mjs';
test('triangle clipping preserves both sides, interpolates the shared edge and keeps the original unmodified',()=>{
  const p=Float32Array.from([-2,0,0,2,0,0,2,2,0]),i=Uint32Array.from([0,1,2]),n=Float32Array.from([0,0,1,0,0,1,0,0,1]);
  const a=clipSurface(p,i,n,0,0,1),b=clipSurface(p,i,n,0,0,-1);
  assert.equal(a.indices.length,6);assert.equal(b.indices.length,3);assert.equal(a.edges.length,6);
  assert.ok(a.positions.every((v,k)=>k%3!==0||v>=0));assert.ok(b.positions.every((v,k)=>k%3!==0||v<=0));
  assert.deepEqual([...p],[-2,0,0,2,0,0,2,2,0]);assert.equal(clipSurface(p,i,n,0,5,1),null);
  assert.ok(clipSurface(p,i,n,0,-5,1).unchanged);
});
test('all three cuts use the same MNI convention as the 2009c MRI',()=>{
  assert.deepEqual(toMNI(7,18,20),[7,-20,18]);
  const p=meshBinary(Uint8Array.from(readFileSync('dist/atlas3d-0.bin')).buffer);
  for(const [key,d] of Object.entries(directions)){
    const c=clipSurface(p.positions,p.indices,new Float32Array(p.positions.length),d.index,d.sign*d.home,-d.sign);
    assert.ok(c.indices.length>0&&c.indices.length<p.indices.length&&c.edges.length>0);
    for(let i=0;i<c.positions.length;i+=3)assert.ok(toMNI(...c.positions.subarray(i,i+3))['xyz'.indexOf(key)]<=d.home+1e-5);
  }
});
test('CPU mesh projection cache refreshes when a mesh changes its geometry',()=>{
  const geometry=()=>({attributes:{position:{array:new Float32Array([0,0,0,1,0,0,0,1,0])},normal:{array:new Float32Array([0,0,1,0,0,1,0,0,1])}},index:{array:new Uint32Array([0,1,2])}});
  const r=Object.create(CanvasRenderer.prototype);r.cache=new WeakMap();
  const o={geometry:geometry()};const a=r.mesh(o,0);assert.equal(r.mesh(o,0),a);
  o.geometry=geometry();assert.notEqual(r.mesh(o,0),a);
});

import {route,normalizeProgress,checkAnswer,nextStep} from './dist/route-model.mjs';
test('each bilingual route exercise links an existing view and has exactly one keyed answer',()=>{
  const html=readFileSync('dist/index.html','utf8');
  assert.equal(route.length,5);
  assert.equal(new Set(route.map(s=>s.id)).size,route.length);
  assert.deepEqual(new Set(route.map(s=>s.type)),new Set(['atlas','measured','model']));
  for(const s of route){
    assert.ok(html.includes('data-page="'+s.target+'"'));
    for(const k of ['title','task','question','why'])assert.equal(s[k].filter(Boolean).length,2);
    assert.equal(s.options.filter(t=>t[0]===s.answer).length,1);
    assert.equal(new Set(s.options.map(o=>o[0])).size,s.options.length);
    assert.ok(s.refs.some(([,url])=>/nsu\.ru|agu\.site/.test(url)));
  }
});
test('route progress rejects invalid entries, old keys and duplicates',()=>{
  assert.deepEqual(normalizeProgress({mri:true}),[]);
  assert.deepEqual(normalizeProgress(['eeg','mri','eeg','bogus',null]),['mri','eeg']);
  assert.deepEqual(checkAnswer('mri','t1',[]),{correct:false,done:[]});
  assert.deepEqual(checkAnswer('garbage',undefined,['h01']),{correct:false,done:['h01']});
  assert.deepEqual(checkAnswer('mri','t2',['mri']),{correct:true,done:['mri']});
});
test('route resumes first unfinished step and completes only after all answers',()=>{
  let done=['eeg'];assert.equal(nextStep(done),0);
  for(const s of route)done=checkAnswer(s.id,s.answer,done).done;
  assert.equal(done.length,5);assert.equal(nextStep(done),-1);
});
