export const effects=[
{key:'sleep',title:['Недосып','Sleep loss'],time:['После одной бессонной ночи','After one sleepless night'],
 simple:['Когда не высыпаешься, внимание может проваливаться на короткие моменты. В такие моменты реакции становятся медленнее.','Sleep loss can cause brief lapses of attention. Responses can slow during those lapses.'],
 measured:['У нейрохирургических пациентов исследователи записывали активность отдельных нейронов во время зрительной задачи. Перед медленными ответами часть клеток височной области реагировала позже и слабее.','Researchers recorded single neurons in neurosurgical patients during a visual task. Before slow responses, some temporal-lobe neurons responded later and more weakly.'],
 limit:['Не весь мозг «отключается». Это наблюдение в конкретной задаче и выборке, а не измерение того, сколько часов сна нужно каждому.','The brain does not “shut down.” This was one task and sample, not a way to measure how much sleep each person needs.'],
 steps:[['Бессонная ночь','Sleepless night'],['Запаздывающий ответ части нейронов','Delayed response in some neurons'],['Медленнее реакция','Slower reaction']],
 refs:[['Nir et al., Nature Medicine, 2017','https://pubmed.ncbi.nlm.nih.gov/29106402/']],target:'eeg',related:['Посмотреть, что измеряет ЭЭГ','See what EEG measures']},
{key:'exercise',title:['Физическая активность','Physical activity'],time:['Месяцы регулярных тренировок','Months of regular training'],
 simple:['Регулярная нагрузка улучшает физическую выносливость. А меняется ли от неё именно размер гиппокампа, связанного с памятью? Здесь данные неоднозначны.','Regular training improves fitness. Does it also change the size of the hippocampus, a structure involved in memory? The evidence is mixed.'],
 measured:['В одном годовом эксперименте со 120 пожилыми участниками объём гиппокампа в группе аэробных тренировок вырос примерно на 2%. Метаанализ восьми рандомизированных исследований (554 человека) не нашёл статистически убедительного эффекта на его объём.','In one year-long trial with 120 older participants, hippocampal volume rose by about 2% in the aerobic group. A meta-analysis of eight randomized studies (554 people) did not find a statistically convincing volume effect.'],
 limit:['Изменение объёма на МРТ не доказывает появление новых нейронов. Это также не обещание, что тренировки увеличат гиппокамп у каждого.','A volume change on MRI does not establish that new neurons appeared, or promise that anyone’s hippocampus will grow with exercise.'],
 steps:[['Аэробная тренировка','Aerobic training'],['Объём оценили по МРТ','Volume measured by MRI'],['Результаты исследований расходятся','Results vary across studies']],
 refs:[['Erickson et al., PNAS, 2011','https://pubmed.ncbi.nlm.nih.gov/21282661/'],['Метаанализ / Meta-analysis','https://pubmed.ncbi.nlm.nih.gov/37943486/']],
 target:'anatomy3d',group:9,related:['Найти гиппокамп в 3D','Locate the hippocampus in 3D']},
{key:'stress',title:['Острый стресс','Acute stress'],time:['Во время лабораторной задачи','During a laboratory task'],
 simple:['При стрессе иногда труднее удерживать несколько вещей в голове одновременно: например, помнить предыдущие цифры, пока появляются новые.','Under stress it can be harder to hold several things in mind, such as remembering earlier digits while new ones appear.'],
 measured:['В эксперименте с 27 здоровыми участницами после стрессового видео был ниже фМРТ-отклик в участке префронтальной коры, задействованном в задаче на рабочую память.','In an experiment with 27 healthy female participants, a stressful video reduced the fMRI response in an area of prefrontal cortex engaged by a working-memory task.'],
 limit:['Это опыт про кратковременный стресс и фМРТ, а не доказательство повреждения мозга или вывод о хроническом стрессе.','This experiment concerns short-term stress and fMRI. It does not show brain damage or establish effects of chronic stress.'],
 steps:[['Стрессовое видео','Stressful video'],['Задача на рабочую память','Working-memory task'],['Ниже измеренный отклик фМРТ','Lower measured fMRI response']],
 refs:[['Qin et al., Biological Psychiatry, 2009','https://pubmed.ncbi.nlm.nih.gov/19403118/']],target:'research',related:['Посмотреть примеры фМРТ','See other fMRI examples']},
{key:'caffeine',title:['Кофеин','Caffeine'],time:['Острый эффект в эксперименте','Acute effect in an experiment'],
 simple:['Кофеин мешает аденозину передавать один из сигналов сонливости. Но ощущение бодрости и количество крови, поступающей к мозгу, не одно и то же.','Caffeine blocks adenosine receptors involved in sleepiness. Feeling alert and getting more blood flow to the brain are not the same thing.'],
 measured:['В исследовании с измерением перфузии с помощью МРТ после дозы 250 мг мозговой кровоток в среднем был на 27% ниже, чем при плацебо, в изученных условиях.','In a study measuring perfusion with MRI, cerebral blood flow was on average 27% lower after a 250 mg dose than after placebo under the study conditions.'],
 limit:['Это исследовательская доза, не рекомендация. Снижение измеренного потока не означает, что мозг на 27% хуже работает.','The study dose is not a recommendation. Lower measured flow does not mean the brain works 27% worse.'],
 steps:[['Кофеин','Caffeine'],['Блокирует рецепторы аденозина','Blocks adenosine receptors'],['Может менять мозговой кровоток','Can alter cerebral blood flow']],
 refs:[['Addicott et al., Human Brain Mapping, 2009','https://pubmed.ncbi.nlm.nih.gov/19219847/']],target:'practice',related:['Разобрать связь кровотока и сигнала фМРТ','Explore hemodynamics and the fMRI signal']},
{key:'learning',title:['Освоение навыка','Learning a skill'],time:['Недели практики','Weeks of practice'],
 simple:['Когда учишься новому движению, мозг всё точнее обрабатывает сигналы для этой задачи. Это не значит, что весь мозг становится больше.','When you learn a new movement, the brain gets better at processing the signals needed for that task. It does not mean the entire brain becomes larger.'],
 measured:['После обучения жонглированию на МРТ были видны локальные изменения показателя серого вещества в областях, связанных с обработкой зрительного движения. Часть изменений позднее ослабла.','After juggling training, MRI showed local changes in a gray-matter measure in areas associated with visual motion. Some of those changes diminished later.'],
 limit:['МРТ не показала, какие именно синапсы изменились. Модель шипиков в NeuroLab показывает общую идею, а не воспроизводит эту запись.','MRI did not identify which synapses changed. NeuroLab’s spine model is an illustration, not a replay of these data.'],
 steps:[['Новый навык','New skill'],['Повторение и обратная связь','Practice and feedback'],['Локальное изменение показателя МРТ','Local change in an MRI measure']],
 refs:[['Draganski et al., Nature, 2004','https://www.nature.com/articles/427311a'],['Driemeyer et al., PLOS ONE, 2008','https://pmc.ncbi.nlm.nih.gov/articles/PMC2447176/']],target:'plastic',related:['Посмотреть модель пластичности','Open the plasticity model']},
{key:'eyes',title:['Открытые и закрытые глаза','Eyes open and closed'],time:['Секунды и минуты в состоянии покоя','Seconds and minutes at rest'],
 simple:['Когда человек в покое закрывает глаза, на затылочных электродах часто сильнее виден альфа-ритм. В другой точке головы картина может отличаться.','With eyes closed at rest, alpha rhythms are often clearer at occipital electrodes. Another location on the scalp can show a different pattern.'],
 measured:['В NeuroLab у участника S001 на Oz на интервале 5–25 секунд мощность в диапазоне 8–13 Гц с закрытыми глазами выше примерно в 11,5 раза. У S003 на лобном Fpz в том же интервале отношение ниже единицы.','In NeuroLab, participant S001’s Oz alpha-band power at 5–25 s was about 11.5 times higher with eyes closed. For S003 at frontal Fpz, the ratio for that window is below one.'],
 limit:['Это две раздельные записи и примеры из небольшой учебной выборки. Ритм на поверхности головы не показывает работу отдельного нейрона.','These are separate recordings and examples from a small teaching sample. A scalp rhythm does not show a single neuron’s activity.'],
 steps:[['Условия покоя открытые / закрытые глаза','Rest, eyes open / closed'],['ЭЭГ на поверхности головы','EEG from the scalp'],['Сравнение альфа-мощности','Compare alpha power']],
 refs:[['PhysioNet EEGMMIDB v1.0.0','https://physionet.org/content/eegmmidb/1.0.0/']],target:'eeg',related:['Проверить на реальной записи','Check the measured traces']}
];
export function createEffects({tr,open}){
  let i=0;
  const $=id=>document.getElementById(id);
  const local=x=>tr(...x);
  function put(id,p){$(id).textContent=local(p);}
  function refresh(){
    const a=effects[i];
    $('effectButtons').replaceChildren(...effects.map((e,j)=>{
      const b=document.createElement('button');b.type='button';b.textContent=local(e.title);b.classList.toggle('active',j===i);b.setAttribute('aria-pressed',String(j===i));
      b.onclick=()=>{i=j;refresh();$('effectButtons').children[j].focus();};return b;
    }));
    for(const [id,p] of [['effectTitle',a.title],['effectTime',a.time],['effectSimple',a.simple],['effectMeasured',a.measured],['effectLimit',a.limit],['effectGo',a.related]])put(id,p);
    $('effectFlow').replaceChildren(...a.steps.map((p,j)=>{
      const n=document.createElement('li');const k=document.createElement('b');k.textContent=String(j+1).padStart(2,'0');n.append(k,local(p));return n;
    }));
    $('effectSources').replaceChildren(...a.refs.map(([name,url])=>{
      const n=document.createElement('a');n.textContent=name;n.href=url;n.target='_blank';n.rel='noopener';return n;
    }));
  }
  $('effectGo').onclick=()=>open(effects[i].target,effects[i].group);
  refresh();return {refresh};
}
