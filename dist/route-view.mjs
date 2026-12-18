import {route,normalizeProgress,checkAnswer,nextStep} from './route-model.mjs';
const storeKey='neurolab-route-progress-v1';
const badges={measured:['Измерено','Measured'],atlas:['Анатомический атлас','Anatomical atlas'],model:['Учебный расчёт','Teaching model']};
const by=id=>document.getElementById(id);
function el(tag,props={},text=''){
 const e=document.createElement(tag);Object.assign(e,props);if(text)e.textContent=text;return e;
}
export function attachRoute({tr,open,visible}){
 let done=[],persistent=true;
 try{done=normalizeProgress(JSON.parse(localStorage.getItem(storeKey)||'[]'));}catch{persistent=false;}
 let current=Math.max(0,nextStep(done)),selected='',feedback='',visit=null;
 const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify(done));persistent=true;}catch{persistent=false;}};
 const say=(id,s)=>{by(id).textContent=s;};
 const pick=i=>{current=i;selected='';feedback='';render();by('routeTitle').focus();};
 function showReturn(){
  const show=!!visit&&!visible();
  by('routeReturn').hidden=!show;
  if(show)say('routeBackTitle',tr('Задание','Exercise')+' '+(current+1)+' / '+route.length+' · '+tr(...route[current].title));
 }
 function render(){
  showReturn();
  const s=route[current], complete=done.includes(s.id), n=route.length;
  say('routeCount',tr('Выполнено','Completed')+' '+done.length+' / '+n);
  by('routeBar').max=n;by('routeBar').value=done.length;
  by('routeBar').setAttribute('aria-label',tr('Прогресс маршрута','Route progress'));
  by('routeNav').replaceChildren(...route.map((a,i)=>{
   const passed=done.includes(a.id);
   const b=el('button',{type:'button',className:i===current?'active':''},(passed?'✓ ':String(i+1).padStart(2,'0')+' · ')+tr(...a.title));
   b.setAttribute('aria-current',i===current?'step':'false');b.onclick=()=>pick(i);return b;
  }));
  say('routeTitle',tr(...s.title));say('routeBadge',tr(...badges[s.type]));by('routeBadge').dataset.kind=s.type;
  say('routeTask',tr(...s.task));say('routeQuestion',tr(...s.question));
  say('routeOpen',tr('Открыть упражнение','Open exercise'));
  by('routeAnswers').replaceChildren(...s.options.map(([key,ru,en])=>{
   const label=el('label',{className:'routeOption'});
   const input=el('input',{type:'radio',name:'route-answer',value:key,checked:key===selected,disabled:complete});
   input.onchange=()=>{selected=key;by('routeCheck').disabled=false;if(feedback==='wrong'){feedback='';say('routeFeedback','');}};
   label.append(input,el('span',{},tr(ru,en)));return label;
  }));
  by('routeCheck').hidden=complete;by('routeCheck').disabled=!selected||complete;
  by('routeNext').hidden=!complete||done.length===n;
  say('routeFeedback',complete?tr('Верно. ','Correct. ')+tr(...s.why):feedback==='wrong'?tr('Пока нет. Сверь результат в упражнении и попробуй ещё раз.','Not quite. Check your result in the exercise and try again.'):'');
  by('routeFeedback').dataset.result=complete?'correct':feedback;
  by('routeFinish').hidden=done.length!==n;
  by('routeReset').hidden=done.length===0;
  by('routeResetConfirm').hidden=true;
  say('routeSave',persistent?tr('Прогресс сохраняется только в этом браузере.','Progress stays in this browser.'):tr('Локальное сохранение недоступно: прогресс действует до перезагрузки.','Local storage is unavailable: progress lasts until reload.'));
  by('routeRefs').replaceChildren(...s.refs.map(([label,href])=>el('a',{href,target:'_blank',rel:'noopener'},label+' ↗')));
 }
 by('routeOpen').onclick=()=>{visit=route[current].target;open(visit);};
 by('routeBack').onclick=()=>{visit=null;open('route');by('routeTitle').focus();};
 by('routeForm').onsubmit=e=>{
  e.preventDefault();if(!selected)return;
  const r=checkAnswer(route[current].id,selected,done);
  done=r.done;feedback=r.correct?'correct':'wrong';if(r.correct)save();
  render();by('routeFeedback').focus();
 };
 by('routeNext').onclick=()=>{const i=nextStep(done);if(i>=0)pick(i);};
 by('routeReset').onclick=()=>{by('routeResetConfirm').hidden=false;by('routeResetNo').focus();};
 by('routeResetNo').onclick=()=>{by('routeResetConfirm').hidden=true;by('routeReset').focus();};
 by('routeResetYes').onclick=()=>{done=[];save();pick(0);};
 return {render,showReturn};
}
