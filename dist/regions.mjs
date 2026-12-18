// Fixed Desikan2006/seg-aparc label indices from the TemplateFlow GIFTI label tables.
// Grouping by lobe is for navigation. It is not a functional classification.
export const lobes={
 F:['Лобная','Frontal','#efac85'],P:['Теменная','Parietal','#83d9cd'],T:['Височная','Temporal','#b1a1f2'],O:['Затылочная','Occipital','#83bfff'],C:['Поясная кора','Cingulate','#e9d483'],I:['Островковая кора','Insula','#e58aaa'],
};
export const regions=[
 null,
 ['Берега верхней височной борозды','Banks of superior temporal sulcus','T'],
 ['Каудальная передняя поясная кора','Caudal anterior cingulate','C'],
 ['Каудальная средняя лобная извилина','Caudal middle frontal gyrus','F'],
 null,
 ['Клин','Cuneus','O'],
 ['Энторинальная кора','Entorhinal cortex','T'],
 ['Веретенообразная извилина','Fusiform gyrus','T'],
 ['Нижняя теменная долька','Inferior parietal lobule','P'],
 ['Нижняя височная извилина','Inferior temporal gyrus','T'],
 ['Перешеек поясной извилины','Isthmus of cingulate','C'],
 ['Латеральная затылочная кора','Lateral occipital cortex','O'],
 ['Латеральная орбитофронтальная кора','Lateral orbitofrontal cortex','F'],
 ['Язычная извилина','Lingual gyrus','O'],
 ['Медиальная орбитофронтальная кора','Medial orbitofrontal cortex','F'],
 ['Средняя височная извилина','Middle temporal gyrus','T'],
 ['Парагиппокампальная извилина','Parahippocampal gyrus','T'],
 ['Парацентральная долька','Paracentral lobule','F'],
 ['Покрышечная часть нижней лобной извилины','Pars opercularis','F'],
 ['Глазничная часть нижней лобной извилины','Pars orbitalis','F'],
 ['Треугольная часть нижней лобной извилины','Pars triangularis','F'],
 ['Кора вокруг шпорной борозды','Pericalcarine cortex','O'],
 ['Постцентральная извилина','Postcentral gyrus','P'],
 ['Задняя поясная кора','Posterior cingulate','C'],
 ['Прецентральная извилина','Precentral gyrus','F'],
 ['Предклинье','Precuneus','P'],
 ['Ростральная передняя поясная кора','Rostral anterior cingulate','C'],
 ['Ростральная средняя лобная извилина','Rostral middle frontal gyrus','F'],
 ['Верхняя лобная извилина','Superior frontal gyrus','F'],
 ['Верхняя теменная долька','Superior parietal lobule','P'],
 ['Верхняя височная извилина','Superior temporal gyrus','T'],
 ['Надкраевая извилина','Supramarginal gyrus','P'],
 ['Лобный полюс','Frontal pole','F'],
 ['Височный полюс','Temporal pole','T'],
 ['Поперечная височная извилина','Transverse temporal gyrus','T'],
 ['Островок','Insula','I'],
];
export const tips={
 6:['Связана с гиппокампом и участвует в процессах памяти. Это не сам гиппокамп.','Connected with the hippocampus and involved in memory; not the hippocampus itself.'],
 17:['Включает медиальные участки моторной и соматосенсорной коры.','Includes medial portions of motor and somatosensory cortex.'],
 21:['Область вокруг шпорной борозды, где расположена значительная часть первичной зрительной коры.','Surrounds the calcarine sulcus and contains much of primary visual cortex.'],
 22:['Здесь расположена значительная часть первичной соматосенсорной коры.','Contains much of primary somatosensory cortex.'],
 24:['Здесь расположена значительная часть первичной моторной коры.','Contains much of primary motor cortex.'],
 34:['Включает извилину Гешля и участки первичной слуховой коры.','Includes Heschl’s gyrus and portions of primary auditory cortex.'],
 35:['Скрыт в глубине латеральной борозды. Посадка атласа не является функциональной картой.','Lies deep within the lateral sulcus. The atlas is not a functional map.']
};
export function majority(a,b,c){return a===b||a===c?a:b===c?b:a;}
