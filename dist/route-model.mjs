const ref={
 mri:['McGill · ICBM 152','https://nist.mni.mcgill.ca/icbm-152-nonlinear-atlases-2009/'],
 nsu:['Н. В. Вольф · НГУ (RU)','https://e-lib.nsu.ru/dsweb/Get/Resource-1027/page00000.pdf/info'],
 agu:['Физиология ЦНС · АГУ (RU)','https://lib.agu.site/books/fiziologiya-tsentralnoy-nervnoy-sistemy'],
 hh:['Hodgkin & Huxley · 1952','https://doi.org/10.1113/jphysiol.1952.sp004764'],
 h01:['Shapson-Coe et al. · Science','https://pubmed.ncbi.nlm.nih.gov/38723085/'],
 eeg:['PhysioNet · EEGMMIDB','https://physionet.org/content/eegmmidb/1.0.0/'],
 stdp:['Bi & Poo · 1998','https://pubmed.ncbi.nlm.nih.gov/9852584/']
};
// Options use stable IDs: switching languages does not change progress.
export const route=[
 {id:'mri', target:'mri', type:'atlas', title:['Найди ликвор','Find cerebrospinal fluid'],
  task:['В «МРТ-срезы» выбери «T1 + T2» и открой «Маршрут по анатомии». На остановке про желудочки нажми «Показать». Сравни жидкость в одной и той же точке двух срезов.','In MRI slices choose T1 + T2 and open the anatomy tour. On the ventricle stop, press Show. Compare the fluid at the same point in both slices.'],
  question:['На каком изображении ликвор светлее в этом шаблоне?','In which image is CSF brighter in this template?'],
  options:[['t1','На T1','On T1'],['same','Он одинаковый','It is the same'],['t2','На T2','On T2']], answer:'t2',
  why:['На T1 ликвор здесь тёмный, на T2 светлее. Изменился контраст изображения, не объём жидкости. Это усреднённый атлас, не снимок конкретного человека.','CSF is dark on T1 and brighter on T2 here. The image contrast changed, not the fluid volume. This is an averaged atlas, not an individual scan.'], refs:[ref.mri,ref.nsu]},
 {id:'h01', target:'cells', type:'measured', title:['От атласа к клетке','From atlas to cell'],
  task:['В «Клетки» выбери измеренные нейроны H01. Открой две реконструкции и поверни их. Затем переключись на «Расчётные: популяции всего атласа».','In Cells, select measured H01 neurons. View and rotate two reconstructions. Then switch to Simulated: whole-atlas populations.'],
  question:['Что из этого прослежено в ткани человека?','Which of these was traced in human tissue?'],
  options:[['h01','Ветви нейронов в фрагменте H01','Branches in the H01 sample'],['whole','Связи расчётного атласа','Links in the simulated atlas'],['both','И то и другое','Both']], answer:'h01',
  why:['H01 получен по электронной микроскопии небольшого фрагмента височной коры. Линии расчётного атласа сгенерированы по правилам расстояния и не являются измеренными связями.','H01 comes from electron microscopy of a small temporal cortex sample. Simulated atlas links follow a distance rule and are not measured connections.'],refs:[ref.h01,ref.nsu]},
 {id:'spike',target:'dynamics',type:'model',title:['Запусти спайк','Trigger a spike'],
  task:['В «Нейрон: расчёт» выставь геометрию «С верхней ветвью», seed 42. Запусти по очереди «Слабый стимул» и «Надпороговый стимул» (6 и 32 μA/cm²). Сравни строки «Сома пересекает 0 мВ» и «Конец аксона пересекает 0 мВ».','In Neuron model set Apical tree and seed 42. Run the weak and spiking presets in turn (6 and 32 μA/cm²). Compare the soma and axon-end crossing times.'],
  question:['Что происходит при 32 μA/cm² в этом запуске?','What happens at 32 μA/cm² in this run?'],
  options:[['axon','Конец аксона пересекает 0 мВ первым','The axon end crosses 0 mV first'],['soma','Сома пересекает 0 мВ первой','The soma crosses 0 mV first'],['none','Ни один отсек не пересекает 0 мВ','Neither compartment crosses 0 mV']],answer:'soma',
  why:['В этой конфигурации сома пересекает 0 мВ раньше конца аксона (около 10,7 и 14,3 мс). Это расчёт с классической кинетикой Ходжкина–Хаксли, не измерение скорости сигнала у человека.','In this configuration the soma crosses 0 mV before the axon end (about 10.7 and 14.3 ms). This is a calculation with classical Hodgkin–Huxley kinetics, not a human conduction measurement.'],refs:[ref.hh,ref.agu]},
 {id:'synapse',target:'practice',type:'model',title:['Поменяй порядок спайков','Change spike order'],
  task:['В «Практикум» выбери «Порядок спайков и сила синапса». Поставь 10 мс и 45 пар, нажми «Запустить A/B». Сравни итоговое изменение веса в двух условиях.','In Practicum select Spike order and synaptic strength. Set 10 ms and 45 pairs, then run A/B. Compare the final weight change in the two conditions.'],
  question:['В каком условии этой модели вес вырос?','In which condition did the weight increase in this model?'],
  options:[['a','В A: сначала постсинаптический спайк','A: postsynaptic spike first'],['both','В обоих условиях','In both conditions'],['b','В B: сначала пресинаптический спайк','B: presynaptic spike first']],answer:'b',
  why:['В B спайк передающей клетки идёт первым и вес растёт; в A порядок обратный и вес падает. Это правило выбранной модели. Реальная пластичность зависит от типа синапса и условий.','In B the sending cell spikes first and the weight increases; in A the order is reversed and the weight falls. This is the chosen model rule. Real plasticity depends on synapse type and conditions.'],refs:[ref.stdp,ref.agu]},
 {id:'eeg',target:'eeg',type:'measured',title:['Проверь вывод на другой записи','Test a claim on a second recording'],
  task:['В ЭЭГ поставь начало 5 с, длительность 20 с. Сравни B/A для S001 на Oz и S003 на Fpz. Смотри именно мощность в альфа-диапазоне, а не амплитуду исходного сигнала.','In EEG set the start to 5 s and duration to 20 s. Compare B/A for S001 at Oz and S003 at Fpz. Use alpha-band power, not raw signal amplitude.'],
  question:['Какой вывод допускают эти два сравнения?','Which conclusion do these two comparisons support?'],
  options:[['all','Закрытые глаза всегда усиливают альфа-ритм','Closing the eyes always increases alpha power'],['local','Отношение может быть выше или ниже 1 в выбранных записях и каналах','The ratio can be above or below 1 in the chosen recordings and channels'],['source','Эти два сравнения определяют место источника в мозге','These two comparisons locate the source in the brain']],answer:'local',
  why:['Для S001/Oz получается примерно 11,48, для S003/Fpz — 0,38. Мы одновременно сменили человека и электрод, поэтому не можем приписать разницу одному из этих факторов.','The ratios are about 11.48 for S001/Oz and 0.38 for S003/Fpz. Both participant and electrode changed, so the difference cannot be attributed to just one of them.'],refs:[ref.eeg,ref.nsu]}
];
const allowed=new Map(route.map(s=>[s.id,s.answer]));
export function normalizeProgress(value){
 if(!Array.isArray(value))return [];
 const done=new Set(value.filter(x=>allowed.has(x)));
 return route.filter(s=>done.has(s.id)).map(s=>s.id);
}
export function checkAnswer(id,answer,progress){
 const known=normalizeProgress(progress);
 if(!allowed.has(id)||allowed.get(id)!==answer)return {correct:false,done:known};
 return {correct:true,done:normalizeProgress([...known,id])};
}
export function nextStep(done){
 const d=new Set(normalizeProgress(done));
 return route.findIndex(s=>!d.has(s.id));
}
