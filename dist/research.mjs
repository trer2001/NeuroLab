// One first-listed peak for every cluster. Chen et al., DOI 10.3389/fnbeh.2024.1457663, Table 2.
// Values in papers are point locations and inferential statistics, not measured activation amplitudes.
export const mniPeaks=[
 [34,24,6,1664,.035,'Островок','Insula'],
 [-42,-42,46,1536,.033,'Нижняя теменная долька','Inferior parietal lobule'],
 [8,24,32,1240,.029,'Поясная кора','Cingulate'],
 [46,-58,-2,1224,.036,'Средняя височная извилина','Middle temporal gyrus'],
 [48,10,26,712,.028,'Нижняя лобная извилина','Inferior frontal gyrus'],
 [10,12,50,704,.026,'Медиальная лобная кора','Medial frontal cortex'],
 [-52,0,32,568,.021,'Прецентральная извилина','Precentral gyrus'],
 [-20,6,4,560,.029,'Скорлупа','Putamen'],
 [42,-46,42,472,.023,'Нижняя теменная долька','Inferior parietal lobule'],
 [16,8,6,432,.025,'Хвостатое ядро','Caudate nucleus'],
 [48,42,28,360,.022,'Верхняя лобная извилина','Superior frontal gyrus'],
 [-48,-58,-14,328,.025,'Веретенообразная извилина','Fusiform gyrus'],
 [-22,-58,44,328,.025,'Предклинье','Precuneus'],
 [-48,40,22,288,.027,'Средняя лобная извилина','Middle frontal gyrus'],
 [-34,20,2,272,.022,'Островок','Insula'],
 [-24,-80,36,256,.022,'Предклинье','Precuneus'],
 [10,50,8,240,.024,'Медиальная лобная кора','Medial frontal cortex'],
 [-6,6,46,240,.023,'Поясная кора','Cingulate'],
];
// Schmidt et al., Table I (PMID 19387979). Native Talairach, not overlaid on MNI.
const talPeaks=[
 [26,12,54,884,8.37,'Верхняя лобная извилина','Superior frontal gyrus','M'],
 [-6,22,46,643,6.93,'Верхняя лобная извилина','Superior frontal gyrus','M'],
 [42,36,32,711,6.40,'Средняя лобная извилина','Middle frontal gyrus','M'],
 [32,64,8,247,5.55,'Средняя лобная извилина','Middle frontal gyrus','M'],
 [-34,22,-4,248,5.45,'Нижняя лобная извилина','Inferior frontal gyrus','M'],
 [14,-68,52,814,7.39,'Верхняя теменная долька','Superior parietal lobule','M'],
 [-28,0,58,631,6.77,'Верхняя теменная долька','Superior parietal lobule','M'],
 [-48,-48,50,625,6.59,'Нижняя теменная долька','Inferior parietal lobule','M'],
 [34,4,56,266,7.20,'Верхняя лобная извилина','Superior frontal gyrus','W'],
 [-4,14,54,217,7.02,'Верхняя лобная извилина','Superior frontal gyrus','W'],
 [54,22,30,721,5.70,'Средняя лобная извилина','Middle frontal gyrus','W'],
 [-56,20,32,630,9.27,'Средняя лобная извилина','Middle frontal gyrus','W'],
 [-41,32,-8,245,6.41,'Нижняя лобная извилина','Inferior frontal gyrus','W'],
 [44,-54,58,611,7.03,'Верхняя теменная долька','Superior parietal lobule','W'],
];
export const evidence={
 reason:{url:'https://doi.org/10.3389/fnbeh.2024.1457663',header:['Контраст ALE: женщины > мужчины','ALE contrast: women > men'],ru:[
  'Chen и соавт. · 21 статья / 586 участниц и 90 статей / 2 203 участника в выборках активации. Показан один опубликованный пик на каждый из 18 кластеров (FDR p < 0,05).',
  'ALE отражает согласованность координат между исследованиями, а не силу BOLD-сигнала, число связей или способности. Выборки и задачи неоднородны; обратный контраст и различия в карточном тесте WCST не прошли поправку.'
 ],en:[
  'Chen et al. · 21 studies / 586 women and 90 studies / 2,203 men in the activation samples. One published peak per cluster (18 clusters, FDR p < 0.05).',
  'ALE describes spatial convergence across studies, not BOLD amplitude, connection counts, or ability. Samples and tasks vary; the reverse contrast and WCST differences did not survive correction.'
 ]},
 nback:{url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6870785/',header:['Координаты активации: Talairach','Activation coordinates: Talairach'],ru:[
  'Буквенный n-back: 25 мужчин и 21 женщина в анализе фМРТ. Значимого различия между группами не обнаружено; точность p = 0,32, время ответа p = 0,42.',
  'Синий и розовый: опубликованные пики внутри групп, а не статистически значимые различия. Координаты Talairach не перенесены на МРТ MNI.'
 ],en:[
  'Letter n-back: 25 men and 21 women in the fMRI analysis. No significant group difference was detected; accuracy p = 0.32, reaction time p = 0.42.',
  'Blue and pink show within-group peaks, not statistically significant group differences. Talairach points are not overlaid on the MNI MRI.'
 ]},
 abcd:{url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC9296258/',header:['Состав выборок ABCD, не карта связей','ABCD sample composition, not a connectivity map'],ru:[
  'ФМРТ в покое у детей 9–10 лет: 4 356 записей с низким шумом; 7 437 с более высоким шумом или недостаточным качеством.',
  'Белые, чёрные и азиатские категории указаны по сведениям родителей; это не генетические группы. Доли ниже описывают состав двух выборок, не различия нейронных связей.',
  'Сопоставимых карт связности для трёх групп, которые можно было бы нанести на этот атлас, в проверенных источниках не найдено.'
 ],en:[
  'Resting fMRI in 9–10-year-olds: 4,356 low-noise scans; 7,437 with higher noise or insufficient quality.',
  'White, Black and Asian categories were parent-reported, not genetic groups. Percentages describe the samples, not differences in neural connections.',
  'No comparable connectivity maps suitable for plotting these three groups were found in the reviewed sources.'
 ]}
};
export function createResearch({tr,jumpToPeak,visible}){
  const $=s=>document.querySelector(s), c=$('#peakCanvas'), ctx=c.getContext('2d');
  let kind='reason',yaw=-.55,pitch=.38,idx=0, outline=null, positions=[], drag=null;
  const labels=[['Белые','White',58,49],['Чёрные','Black',11,17],['Азиаты','Asian',2,2]];
  const rows=()=>kind==='reason'?mniPeaks:kind==='nback'?talPeaks:[];
  let pending=false;
  async function loadOutline(){if(outline||pending)return;pending=true;try{const r=await fetch('mni-outline.bin');if(!r.ok)throw Error('Missing outline');outline=new Int16Array(await r.arrayBuffer());draw();}catch{}finally{pending=false;}}
  function refresh(){
    const d=evidence[kind],host=$('#studyInfo');host.replaceChildren();
    for(const text of tr(d.ru,d.en)){const p=document.createElement('p');p.textContent=text;host.append(p);}
    if(kind==='abcd'){const a=document.createElement('a');a.textContent=tr('Дополнительно: переносимость прогнозов HCP/ABCD ↗','Further reading: prediction portability in HCP/ABCD ↗');a.href='https://pmc.ncbi.nlm.nih.gov/articles/PMC8926333/';a.rel='noopener';a.target='_blank';host.append(a);}
    $('#researchSpace').textContent=tr(...d.header);
    $('#studySource').href=d.url;$('#peakControls').hidden=kind==='abcd';$('#peakMRI').hidden=kind!=='reason';
    const opts=$('#peak');opts.replaceChildren();rows().forEach((a,i)=>{const o=document.createElement('option');o.value=i;o.textContent=(i+1)+' · '+tr(a[5],a[6])+(a[7]?' ('+(a[7]==='M'?tr('муж.','men'):tr('жен.','women'))+')':'');opts.append(o);});opts.value=idx;
    update();draw();
  }
  function update(){const a=rows()[idx];$('#peakInfo').textContent=!a?'':(kind==='reason'?'MNI':'TAL')+' ['+a.slice(0,3).join(', ')+'] · '+(kind==='reason'?'ALE '+a[4].toFixed(3)+' · '+a[3]+' mm³':'t = '+a[4].toFixed(2));}
  function select(i){idx=i;$('#peak').value=i;update();draw();}
  function draw(){
    if(!visible()||!ctx)return;
    const rect=c.getBoundingClientRect(),w=rect.width,h=rect.height;if(w<1||h<1)return;
    const d=Math.min(2,window.devicePixelRatio);if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d);}
    ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);ctx.font='13px system-ui';positions=[];
    if(kind==='abcd'){
      const l=w*.30,u=w*.60;
      ctx.fillStyle='#a8b7cc';ctx.font='11px system-ui';ctx.fillText(tr('Доля внутри выборки, %','Share within sample, %'),w*.10,43);
      labels.forEach((v,i)=>{const y=78+i*(h-108)/3;ctx.fillStyle='#e3eefc';ctx.fillText(tr(v[0],v[1]),w*.10,y+13);for(const [j,color] of [[0,'#78e5d5'],[1,'#8c9de9']]){const n=v[2+j];ctx.fillStyle=color;ctx.fillRect(l,y+20*j,u*n/65,8);ctx.fillText(n+'%',l+u*n/65+5,y+20*j+10);}});
      ctx.fillStyle='#78e5d5';ctx.fillText('● '+tr('Низкий шум','Low noise'),w*.10,h-16);ctx.fillStyle='#8c9de9';ctx.fillText('● '+tr('Выше шум','Higher noise'),w*.54,h-16);return;
    }
    const scale=Math.min(w/267,h/228),sx=w/2,sy=h*.51,cy=Math.cos(yaw),ay=Math.sin(yaw),cp=Math.cos(pitch),ap=Math.sin(pitch);
    function project(a){const [x,v,k]=a,y=k-17,z=-v-17;const x1=x*cy+z*ay,z1=-x*ay+z*cy;return [sx+x1*scale,sy-(y*cp-z1*ap)*scale,y*ap+z1*cp];}
    function line(a,b){const p=project(a),q=project(b);ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();}
    ctx.strokeStyle='#54728a88';ctx.fillStyle='#a9bace';ctx.lineWidth=1;
    [[[-83,0,0],[83,0,0],'L','R'],[[0,-107,0],[0,85,0],'P','A'],[[0,0,-66],[0,0,86],'I','S']].forEach(([a,b,aa,bb])=>{line(a,b);for(const [p,t] of [[a,aa],[b,bb]]){const [x,y]=project(p);ctx.fillText(t,x+3,y-3);}});
    if(kind==='reason'){if(!outline)loadOutline();else{
      ctx.fillStyle='#a4c6de2b';const size=Math.max(1.25,scale*.79);
      for(let i=0;i<outline.length;i+=3){const p=project([outline[i]/2,outline[i+1]/2,outline[i+2]/2]);ctx.fillRect(p[0],p[1],size,size);}
    }}
    const pts=rows().map((a,i)=>[...project(a),i]).sort((a,b)=>a[2]-b[2]);positions=pts;
    for(const [x,y,z,i] of pts){const s=i===idx,a=rows()[i],col=kind==='reason'?'#ffbf84':a[7]==='W'?'#f59ed0':'#85b9fe';
      if(s){ctx.beginPath();ctx.arc(x,y,11,0,Math.PI*2);ctx.strokeStyle=col;ctx.lineWidth=2;ctx.stroke();}
      ctx.beginPath();ctx.arc(x,y,s?5.8:4.5,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();if(s){ctx.fillStyle='#fff4e8';ctx.fillText(String(i+1),x+14,y+3);}
    }
    if(kind==='nback'){ctx.fillStyle='#85b9fe';ctx.fillText('● '+tr('Мужчины','Men'),9,h-7);ctx.fillStyle='#f59ed0';ctx.fillText('● '+tr('Женщины','Women'),Math.max(120,w*.34),h-7);}
  }
  $('#study').onchange=e=>{kind=e.target.value;idx=0;refresh();};
  $('#peak').onchange=e=>select(+e.target.value);
  $('#peakMRI').onclick=()=>{if(kind==='reason')jumpToPeak(mniPeaks[idx].slice(0,3));};
  $('#peakReset').onclick=()=>{yaw=-.55;pitch=.38;draw();};
  c.addEventListener('pointerdown',e=>{if(kind==='abcd')return;c.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,moved:0};});
  c.addEventListener('pointermove',e=>{if(!drag)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;drag.moved+=Math.hypot(x,y);drag.x=e.clientX;drag.y=e.clientY;if(drag.moved<4)return;yaw+=x*.009;pitch=Math.max(-1.5,Math.min(1.5,pitch+y*.009));draw();});
  c.addEventListener('pointerup',e=>{if(drag?.moved<5){const r=c.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    const p=positions.map(q=>[Math.hypot(q[0]-x,q[1]-y),q[3]]).sort((a,b)=>a[0]-b[0])[0];if(p?.[0]<14)select(p[1]);}drag=null;});
  c.addEventListener('pointercancel',()=>drag=null);
  new ResizeObserver(draw).observe(c);
  refresh();return {draw,refresh};
}
