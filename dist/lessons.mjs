const O='https://openstax.org/books/anatomy-and-physiology-2e/pages/', P='https://www.ncbi.nlm.nih.gov/books/', U='https://nba.uth.tmc.edu/neuroscience/';
export const bookshelf=[
 ['Н. В. Вольф · Физиология ЦНС','N. V. Wolf · CNS physiology (Russian)','https://e-lib.nsu.ru/dsweb/Get/Resource-1027/page00000.pdf/info','НГУ · RU'],
 ['В. М. Смирнов и др. · Физиология ЦНС','V. M. Smirnov et al. · CNS physiology (Russian)','https://lib.agu.site/books/fiziologiya-tsentralnoy-nervnoy-sistemy','АГУ · RU'],
 ['В. А. Дубынин · Физиология ЦНС','V. A. Dubynin · CNS physiology (Russian course)','https://distant.msu.ru/enrol/index.php?id=1327','МГУ · RU'],
 ['И. М. Сеченов · Физиология нервной системы','I. M. Sechenov · Nervous system physiology','https://rusneb.ru/catalog/000200_000018_v19_rc_1361790/','НЭБ · RU · 1866'],
 ['OpenStax · Anatomy & Physiology 2e','OpenStax · Anatomy & Physiology 2e',O+'13-2-the-central-nervous-system','EN · OpenStax'],
 ['Purves и др. · Neuroscience','Purves et al. · Neuroscience',P+'NBK11001/','EN · NCBI'],
 ['Neuroscience Online · UTHealth','Neuroscience Online · UTHealth',U+'toc.htm','EN · UTHealth'],
];
const step=(name,en,body,bodyEn,icon)=>({name:[name,en],body:[body,bodyEn],icon});
export const lessons=[
 {key:'cells',title:['Нейроны и глия','Neurons and glia'],area:['Клетка','Cell'],src:[O+'12-2-nervous-tissue','OpenStax · 12.2'],go:'plastic',steps:[
 step('Дендриты','Dendrites','Принимают множество входов. Их локальные электрические ответы могут складываться.','Receive multiple inputs; local electrical responses can sum.','tree'),
 step('Тело клетки','Cell body','Поддерживает жизнь клетки. Аксонный начальный сегмент часто служит местом запуска спайка.','Maintains the cell; spikes commonly begin at the axon initial segment.','cell'),
 step('Аксон','Axon','Проводит спайк к другим клеткам. Миелин ускоряет проведение: сигнал восстанавливается у перехватов Ранвье.','Conveys spikes to other cells. Myelin speeds transmission, with regeneration at nodes of Ranvier.','axon'),
 step('Глия','Glia','Астроциты поддерживают среду нейронов, олигодендроциты образуют миелин в ЦНС, микроглия участвует в иммунном надзоре.','Astrocytes support the neuronal environment, oligodendrocytes myelinate CNS axons, and microglia contribute to immune surveillance.','glia')]},
 {key:'spike',title:['Потенциал действия','Action potential'],area:['Сигнал','Signal'],src:[P+'NBK10844/','Purves · Electrical signals'],go:'lab',steps:[
 step('Покой','Rest','Ионные градиенты и проницаемость мембраны поддерживают отрицательный потенциал относительно внешней среды.','Ion gradients and membrane permeability maintain a negative potential relative to the exterior.','ion'),
 step('Деполяризация','Depolarization','При достижении порога открываются потенциал-зависимые Na⁺-каналы. Вход Na⁺ усиливает деполяризацию.','At threshold, voltage-gated Na⁺ channels open. Na⁺ influx drives further depolarization.','up'),
 step('Реполяризация','Repolarization','Na⁺-каналы инактивируются; выход K⁺ возвращает потенциал в отрицательную сторону.','Na⁺ channels inactivate, while K⁺ efflux brings the membrane potential back down.','down'),
 step('Восстановление','Recovery','В короткий рефрактерный период новый спайк невозможен или требует более сильного входа.','During the refractory period, another spike is impossible or requires stronger input.','clock')]},
 {key:'synapse',title:['Химический синапс','Chemical synapse'],area:['Сигнал','Signal'],src:[P+'NBK11001/','Purves · Synaptic transmission'],go:'lab',steps:[
 step('Приход спайка','Spike arrives','Спайк деполяризует окончание аксона и открывает потенциал-зависимые Ca²⁺-каналы.','A spike depolarizes the axon terminal and opens voltage-gated Ca²⁺ channels.','up'),
 step('Выброс','Release','Вход Ca²⁺ повышает вероятность слияния везикул с мембраной и выделения медиатора.','Ca²⁺ entry increases the probability of vesicle fusion and transmitter release.','bubbles'),
 step('Рецепторы','Receptors','Медиатор действует на рецепторы. Эффект может быть возбуждающим или тормозным и зависит от рецепторов и ионов.','Transmitter acts on receptors. The effect can be excitatory or inhibitory and depends on receptors and ions.','gate'),
 step('Завершение','Termination','Сигнал прекращается при диффузии, обратном захвате или расщеплении; конкретный путь зависит от медиатора.','Diffusion, reuptake, or breakdown ends the signal, depending on the transmitter.','cycle')]},
 {key:'vision',title:['От света к зрению','From light to vision'],area:['Сенсорика','Senses'],src:[P+'NBK11034/','Purves · Central visual pathways'],go:'lab',steps:[
 step('Сетчатка','Retina','Палочки и колбочки преобразуют свет; локальные цепи сетчатки перерабатывают сигнал.','Rods and cones transduce light, and local retinal circuits process the signal.','eye'),
 step('Зрительный нерв','Optic nerve','Аксоны ганглиозных клеток образуют зрительный нерв; часть волокон пересекает среднюю линию.','Ganglion-cell axons form the optic nerve, and some fibers cross at the midline.','cross'),
 step('Таламус','Thalamus','Латеральное коленчатое тело передаёт большую часть информации по главному пути к зрительной коре.','The lateral geniculate nucleus relays most information along the main route to visual cortex.','gate'),
 step('Зрительная кора','Visual cortex','V1 сохраняет карту поля зрения. Дальнейшие сети обрабатывают форму, цвет, движение и пространство.','V1 preserves a map of the visual field; additional networks process form, color, motion, and space.','brain')]},
 {key:'hearing',title:['Улитка и слух','Cochlea and hearing'],area:['Сенсорика','Senses'],src:[U+'s2/chapter12.html','UTHealth · Auditory system'],go:'atlas',steps:[
 step('Звуковая волна','Sound wave','Колебания передаются через барабанную перепонку и слуховые косточки во внутреннее ухо.','Vibrations pass through the eardrum and ossicles to the inner ear.','wave'),
 step('Улитка','Cochlea','Высокие частоты кодируются ближе к основанию улитки, низкие — ближе к вершине.','High frequencies are represented near the cochlear base, low frequencies near the apex.','spiral'),
 step('Волосковые клетки','Hair cells','Отклонение стереоцилий превращает механическое движение в изменение электрического сигнала.','Stereocilia deflection converts mechanical movement into an electrical change.','reeds'),
 step('Слуховая кора','Auditory cortex','Сигнал проходит через ствол и таламус к слуховой коре. Частотная организация частично сохраняется.','Signals pass through the brainstem and thalamus to auditory cortex; some frequency organization persists.','brain')]},
 {key:'motion',title:['Произвольное движение','Voluntary movement'],area:['Системы','Systems'],src:[P+'NBK11139/','Purves · Descending motor pathways'],go:'atlas',steps:[
 step('План','Plan','Лобные и теменные сети помогают выбрать цель и подготовить движение.','Frontal and parietal networks help choose a goal and prepare movement.','brain'),
 step('Команда','Command','Моторная кора посылает нисходящие сигналы; базальные ганглии помогают выбирать действие.','Motor cortex sends descending signals; basal ganglia help select actions.','axon'),
 step('Исполнение','Execution','Цепи спинного мозга и мотонейроны активируют мышцы.','Spinal circuits and motor neurons activate muscles.','muscle'),
 step('Обратная связь','Feedback','Сигналы от мышц и суставов помогают корректировать движение. Мозжечок участвует в настройке координации и точности.','Muscle and joint feedback helps correct movement. The cerebellum contributes to coordination and accuracy.','cycle')]},
 {key:'regulate',title:['Вегетативная регуляция','Autonomic regulation'],area:['Системы','Systems'],src:[O+'15-3-central-control','OpenStax · Central control'],go:'mri',steps:[
 step('Датчики','Sensors','Рецепторы сообщают в ЦНС об изменениях внутри организма, например о растяжении стенок артерий.','Receptors report internal changes to the CNS, such as arterial wall stretch.','ion'),
 step('Ствол и гипоталамус','Brainstem and hypothalamus','Стволовые центры поддерживают быстрые рефлексы. Гипоталамус связывает нервную и эндокринную регуляцию.','Brainstem centers support fast reflexes. The hypothalamus links neural and endocrine regulation.','brain'),
 step('Нервный выход','Neural output','Симпатические и парасимпатические цепи изменяют функции органов; их эффекты зависят от органа.','Sympathetic and parasympathetic pathways change organ function, with organ-dependent effects.','tree'),
 step('Обратная связь','Feedback','Изменённые параметры снова регистрируются рецепторами. Это замыкает контур регуляции.','Receptors detect the changed state, closing the feedback loop.','cycle')]},
 {key:'memory',title:['Память и пластичность','Memory and plasticity'],area:['Познание','Cognition'],src:[U+'m/s4/chapter07.html','UTHealth · Learning and memory'],go:'plastic',steps:[
 step('Кодирование','Encoding','Внимание и контекст влияют на то, какая информация будет сохранена.','Attention and context affect which information is encoded.','gate'),
 step('Изменение связей','Synaptic change','Некоторые связи усиливаются, другие ослабевают. Долговременная пластичность может менять форму синапсов.','Some connections strengthen while others weaken. Long-term plasticity can alter synaptic structure.','bubbles'),
 step('Консолидация','Consolidation','Гиппокамп участвует в формировании и стабилизации многих эпизодических воспоминаний; моторное обучение задействует другие сети.','The hippocampus supports formation and stabilization of many episodic memories; motor learning involves other networks.','brain'),
 step('Извлечение','Retrieval','Воспоминание заново собирается сетью. Его нельзя считать точным воспроизведением записи.','Networks reconstruct a memory during retrieval; recall is not a literal replay.','cycle')]},
 {key:'sleep',title:['Архитектура сна','Sleep architecture'],area:['Познание','Cognition'],src:[P+'NBK10836/','Purves · Sleep and wakefulness'],steps:[
 step('Бодрствование','Wake','Уровень бодрствования меняется под влиянием циркадных механизмов и времени без сна.','Circadian mechanisms and time awake influence alertness.','clock'),
 step('N1 и N2','N1 and N2','Сон начинается с лёгких стадий NREM. Для N2 характерны сонные веретёна и К-комплексы на ЭЭГ.','Sleep starts with light NREM stages. N2 features sleep spindles and K-complexes on EEG.','wave'),
 step('N3','N3','В глубоком NREM-сне заметны медленные колебания. Стадии не остаются одинаковыми на протяжении всей ночи.','Deep NREM features slow oscillations. Stage composition changes throughout the night.','slow'),
 step('REM','REM','Во время REM активность мозга и быстрые движения глаз сочетаются со снижением тонуса многих скелетных мышц.','REM combines brain activity and rapid eye movements with reduced tone in many skeletal muscles.','eye')]},
 {key:'development',title:['Развитие нервной сети','Developing neural circuits'],area:['Развитие','Development'],src:[P+'NBK11012/','Purves · Construction of neural circuits'],go:'plastic',steps:[
 step('Рождение клеток','Cell production','Клетки-предшественники делятся и дают начало разным типам клеток нервной системы.','Progenitor cells divide and give rise to different cell types in the nervous system.','cell'),
 step('Миграция','Migration','Многие незрелые нейроны перемещаются к месту, где займут своё положение в сети.','Many immature neurons migrate to their eventual position in a circuit.','arrow'),
 step('Рост отростков','Neurite growth','Конусы роста чувствуют окружающие сигналы; аксоны и дендриты формируют контакты.','Growth cones sense nearby cues; axons and dendrites establish contacts.','tree'),
 step('Уточнение сети','Circuit refinement','Опыт и активность могут стабилизировать часть контактов; другие устраняются. Рост ветвей не равен рождению нейронов.','Experience and activity can stabilize some contacts while others are removed. Branch growth is not neuron birth.','cycle')]},
 {key:'methods',title:['МРТ, фМРТ и ЭЭГ','MRI, fMRI, and EEG'],area:['Методы','Methods'],src:['https://humanconnectome.org/hcp-protocols-ya-task-fmri','Human Connectome Project · fMRI'],go:'mri',steps:[
 step('Структурная МРТ','Structural MRI','T1 и T2 по-разному показывают ткани. Размер вокселя задаёт шаг сетки, но не гарантирует одинаковую видимость мелких структур.','T1 and T2 emphasize different tissue contrasts. Voxel size defines grid spacing, not guaranteed visibility of tiny structures.','scan'),
 step('фМРТ','fMRI','BOLD-сигнал связан с кислородом крови и гемодинамикой. Это косвенный, запаздывающий показатель активности.','BOLD reflects blood oxygenation and hemodynamics: an indirect, delayed measure of activity.','bubbles'),
 step('ЭЭГ','EEG','Электроды регистрируют суммарные электрические потенциалы на поверхности головы. Временное разрешение высокое, локализация источника неоднозначна.','Scalp electrodes record summed electrical potentials. Timing is precise, but source localization is ambiguous.','wave'),
 step('Как сравнивать','How to compare','Карта активности группы, структурное изображение и сеть функциональных корреляций описывают разные вещи. Ни одна из них не показывает мысли напрямую.','Group activation maps, structural images, and functional correlations measure different things. None reads thoughts directly.','brain')]},
 {key:'language',title:['Речь и понимание','Speech and understanding'],area:['Познание','Cognition'],src:[U+'s2/chapter01.html','UTHealth · Overview of the nervous system'],go:'atlas',steps:[
 step('Вход','Input','Устную речь сначала разбирает слуховая система; при чтении вход проходит через зрительную систему.','Speech begins in the auditory system, while reading begins in the visual system.','wave'),
 step('Значение','Meaning','Височные и лобные сети помогают связывать слова со значениями и контекстом.','Temporal and frontal networks link words to meaning and context.','tree'),
 step('Ответ','Response','Часть нижней лобной и моторной коры участвует в формировании ответа и артикуляции.','Parts of inferior frontal and motor cortex contribute to forming and articulating a response.','muscle'),
 step('Распределённая сеть','Distributed network','Языковые задачи опираются на несколько сетей; их вклад и латерализация различаются между людьми и задачами.','Language relies on multiple networks; their contribution and lateralization vary by person and task.','brain')]},
];
