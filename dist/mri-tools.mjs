export const axis={x:0,y:1,z:2};
export const sameGrid=(a,b)=>['shape','spacing','origin'].every(key=>Array.isArray(a[key])&&Array.isArray(b[key])&&a[key].length===3&&a[key].every((v,i)=>v===b[key][i]));
export const pixelToIndices=(p,col,row,k,d)=>p==='z'?[col,d[1]-1-row,k]:p==='y'?[col,k,d[2]-1-row]:[k,col,d[2]-1-row];
export const projectPixel=(p,[x,y,z],[,Y,Z])=>p==='z'?[x,Y-1-y]:p==='y'?[x,Z-1-z]:[y,Z-1-z];
export const toWorld=(q,m)=>q.map((v,i)=>m.origin[i]+v*m.spacing[i]);
export const distanceMm=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
export const stops=[
 [1,'Сравните ликвор: на T1 он темнее, на T2 обычно светлее.','Compare CSF: it is darker on T1 and typically brighter on T2.'],
 [4,'Найдите таламус рядом с III желудочком, по обе стороны от средней линии.','Locate the thalamus on either side of the midline near the third ventricle.'],
 [9,'Проследите гиппокамп на соседних корональных срезах. Он расположен в медиальной височной области.','Follow the hippocampus on neighboring coronal slices in the medial temporal region.'],
 [10,'Сравните соседние срезы: миндалевидное тело находится кпереди от гиппокампа.','Compare adjacent slices: the amygdala lies anterior to the hippocampus.'],
 [8,'Переключитесь на сагиттальный срез: ствол соединяет головной и спинной мозг.','Switch to a sagittal slice: the brainstem connects the brain and spinal cord.'],
 [3,'Посмотрите на мозжечок позади ствола; на некоторых срезах видны его тонкие складки.','Look behind the brainstem at the cerebellum; some slices show its thin folds.']
];
