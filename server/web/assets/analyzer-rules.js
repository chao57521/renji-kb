/* ============================================================
   辨证分析模块 · 方证规则库（辨证规则由本项目整理，方剂组成/方义取自本地经方库）
   key 主证权重（命中加分）｜ sec 次证（命中少量加分）｜ bad 相反证（命中扣分并用于鉴别）
   ============================================================ */
window.RenjiAzRules = [
  /* ======================= 太阳病 ======================= */
  {
    id: 'guizhi_tang', pat: '太阳中风（表虚证）',
    path: '风寒袭表，营卫不和，卫强营弱', method: '解肌发表，调和营卫',
    tongue: '舌淡红，苔薄白', pulse: '脉浮缓（轻取即得，来去从容）',
    modern: '常见于普通感冒、流感初起、病后或产后低热、自汗恶风、自主神经功能紊乱',
    key: { fever: 3, sweat: 5, aversion_wind: 5, aversion_cold: 2, headache: 1, nose: 1, dry_heave: 1, pulse_float: 2, pulse_slow: 3 },
    sec: { fatigue: 1, no_thirst: 1, palpitation: 1 },
    bad: { no_sweat: 5, pulse_tense: 4, pulse_flood: 3, thirst_big: 2, big_sweat: 2 },
    logic: '桂枝 + 生姜辛温通阳、解肌散寒；芍药酸苦敛阴和营，与桂枝等量相配，一散一收、散中有收、汗中有补；姜、枣、炙草和中焦、滋汗源、调和诸药。全方辛甘化阳与酸甘化阴并行，使营卫和而汗自止、热自退。',
    pairs: [
      ['桂枝', '芍药', '一散一收：桂枝解肌祛风、通阳，芍药敛阴和营、缓急；等量相配，汗出而不伤阴，为调和营卫的核心药对'],
      ['桂枝', '炙甘草', '辛甘化阳：温通心阳、助卫气，取「桂枝甘草汤」法'],
      ['芍药', '炙甘草', '酸甘化阴：缓急止痛、敛阴和营，为「芍药甘草汤」法'],
      ['生姜', '大枣', '一散一守：生姜散寒和胃、助桂枝走表；大枣补脾生津、助芍药和营，共成汗源']
    ],
    struct: { '君': ['桂枝'], '臣': ['芍药'], '佐': ['生姜', '大枣'], '使': ['炙甘草'] },
    after: '服后啜热稀粥，温覆约一时许，以遍身漐漐微似有汗为度；一服汗出病解即停后服，不必尽剂。大汗淋漓反伤营卫。',
    diff: ['与麻黄汤鉴别：本方有汗、恶风、脉浮缓；麻黄汤无汗、恶寒体痛、脉浮紧。', '脉浮紧、发热无汗者禁用；酒客湿盛、湿热内蕴者不宜。'],
    sh: [12, 13, 15]
  },
  {
    id: 'mahuang_tang', pat: '太阳伤寒（表实证）',
    path: '风寒束表，毛窍闭塞，卫阳被遏', method: '发汗解表，宣肺平喘',
    tongue: '舌淡红，苔薄白', pulse: '脉浮紧（三部俱紧，轻取即得）',
    modern: '常见于感冒、流感初起之高热无汗、急性支气管炎初起喘咳、空调冷风直吹后身痛',
    key: { aversion_cold: 5, no_sweat: 5, fever: 3, body_ache: 4, wheeze: 2, headache: 1, pulse_tense: 4, pulse_float: 2 },
    sec: { head_neck_stiff: 2, cough: 1, chest_opp: 1, sputum_thin: 1 },
    bad: { sweat: 5, pulse_slow: 4, big_sweat: 4, cold_limbs: 3, pulse_fine: 3, sore_throat: 2, thirst_big: 2 },
    logic: '麻黄开毛窍、宣肺气，为发汗平喘之君；桂枝温经通阳、助麻黄发汗；杏仁苦降肺气，与麻黄一宣一降以平喘；炙甘草调和诸药、缓麻桂之峻。四药配伍，开表而不伤正，汗出而寒邪得散。',
    pairs: [
      ['麻黄', '桂枝', '相须为用：麻黄开表发汗、宣肺平喘，桂枝温经通阳、助其发汗，开毛窍之力倍增'],
      ['麻黄', '杏仁', '一宣一降：麻黄宣肺平喘，杏仁降气止咳，肺气宣降有常则喘咳自平'],
      ['麻黄', '炙甘草', '峻药配甘缓：炙甘草缓和麻黄峻烈之性，使汗出有度']
    ],
    struct: { '君': ['麻黄'], '臣': ['桂枝'], '佐': ['杏仁'], '使': ['炙甘草'] },
    after: '先煮麻黄去上沫，温服后覆取微似汗，不须啜粥；汗出病解即止，不可过汗。',
    diff: ['与桂枝汤鉴别：本方无汗、脉浮紧、身痛；桂枝汤有汗、脉浮缓、恶风。', '疮家、衄家、亡血家、汗家、淋家不可发汗；表虚自汗者忌用。'],
    sh: [35, 36, 37]
  },
  {
    id: 'guizhi_gegen_tang', pat: '太阳中风兼经输不利',
    path: '风寒袭表，营卫不和，太阳经输不利', method: '解肌发表，升津舒经',
    tongue: '舌淡红，苔薄白', pulse: '脉浮缓或浮',
    modern: '常见于感冒、落枕、颈椎病受凉后项背僵硬、紧张性头痛',
    key: { head_neck_stiff: 6, sweat: 4, aversion_wind: 4, headache: 2, fever: 2, aversion_cold: 2 },
    sec: { pulse_slow: 1, nose: 1, body_ache: 1 },
    bad: { no_sweat: 4, pulse_tense: 3 },
    logic: '桂枝汤调和营卫、解肌祛风；重用葛根解肌发表、升津生津、舒经活络，使津液上达而项背筋脉得养。',
    pairs: [
      ['葛根', '桂枝', '解肌舒经：桂枝温通太阳经气，葛根升津舒筋，项背强几几得缓'],
      ['桂枝', '芍药', '调和营卫，表虚汗出、恶风之基底'],
      ['葛根', '芍药', '升津敛阴：葛根生津升阳，芍药酸敛和营，一升一敛'
      ]
    ],
    after: '温服取微汗，汗出病解即止；项背僵硬缓解后不必尽剂。',
    diff: ['与葛根汤鉴别：本方有汗、恶风（表虚）；葛根汤无汗、恶寒（表实）。', '无汗表实者当用葛根汤，非本方所宜。'],
    sh: [14]
  },
  {
    id: 'gegen_tang', pat: '太阳伤寒兼经输不利（或太阳阳明合病）',
    path: '风寒束表，毛窍闭塞，太阳经输不利，或表邪内迫阳明', method: '发汗解表，升津舒经',
    tongue: '舌淡红，苔薄白', pulse: '脉浮紧或浮',
    modern: '常见于感冒无汗项背强痛、急性胃肠型感冒（发热恶寒伴腹泻）、颈椎病受寒',
    key: { no_sweat: 5, head_neck_stiff: 6, aversion_cold: 4, fever: 3, body_ache: 2, diarrhea: 2, pulse_tense: 3 },
    sec: { headache: 1, nose: 1, cough: 1, pulse_float: 1 },
    bad: { sweat: 4, pulse_slow: 3, pulse_fine: 3, big_sweat: 3 },
    logic: '桂枝汤调和营卫为底，加麻黄开表发汗、增葛根解肌升津。麻黄配桂枝开门，葛根升提津液以濡筋脉；若太阳阳明合病下利，葛根又能升阳止泻。',
    pairs: [
      ['葛根', '麻黄', '发汗解肌：麻黄开毛窍，葛根解肌舒经并升津，无汗项强兼下利者最宜'],
      ['桂枝', '芍药', '调和营卫，制约麻黄发汗太过'],
      ['生姜', '大枣', '和中焦、调药性，防发汗伤津']
    ],
    after: '温服取微汗，不须啜粥；汗出即止。',
    diff: ['与桂枝加葛根汤鉴别：本方无汗、恶寒（表实）；彼方有汗、恶风（表虚）。', '与麻黄汤鉴别：本方以项背强几几为眼目，且可治太阳阳明合病下利。'],
    sh: [31, 32]
  },
  {
    id: 'da_qinglong_tang', pat: '太阳表寒里热（表寒不解、内有郁热）',
    path: '风寒束表，毛窍闭塞，阳气郁而化热，热扰心神', method: '发汗解表，兼清里热',
    tongue: '舌淡红或偏红，苔薄白或薄黄', pulse: '脉浮紧或浮紧而数',
    modern: '常见于感冒高热无汗、急性支气管炎喘息、流感高热烦躁',
    key: { no_sweat: 5, fever: 4, aversion_cold: 4, vexed: 5, body_ache: 2, wheeze: 1, chest_opp: 1, pulse_tense: 3, thirst: 1 },
    sec: { headache: 1, sore_throat: 1, tongue_yellow: 2, pulse_float: 1 },
    bad: { sweat: 4, pulse_fine: 3, pulse_slow: 3, cold_limbs: 3 },
    logic: '麻黄汤发汗开表，倍增麻黄、甘草以强开表之力；石膏辛甘大寒清里热、除烦躁，与麻黄一温一寒，外散风寒、内清郁热；姜枣和中护胃。',
    pairs: [
      ['麻黄', '石膏', '一温一寒：麻黄开表发汗，石膏清里除烦，表寒里热同解，石膏用量倍于麻黄而不助表寒'],
      ['麻黄', '桂枝', '发汗解表、开毛窍之力峻'],
      ['生姜', '大枣', '和中护胃，防汗后伤津']
    ],
    after: '一服汗出者停后服，汗多亡阳；温服取微汗即可，不可令大汗。',
    diff: ['与麻黄汤鉴别：本方以「不汗出而烦躁」为眼目；麻黄汤证无烦躁、无里热。', '脉微弱、汗出恶风者不可服（误服亡阳）；表虚有汗者禁用。'],
    sh: [38, 39]
  },
  {
    id: 'xiao_qinglong_tang', pat: '太阳伤寒兼水饮（外寒内饮）',
    path: '风寒束表，水饮内停，肺失宣降', method: '解表散寒，温肺化饮',
    tongue: '舌淡，苔白滑', pulse: '脉浮紧或弦',
    modern: '常见于感冒后咳嗽迁延、急性支气管炎、支气管哮喘、过敏性鼻炎伴清涕、慢性咳嗽遇冷加重',
    key: { cough: 4, sputum_thin: 5, wheeze: 4, aversion_cold: 3, fever: 2, no_sweat: 2, chest_opp: 2, body_ache: 1, nose: 1 },
    sec: { thirst: 1, diarrhea: 1, urination_issue: 1, tongue_white_thick: 2, pulse_float: 1 },
    bad: { sputum_thick: 4, tongue_red: 3, tongue_yellow: 3, pulse_fast: 2, sweat: 2 },
    logic: '麻黄、桂枝解表散寒、宣肺平喘；干姜、细辛温肺化饮，驱寒水之根；五味子酸收，敛肺止咳，与细辛、干姜一散一收，散不伤正、收不留邪；半夏化痰降逆；芍药、炙甘草缓急和中、防辛散太过。',
    pairs: [
      ['细辛', '干姜', '温肺化饮：干姜温中上之阳，细辛散寒逐饮，寒饮伏肺之咳喘痰稀非此不能化'],
      ['干姜', '五味子', '一散一收：干姜温肺化饮，五味子敛肺止咳，散中有收，防肺气耗散'],
      ['麻黄', '桂枝', '解表平喘，外寒得散'],
      ['半夏', '甘草', '化痰降逆、调和诸药']
    ],
    after: '温服，取微汗；痰饮渐化、咳喘缓后可去麻黄减其发散。',
    diff: ['与射干麻黄汤鉴别：彼方以「喉中水鸡声」、痰鸣为主；本方以恶寒发热表证夹水饮为主。', '痰黄黏稠、舌红苔黄之痰热证禁用。'],
    sh: [40, 41]
  },
  {
    id: 'mahuang_xingren_shigao_gancao_tang', pat: '太阳病邪热壅肺',
    path: '汗后邪热内传，肺热壅盛，肺失肃降', method: '辛凉宣泄，清肺平喘',
    tongue: '舌红，苔薄黄', pulse: '脉数或浮数',
    modern: '常见于急性支气管炎、支气管肺炎、哮喘发作、小儿肺热咳喘',
    key: { sweat: 3, wheeze: 5, fever: 3, cough: 3, sputum_thick: 3, pulse_fast: 3, tongue_yellow: 2 },
    sec: { thirst: 2, chest_opp: 2, no_cold: 2, sore_throat: 2 },
    bad: { aversion_cold: 3, sputum_thin: 4, no_sweat: 2, cold_limbs: 3, pulse_fine: 3 },
    logic: '麻黄宣肺平喘，石膏清肺泄热，石膏用量倍于麻黄，使麻黄宣肺而不助热、石膏清热而不碍宣；杏仁降肺气，与麻黄一宣一降；炙甘草和中调和。',
    pairs: [
      ['麻黄', '石膏', '一温一寒：麻黄宣肺开表，石膏清泄肺热，相反相成，汗出而喘、身有热者最宜'],
      ['麻黄', '杏仁', '一宣一降，恢复肺气肃降而喘平'],
      ['石膏', '甘草', '清热护中，防石膏大寒伤胃']
    ],
    after: '温服，喘平热退即减；汗出多者停后服。',
    diff: ['与麻黄汤鉴别：本方汗出而喘、不恶寒，重在肺热；麻黄汤无汗恶寒、脉浮紧，重在表寒。', '无汗而喘、表寒重者不宜单用。'],
    sh: [63, 162]
  },
  {
    id: 'guizhi_jia_fuzi_tang', pat: '太阳病阳虚漏汗',
    path: '发汗太过，阳虚卫外不固，漏汗不止', method: '扶阳固表，调和营卫',
    tongue: '舌淡，苔薄白', pulse: '脉浮弱或浮虚',
    modern: '常见于感冒服发汗药过量后自汗不止、产后汗出恶风、体虚感冒反复自汗',
    key: { big_sweat: 5, aversion_wind: 4, aversion_cold: 3, sweat: 3, cold_limbs: 2, fatigue: 2, pulse_float: 1, pulse_fine: 2 },
    sec: { urination_issue: 1, body_ache: 1, diarrhea: 1 },
    bad: { no_sweat: 4, pulse_tense: 3, pulse_flood: 3, thirst_big: 2 },
    logic: '桂枝汤调和营卫、解肌散风；加附子温经扶阳、固表止汗。阳复则表固，汗漏自止，恶风、四肢微急亦随之而解。',
    pairs: [
      ['附子', '桂枝', '扶阳固表：附子温少阴之阳，桂枝通太阳之表，表里之阳同振而汗止'],
      ['桂枝', '芍药', '调和营卫，治其本'],
      ['附子', '炙甘草', '温阳守中，防阳脱']
    ],
    after: '温服取微汗，汗漏渐止为度；不可再发汗。',
    diff: ['与桂枝汤鉴别：本方漏汗不止、恶风更甚、四肢微急，已露阳虚之象；桂枝汤为一般表虚汗出。', '若大汗淋漓、四肢厥冷、脉微欲绝，已属四逆汤/通脉四逆汤之阳脱重证，非本方所能及。'],
    sh: [20]
  },
  {
    id: 'wuling_san', pat: '太阳蓄水（膀胱气化不利）',
    path: '表邪未尽，循经入腑，膀胱气化不利，水湿内停', method: '利水渗湿，温阳化气',
    tongue: '舌淡红，苔白滑或白腻', pulse: '脉浮或浮数，或沉',
    modern: '常见于感冒后小便不利、水样腹泻、特发性水肿、梅尼埃病头晕、胃肠型感冒口渴尿少',
    key: { urination_issue: 5, thirst: 3, water_vomit: 4, edema: 4, dizziness: 2, headache: 1, fever: 1, diarrhea: 2, pulse_float: 1 },
    sec: { urine_clear: 1, epigastric_water: 2, vomiting_after_eat: 1, tongue_white_thick: 1 },
    bad: { thirst_big: 3, urine_pain: 3, dry_throat: 2, tongue_red: 2, pulse_fast: 2 },
    logic: '泽泻、猪苓、茯苓淡渗利水；白术健脾运湿；桂枝通阳化气、兼解未尽之表。诸药合用，气化水行，津液得布，故口渴自止、小便自利。',
    pairs: [
      ['泽泻', '茯苓', '淡渗利水：导水下行，使停蓄之水从小便而出'],
      ['桂枝', '白术', '温阳健脾：桂枝通阳化气，白术健脾运湿，气化则水行'],
      ['茯苓', '桂枝', '化气行水，兼解表邪']
    ],
    after: '多饮暖水，汗出愈；服后小便通利、口渴减轻为见效。',
    diff: ['与猪苓汤鉴别：本方口渴而小便不利、或水入即吐，脉多浮，无阴虚里热；猪苓汤则心烦不得眠、小便短赤或尿痛尿血。', '汗下后津伤口渴、小便自利者非本方证。'],
    sh: [71, 72, 73, 74]
  },
  {
    id: 'taohua_chengqi_tang', pat: '太阳蓄血（下焦瘀热）',
    path: '表邪入里，热结下焦膀胱，与血相搏成瘀', method: '破血逐瘀，泻热散结',
    tongue: '舌红或暗，有瘀点，苔薄', pulse: '脉沉涩或沉紧',
    modern: '常见于痛经、急性盆腔炎、子宫内膜异位、产后恶露不下、狂躁症属实热血瘀者',
    key: { lower_abdomen_urgent: 5, delirium: 4, constipation: 3, vexed: 2, fever: 1, menstruation_cold: 2, pulse_deep: 2 },
    sec: { blood_stool: 2, urine_yellow: 1, tongue_red: 1 },
    bad: { cold_limbs: 3, pulse_fine: 4, diarrhea: 3, tongue_pale: 3, pregnancy: 5 },
    logic: '桃仁、大黄破血逐瘀、泻热，瘀热从下而出；桂枝通经活血、助桃仁散结（且防大黄寒凝）；芒硝软坚散结、泻热；炙甘草调和诸药、护胃。',
    pairs: [
      ['桃仁', '大黄', '破血逐瘀、泻热下行：瘀热并去，是蓄血证主药'],
      ['桂枝', '桃仁', '温通血脉，助活血而不致寒凝血滞'],
      ['芒硝', '大黄', '软坚泻热，引瘀热从大便而出']
    ],
    after: '先煎诸药去滓，再下芒硝，温服；得下瘀血或大便通利为度，中病即止。',
    diff: ['与抵当汤鉴别：本方为蓄血轻证（少腹急结、如狂），抵当汤为蓄血重证（少腹硬满、发狂、小便自利）。', '孕妇禁用；纯虚无瘀、腹泻清稀者忌用。'],
    sh: [106]
  },
  {
    id: 'linggui_zhugan_tang', pat: '中阳不足，水饮上冲（痰饮）',
    path: '脾阳不运，水饮停聚中焦，水气上逆', method: '温阳健脾，化饮利水',
    tongue: '舌淡，苔白滑', pulse: '脉沉紧或弦滑',
    modern: '常见于梅尼埃病眩晕、耳源性眩晕、慢性胃炎心悸、痰饮咳嗽、心悸',
    key: { dizziness: 4, epigastric_water: 5, chest_opp: 2, palpitation: 2, epigastric: 2, cough: 2, sputum_thin: 2, pulse_deep: 1 },
    sec: { tremor: 1, urination_issue: 1, edema: 1, fatigue: 1, tongue_pale: 2 },
    bad: { tongue_red: 3, thirst_big: 3, pulse_fast: 3, tongue_yellow: 3 },
    logic: '茯苓健脾渗湿、利水化饮；桂枝通阳化气、平冲降逆；白术健脾燥湿；炙甘草益气和中。苓桂相配化气行水，术草相配培土制水，治在中焦以杜水饮之源。',
    pairs: [
      ['茯苓', '桂枝', '化气行水、平冲降逆：水饮得温化，心下逆满、气上冲胸得平'],
      ['茯苓', '白术', '健脾利水：培土制水，白术从脾治本，茯苓从脾渗湿'],
      ['桂枝', '炙甘草', '辛甘化阳，温通心脾之阳']
    ],
    after: '温服，小便增多、眩晕心悸减轻为饮邪有去路；忌生冷甜腻。',
    diff: ['与真武汤鉴别：本方以中阳不足、心下逆满、起则头眩为主，病在脾；真武汤为少阴阳虚水泛，兼肢体沉重、筋惕肉瞤、腹痛下利。', '与五苓散鉴别：五苓散重在小便不利、口渴，本方重在心悸眩晕、水气上冲。'],
    jg: [190, 191]
  },
  {
    id: 'zhigancao_tang', pat: '心之气血阴阳俱虚（脉结代、心动悸）',
    path: '阴血不足，阳气虚弱，心失所养，脉气不续', method: '益气滋阴，通阳复脉',
    tongue: '舌淡红少津，苔薄白或少苔', pulse: '脉结代（脉来缓慢、时有一止，止有定数）',
    modern: '常见于心律失常（早搏、房颤）、冠心病心悸、甲亢后心悸、病毒性心肌炎恢复期',
    key: { palpitation: 5, pulse_knot: 5, fatigue: 2, chest_opp: 2, insomnia: 2, vexed: 1, dry_throat: 1, sweat: 1 },
    sec: { hot_limbs: 1, tongue_red: 1, tongue_pale: 1, chest_opp: 1 },
    bad: { pulse_fast: 3, pulse_flood: 3, tongue_yellow: 3, sputum_thick: 3, edema: 2 },
    logic: '炙甘草、人参、大枣益气健脾、补后天以养心气；生地、麦冬、麻仁、阿胶滋阴养血、充养脉道；桂枝、生姜温阳通脉、振奋心阳；清酒助药力以通经复脉。气阴双补、阴阳并调，使心气复而脉气续。',
    pairs: [
      ['炙甘草', '人参', '益气生脉：心气足则帅血有力、脉来得续'],
      ['生地', '麦冬', '滋阴复脉：心血得充，脉道得养'],
      ['桂枝', '炙甘草', '辛甘化阳，通阳复脉，振奋心阳'],
      ['阿胶', '麦冬', '甘润滋补心阴，配桂枝通阳而不燥']
    ],
    after: '以清酒与水同煎，阿胶烊化；服后心悸、脉结代渐复为度，宜守方缓图。',
    diff: ['与桂枝甘草汤鉴别：彼方为发汗过多、心阳暴虚之「心悸而喜按」，脉多弱；本方为气血阴阳俱虚之脉结代。', '痰热内盛、舌黄苔厚腻者不宜。'],
    sh: [177]
  },
  {
    id: 'xiaojianzhong_tang', pat: '中焦虚寒，气血两虚（虚劳里急）',
    path: '中阳不振，化源不足，气血两亏，肝脾不和', method: '温中补虚，和里缓急',
    tongue: '舌淡，苔薄白', pulse: '脉细弦或细弱',
    modern: '常见于慢性胃炎、消化性溃疡、肠易激综合征、小儿反复腹痛、虚劳低热、产后腹痛',
    key: { abdominal_pain_press: 5, epigastric_pain: 3, abdominal_pain: 2, fatigue: 3, palpitation: 2, fever: 1, hot_limbs: 2, dry_throat: 1, emaciation: 2, pulse_string: 1, pulse_fine: 2 },
    sec: { no_appetite: 1, diarrhea: 1, night_sweat: 1, insomnia: 1, tongue_pale: 2 },
    bad: { abdominal_pain_refuse: 4, constipation: 3, tongue_yellow: 3, pulse_flood: 3, thirst_big: 3 },
    logic: '桂枝汤倍芍药：桂枝温中通阳，加倍芍药酸甘缓急、缓肝脾之急痛；饴糖为君，甘温补中、缓急止痛，与桂枝辛甘化阳、与芍药酸甘化阴；姜枣草和中。温补之中兼有缓急，建立中气。',
    pairs: [
      ['饴糖', '桂枝', '辛甘化阳：温建中阳，助脾气运化'],
      ['饴糖', '芍药', '酸甘化阴：倍芍药配饴糖、甘草，缓腹中急痛'],
      ['桂枝', '芍药', '调营卫、和阴阳，于补中寓疏']
    ],
    after: '先煎诸药去滓，纳饴糖，小火令化，温服；忌生冷。中满呕逆、齁甜腻者慎。',
    diff: ['与理中汤鉴别：本方重在里急腹痛喜按、喜温喜按、虚劳烦热，偏于气血两虚；理中汤重在腹满而吐、自利不渴之脾虚寒湿。', '呕家不喜甘，呕甚者不宜；湿热内蕴、腹痛拒按者忌。'],
    sh: [100, 102]
  },
  {
    id: 'xiepin_tang', pat: '寒热错杂痞证（中虚痞塞）',
    path: '误下伤中，寒热错杂，气机痞塞于心下', method: '寒热平调，消痞散结',
    tongue: '舌淡红，苔薄黄腻', pulse: '脉弦或滑',
    modern: '常见于慢性胃炎、功能性消化不良、胃食管反流、消化性溃疡、肠易激综合征',
    key: { epigastric: 5, nausea: 3, diarrhea: 2, belch: 2, abdominal_full: 2, no_appetite: 2, epigastric_water: 2, pulse_string: 1 },
    sec: { vomiting_after_eat: 1, bitter_mouth: 1, dry_throat: 1, tongue_yellow: 1, tongue_white_thick: 1 },
    bad: { abdominal_pain_refuse: 4, chest_full_pain: 4, constipation: 2, thirst_big: 2 },
    logic: '黄芩、黄连苦寒降泄清中焦之热；半夏、干姜辛温开结散中焦之寒；辛开苦降、寒热并调以消痞；人参、大枣、炙甘草益气补中、扶正以复升降。',
    pairs: [
      ['半夏', '干姜', '辛温开结：散中焦之寒、降逆止呕，助痞气开通'],
      ['黄芩', '黄连', '苦寒降热：清中焦郁热，与辛温相配成辛开苦降之法'],
      ['人参', '大枣', '益气补中，顾护已伤之脾胃；炙甘草调和诸药']
    ],
    after: '去滓再煎，温服；心下痞满渐消、呕利止为效。',
    diff: ['与小陷胸汤鉴别：小陷胸汤为痰热结胸，正在心下按之痛、脉浮滑；本方为痞证，心下满而不痛、按之濡。', '结胸硬痛拒按者不可用；纯热或纯寒者不宜。'],
    sh: [149]
  },
  {
    id: 'xuanfu_daizhe_shi_tang', pat: '胃虚痰阻，气逆不降（噫气不除）',
    path: '汗吐下后胃气虚弱，痰浊内阻，胃气上逆', method: '降逆化痰，益气和胃',
    tongue: '舌淡红，苔白腻', pulse: '脉弦或虚滑',
    modern: '常见于膈肌痉挛（呃逆）、胃食管反流、慢性胃炎嗳气、反流性食管炎',
    key: { belch: 6, epigastric: 4, nausea: 3, no_appetite: 2, epigastric_water: 1, fatigue: 1 },
    sec: { constipation: 1, sputum_thin: 1, tongue_white_thick: 2, pulse_string: 1 },
    bad: { thirst_big: 3, tongue_yellow: 3, abdominal_pain_refuse: 3, blood_stool: 3 },
    logic: '旋覆花下气消痰、降逆止噫；代赭石重镇降逆；半夏、生姜化痰降逆止呕；人参、大枣、炙甘草益气补中，顾护胃气。使痰涎得化、胃气得复，噫气自除。',
    pairs: [
      ['旋覆花', '代赭石', '一轻一重：旋覆花降气化痰，代赭石重镇降逆，呃逆噫气之要药对'],
      ['半夏', '生姜', '降逆止呕、化痰和胃'],
      ['人参', '大枣', '补中益气，防重镇伤胃']
    ],
    after: '温服，日三服；噫气渐止可减代赭石之量。',
    diff: ['与半夏泻心汤鉴别：本方以噫气不除、心下痞硬为主，无寒热错杂之呕利；泻心汤以痞、呕、肠鸣下利并见。', '噫气属胃热或食积者非本方所宜。'],
    sh: [161]
  },
  {
    id: 'gegen_qinlian_tang', pat: '太阳病表证未解，邪热下迫大肠（协热下利）',
    path: '表证误下，邪热内陷，下迫大肠', method: '解表清里，升阳止利',
    tongue: '舌红，苔黄', pulse: '脉促或数',
    modern: '常见于急性肠炎、细菌性腹泻、幼儿腹泻伴发热、胃肠型感冒',
    key: { diarrhea: 5, fever: 3, wheeze: 2, sweat: 2, no_appetite: 1, pulse_fast: 2, tongue_yellow: 2, thirst: 1 },
    sec: { abdominal_pain: 1, urine_yellow: 1, dry_throat: 1, no_cold: 1 },
    bad: { cold_limbs: 3, pulse_fine: 3, no_thirst: 3, tongue_pale: 3, diarrhea_undigested: 4 },
    logic: '葛根解表退热、升发清阳而止泻；黄芩、黄连苦寒清里热、厚肠止利；炙甘草和中缓急。表解里清，升降复常，下利自止。',
    pairs: [
      ['葛根', '黄芩', '解表清里：葛根升阳解肌，黄芩清泄里热，表里双解'],
      ['黄芩', '黄连', '苦寒燥湿清热，厚肠止利'],
      ['葛根', '炙甘草', '升津和中，防苦寒伤胃']
    ],
    after: '温服，下利止、热退为度；热利初起可频服。',
    diff: ['与葛根汤鉴别：葛根汤治太阳阳明合病之表实下利（无汗、恶寒）；本方则汗出而喘、发热、利下臭秽，偏里热。', '虚寒下利、完谷不化者禁用。'],
    sh: [34]
  },
  {
    id: 'daxianxiong_tang', pat: '太阳结胸（水热互结重证）',
    path: '表邪误下，热与水结于胸膈，气机闭阻', method: '泻热逐水，破结宽胸',
    tongue: '舌红，苔黄或黄燥', pulse: '脉沉紧有力',
    modern: '常见于渗出性胸膜炎、重症肺炎、肠梗阻属水热结聚者（须西医急诊评估）',
    key: { chest_full_pain: 6, chest_opp: 3, constipation: 3, vexed: 2, fever: 2, thirst: 1, pulse_deep: 2 },
    sec: { sweat: 1, urine_yellow: 1, tongue_yellow: 2 },
    bad: { cold_limbs: 3, pulse_fine: 4, tongue_pale: 3, diarrhea: 3, pregnancy: 5 },
    logic: '甘遂泻热逐水、破胸膈水结为君；大黄泻热通腑，芒硝软坚润下，使水热之邪从大便而下。药力峻猛，为逐水之重剂。',
    pairs: [
      ['甘遂', '大黄', '泻热逐水：甘遂逐胸膈之水，大黄通泻热结，水热从下而去'],
      ['大黄', '芒硝', '泻热润燥、软坚通便，釜底抽薪']
    ],
    after: '先煮大黄、甘遂，去滓后纳芒硝，温服；得快利即止，不可再服。',
    diff: ['与小陷胸汤鉴别：本方为水热结胸重证，心下硬满疼痛拒按、脉沉紧；小陷胸汤为痰热小结胸，正在心下按之则痛、脉浮滑。', '体虚、孕妇、脾胃虚寒者禁用；峻下逐水药必须在医师指导下使用。'],
    sh: [134, 135]
  },
  {
    id: 'xiaoxianxiong_tang', pat: '痰热小结胸',
    path: '痰热互结于心下，气机阻滞', method: '清热化痰，宽胸散结',
    tongue: '舌红，苔黄腻', pulse: '脉浮滑或滑数',
    modern: '常见于反流性食管炎、慢性胃炎、支气管炎、胸膜炎轻证',
    key: { epigastric_pain: 4, chest_opp: 3, epigastric: 2, sputum_thick: 3, fever: 1, constipation: 1, pulse_fast: 2, tongue_yellow: 2 },
    sec: { nausea: 1, cough: 1, vexed: 1, bitter_mouth: 1 },
    bad: { cold_limbs: 2, tongue_pale: 3, sputum_thin: 3, no_thirst: 2, pulse_fine: 2 },
    logic: '黄连苦寒泻心下之热；半夏辛温化痰散结、降逆；栝蒌实甘寒清热化痰、宽胸润下，导痰热从大便而出。三药相合，清热化痰、宽胸消痞。',
    pairs: [
      ['黄连', '半夏', '辛开苦降：黄连清热，半夏化痰散结，痰热互结者得开'],
      ['栝蒌', '黄连', '清热宽胸、化痰散结'],
      ['栝蒌', '半夏', '化痰宽胸，导痰浊下行']
    ],
    after: '先煮栝蒌，后纳诸药，温服；以胸脘痞痛减轻为效。',
    diff: ['与大陷胸汤鉴别：本方为痰热小结胸，心下按之则痛、脉浮滑；大陷胸汤为水热结胸，硬满痛不可近、脉沉紧。', '寒痰寒饮、脾胃虚寒者不宜。'],
    sh: [138, 141]
  },

  /* ======================= 阳明病 ======================= */
  {
    id: 'baihu_tang', pat: '阳明经证（气分大热）',
    path: '邪入阳明，里热炽盛，充斥内外，耗伤津液', method: '清热生津，除烦止渴',
    tongue: '舌红，苔黄燥', pulse: '脉洪大有力',
    modern: '常见于感染性高热、中暑、急性扁桃体炎、糖尿病烦渴、流感高热期',
    key: { fever: 4, sweat: 4, big_sweat: 4, thirst_big: 5, no_cold: 4, pulse_flood: 5, vexed: 2, tongue_yellow: 2, pulse_float: 1 },
    sec: { thirst: 2, dry_throat: 1, sore_throat: 1, headache: 1 },
    bad: { aversion_cold: 4, pulse_fine: 4, pulse_tense: 3, cold_limbs: 4, no_thirst: 4, tongue_pale: 3, diarrhea_undigested: 3 },
    logic: '石膏辛甘大寒，清泻肺胃气分之热、除烦止渴为君；知母苦寒质润，助石膏清热并滋阴润燥；粳米、炙甘草益胃生津、护中气，防寒凉伤胃。四药合用，清热而不伤津，生津而不恋邪。',
    pairs: [
      ['石膏', '知母', '相须为用：石膏清泻实热、除烦止渴，知母清热滋燥，一清一润，阳明气分热盛之核心药对'],
      ['石膏', '粳米', '清热护胃：石膏大寒，粳米、甘草益胃生津，使清热而不伤中'],
      ['知母', '甘草', '甘苦化阴，清热生津']
    ],
    struct: { '君': ['石膏'], '臣': ['知母'], '佐': ['粳米'], '使': ['炙甘草'] },
    after: '石膏打碎先煎，米熟汤成，温服；热退渴止即减量。',
    diff: ['与白虎加人参汤鉴别：本方为气分大热之「四大症」；若大烦渴不解、背微恶寒、脉芤，为气津两伤，当加人参。', '表寒未解（恶寒无汗）、脉浮紧者不可用；真寒假热者禁用。'],
    sh: [176, 219]
  },
  {
    id: 'baihu_jia_renshen_tang', pat: '阳明经证兼气津两伤',
    path: '阳明热盛，汗出过多，津气两伤', method: '清热益气，生津止渴',
    tongue: '舌红少津，苔黄燥', pulse: '脉洪大而芤或洪大无力',
    modern: '常见于高热脱水、中暑、糖尿病烦渴、术后津亏发热、感染性高热伴脱水',
    key: { thirst_big: 5, sweat: 5, big_sweat: 5, fever: 4, no_cold: 3, pulse_flood: 3, fatigue: 3, dry_throat: 3, vexed: 2 },
    sec: { no_appetite: 1, back_cold: 2, tongue_red: 1, tongue_yellow: 1, urination_issue: 1 },
    bad: { aversion_cold: 4, pulse_fine: 4, pulse_tense: 3, cold_limbs: 4, no_thirst: 4, tongue_pale: 3 },
    logic: '白虎汤清热生津为底；加人参益气生津、扶正固本，使热清而津气得复。适于大热大汗、大烦渴不解而见气短乏力者。',
    pairs: [
      ['石膏', '人参', '清热益气：石膏清气分大热，人参益气生津，清热而不伤正'],
      ['石膏', '知母', '清热除烦、滋阴润燥'],
      ['知母', '人参', '气阴双补，生津止渴']
    ],
    after: '石膏先煎，米熟汤成，人参另煎或同煎，温服。',
    diff: ['与白虎汤鉴别：本方以「大烦渴不解、背微恶寒、脉芤或无力」为眼目，气虚津伤较著。', '无气津两伤者不必加人参；表寒证禁用。'],
    sh: [26, 168, 169]
  },
  {
    id: 'dachengqi_tang', pat: '阳明腑实证（痞满燥实俱备）',
    path: '燥屎内结，腑气不通，浊热上扰', method: '峻下热结，荡涤燥屎',
    tongue: '舌红，苔黄燥起刺或焦黑', pulse: '脉沉实或滑数有力',
    modern: '常见于肠梗阻、习惯性便秘、急性胰腺炎、高热惊厥、腹腔感染术后胃肠功能恢复',
    key: { constipation: 5, abdominal_pain_refuse: 5, abdominal_full: 4, delirium: 4, tidal_fever: 3, sweat: 2, pulse_deep: 2, pulse_fast: 2, tongue_yellow: 2 },
    sec: { no_appetite: 1, nausea: 1, urination_issue: 1, urine_yellow: 1 },
    bad: { diarrhea: 4, cold_limbs: 3, pulse_fine: 4, tongue_pale: 3, no_thirst: 3, pregnancy: 5 },
    logic: '大黄苦寒泻下攻积、荡涤肠胃为君；芒硝咸寒软坚润燥，助大黄泻下；厚朴、枳实苦辛破气消积、除满导滞，使痞满得开、燥屎得下。峻下之中，随证消息。',
    pairs: [
      ['大黄', '芒硝', '相须为用：大黄泻热攻下，芒硝软坚润燥，燥屎得下'],
      ['厚朴', '枳实', '破气消积、除满导滞：气行则腑气通，痞满得消'],
      ['大黄', '厚朴', '苦寒与苦辛并用，泻下与行气同施']
    ],
    struct: { '君': ['大黄'], '臣': ['芒硝'], '佐': ['厚朴', '枳实'] },
    after: '先煮厚朴、枳实，后下大黄，再入芒硝溶服；得下则止，不可尽剂。',
    diff: ['与小承气汤鉴别：本方痞满燥实俱备，腹满痛拒按、潮热谵语、脉沉实；小承气汤以痞满为主，燥坚未甚。', '孕妇禁用；虚寒便秘、老人津枯液竭者慎用或改用润下。'],
    sh: [212, 215, 220, 241]
  },
  {
    id: 'xiaochengqi_tang', pat: '阳明腑实轻证（痞满为主）',
    path: '燥屎初结，腑气不和，以气滞痞满为主', method: '轻下热结，行气除满',
    tongue: '舌红，苔黄', pulse: '脉滑而疾或沉实',
    modern: '常见于便秘、腹胀、消化不良、术后轻度腹胀',
    key: { constipation: 4, abdominal_full: 4, abdominal_pain_refuse: 2, delirium: 2, tidal_fever: 2, no_appetite: 1 },
    sec: { abdominal_pain: 1, belch: 1, pulse_fast: 1, tongue_yellow: 1 },
    bad: { diarrhea: 4, cold_limbs: 3, pulse_fine: 4, tongue_pale: 3, pregnancy: 5 },
    logic: '大黄泻热通便；厚朴、枳实行气除满、宽中导滞。不用芒硝软坚，药力较轻，适用于痞满为主而燥坚未甚者。',
    pairs: [
      ['大黄', '厚朴', '泻下与行气并行，治痞满便秘'],
      ['厚朴', '枳实', '行气破结，消腹胀'],
      ['大黄', '枳实', '通腑泻热，导滞下行']
    ],
    after: '水煎服，得大便通利即止。',
    diff: ['与大承气汤鉴别：本方以痞满为主、燥坚不甚，去芒硝；大承气汤痞满燥实俱备，痞满燥实坚、宜急下存阴。', '孕妇禁用；虚寒便秘不宜。'],
    sh: [213, 214, 250]
  },
  {
    id: 'tiaowei_chengqi_tang', pat: '阳明燥热内结（胃燥为主）',
    path: '燥热结于胃肠，气机不和', method: '缓下热结，润燥软坚',
    tongue: '舌红，苔黄燥', pulse: '脉缓或滑数',
    modern: '常见于功能性便秘、胃食管反流、牙痛、口腔溃疡属实热者',
    key: { constipation: 4, tidal_fever: 2, vexed: 2, thirst: 1, fever: 1, pulse_fast: 1, tongue_yellow: 2, abdominal_full: 1 },
    sec: { no_appetite: 1, dry_throat: 1, vexed: 1, urine_yellow: 1 },
    bad: { diarrhea: 4, cold_limbs: 3, pulse_fine: 4, tongue_pale: 3, no_thirst: 3, pregnancy: 5 },
    logic: '大黄苦寒泻热；芒硝润燥软坚；炙甘草益气和中、缓和大黄、芒硝峻下之性。三药相配，泻而不峻、润而不滞，使燥热去而胃气自和。',
    pairs: [
      ['大黄', '芒硝', '泻热润燥，软坚通便'],
      ['大黄', '炙甘草', '甘缓制峻：甘草缓和泻下之力，使泄而不伤正'],
      ['芒硝', '甘草', '甘润缓急，护胃和中']
    ],
    after: '温服，大便通、燥热去即止；不宜久服。',
    diff: ['与小承气汤鉴别：本方以燥实为主（大便硬、心烦、蒸蒸发热），痞满不重，故去枳实、厚朴；小承气汤以痞满为主。', '孕妇禁用；脾胃虚寒者忌。'],
    sh: [207, 248]
  },
  {
    id: 'maziren_wan', pat: '脾约（胃肠燥热、津亏便秘）',
    path: '胃热气盛，脾制约，津液偏渗，肠道失润', method: '润肠泄热，行气通便',
    tongue: '舌红，苔微黄或少津', pulse: '脉细数或小',
    modern: '常见于习惯性便秘、老年性便秘、痔疮术后、糖尿病便秘',
    key: { constipation: 5, urine_freq: 4, thirst: 1, dry_throat: 1, abdominal_full: 1, fever: 1 },
    sec: { no_appetite: 1, tongue_yellow: 1, dry_skin: 1, pulse_fast: 1 },
    bad: { diarrhea: 4, cold_limbs: 3, pulse_fine: 3, tongue_pale: 3, pregnancy: 5 },
    logic: '麻子仁润肠通便为君；杏仁降气润燥，白芍养阴和里，白蜜润燥；大黄、枳实、厚朴泄热通便、行气导滞。下不伤正、润不碍下，为润下之剂。',
    pairs: [
      ['麻子仁', '杏仁', '润肠降气：一润一降，肠道得润而便自通'],
      ['大黄', '枳实', '泄热行气，导滞下行'],
      ['白芍', '白蜜', '养阴润燥，缓急和里']
    ],
    after: '蜜丸如梧桐子大，每服十丸，日三服，渐加，以知为度；润下宜缓，不宜骤攻。',
    diff: ['与大承气汤鉴别：本方为津亏肠燥之便秘，腹满痛不著、无潮热谵语；大承气汤为痞满燥实俱备之重证。', '孕妇慎用；脾虚便溏者忌。'],
    sh: [247]
  },
  {
    id: 'yinchen_hao_tang_jj', pat: '阳明湿热黄疸（阳黄）',
    path: '湿热内蕴，熏蒸肝胆，胆汁外溢肌肤', method: '清热利湿，退黄',
    tongue: '舌红，苔黄腻', pulse: '脉弦数或滑数',
    modern: '常见于急性黄疸型肝炎、胆囊炎、胆结石伴黄疸、新生儿高胆红素血症（须医师评估）',
    key: { jaundice: 6, urine_yellow: 4, fever: 3, no_appetite: 2, thirst: 2, chest_opp: 1, constipation: 1, abdominal_full: 2 },
    sec: { nausea: 1, bitter_mouth: 1, tongue_yellow: 2, pulse_fast: 1 },
    bad: { cold_limbs: 3, diarrhea_undigested: 4, tongue_pale: 3, pulse_fine: 4, no_thirst: 3 },
    logic: '茵陈苦寒清热利湿、退黄为君；栀子清利三焦湿热、导湿热从小便而出；大黄泻热逐瘀、通腑退黄，使湿热从大便而去。小便通利、大便通下，黄疸自退。',
    pairs: [
      ['茵陈', '栀子', '清热利湿退黄：茵陈疏肝利胆，栀子清三焦湿热从小便出'],
      ['茵陈', '大黄', '利湿泻热：大黄通腑，使湿热从大便出，退黄之力更捷'],
      ['栀子', '大黄', '清热泻火、通利二便']
    ],
    after: '以水先煎茵陈，后纳栀子、大黄，温服；服后小便增多、黄色渐淡为效；忌油腻酒湿。',
    diff: ['与茵陈五苓散/茵陈术附汤类鉴别：本方治阳黄、黄色鲜明、小便短赤、舌黄腻；阴黄（黄色晦暗、便溏不渴、舌淡）非本方所宜。', '孕妇慎用；阴黄、脾虚寒湿者忌。'],
    sh: [236, 260]
  },
  {
    id: 'zhizhi_chi_tang', pat: '热扰胸膈（虚烦懊憹）',
    path: '汗吐下后余热未清，郁于胸膈，扰动心神', method: '清宣郁热，除烦',
    tongue: '舌红，苔薄黄，舌尖尤红', pulse: '脉数或浮数',
    modern: '常见于病后失眠、焦虑烦躁、反流性食管炎、功能性心烦',
    key: { chest_hot: 6, insomnia: 3, vexed: 3, chest_opp: 2, fever: 1, belch: 1 },
    sec: { no_appetite: 1, tongue_red: 2, tongue_yellow: 1, dry_throat: 1 },
    bad: { cold_limbs: 3, tongue_pale: 3, pulse_fine: 3, sputum_thin: 2, no_thirst: 3 },
    logic: '栀子苦寒清热除烦、导热从小便出；淡豆豉辛甘微苦、宣发郁热、和胃除烦。一清一宣，使胸膈郁热得清、气机得宣而烦除。',
    pairs: [
      ['栀子', '淡豆豉', '一清一宣：栀子导热下行，豆豉宣散郁热，胸膈郁热得解'],
      ['栀子', '甘草', '（栀子甘草豉汤）清热缓急，心烦兼少气者宜'],
      ['栀子', '生姜', '（栀子生姜豉汤）清热降逆止呕']
    ],
    after: '先煮栀子、豆豉，去滓，温服；得吐者止后服（郁热从上而出）。',
    diff: ['与黄连阿胶汤鉴别：彼方为少阴热化，心烦不得卧兼舌红少苔、脉细数；本方为余热扰于胸膈，心中懊憹、胸中窒。', '脾虚便溏、舌淡苔白者不宜。'],
    sh: [76, 77, 78]
  },
  {
    id: 'zhuling_tang', pat: '阴虚水热互结（下焦湿热伤阴）',
    path: '水热互结下焦，兼阴虚，气化不利', method: '利水渗湿，清热养阴',
    tongue: '舌红，苔薄黄或少苔', pulse: '脉细数或浮数',
    modern: '常见于泌尿系感染（尿频尿急尿痛）、尿血、慢性肾炎、前列腺炎、阴虚水肿',
    key: { urination_issue: 5, thirst: 3, vexed: 2, insomnia: 2, urine_pain: 4, fever: 1, diarrhea: 1, cough: 1 },
    sec: { dry_throat: 1, tongue_red: 2, pulse_fast: 1, blood_stool: 1 },
    bad: { urine_clear: 3, tongue_pale: 3, cold_limbs: 3, no_thirst: 3, pulse_fine: 1 },
    logic: '猪苓、茯苓、泽泻淡渗利水；滑石利水通淋、清热；阿胶滋阴养血、止血。渗利与滋阴并用，利水不伤阴、养阴不碍湿。',
    pairs: [
      ['猪苓', '茯苓', '淡渗利水，通利小便'],
      ['滑石', '阿胶', '一利一补：滑石清热利水通淋，阿胶滋阴止血，水去阴不伤'],
      ['泽泻', '滑石', '泄热利水，导湿热从小便而下']
    ],
    after: '先煎四味去滓，纳阿胶烊化，温服；小便通利、热退为度。',
    diff: ['与五苓散鉴别：本方为阴虚水热互结，小便短赤、灼痛或尿血、心烦不得眠；五苓散为阳虚气化不利，小便不利、口渴欲饮、水逆。', '阳虚水停、小便清长者不宜。'],
    sh: [223, 224, 319]
  },
  {
    id: 'zhuye_shigao_tang', pat: '热病后余热未清、气津两伤',
    path: '热病后期，余热未清，气阴两伤，胃气上逆', method: '清热生津，益气和胃',
    tongue: '舌红少苔，苔薄黄而干', pulse: '脉虚数',
    modern: '常见于高热病后恢复期低热、中暑恢复期、夏季暑热烦渴、放化疗后口干虚羸',
    key: { fever: 2, thirst: 2, fatigue: 3, nausea: 2, vexed: 2, dry_throat: 2, emaciation: 2 },
    sec: { insomnia: 1, no_appetite: 1, tongue_red: 2, pulse_fast: 1, sweat: 1 },
    bad: { aversion_cold: 3, cold_limbs: 4, tongue_pale: 3, pulse_fine: 1, diarrhea_undigested: 3 },
    logic: '竹叶、石膏清热除烦；人参、麦冬益气生津；半夏降逆和胃止呕；粳米、炙甘草益胃护中。清热而不伤胃，益气而不恋邪，生津而不滋腻。',
    pairs: [
      ['竹叶', '石膏', '清热除烦，透热外出'],
      ['人参', '麦冬', '益气生津，复气阴之伤'],
      ['半夏', '麦冬', '一燥一润：半夏降逆和胃、防补药碍中，麦冬滋阴润燥，相反相成']
    ],
    after: '水煎服，日三服；热退、呕止、津回为度。',
    diff: ['与白虎加人参汤鉴别：彼方为气分大热未解（大热大渴大汗、脉洪大）；本方为热病之后余热未清、气津两伤（虚羸少气、气逆欲吐、脉虚数）。', '外感表证未解、恶寒无汗者不宜。'],
    sh: []
  },

  /* ======================= 少阳病 ======================= */
  {
    id: 'xiaochaihu_tang', pat: '少阳病（枢机不利、胆热犯胃）',
    path: '邪犯少阳，枢机不利，正邪分争，胆热犯胃', method: '和解少阳',
    tongue: '舌淡红或边红，苔薄白或薄黄', pulse: '脉弦（或弦细）',
    modern: '常见于感冒迁延、发热待查、胆囊炎、肝炎、胃炎、经期感冒、情志郁结之胸胁胀满',
    key: { bitter_mouth: 5, dry_throat: 4, dizziness: 3, alt_fever_chills: 5, hypochondriac: 5, no_appetite: 4, nausea: 4, chest_hot: 3, pulse_string: 3 },
    sec: { fever: 1, headache: 1, constipation: 1, thirst: 1, epigastric: 1, tongue_yellow: 1, sweat: 1 },
    bad: { pulse_flood: 3, thirst_big: 3, cold_limbs: 4, pulse_fine: 3, pulse_slow: 2 },
    logic: '柴胡苦辛微寒，升散郁结、和解少阳；黄芩苦寒清泄郁热，柴芩一升一降、一散一清；半夏、生姜降逆止呕、和胃；人参、大枣、炙甘草益气和中、扶正达邪。去渣再煎以取和合之性。',
    pairs: [
      ['柴胡', '黄芩', '一升一降、一散一清：柴胡透少阳之邪，黄芩清少阳之热，和解枢机之核心药对'],
      ['半夏', '生姜', '降逆止呕、和胃化痰，治「喜呕」'],
      ['人参', '大枣', '益气和中、扶正达邪，使汗下不伤正']
    ],
    struct: { '君': ['柴胡'], '臣': ['黄芩'], '佐': ['半夏', '生姜', '人参', '大枣'], '使': ['炙甘草'] },
    after: '去滓再煎，温服，日三服；服后身微汗、寒热退为枢机得和，不必发汗。',
    diff: ['与桂枝汤鉴别：本方寒热往来、胸胁苦满、口苦脉弦；桂枝汤发热汗出恶风、脉浮缓。', '与白虎汤鉴别：本方往来寒热而非但热不寒，无四大症。', '阴虚血少者慎用（柴胡劫肝阴）；少阳兼阳明腑实者宜大柴胡汤。'],
    sh: [96, 97, 99]
  },
  {
    id: 'dachaihu_tang', pat: '少阳阳明合病（少阳未解、阳明里实）',
    path: '少阳郁热未解，兼阳明腑气壅实', method: '和解少阳，内泻热结',
    tongue: '舌红，苔黄或黄腻', pulse: '脉弦数有力',
    modern: '常见于急性胆囊炎、胆石症、胰腺炎、便秘伴胸胁苦满、高热呕吐',
    key: { alt_fever_chills: 4, bitter_mouth: 4, hypochondriac: 4, nausea: 5, epigastric: 4, constipation: 4, vexed: 3, abdominal_pain_refuse: 2, pulse_string: 2, pulse_fast: 2 },
    sec: { fever: 1, dry_throat: 1, diarrhea: 1, no_appetite: 1, tongue_yellow: 2, urine_yellow: 1 },
    bad: { diarrhea_undigested: 4, cold_limbs: 3, pulse_fine: 4, tongue_pale: 3, no_thirst: 3, pregnancy: 5 },
    logic: '小柴胡汤和解少阳，去人参、甘草之甘补（恐助里实），加枳实、芍药、大黄：枳实行气消痞、芍药缓急止痛、大黄泻下通腑。少阳阳明双解，使郁热与里实从下而去。',
    pairs: [
      ['柴胡', '大黄', '和解与攻下并行：柴胡解少阳，大黄泻阳明，少阳阳明合病之要法'],
      ['枳实', '芍药', '一散一收：枳实破气消痞，芍药缓急止痛，除心下急痛'],
      ['黄芩', '大黄', '苦寒清热泻火，除郁热与里实']
    ],
    after: '去滓再煎，温服；得大便通利、呕止、寒热退为度。',
    diff: ['与小柴胡汤鉴别：本方呕不止、心下急、郁郁微烦、大便秘结，里实已成；小柴胡汤为纯少阳，无阳明腑实。', '孕妇禁用；虚寒下利者忌。'],
    sh: [103, 136, 165]
  },
  {
    id: 'chaihu_guizhi_tang', pat: '太阳少阳合病（表未解兼少阳不利）',
    path: '太阳表邪未尽，又入少阳，营卫不和、枢机不利', method: '和解少阳，调和营卫',
    tongue: '舌淡红，苔薄白', pulse: '脉浮弦或弦',
    modern: '常见于感冒迁延不愈伴胸胁苦满、低热、经期外感、落枕伴恶心',
    key: { fever: 3, aversion_cold: 3, aversion_wind: 2, joint_pain: 3, body_ache: 2, nausea: 2, hypochondriac: 3, no_appetite: 2, epigastric: 2, pulse_string: 2, sweat: 1 },
    sec: { headache: 1, bitter_mouth: 1, dry_throat: 1, pulse_float: 1, cough: 1 },
    bad: { pulse_flood: 3, thirst_big: 3, cold_limbs: 4, pulse_fine: 3, constipation: 3, pulse_tense: 3 },
    logic: '小柴胡汤与桂枝汤各取半量合方：柴胡、黄芩和解少阳、清郁热；桂枝、芍药、生姜、大枣、甘草调和营卫、解太阳未解之表。太少两解，和而不汗、解而不下。',
    pairs: [
      ['柴胡', '桂枝', '太少并治：柴胡透少阳、桂枝解太阳，太阳少阳合病之主药'],
      ['黄芩', '芍药', '清热敛阴，防辛散太过'],
      ['半夏', '生姜', '和胃降逆止呕']
    ],
    after: '水煎服，温服，日三服；得微汗、寒热退为度。',
    diff: ['与小柴胡汤鉴别：本方兼有发热微恶寒、支节烦疼等太阳表证；小柴胡汤纯少阳证。', '与桂枝汤鉴别：本方兼胸胁苦满、微呕、心下支结。'],
    sh: [146]
  },
  {
    id: 'chaihu_jia_longgu_muli_tang', pat: '少阳邪热弥漫、心神不宁（兼水饮内停）',
    path: '误下后邪陷少阳，三焦壅滞，热扰心神，水饮内停', method: '和解少阳，通阳泄热，重镇安神',
    tongue: '舌红，苔薄黄或黄腻', pulse: '脉弦或弦滑',
    modern: '常见于焦虑症、失眠、心悸、植物神经功能紊乱、癫痫、围绝经期综合征、甲亢心悸',
    key: { chest_opp: 4, vexed: 4, palpitation: 3, insomnia: 3, hypochondriac: 3, urination_issue: 3, delirium: 3, body_heavy: 3, alt_fever_chills: 2, bitter_mouth: 2 },
    sec: { constipation: 2, nausea: 2, tongue_red: 1, tongue_yellow: 1, pulse_string: 1, dizziness: 1 },
    bad: { cold_limbs: 4, pulse_fine: 4, tongue_pale: 3, diarrhea_undigested: 4, big_sweat: 3 },
    logic: '小柴胡汤和解少阳、宣畅枢机（去甘草），加龙骨、牡蛎、铅丹重镇安神、镇惊定悸；桂枝、茯苓通阳利水、宁心安神；大黄泻热和胃，使邪热从下而出。疏利三焦、重镇安神、通阳利水。',
    pairs: [
      ['柴胡', '黄芩', '和解少阳、清泄郁热'],
      ['龙骨', '牡蛎', '重镇安神、镇惊定悸：胸满烦惊之要药对'],
      ['桂枝', '茯苓', '通阳化气、利水宁心，治小便不利、一身尽重'],
      ['大黄', '茯苓', '泄热利水，使邪有出路']
    ],
    after: '水煎服，温服；方中铅丹有毒，现代多代以生铁落或磁石，必须由医师处方。',
    diff: ['与柴胡加桂枝汤鉴别：本方胸满烦惊、小便不利、谵语身重、心神症状突出。', '孕妇禁用；虚寒者慎。'],
    sh: [107]
  },
  {
    id: 'chaihu_guizhi_ganjiang_tang', pat: '少阳太阴合病（胆热脾寒、水饮内结）',
    path: '少阳枢机不利，太阴虚寒水停，津不上承', method: '和解少阳，温化水饮',
    tongue: '舌淡红，苔白滑或白腻', pulse: '脉弦缓或沉弦',
    modern: '常见于慢性肝炎、胆囊炎、胃肠功能紊乱、更年期烘热汗出、胸胁满伴便溏',
    key: { alt_fever_chills: 4, hypochondriac: 4, urination_issue: 3, thirst_no_drink: 4, head_sweat: 4, vexed: 2, dry_throat: 2, no_appetite: 2, diarrhea: 2, epigastric: 2 },
    sec: { chest_opp: 2, constipation: 1, tongue_white_thick: 2, tongue_pale: 1, fatigue: 1 },
    bad: { pulse_flood: 3, thirst_big: 3, cold_limbs: 4, pulse_fine: 4, tongue_red: 3, tongue_yellow: 3 },
    logic: '柴胡、黄芩和解少阳、清泄郁热；桂枝、干姜温中化饮、通阳散寒；栝蒌根（天花粉）生津止渴；牡蛎软坚散结、化痰；炙甘草和中。寒热并用、少阳太阴并治，使枢机和、水饮化、津液布。',
    pairs: [
      ['柴胡', '黄芩', '和解少阳、清泄郁热'],
      ['桂枝', '干姜', '温化太阴水饮、通阳散寒'],
      ['栝蒌根', '牡蛎', '生津止渴、软坚散结，治渴而不呕、胸胁微结']
    ],
    after: '水煎服，日三服，初服微烦、复服汗出便愈。',
    diff: ['与小柴胡汤鉴别：本方渴而不呕、但头汗出、小便不利、便溏，属胆热脾寒；小柴胡汤呕而发热、胸胁苦满。', '阴虚火旺、舌红少苔者不宜。'],
    sh: [147]
  },
  {
    id: 'sisi_san', pat: '阳郁厥逆（肝脾不和、气机郁滞）',
    path: '外邪内传，气机郁滞，阳气不达四末，或肝脾不和', method: '透邪解郁，疏肝理脾',
    tongue: '舌淡红，苔薄白', pulse: '脉弦（或弦细）',
    modern: '常见于手足不温伴胸胁胀满、功能性消化不良、肠易激综合征、月经不调、慢性肝炎',
    key: { cold_limbs: 4, hypochondriac: 3, abdominal_pain_press: 3, diarrhea: 2, palpitation: 2, pulse_string: 4, vexed: 2, no_appetite: 1 },
    sec: { abdominal_full: 1, belch: 1, chest_opp: 1, tongue_red: 1, fatigue: 1 },
    bad: { pulse_fine: 4, cold_body: 4, diarrhea_undigested: 4, big_sweat: 4, tongue_pale: 3 },
    logic: '柴胡升发透邪、疏肝解郁；枳实下气破结，与柴胡一升一降，调畅气机；芍药柔肝敛阴、缓急止痛；炙甘草益脾和中、调和诸药。四药合用，疏肝理脾、透邪解郁，使阳气达于四末而厥逆自回。',
    pairs: [
      ['柴胡', '枳实', '一升一降：柴胡疏肝升清，枳实破气降浊，气机调畅'],
      ['芍药', '炙甘草', '酸甘化阴、缓急止痛（芍药甘草汤法）'],
      ['柴胡', '芍药', '疏肝柔肝，刚柔相济']
    ],
    after: '研末或水煎服；手足渐温、胁腹舒适为效。',
    diff: ['与四逆汤鉴别：本方为阳郁厥逆，手足不温但身不恶寒、脉弦，多兼胸胁胀满、腹痛；四逆汤为阳虚寒厥，脉微细、但欲寐、下利清谷。', '真阳虚衰者禁用。'],
    sh: [318]
  },

  /* ======================= 太阴病 ======================= */
  {
    id: 'ligzhong_tang', pat: '太阴脾虚寒湿（中阳不足）',
    path: '脾阳虚弱，寒湿内盛，运化失职，升降失常', method: '温中祛寒，补气健脾',
    tongue: '舌淡，苔白或白滑', pulse: '脉沉细或沉迟无力',
    modern: '常见于慢性胃炎、慢性肠炎、功能性腹泻、胃下垂、受凉后腹痛腹泻',
    key: { abdominal_full: 4, diarrhea: 5, no_thirst: 4, no_appetite: 3, nausea: 3, abdominal_pain_press: 3, drool: 1, pulse_fine: 1, pulse_deep: 1 },
    sec: { epigastric: 2, fatigue: 1, cold_limbs: 1, tongue_pale: 2, tongue_white_thick: 2, belch: 1 },
    bad: { constipation: 3, abdominal_pain_refuse: 4, thirst_big: 4, tongue_red: 3, tongue_yellow: 3, urine_yellow: 3, pulse_fast: 3 },
    logic: '干姜辛热温中散寒、回阳；人参大补元气、健脾益气；白术健脾燥湿、助运化；炙甘草补中扶正、调和诸药。四药温中祛寒、补气健脾，使中阳复、寒湿去、升降复常。',
    pairs: [
      ['干姜', '人参', '温中与益气并行：干姜温脾阳，人参补脾气，阳复气充则运化有权'],
      ['干姜', '白术', '温中健脾燥湿，寒湿内盛、下利腹满之要配'],
      ['人参', '炙甘草', '益气和中，补脾之虚']
    ],
    struct: { '君': ['干姜'], '臣': ['人参'], '佐': ['白术'], '使': ['炙甘草'] },
    after: '温服，日三服；腹中觉温、下利止、食欲开为效；忌生冷瓜果。',
    diff: ['与小建中汤鉴别：本方重在腹满而吐、自利不渴、食不下（虚寒湿盛）；小建中汤重在里急腹痛喜按、虚劳烦热（气血两虚）。', '热证、阴虚、阳明腑实者忌。'],
    sh: [386]
  },
  {
    id: 'fuzi_lizhong_tang', pat: '太阴少阴并病（脾肾阳虚、阴寒内盛）',
    path: '脾肾阳气衰微，寒湿内盛，火不暖土', method: '温补脾肾，回阳散寒',
    tongue: '舌淡胖，苔白滑', pulse: '脉沉细无力或沉迟',
    modern: '常见于慢性肠炎、肠易激综合征腹泻型、慢性肾炎、甲减、久病畏寒腹泻',
    key: { diarrhea_undigested: 5, cold_limbs: 4, cold_body: 3, abdominal_pain_press: 3, abdominal_full: 2, diarrhea: 3, no_thirst: 3, fatigue: 2, pulse_fine: 2, pulse_deep: 1 },
    sec: { drool: 1, nausea: 1, edema: 1, tongue_pale: 2, tongue_white_thick: 1, no_appetite: 1 },
    bad: { thirst_big: 4, tongue_red: 3, tongue_yellow: 3, constipation: 3, pulse_flood: 3, urine_yellow: 2, no_cold: 2 },
    logic: '理中汤温中健脾；加附子大辛大热温肾回阳、补命门之火。脾肾双温、先后天同补，使火能生土、寒去阳回，则清谷止而厥逆除。',
    pairs: [
      ['附子', '干姜', '温肾回阳、温中散寒：附子温先天以生后天，干姜温中焦以运水谷'],
      ['附子', '人参', '回阳益气，防阳脱'],
      ['白术', '炙甘草', '健脾和中，培土制水']
    ],
    after: '附子先煎，温服；服后手足转温、腹泻减少为效。',
    diff: ['与理中汤鉴别：本方下利清谷、手足厥冷、脉沉细微等少阴阳衰之象明显；理中汤以太阴脾虚寒湿为主。', '热利、湿热泄泻禁用。'],
    sh: []
  },
  {
    id: 'wuzhuyu_tang', pat: '肝胃虚寒，浊阴上逆',
    path: '肝胃虚寒，浊阴不降，寒饮上逆，清阳不升', method: '温中补虚，降逆止呕',
    tongue: '舌淡，苔白滑', pulse: '脉沉弦或迟弱',
    modern: '常见于血管神经性头痛、偏头痛、梅尼埃病眩晕、妊娠剧吐（须医师评估）、反流性胃炎',
    key: { drool: 5, headache: 4, nausea: 4, epigastric_pain: 2, cold_limbs: 3, vexed: 2, dry_heave: 2, dizziness: 2 },
    sec: { vomiting_after_eat: 1, abdominal_pain: 1, no_thirst: 1, tongue_pale: 2, pulse_string: 1 },
    bad: { thirst_big: 4, tongue_red: 4, tongue_yellow: 3, pulse_flood: 4, fever: 2 },
    logic: '吴茱萸辛苦大热，温肝暖胃、降逆止呕、散寒止痛为君；生姜温胃散寒、降逆止呕，助吴茱萸之力；人参、大枣益气健脾、扶正安中。温中与降逆并行，使浊阴得降、清阳得升、呕止痛除。',
    pairs: [
      ['吴茱萸', '生姜', '温胃降逆：吴茱萸暖肝胃、止呕止痛，生姜和胃止呕、制吴茱萸之燥'],
      ['人参', '大枣', '益气和中，扶正补虚'],
      ['吴茱萸', '人参', '温降与补益同施，治虚寒呕吐涎沫']
    ],
    after: '温服，日三服；呕止、头痛减为效。吴茱萸辛热燥烈，用量不宜过大，阴虚有火者忌。',
    diff: ['与半夏泻心汤鉴别：本方以干呕吐涎沫、头痛、手足冷为主（肝胃虚寒）；泻心汤以心下痞、呕而肠鸣下利（寒热错杂）。', '肝阳上亢之头痛眩晕（面红目赤、舌红脉弦数）禁用。'],
    sh: [243, 309, 378]
  },
  {
    id: 'ganmai_dazao_tang', pat: '脏躁（心脾两虚、脏阴不足）',
    path: '思虑劳倦伤心脾，脏阴不足，心神失养，肝急不和', method: '养心安神，和中缓急',
    tongue: '舌淡红少苔或舌红少津', pulse: '脉细或细弦略数',
    modern: '常见于焦虑症、癔症、围绝经期情绪障碍、失眠、小儿夜啼',
    key: { sad_cry: 6, insomnia: 2, vexed: 2, emaciation: 1, fatigue: 1, palpitation: 1, hot_limbs: 1, night_sweat: 1 },
    sec: { no_appetite: 1, tongue_red: 1, pulse_fine: 1, dry_throat: 1, constipation: 1 },
    bad: { sputum_thick: 3, chest_full_pain: 4, abdominal_pain_refuse: 3, tongue_yellow: 3, tongue_white_thick: 3 },
    logic: '小麦（原方用小麦）养肝补心、除烦安神；炙甘草补益心气、和中缓急；大枣益气和中、润燥缓急。三药甘润和平，养心脾、缓肝急，使脏阴充、神有所养而悲伤欲哭自平。',
    pairs: [
      ['小麦', '炙甘草', '养心除烦、缓急和中：心神得养、肝急得缓'],
      ['炙甘草', '大枣', '甘缓补中、益气养血，为甘麦大枣之基底'],
      ['小麦', '大枣', '甘润养阴、补养心脾']
    ],
    after: '以水煮取，温服，日三服；此方平和，须守方缓图，并配合情志调摄。',
    diff: ['与酸枣仁汤鉴别：本方以悲伤欲哭、情绪无常、数欠伸为主；酸枣仁汤以虚劳虚烦不得眠、心悸盗汗为主。', '痰热狂躁、实热证者不宜。'],
    jg: [406]
  },
  {
    id: 'banxia_houpo_tang', pat: '梅核气（痰气郁结于咽喉）',
    path: '情志不遂，肝气郁结，肺胃失于宣降，津液聚而为痰，痰气互结于咽喉', method: '行气散结，降逆化痰',
    tongue: '舌淡红，苔白腻', pulse: '脉弦滑或弦缓',
    modern: '常见于咽异感症、焦虑症躯体化、反流性咽喉炎、慢性咽炎、更年期咽部不适',
    key: { throat_block: 6, chest_opp: 3, vexed: 2, sputum_thin: 2, no_appetite: 1, nausea: 2, abdominal_full: 1 },
    sec: { belch: 1, diarrhea: 1, tongue_white_thick: 2, pulse_string: 1, fatigue: 1 },
    bad: { thirst_big: 3, tongue_red: 4, tongue_yellow: 3, sore_throat: 2, sputum_thick: 4, emaciation: 2 },
    logic: '半夏化痰散结、降逆和胃为君；厚朴行气开郁、下气除满，助半夏散结降逆；茯苓健脾渗湿、化痰；生姜和胃止呕、制半夏之毒；苏叶芳香行气、宣肺宽胸、理肺舒肝。气顺则痰易化，痰化则气机畅，郁结自开。',
    pairs: [
      ['半夏', '厚朴', '化痰行气、降逆开结：梅核气之核心药对'],
      ['半夏', '茯苓', '化痰利湿，杜生痰之源'],
      ['生姜', '苏叶', '宣肺和胃、散郁畅中，使气顺痰消']
    ],
    after: '水煎服，分温四服，日三夜一服；咽中异物感减轻为效，并须调畅情志。',
    diff: ['与半夏泻心汤鉴别：本方无心下痞满、呕利，以咽中异物感为主；与百合病、梅核气需辨情志因素。', '咽痛红肿、痰热壅盛者不宜。'],
    jg: [405]
  },
  {
    id: 'kb_甘草干姜茯苓白术汤', pat: '肾着（寒湿痹着腰部）',
    path: '寒湿之邪痹着于腰部，阳气不运，湿邪留着', method: '温中散寒，健脾除湿',
    tongue: '舌淡，苔白滑或白腻', pulse: '脉沉缓或沉细',
    modern: '常见于腰肌劳损、慢性腰痛、腰椎病、泌尿系统感染后遗腰部冷重',
    key: { low_back_cold: 6, body_heavy: 4, no_thirst: 2, diarrhea: 1, urination_issue: 1, fatigue: 1, cold_body: 1 },
    sec: { tongue_pale: 2, tongue_white_thick: 1, pulse_deep: 1, edema: 1, cold_limbs: 1 },
    bad: { thirst_big: 4, tongue_red: 4, tongue_yellow: 3, urine_yellow: 3, pulse_fast: 3, fever: 3 },
    logic: '干姜温中散寒、化饮；白术健脾燥湿、除痹；茯苓利水渗湿；炙甘草益气和中。四药温中健脾、胜湿散寒，使寒湿去而腰中自温。',
    pairs: [
      ['干姜', '茯苓', '温中利湿：干姜温脾阳，茯苓渗水湿，寒湿并除'],
      ['白术', '炙甘草', '健脾益气，培土制水'],
      ['干姜', '白术', '温中健脾燥湿，除身重腰冷']
    ],
    after: '水煎服，温服，日三服；腰中渐温、身重减轻为效。',
    diff: ['与肾气丸鉴别：本方为寒湿痹着腰部（腰冷重如坐水中、不渴、小便自利），肾气丸为肾阳虚（腰酸、小便不利或频数、脚冷）。', '肾阴虚火旺、湿热腰痛者忌。'],
    jg: [173]
  },
  {
    id: 'xiao_xia_xia_tang', pat: '痰饮呕吐（水饮停胃）',
    path: '脾不运化，水饮停聚中焦，胃气上逆', method: '燥湿化痰，降逆止呕',
    tongue: '舌淡，苔白滑', pulse: '脉弦滑或沉缓',
    modern: '常见于妊娠呕吐、反流性胃炎、梅尼埃病呕吐、化疗后恶心呕吐',
    key: { nausea: 5, drool: 3, epigastric: 3, epigastric_water: 2, thirst_no_drink: 2, dizziness: 2, no_appetite: 1 },
    sec: { belch: 1, cough: 1, sputum_thin: 1, tongue_white_thick: 2, tongue_pale: 1 },
    bad: { thirst_big: 3, tongue_red: 4, tongue_yellow: 3, blood_stool: 3 },
    logic: '半夏燥湿化痰、降逆止呕为君；生姜温胃散寒、和胃止呕，既制半夏之毒又助其降逆。药仅两味，力专效捷，为治饮停中焦呕吐之基础方。',
    pairs: [
      ['半夏', '生姜', '相畏相使：生姜制半夏之毒，又助其降逆止呕，为治呕之祖方'],
      ['半夏', '茯苓', '（小半夏加茯苓汤）健脾渗湿，引饮下行，治呕而眩悸']
    ],
    after: '水煎服，温服；呕止为度；可随证合入小半夏加茯苓汤。',
    diff: ['与吴茱萸汤鉴别：本方以呕而不渴、心下痞、痰饮为主；吴茱萸汤以干呕吐涎沫、头痛、手足冷为主。', '胃热呕吐、舌红苔黄者不宜。'],
    jg: [199]
  },
  {
    id: 'mai_men_dong_tang', pat: '虚热肺痿（肺胃阴虚、虚火上逆）',
    path: '肺胃阴津亏虚，虚火上炎，肺失清肃，胃失和降', method: '清养肺胃，降逆下气',
    tongue: '舌红少苔，苔薄干', pulse: '脉虚数或细数',
    modern: '常见于慢性咽炎、慢性支气管炎干咳、肺结核恢复期、干燥综合征、放疗后口干咳嗽',
    key: { cough: 4, drool: 3, dry_throat: 4, wheeze: 2, sputum_thin: 2, emaciation: 2, fatigue: 2, sore_throat: 1, chest_opp: 1, thirst: 2 },
    sec: { night_sweat: 1, tongue_red: 2, pulse_fast: 1, constipation: 1 },
    bad: { sputum_thick: 4, tongue_pale: 3, tongue_white_thick: 3, cold_limbs: 3, diarrhea: 3, no_thirst: 2 },
    logic: '麦门冬养阴润肺、清虚火为君，重用至七升；半夏降逆化痰、和胃止呕，与麦冬一润一燥，相反相成而不过燥；人参、甘草、大枣益气生津、补脾益肺；粳米养胃阴。培土生金、滋润肺胃，使虚火降、津液生。',
    pairs: [
      ['麦冬', '半夏', '一润一燥：麦冬滋阴润肺，半夏降逆化痰，相反相成，润而不腻、燥而不伤'],
      ['麦冬', '人参', '益气生津，气阴双补'],
      ['粳米', '大枣', '益胃和中，培土生金']
    ],
    after: '水煎服，温服，日三夜一服；咳嗽、咽干减轻为效。',
    diff: ['与百合固金汤类鉴别：本方以肺胃阴虚、咳唾涎沫、咽喉不利、气逆欲吐为主；', '痰湿壅盛、舌苔白腻者忌。'],
    jg: [114]
  },

  /* ======================= 少阴病 ======================= */
  {
    id: 'sini_tang', pat: '少阴寒化（阳衰阴盛、阳气欲脱）',
    path: '心肾阳衰，阴寒内盛，阳气不能四达，甚则阳气欲脱', method: '回阳救逆',
    tongue: '舌淡胖，苔白滑', pulse: '脉微细或脉微欲绝',
    modern: '常见于各种休克、心衰、严重腹泻脱水、低体温症、病态窦房结综合征（须急诊评估）',
    key: { cold_limbs: 5, diarrhea_undigested: 5, pulse_fine: 4, drowsy: 4, cold_body: 3, diarrhea: 2, big_sweat: 2, no_thirst: 2, pulse_deep: 2, abdominal_pain_press: 1 },
    sec: { vomiting_after_eat: 1, nausea: 1, fatigue: 2, urine_clear: 1, tongue_pale: 2 },
    bad: { pulse_flood: 3, fever: 3, thirst_big: 3, tongue_red: 3, tongue_yellow: 2, constipation: 3, no_cold: 3 },
    logic: '生附子大辛大热，回阳救逆为君；干姜温中散寒、助附子回阳，附子走而不守、干姜守而不走，二者相须；炙甘草益气和中、缓姜附之峻烈。回阳救逆，救欲脱之阳。',
    pairs: [
      ['生附子', '干姜', '回阳救逆之核心：附子温肾回阳、走而不守，干姜温中散寒、守而不走，一走一守，回阳之力倍增'],
      ['干姜', '炙甘草', '辛甘化阳、温中益气，缓姜附之峻'],
      ['生附子', '炙甘草', '甘草解附子之毒、益气护中，使回阳而不伤正']
    ],
    struct: { '君': ['生附子'], '臣': ['干姜'], '使': ['炙甘草'] },
    after: '生附子先煎（久煎去毒），再纳干姜、炙甘草同煎，温服；服后手足转温、下利止为阳回之兆，中病即止，不可过剂。',
    diff: ['与通脉四逆汤鉴别：本方为阳衰阴盛之基本证；通脉四逆汤为阴盛格阳（下利清谷、脉微欲绝、身反不恶寒、面色赤），须倍干姜、大附子。', '真热假寒、热深厥深者禁用；孕妇忌。生附子有毒，必须医师处方并严格煎制。'],
    sh: [323, 324]
  },
  {
    id: 'zhenwu_tang', pat: '少阴阳虚水泛',
    path: '脾肾阳虚，水气内停，泛溢肌肤，凌心射肺', method: '温阳利水',
    tongue: '舌淡胖，有齿痕，苔白滑', pulse: '脉沉细或沉紧',
    modern: '常见于慢性心衰水肿、慢性肾炎、甲状腺功能减退水肿、梅尼埃病、前列腺增生排尿困难',
    key: { dizziness: 3, body_heavy: 4, urination_issue: 4, diarrhea: 3, edema: 4, palpitation: 2, tremor: 4, abdominal_pain: 2, cold_body: 2, cold_limbs: 2, fatigue: 1 },
    sec: { chest_opp: 1, cough: 1, nausea: 1, tongue_pale: 2, tongue_white_thick: 2, pulse_deep: 2 },
    bad: { tongue_red: 4, tongue_yellow: 3, thirst_big: 3, pulse_fast: 3, constipation: 3, urine_yellow: 3, urine_pain: 3 },
    logic: '炮附子温肾助阳、化气行水为君；茯苓、白术健脾渗湿、利水消肿；生姜温散水气、助附子温阳；芍药柔肝缓急、敛阴和营，既防附子燥烈又助利小便。温阳利水、标本兼顾，使阳复水行、诸症自除。',
    pairs: [
      ['炮附子', '茯苓', '温阳利水：附子温肾阳以化气，茯苓、白术健脾以行水'],
      ['炮附子', '白术', '温阳健脾、散寒除湿，治四肢沉重疼痛'],
      ['生姜', '芍药', '一散一收：生姜温散水气，芍药敛阴缓急、利小便而不伤阴'],
      ['茯苓', '芍药', '利水缓急，治腹痛、小便不利']
    ],
    struct: { '君': ['炮附子'], '臣': ['茯苓', '白术'], '佐': ['生姜', '芍药'] },
    after: '炮附子先煎，温服，日三服；小便增多、肿退晕止为效。',
    diff: ['与五苓散鉴别：本方为少阴阳虚水泛（兼肢冷、身重痛、筋惕肉瞤、脉沉细）；五苓散为膀胱气化不利（口渴、小便不利、脉浮）。', '阴虚水热互结、湿热壅盛者禁用。'],
    sh: [82, 316]
  },
  {
    id: 'mahuang_xi_xin_fuzi_tang', pat: '少阴兼表（太少两感、阳虚外感）',
    path: '少阴阳气素虚，外感风寒，表里俱寒', method: '助阳解表',
    tongue: '舌淡，苔薄白', pulse: '脉沉（或沉细）',
    modern: '常见于阳虚体质反复感冒、老年人流感初起、过敏性鼻炎遇冷即发、心动过缓伴外感',
    key: { fever: 3, aversion_cold: 4, no_sweat: 3, drowsy: 3, pulse_deep: 4, pulse_fine: 2, body_ache: 2, cold_body: 2, cold_limbs: 2 },
    sec: { headache: 1, cough: 1, nose: 1, tongue_pale: 1, fatigue: 1 },
    bad: { pulse_flood: 4, thirst_big: 4, tongue_red: 3, tongue_yellow: 3, big_sweat: 3, sweat: 3 },
    logic: '麻黄开表散寒、发汗解表；附子温少阴之里、助阳散寒；细辛辛温走窜，通彻表里，既助麻黄解表又助附子温里。三药合用，表里同治，使阳气振而外邪得散，且发汗不伤阳。',
    pairs: [
      ['麻黄', '附子', '一汗一温：麻黄解表散寒，附子温里助阳，使汗出而阳不亡'],
      ['附子', '细辛', '温经散寒、通彻表里，助阳解表'],
      ['麻黄', '细辛', '辛温宣散，开毛窍、散风寒']
    ],
    after: '附子先煎，温服；得微汗、热退神振为效；不可过汗。',
    diff: ['与麻黄汤鉴别：本方脉沉、但欲寐、精神不振（少阴阳虚），麻黄汤脉浮紧、正气不虚。', '桂枝加附子汤证为表虚漏汗；本方为表实无汗兼少阴虚。'],
    sh: [301]
  },
  {
    id: 'fuzi_tang', pat: '少阴阳虚寒湿身痛',
    path: '少阴阳气不足，寒湿内侵，留着经脉骨节，气血运行不畅', method: '温经助阳，祛寒化湿',
    tongue: '舌淡，苔白滑', pulse: '脉沉（或沉细）',
    modern: '常见于风湿性关节炎、强直性脊柱炎、慢性腰痛、产后身痛属阳虚寒湿者',
    key: { body_ache: 4, joint_pain: 4, cold_limbs: 3, back_cold: 4, cold_body: 3, pulse_deep: 4, drowsy: 2, fatigue: 2, abdominal_pain_press: 1 },
    sec: { diarrhea: 1, urination_issue: 1, tongue_pale: 2, tongue_white_thick: 1, edema: 1 },
    bad: { fever: 3, pulse_flood: 4, tongue_red: 3, tongue_yellow: 3, thirst_big: 3, constipation: 3 },
    logic: '炮附子温经散寒、助阳化气；人参大补元气、扶正；白术、茯苓健脾燥湿利水；芍药和营止痛并制约附子辛燥。温经助阳、祛寒化湿，元阳充则寒湿自去、身痛自止。',
    pairs: [
      ['附子', '人参', '温阳益气：附子温经散寒，人参大补元气，扶正以祛邪'],
      ['附子', '白术', '温阳健脾、祛寒除湿'],
      ['茯苓', '芍药', '利水渗湿、缓急止痛，治身痛兼水湿']
    ],
    after: '炮附子先煎，温服，日三服；身体痛减、手足温为效。',
    diff: ['与桂枝附子汤/甘草附子汤鉴别：本方以「身体痛、骨节痛、手足寒、背恶寒、脉沉」为眼目，无表证；桂枝附子汤兼表虚风邪，脉浮虚而涩。', '风湿热痹（关节红肿热痛）禁用。'],
    sh: [304, 305]
  },
  {
    id: 'baitong_tang', pat: '少阴阴盛戴阳（下利、面赤）',
    path: '少阴阳衰阴盛，阴寒内迫，虚阳浮越于上', method: '破阴回阳，宣通上下',
    tongue: '舌淡，苔白滑', pulse: '脉微细或沉微',
    modern: '常见于严重腹泻脱水、感染性休克早期、心衰（须急诊评估）',
    key: { diarrhea: 4, diarrhea_undigested: 3, pulse_fine: 4, cold_limbs: 4, face_red: 4, cold_body: 2, drowsy: 2 },
    sec: { urination_issue: 1, no_thirst: 1, tongue_pale: 2, big_sweat: 1 },
    bad: { pulse_flood: 4, thirst_big: 4, tongue_red: 3, tongue_yellow: 2, fever: 3, no_cold: 3 },
    logic: '生附子、干姜大热回阳散寒；葱白辛温通阳，引姜附之热从阴出阳、通彻上下，使阴阳之气相接。破阴回阳、宣通上下，治阴盛戴阳之证。',
    pairs: [
      ['生附子', '干姜', '回阳散寒，破阴寒之盛'],
      ['生附子', '葱白', '通阳破阴：葱白通上下之阳气，引姜附回阳之力达于四末'],
      ['干姜', '葱白', '温通并用，宣通上下']
    ],
    after: '生附子先煎，温服；若利不止、厥逆无脉、干呕而烦，为白通加猪胆汁汤证（须医师处置）。',
    diff: ['与通脉四逆汤鉴别：本方以下利、脉微、面赤（戴阳）为主；通脉四逆汤身反不恶寒、面赤、腹痛干呕，格阳更甚，倍干姜、大附子。', '真热假寒者禁用。'],
    sh: [314, 315]
  },
  {
    id: 'tongmai_sini_tang', pat: '少阴阴盛格阳（真寒假热）',
    path: '阴寒内盛，格阳于外，虚阳浮越，阳气欲脱', method: '破阴回阳，通达内外',
    tongue: '舌淡，苔白滑', pulse: '脉微欲绝',
    modern: '常见于感染性休克、心源性休克、重度脱水（须急诊抢救，不可自行用药）',
    key: { diarrhea_undigested: 5, cold_limbs: 5, pulse_fine: 4, face_red: 4, no_cold: 3, nausea: 2, cold_body: 3, big_sweat: 2, abdominal_pain_press: 1 },
    sec: { urination_issue: 1, abdominal_pain: 1, tongue_pale: 2, no_thirst: 2, drool: 1 },
    bad: { pulse_flood: 4, thirst_big: 4, tongue_red: 3, constipation: 3, sweat: 2 },
    logic: '四逆汤倍干姜、以大附子，回阳散寒之力尤峻；炙甘草和中益气，使阳回而阴寒得散、格阳得返。破阴回阳、通达内外，使内盛之阴寒消散，外浮之虚阳复归。',
    pairs: [
      ['生附子', '干姜', '倍干姜、大附子：回阳破阴之力倍增，逐内盛之阴寒'],
      ['干姜', '炙甘草', '辛甘化阳、温中和中'],
      ['炙甘草', '生附子', '缓峻护正，解附子毒']
    ],
    after: '生附子先煎，温服；服后脉渐出、手足转温、面赤退为阳回；仍厥不止者，须急送医。',
    diff: ['与四逆汤鉴别：本方为阴盛格阳之重证——下利清谷、手足厥逆、脉微欲绝，兼身反不恶寒、面色赤、腹痛、干呕、咽痛或利止脉不出，须倍干姜、大附子；四逆汤为阳衰阴盛之常证。', '一切真热假寒、郁热内闭者禁用；此证属危重，必须由医师抢救。'],
    sh: [317]
  },
  {
    id: 'huanglian_ejiao_tang', pat: '少阴热化（阴虚火旺、心肾不交）',
    path: '少阴阴虚，邪从热化，心火亢于上，肾水亏于下，心肾不交', method: '滋阴泻火，交通心肾',
    tongue: '舌红少苔或光剥，舌面干', pulse: '脉细数',
    modern: '常见于失眠症、焦虑症、更年期综合征、甲亢、复发性口腔溃疡、久病阴虚失眠',
    key: { insomnia: 5, chest_hot: 4, vexed: 4, tongue_red: 4, pulse_fast: 4, dry_throat: 2, hot_limbs: 2, night_sweat: 2 },
    sec: { palpitation: 1, emaciation: 1, urine_yellow: 1, constipation: 1 },
    bad: { tongue_pale: 4, tongue_white_thick: 4, cold_limbs: 4, diarrhea: 4, pulse_fine: 4, no_thirst: 2 },
    logic: '黄连、黄芩苦寒直折心火、清上焦之热；白芍、阿胶滋补心肾之阴、养血敛阴；鸡子黄滋阴润燥、宁心安神，交通心肾。泻南补北、泻火滋阴，使水火既济而心烦不得卧自除。',
    pairs: [
      ['黄连', '阿胶', '泻火与滋阴并行：黄连清心火，阿胶滋肾阴，水火既济'],
      ['黄连', '黄芩', '苦寒清心泻火、除烦，直折上炎之火'],
      ['芍药', '阿胶', '养血滋阴、柔肝敛阴，滋水涵木'],
      ['鸡子黄', '阿胶', '滋阴润燥、宁心安神']
    ],
    after: '先煎芩、连、芍，去滓，纳阿胶烊化，稍冷入鸡子黄搅匀，温服，日三服。',
    diff: ['与酸枣仁汤鉴别：本方为少阴热化、心肾不交（心烦不得卧、舌红少苔、脉细数）；酸枣仁汤为肝血不足、虚热内扰（虚烦不眠、心悸盗汗、头目眩晕、脉弦细）。', '脾胃虚寒、便溏、舌淡苔白者忌。'],
    sh: [303]
  },
  {
    id: 'taohua_tang', pat: '少阴虚寒滑脱（下利便脓血）',
    path: '少阳虚寒，滑脱不禁，肠络损伤，气不固摄', method: '温中涩肠，固脱止血',
    tongue: '舌淡，苔白滑', pulse: '脉沉细或微细',
    modern: '常见于慢性细菌性痢疾、溃疡性结肠炎、慢性腹泻、肠道易激综合征久泻',
    key: { dysentery: 5, diarrhea: 4, blood_stool: 3, lower_abdomen_urgent: 2, abdominal_pain_press: 2, cold_limbs: 2, urination_issue: 1, no_thirst: 2, pulse_fine: 2 },
    sec: { drowsy: 1, tongue_pale: 2, pulse_deep: 1, fatigue: 1 },
    bad: { pulse_flood: 4, thirst_big: 4, tongue_red: 3, tongue_yellow: 3, constipation: 3, no_cold: 2 },
    logic: '赤石脂涩肠固脱、收敛止血为君；干姜温中散寒、助阳；粳米益胃和中。三药温中涩肠，治少阴虚寒滑脱之便脓血、久利不止。',
    pairs: [
      ['赤石脂', '干姜', '温中涩肠：干姜温脾肾之阳，赤石脂固涩肠道以止脓血'],
      ['赤石脂', '粳米', '涩肠而不伤胃，益气和中'],
      ['干姜', '粳米', '温中护胃，助运化']
    ],
    after: '赤石脂一半煎服、一半冲服（原方为末冲服），温服，日三服；脓血止即停，不可久服。',
    diff: ['与白头翁汤鉴别：本方为虚寒滑脱（下利脓血色暗、腹痛喜按、舌淡、脉沉细）；白头翁汤为湿热热利（里急后重、肛门灼热、舌红苔黄）。', '湿热痢初起、里急后重明显者禁用。'],
    sh: [306, 307]
  },
  {
    id: 'zhiling_wan', pat: '肾阳不足（肾气不化）',
    path: '肾阳虚弱，命门火衰，气化无权，水液代谢失常', method: '补肾助阳，化气行水',
    tongue: '舌淡胖，苔薄白', pulse: '脉沉细或尺弱',
    modern: '常见于慢性肾炎、糖尿病肾病、前列腺增生、夜尿症、更年期综合征、腰椎病属肾阳虚',
    key: { low_back_cold: 4, urination_issue: 4, urine_freq: 4, cold_limbs: 3, fatigue: 2, edema: 2, thirst: 1, lower_abdomen_urgent: 2, pulse_fine: 2 },
    sec: { tongue_pale: 2, pulse_deep: 1, constipation: 1, diarrhea: 1, dizziness: 1, night_sweat: 1 },
    bad: { tongue_red: 3, tongue_yellow: 3, urine_yellow: 3, pulse_fast: 3, thirst_big: 2 },
    logic: '干地黄、山茱萸、山药滋阴补肾、填精化气；泽泻、茯苓、丹皮利水渗湿、清泻虚火；少量桂枝、附子温阳化气（少火生气），阴阳并补而偏于补阳。阴中求阳，使肾气自复、气化有权。',
    pairs: [
      ['干地黄', '附子', '阴中求阳：地黄滋肾阴以生精，附子温肾阳以化气，少火生气'],
      ['山药', '山茱萸', '补脾固精、收敛肾气'],
      ['泽泻', '茯苓', '利水渗湿，泻浊以防补药滋腻'],
      ['丹皮', '桂枝', '活血通阳，调血分之滞']
    ],
    after: '蜜丸，酒下或淡盐汤下，日再服；须久服缓图，忌生冷。',
    diff: ['与真武汤鉴别：本方为慢性肾阳虚、气化不利（腰酸脚冷、小便不利或频数、消渴），无水肿急症；真武汤为阳虚水泛、水气凌心（水肿、眩悸、身重痛、下利）。', '肾阴虚火旺（舌红少苔、脉细数）者不宜。'],
    jg: [100, 191, 216, 419]
  },
  {
    id: 'gancao_ganjiang_fuzi_tang_jj', pat: '少阴阳虚烦躁（阳虚阴盛、虚阳外扰）',
    path: '下后复汗，阳气大伤，阴寒内盛，虚阳外扰心神', method: '回阳散寒，急救其阳',
    tongue: '舌淡，苔白滑', pulse: '脉沉微',
    modern: '常见于重病后虚烦不眠、慢性心衰、病后精神萎靡烦躁',
    key: { vexed: 4, fatigue: 2, cold_limbs: 3, cold_body: 2, pulse_fine: 3, pulse_deep: 3, no_thirst: 2, diarrhea: 2, big_sweat: 2, insomnia: 1 },
    sec: { tongue_pale: 2, drowsy: 2, urination_issue: 1, nausea: 1 },
    bad: { pulse_flood: 4, tongue_red: 3, tongue_yellow: 3, thirst_big: 4, fever: 3 },
    logic: '干姜、附子相须为用，回阳散寒，单刀直入；不用甘草，取其力专效速，使阳气骤复而烦躁自止。治阳虚烦躁之轻证（昼日烦躁、夜而安静、脉沉微、无大热）。',
    pairs: [
      ['干姜', '附子', '回阳散寒：去甘草之缓，单刀直入，急救将脱之阳'],
      ['干姜', '附子', '（四逆汤去甘草）力专效速，治阳虚烦躁']
    ],
    after: '水煎服，温服；服后烦躁止、手足温为效，不可久服。',
    diff: ['与四逆汤鉴别：本方去甘草之缓，治阳虚烦躁轻证（昼躁夜静、脉沉微、身无大热）；四逆汤治四肢厥逆、下利清谷之阳衰重证。', '热扰心神之烦躁（舌红、脉数、口渴）禁用。'],
    sh: [61]
  },

  /* ======================= 厥阴病 ======================= */
  {
    id: 'wumeiwan', pat: '厥阴病（寒热错杂、上热下寒、蛔厥久利）',
    path: '正虚邪恋，寒热错杂，上热下寒，蛔虫内扰，肝失调达', method: '寒热并用，温脏安蛔，调和阴阳',
    tongue: '舌偏红或淡红，苔薄黄或白', pulse: '脉弦或细弦',
    modern: '常见于胆道蛔虫病、慢性痢疾、慢性结肠炎、溃疡性结肠炎、痛经、更年期综合征寒热错杂者',
    key: { upper_hot_lower_cold: 5, hungry_no_eat: 4, qi_rush: 4, diarrhea: 3, cold_limbs: 4, chest_hot: 2, thirst: 2, nausea: 2, vomiting_after_eat: 2, abdominal_pain: 2, pulse_string: 1, vexed: 2 },
    sec: { belch: 1, fatigue: 1, dysentery: 1, tongue_red: 1, tongue_pale: 1 },
    bad: { pulse_flood: 4, thirst_big: 4, no_cold: 3, constipation: 3, fever: 3 },
    logic: '乌梅酸收，敛肝熄风、安蛔止痛为君；细辛、干姜、附子、蜀椒、桂枝辛热温阳散寒、通阳降逆；黄连、黄柏苦寒清热降火；人参、当归益气养血、扶正安蛔。寒热并用、酸苦辛甘并投，调其阴阳、安蛔止痛，亦治久利。',
    pairs: [
      ['乌梅', '黄连', '酸苦并投：乌梅酸收安蛔、敛肝，黄连苦寒清热，寒热错杂之要配'],
      ['细辛', '干姜', '辛热温阳散寒、通阳降逆，治下寒'],
      ['人参', '当归', '益气养血、扶正安蛔，顾及久病正虚'],
      ['黄连', '黄柏', '苦寒清上热、燥湿止利']
    ],
    after: '蜜丸，先食服一丸，日三服，稍加至二十丸；禁生冷滑物臭食。方中细辛、附子、蜀椒等须严格炮制，孕妇慎用。',
    diff: ['与泻心汤类鉴别：乌梅丸以寒热错杂、饥不欲食、气上撞心、久利、蛔厥为主；泻心汤以心下痞为主。', '纯实热、纯寒证均非所宜。'],
    sh: [338]
  },
  {
    id: 'danggui_sini_tang', pat: '血虚寒厥（手足厥寒、脉细欲绝）',
    path: '营血虚弱，寒邪凝滞，经脉不利，四末失养', method: '养血通脉，温经散寒',
    tongue: '舌淡，苔薄白', pulse: '脉细欲绝（或沉细）',
    modern: '常见于雷诺病、冻疮、血栓闭塞性脉管炎早期、痛经、产后身痛、冬季手足冰凉',
    key: { cold_limbs: 5, pulse_fine: 4, lower_abdomen_urgent: 2, menstruation_cold: 2, joint_pain: 2, body_ache: 1, pulse_string: 1 },
    sec: { emaciation: 1, fatigue: 1, abdominal_pain: 1, tongue_pale: 2, pulse_deep: 1, back_cold: 1, dizziness: 1 },
    bad: { pulse_flood: 4, pulse_fast: 3, tongue_red: 3, tongue_yellow: 3, thirst_big: 3, fever: 3 },
    logic: '当归、白芍养血和营；桂枝、细辛温经散寒、通阳止痛；炙甘草、大枣益气和中；通草（木通）通利血脉。养血散寒、温通经脉，使血充则脉道通、寒去则四末温。',
    pairs: [
      ['当归', '桂枝', '养血温经：当归补血活血，桂枝温通经脉，血虚寒凝之要配'],
      ['桂枝', '细辛', '温经散寒、通阳止痛，治手足厥寒'],
      ['当归', '白芍', '养血和营、柔肝止痛'],
      ['通草', '细辛', '通利血脉、散寒，使药力达于四末']
    ],
    after: '水煎服，温服；手足渐温为效；内有久寒者可加吴茱萸、生姜（当归四逆加吴茱萸生姜汤）。',
    diff: ['与四逆汤鉴别：本方为血虚寒凝之手足厥寒、脉细欲绝，身不恶寒、无下利清谷；四逆汤为阳衰阴盛之厥逆、脉微欲绝、下利清谷、但欲寐。', '热厥（胸腹灼热、手足厥冷、脉滑数）禁用。'],
    sh: [351]
  },
  {
    id: 'baitouweng_tang', pat: '厥阴热利（湿热毒痢、下重便脓血）',
    path: '湿热毒邪壅滞肠道，肝经湿热下迫，气血壅滞', method: '清热解毒，凉血止痢',
    tongue: '舌红，苔黄腻', pulse: '脉弦数或滑数',
    modern: '常见于急性细菌性痢疾、阿米巴痢疾、溃疡性结肠炎活动期、急性肠炎',
    key: { dysentery: 6, diarrhea: 3, fever: 2, thirst: 2, urine_yellow: 2, abdominal_pain_refuse: 2, pulse_fast: 2, tongue_yellow: 2 },
    sec: { lower_abdomen_urgent: 1, no_appetite: 1, tongue_red: 1, pulse_string: 1, abdominal_full: 1 },
    bad: { tongue_pale: 4, diarrhea_undigested: 4, cold_limbs: 4, pulse_fine: 4, no_thirst: 4, pulse_deep: 3 },
    logic: '白头翁清热解毒、凉血止痢为君；黄连、黄柏清热燥湿、厚肠止痢；秦皮苦寒收涩、清热止痢。四药苦寒清解，直清厥阴/肠道湿热，使热毒去、脓血止。',
    pairs: [
      ['白头翁', '黄连', '清热解毒、凉血止痢：热毒脓血便之核心药对'],
      ['黄连', '黄柏', '苦寒燥湿清热、厚肠止利'],
      ['白头翁', '秦皮', '清热燥湿、收涩止痢，标本兼顾']
    ],
    after: '水煎服，温服；得脓血止、里急后重除为效。',
    diff: ['与桃花汤鉴别：本方为湿热热利（里急后重、肛门灼热、脓血色鲜、舌红苔黄、脉数）；桃花汤为虚寒滑脱（色暗、腹痛喜按、舌淡脉沉细）。', '虚寒久痢、脾肾阳虚者禁用。'],
    sh: [371, 373]
  },
  {
    id: 'ganjiang_qinlian_shenren_tang', pat: '寒热格拒（上热下寒、食入即吐）',
    path: '中焦虚寒，胃热上逆，寒热格拒，升降失常', method: '苦寒降泄，辛热通阳，益气补中',
    tongue: '舌淡红或红，苔薄黄或白腻', pulse: '脉弦或数而无力',
    modern: '常见于神经性呕吐、妊娠剧吐（须医师评估）、胃肠功能紊乱之呕吐不止',
    key: { vomiting_after_eat: 6, nausea: 3, diarrhea: 2, epigastric: 2, no_appetite: 2, cold_limbs: 2, chest_hot: 1, pulse_string: 1 },
    sec: { thirst: 1, tongue_red: 1, tongue_pale: 1, fatigue: 1, belch: 1 },
    bad: { constipation: 3, fever: 2, pulse_flood: 3, sputum_thick: 2 },
    logic: '黄芩、黄连苦寒清上热、降胃逆；干姜辛热温下寒、散中寒；人参益气补中以复升降。苦寒与辛热并投，寒热分消、辛开苦降，使上热得清、下寒得温、中气得复而呕利止。',
    pairs: [
      ['黄芩', '干姜', '寒热并用：黄芩清上热，干姜温下寒，寒热分消'],
      ['黄连', '人参', '苦寒降逆与甘温益气同施，使清而不伤正'],
      ['干姜', '人参', '温中益气，复中焦升降之轴']
    ],
    after: '水煎服，温服，日三服；呕止能食为效。',
    diff: ['与半夏泻心汤鉴别：本方以「食入口即吐」、寒热格拒为眼目；泻心汤以心下痞、呕而肠鸣下利为主。', '胃热实火呕吐、宿食积滞者非本方所宜。'],
    sh: [359]
  },

  /* ======================= 金匮杂病 ======================= */
  {
    id: 'suanzaoren_tang', pat: '虚劳虚烦不得眠（肝血不足、虚热内扰）',
    path: '肝血不足，心血亏虚，虚热内扰，心神失养', method: '养血安神，清热除烦',
    tongue: '舌红少苔或淡红，苔薄', pulse: '脉弦细或细数',
    modern: '常见于失眠症、神经衰弱、焦虑性失眠、更年期失眠、病后虚烦不眠',
    key: { insomnia: 5, vexed: 3, palpitation: 2, dizziness: 2, night_sweat: 2, fatigue: 2, dry_throat: 2, hot_limbs: 1, pulse_fine: 2, pulse_string: 1 },
    sec: { tongue_red: 2, no_appetite: 1, emaciation: 1, chest_opp: 1, headache: 1 },
    bad: { tongue_yellow: 3, tongue_white_thick: 3, sputum_thick: 3, abdominal_pain_refuse: 3, pulse_flood: 3, constipation: 3 },
    logic: '酸枣仁重用养肝血、宁心神为君；知母滋阴清热、除烦；茯苓宁心安神；川芎调血行气、疏肝血之滞，与酸枣仁一收一散；炙甘草和中缓急、调和诸药。养肝血、清虚热、宁心神，使虚烦止而卧自安。',
    pairs: [
      ['酸枣仁', '川芎', '一收一散：酸枣仁敛养肝血、宁心安神，川芎行气活血、疏肝血之滞，补而不滞'],
      ['酸枣仁', '知母', '养肝血与清虚热并行，除虚烦不得眠'],
      ['茯苓', '炙甘草', '宁心益气、和中缓急']
    ],
    after: '先煮酸枣仁取汁，再纳诸药同煎，分温三服；宜睡前服，忌浓茶咖啡。',
    diff: ['与黄连阿胶汤鉴别：本方为肝血不足、虚热内扰（虚烦不眠、心悸盗汗、头目眩晕、脉弦细）；黄连阿胶汤为少阴热化、心肾不交（心中烦、不得卧、舌红少苔、脉细数）。', '痰热扰心、食滞胃脘之失眠（苔黄腻、脉滑实）不宜。'],
    jg: [102]
  },
  {
    id: 'gualou_xiebai_baijiu_tang', pat: '胸痹（胸阳不振、痰浊闭阻）',
    path: '胸阳不振，痰浊上乘，气机痹阻，心脉不畅', method: '通阳散结，行气祛痰',
    tongue: '舌淡红或暗，苔白腻', pulse: '脉沉迟或沉弦、寸口沉而迟',
    modern: '常见于冠心病心绞痛、肋间神经痛、慢性支气管炎胸满、非化脓性肋软骨炎',
    key: { chest_pain: 5, chest_opp: 4, wheeze: 2, cough: 1, sputum_thin: 1, sputum_thick: 1, back_cold: 1 },
    sec: { tongue_white_thick: 2, pulse_deep: 1, pulse_string: 1, palpitation: 1 },
    bad: { tongue_red: 3, tongue_yellow: 3, thirst_big: 3, fever: 3, blood_stool: 2, big_sweat: 3 },
    logic: '栝蒌实涤痰散结、宽胸利气；薤白辛温通阳、行气散结；白酒（临床多以甜酒酿代）轻扬善行、通阳宣痹、助药上行。三药通阳散结、行气祛痰，使胸阳振而阴寒痰浊自散。',
    pairs: [
      ['栝蒌', '薤白', '通阳散结、行气化痰：胸痹之核心药对，一通一散，胸阳得展'],
      ['薤白', '白酒', '辛温通阳、宣痹上行，助药力直达胸中'],
      ['栝蒌', '白酒', '涤痰宽胸，使痰浊下行']
    ],
    after: '原方以白酒适量同煎，温服；今多以甜酒酿或黄酒少许代白酒。胸痛剧者须先排除急性心梗（立即就医）。',
    diff: ['与栝蒌薤白半夏汤鉴别：本方为胸痹基本方（胸背痛、短气、喘息咳唾）；兼不得卧、心痛彻背者加半夏。', '与乌头赤石脂丸鉴别：彼方为阴寒痼结之「心痛彻背、背痛彻心」，痛势剧烈，须温阳逐寒。', '胸痛突发剧烈、汗出肢冷者属急症，立即急诊。'],
    jg: [127]
  },
  {
    id: 'gualou_xiebai_banxia_tang', pat: '胸痹痰浊壅盛（不得卧、心痛彻背）',
    path: '胸阳不振，痰浊壅盛，气机痹阻更甚，肺气不降', method: '通阳散结，祛痰宽胸',
    tongue: '舌淡，苔白腻或白滑', pulse: '脉沉滑或沉弦',
    modern: '常见于冠心病心绞痛、心力衰竭胸闷喘促、慢性阻塞性肺病痰多、肋间神经痛',
    key: { chest_pain: 5, chest_opp: 4, wheeze: 3, sputum_thin: 3, sputum_thick: 2, nausea: 2, cough: 1 },
    sec: { back_cold: 1, pulse_deep: 1, pulse_string: 1, tongue_white_thick: 2, palpitation: 1 },
    bad: { tongue_red: 3, tongue_yellow: 3, fever: 3, blood_stool: 2, thirst_big: 2 },
    logic: '栝蒌薤白白酒汤通阳散结、行气祛痰；加半夏化痰散结、降逆开痹，使痰浊得化、胸阳得展，故可治「不得卧、心痛彻背」之重证。',
    pairs: [
      ['栝蒌', '薤白', '通阳散结、行气化痰，开胸痹'],
      ['半夏', '薤白', '化痰散结、降逆通阳，痰浊壅盛、不得卧者最宜'],
      ['半夏', '白酒', '降逆化痰，助药上行']
    ],
    after: '同煎温服；喘不得卧、胸痛彻背者病情重，须立即就医评估，不可仅依赖汤药。',
    diff: ['与栝蒌薤白白酒汤鉴别：本方痰浊更盛，见不得卧、心痛彻背；彼方为胸痹基本证。', '与葶苈大枣泻肺汤鉴别：彼方以喘不得卧、痰涎壅肺为主，无胸痛彻背。', '急性胸痛属危急重症，先就医。'],
    jg: [128]
  },
  {
    id: 'zhishi_xiebai_guizhi_tang', pat: '胸痹心中痞气（气结在胸、胁下逆抢心）',
    path: '胸阳不振，痰气交阻，气结在胸，胃气上逆', method: '通阳散结，下气祛痰',
    tongue: '舌淡红或暗，苔白腻', pulse: '脉沉弦或弦紧',
    modern: '常见于冠心病心绞痛伴胃脘痞胀、胃食管反流伴胸闷、肋间神经痛',
    key: { chest_pain: 4, chest_opp: 4, epigastric: 4, hypochondriac: 3, qi_rush: 3, sputum_thin: 2, belch: 1 },
    sec: { back_cold: 1, pulse_string: 1, tongue_white_thick: 2, constipation: 1, wheeze: 1 },
    bad: { tongue_red: 3, tongue_yellow: 3, cold_limbs: 4, pulse_fine: 4, diarrhea_undigested: 4 },
    logic: '枳实、厚朴破气消痞、下气除满；薤白、桂枝通阳散结、温通心脉；栝蒌实宽胸涤痰。诸药合用，通阳行气、消痞散结，使气机通、痞满除、胸阳展。',
    pairs: [
      ['枳实', '厚朴', '破气消痞、下气除满：心下痞气、胁下逆抢心之要配'],
      ['薤白', '桂枝', '通阳散结、温通心脉'],
      ['栝蒌', '枳实', '宽胸涤痰、行气开结']
    ],
    after: '水煎温服；若「虚者」见四肢厥冷、脉微，当考虑人参汤（理中汤）温补，不可一味破气。',
    diff: ['与栝蒌薤白白酒汤鉴别：本方以心中痞气、胁下逆抢心、气结在胸为主，偏气滞；彼方以胸背痛、短气为主。', '虚寒重证见厥冷脉微者不宜单用破气。'],
    jg: [129]
  },
  {
    id: 'wutou_chishizhi_wan', pat: '阴寒痼结之胸痹心痛（心痛彻背、背痛彻心）',
    path: '阴寒痼结，阳气衰微，心脉痹阻，痛势剧烈', method: '温阳逐寒，通痹止痛',
    tongue: '舌淡暗，苔白滑', pulse: '脉沉紧或沉细欲绝',
    modern: '常见于冠心病心绞痛、心肌梗死先兆、寒性胸痛（须立即急诊评估）',
    key: { chest_pain: 6, chest_opp: 3, cold_limbs: 3, cold_body: 2, back_cold: 2, pulse_deep: 2, pulse_fine: 2, nausea: 1 },
    sec: { tongue_pale: 2, big_sweat: 1, sweat: 1, diarrhea: 1, dizziness: 1 },
    bad: { tongue_red: 4, tongue_yellow: 3, thirst_big: 3, pulse_flood: 4, no_cold: 3, fever: 2 },
    logic: '乌头大辛大热、峻逐阴寒为君；蜀椒、干姜、附子温阳散寒、助乌头逐阴；赤石脂收敛阳气、护心镇痛。大辛大热、温阳逐阴，使阴寒痼结得散、心痛彻背自止。倪师临床常以乌梅代乌头，制丸缓图。',
    pairs: [
      ['乌头', '干姜', '大辛大热、温阳逐寒：寒凝胸脉、痛彻背心之重证'],
      ['附子', '蜀椒', '温阳散寒、通痹止痛，助乌头之力'],
      ['赤石脂', '附子', '敛阳护心、固摄阳气，使温通而不致阳气外散'],
      ['乌梅', '蜀椒', '（倪师代用法：乌梅代乌头）酸收与辛散并施，缓图取效']
    ],
    after: '原方为蜜丸（先食服一丸，日三服，不知稍加）。倪师临床多以乌梅代乌头、作丸剂久服；乌头大毒，绝不可自行配制内服。胸痛剧烈、冷汗肢冷者立即拨打急救电话。',
    diff: ['与栝蒌薤白半夏汤鉴别：本方为阴寒痼结之剧痛（心痛彻背、背痛彻心、痛势持续、四肢厥冷），彼方为痰浊壅盛（不得卧、胸背痛、苔白腻）。', '任何急性剧烈胸痛先按急症处理、立即就医，不可仅服丸药。'],
    jg: [133]
  },
  {
    id: 'xiong_gui_tang', pat: '冲任虚寒兼瘀血（温经汤证）',
    path: '冲任虚寒，瘀血阻滞，血不归经，兼有虚热', method: '温经散寒，养血祛瘀',
    tongue: '舌淡暗或有瘀点，苔白或薄黄', pulse: '脉细涩或弦细',
    modern: '常见于月经不调、痛经、不孕症、围绝经期综合征、功能性子宫出血、慢性盆腔炎',
    key: { menstruation_cold: 5, lower_abdomen_urgent: 4, infertility: 4, uterine_bleeding: 3, hot_limbs: 3, dry_throat: 2, emaciation: 2, abdominal_pain: 2, cold_limbs: 3, fatigue: 1 },
    sec: { nausea: 1, no_appetite: 1, night_sweat: 1, constipation: 1, tongue_pale: 2, pulse_fine: 2 },
    bad: { tongue_yellow: 2, urine_yellow: 3, pulse_flood: 3, pregnancy: 5, fever: 3 },
    logic: '吴茱萸、桂枝温经散寒、通利血脉；当归、川芎、芍药养血活血、调经止痛；阿胶、麦冬滋阴养血、润燥；人参、甘草益气健脾；丹皮凉血散瘀、清虚热；半夏、生姜和胃降逆。温经散寒、养血祛瘀、寒热并调，使冲任得温、瘀血得去、新血得生。',
    pairs: [
      ['吴茱萸', '桂枝', '温经散寒、通利血脉：冲任虚寒、少腹冷痛之核心药对'],
      ['当归', '川芎', '养血活血、调经止痛，瘀去新生'],
      ['阿胶', '麦冬', '滋阴养血、润燥清热，兼顾瘀久化热、唇干口燥'],
      ['丹皮', '桂枝', '温通与凉血并行，活血散瘀而不助热'],
      ['人参', '甘草', '益气健脾，资生化之源']
    ],
    after: '水煎温服，日二服；经前一周开始服至经行，或遵医嘱周期调理。孕妇慎用（须医师指导）。',
    diff: ['与桂枝茯苓丸鉴别：本方以冲任虚寒、瘀血并见虚热（少腹冷痛、月经量少色暗、手掌烦热、唇干口燥）为主，虚寒与瘀热并见；桂枝茯苓丸为瘀血癥块（少腹有块、漏下不止），偏实。', '血热妄行、实热瘀滞者不宜。'],
    jg: [409]
  },
  {
    id: 'danggui_shao_yao_san', pat: '肝脾不和、血虚湿盛（妇人腹痛）',
    path: '肝血不足，脾虚湿盛，肝脾不和，气血郁滞，水湿内停', method: '养血疏肝，健脾利湿',
    tongue: '舌淡，苔白腻', pulse: '脉弦细或濡缓',
    modern: '常见于痛经、月经不调、妊娠腹痛、慢性盆腔炎、更年期水肿、功能性水肿',
    key: { abdominal_pain: 4, menstruation_cold: 2, lower_abdomen_urgent: 2, edema: 3, dizziness: 2, urination_issue: 2, leukorrhea: 2, fatigue: 1 },
    sec: { no_appetite: 1, diarrhea: 1, tongue_pale: 2, tongue_white_thick: 2, pulse_string: 1, pulse_fine: 1 },
    bad: { tongue_red: 3, tongue_yellow: 3, fever: 3, thirst_big: 2, pulse_flood: 3 },
    logic: '当归、白芍、川芎养血柔肝、活血调经；茯苓、白术、泽泻健脾利湿、渗泄水湿。养血与利水并行，肝脾同治、血水并调，使腹痛止、水肿消。',
    pairs: [
      ['当归', '白芍', '养血柔肝、缓急止痛'],
      ['当归', '川芎', '养血活血、调经止痛，补中有行'],
      ['茯苓', '白术', '健脾渗湿，白术燥湿、茯苓淡渗，水湿从下而去'],
      ['泽泻', '茯苓', '利水渗湿，导湿下行']
    ],
    after: '原方为散，酒和服；今多作汤剂，水煎服。',
    diff: ['与桂枝茯苓丸鉴别：本方为血虚湿盛之腹痛绵绵、浮肿、小便不利，无癥块；桂枝茯苓丸为瘀血癥块。', '阴虚血热、湿热壅盛者不宜。'],
    jg: [381]
  },
  {
    id: 'guizhi_fuling_wan', pat: '瘀血癥块（少腹宿有癥病）',
    path: '瘀血内结，气机受阻，血行不畅，癥块内生', method: '活血化瘀，缓消癥块',
    tongue: '舌暗或有瘀点，苔白', pulse: '脉沉涩或弦',
    modern: '常见于子宫肌瘤、卵巢囊肿、子宫内膜异位症、慢性盆腔炎、前列腺增生、痤疮',
    key: { lower_abdomen_mass: 5, menstruation_cold: 4, lower_abdomen_urgent: 3, uterine_bleeding: 3, abdominal_pain: 2, abdominal_pain_refuse: 1, emaciation: 1 },
    sec: { tongue_red: 1, tongue_white_thick: 1, pulse_string: 1, pulse_deep: 1, dizziness: 1 },
    bad: { pregnancy: 5, big_sweat: 3, cold_limbs: 2, pulse_fine: 3, diarrhea_undigested: 3, tongue_pale: 3 },
    logic: '桂枝温通血脉；茯苓渗湿健脾、宁心；牡丹皮、桃仁活血化瘀；芍药养血和营、缓急止痛。瘀血不去则新血不生，故消癥散结、活血化瘀，丸剂缓图。',
    pairs: [
      ['桂枝', '茯苓', '通阳化气、渗湿宁心，助血行而消癥'],
      ['桃仁', '牡丹皮', '活血化瘀、散结消癥'],
      ['桂枝', '桃仁', '温通血脉、活血逐瘀，寒凝瘀阻者宜'],
      ['芍药', '桂枝', '调和营卫、缓急止痛，使攻不伤正']
    ],
    after: '蜜丸，每服一丸（如兔屎大），日一至三丸，食前服，不知稍加；须缓图，不可骤攻。',
    diff: ['与温经汤鉴别：本方为瘀血癥块（少腹有块、漏下不止、月经不畅）、偏实无虚寒；温经汤为冲任虚寒兼瘀、并见虚热。', '孕妇禁用；崩漏而无瘀者不宜。'],
    jg: [378]
  },
  {
    id: 'huangtu_tang', pat: '脾阳不足、脾不统血（远血/便血）',
    path: '脾阳虚弱，统血无权，血不从经而渗入肠间', method: '温阳健脾，养血止血',
    tongue: '舌淡，苔白', pulse: '脉沉细无力或虚数',
    modern: '常见于消化道出血恢复期、痔疮出血、功能性子宫出血、溃疡性结肠炎便血',
    key: { blood_stool: 6, fatigue: 2, cold_limbs: 2, cold_body: 1, no_thirst: 1, pulse_fine: 2, emaciation: 1, abdominal_pain_press: 1, lower_abdomen_urgent: 1 },
    sec: { tongue_pale: 2, tongue_white_thick: 1, dizziness: 1, palpitation: 1, pulse_deep: 1 },
    bad: { pulse_flood: 4, tongue_red: 4, tongue_yellow: 3, thirst_big: 4, constipation: 3, fever: 3 },
    logic: '灶心黄土温中止血、涩肠固下为君；白术、附子温阳健脾、统血摄血；地黄、阿胶养血止血、滋阴润燥；黄芩苦寒坚阴、制约术附之温燥；甘草益气和中。温阳健脾、养血止血、寒热并用、标本兼顾，使脾阳复而血自止。',
    pairs: [
      ['灶心黄土', '白术', '温中健脾、统血摄血：脾阳复则血有所摄'],
      ['附子', '黄芩', '一寒一热：附子、白术温阳，黄芩苦寒坚阴并制温燥，止血而不助热'],
      ['地黄', '阿胶', '滋阴养血、止血，虚实兼顾'],
      ['黄芩', '甘草', '苦甘化阴、和中，缓温燥之性']
    ],
    after: '水煎温服；灶心黄土先煎取水再煎诸药。出血量大、头晕心悸、血压下降者立即急诊抢救。',
    diff: ['与白头翁汤鉴别：本方为脾阳虚不统血（先便后血、远血、色暗、舌淡脉弱）；白头翁汤为湿热痢（里急后重、脓血、肛门灼热、舌红苔黄）。', '热迫血行之出血（色鲜红、口渴、舌红）禁用。'],
    jg: [296]
  },
  {
    id: 'fuzi_tang_jj', pat: '风寒湿历节（历节病、痹证）',
    path: '风寒湿邪留着筋骨关节，郁久化热，耗气伤阴，身体尪羸', method: '祛风除湿，温经散寒，滋阴清热',
    tongue: '舌淡红或暗，苔白或薄黄', pulse: '脉沉紧或弦',
    modern: '常见于类风湿关节炎、风湿性关节炎、痛风性关节炎、强直性脊柱炎、退行性关节病',
    key: { joint_pain: 5, body_ache: 3, emaciation: 3, edema: 3, dizziness: 2, chest_opp: 2, nausea: 2, cold_limbs: 2, fever: 1 },
    sec: { tongue_pale: 1, tongue_white_thick: 1, pulse_deep: 1, pulse_string: 1, low_back_cold: 1, fatigue: 1 },
    bad: { tongue_red: 3, tongue_yellow: 3, thirst_big: 2, pulse_flood: 3 },
    logic: '桂枝、麻黄、防风祛风散寒、通阳开痹；附子温经止痛；白术健脾祛湿；知母清热养阴（监制桂、麻、附之温燥）；芍药、甘草缓急止痛、调和营卫；生姜和胃散寒。祛风除湿、温经散寒、滋阴清热并施，治风寒湿历节兼化热伤阴者。',
    pairs: [
      ['桂枝', '附子', '温经散寒、通阳止痛：历节冷痛、关节屈伸不利'],
      ['麻黄', '防风', '祛风散寒、开痹通络，使邪从表解'],
      ['知母', '芍药', '滋阴清热、缓急止痛，制桂麻附之温燥'],
      ['白术', '附子', '温阳健脾、除湿，先安脾胃以御湿邪泛溢']
    ],
    after: '水煎服，温服，日三服；附子先煎。关节红肿灼热明显者（湿热痹）非本方所宜。',
    diff: ['与乌头汤鉴别：乌头汤为寒湿历节、关节剧痛不可屈伸（偏寒实）；本方为历节兼化热伤阴（脚肿如脱、头眩短气、温温欲吐、身体尪羸）。', '湿热痹、热毒炽盛者禁用。'],
    jg: [80]
  },
  {
    id: 'wutou_tang', pat: '寒湿历节（寒湿痹阻、关节剧痛）',
    path: '寒湿之邪留着关节，经脉闭阻，不通则痛', method: '温经散寒，除湿止痛',
    tongue: '舌淡，苔白滑', pulse: '脉沉紧或沉弦',
    modern: '常见于严重关节痛（骨性关节炎、类风湿关节炎寒湿型）、坐骨神经痛、痛风寒湿型',
    key: { joint_pain: 5, cold_limbs: 3, pulse_tense: 2, pulse_deep: 2, cold_body: 2, body_ache: 2, low_back_cold: 1 },
    sec: { tongue_pale: 2, tongue_white_thick: 1, emaciation: 1, fever: 1 },
    bad: { tongue_red: 4, tongue_yellow: 3, pulse_flood: 4, thirst_big: 3, hot_limbs: 3, no_cold: 3 },
    logic: '乌头大辛大热、温经散寒、止痹痛之剧为君；麻黄宣痹通阳、开毛窍；黄芪益气固表、助阳通痹；白芍养血柔肝、缓急止痛；炙甘草调和诸药、解乌头毒（蜜煎）。温经散寒、除湿止痛，治寒湿历节、关节剧痛不可屈伸。',
    pairs: [
      ['乌头', '麻黄', '温经散寒、宣痹止痛：寒湿闭阻关节、痛不可屈伸之峻配'],
      ['乌头', '白蜜', '蜜煎减毒：蜂蜜缓乌头之毒、延长药力，峻药缓用'],
      ['黄芪', '白芍', '益气固表、养血柔肝，扶正以助祛邪'],
      ['麻黄', '黄芪', '一散一固：麻黄宣痹开表，黄芪益气固表，祛邪不伤正']
    ],
    after: '原方以蜜煎乌头，再与诸药同煎，服后身痹、如冒状为瞑眩，勿怪。乌头大毒，必须严格炮制、久煎，严禁自行抓药。',
    diff: ['与桂枝芍药知母汤鉴别：本方为寒湿历节、关节剧痛不可屈伸（寒实，无热象）；彼方兼化热伤阴（脚肿如脱、头晕短气、温温欲吐）。', '湿热痹、关节红肿灼热者禁用；孕妇禁用。'],
    jg: [82]
  },
  {
    id: 'fangji_huangqi_tang_jj', pat: '风水/风湿表虚（气虚湿盛、表虚不固）',
    path: '卫气亏虚，表虚不固，风湿外袭，水湿内停', method: '益气固表，祛风利水',
    tongue: '舌淡，苔白', pulse: '脉浮或浮虚',
    modern: '常见于特发性水肿、慢性肾炎蛋白尿、肥胖相关性水肿、膝关节炎积液、汗出恶风',
    key: { edema: 5, body_heavy: 4, sweat: 3, aversion_wind: 4, urination_issue: 3, fatigue: 2, joint_pain: 1, pulse_float: 1 },
    sec: { no_thirst: 1, tongue_pale: 2, tongue_white_thick: 1, pulse_slow: 1 },
    bad: { fever: 3, no_sweat: 3, pulse_tense: 3, tongue_red: 3, tongue_yellow: 3, thirst_big: 2, constipation: 3 },
    logic: '防己祛风利水、消肿；黄芪益气固表、补气行水；白术健脾燥湿；生姜、大枣、甘草调和营卫；蜜炙甘草益气和中。益气祛风、健脾利水，使表固则风去、脾健则水行。',
    pairs: [
      ['防己', '黄芪', '益气利水、固表祛风：黄芪补气固表，防己利水消肿，表虚水肿之核心药对'],
      ['黄芪', '白术', '益气健脾、固表止汗，培土制水'],
      ['防己', '白术', '健脾利水、祛风除湿，治身重浮肿']
    ],
    after: '加生姜、大枣同煎，温服；服后当如虫行皮中，腰以下如冰，后坐被上，又以被围腰以下，温令微汗为效。',
    diff: ['与越婢加术汤鉴别：本方为表虚（汗出恶风、脉浮虚、身重浮肿）；越婢加术汤为表实夹热（无大热、汗出而渴、一身面目洪肿、脉沉）。', '表实无汗、风水夹热者不宜。'],
    jg: [44]
  },
  {
    id: 'yuebi_jia_zhu_tang', pat: '皮水夹热（风水相搏、郁而化热）',
    path: '风邪外袭，肺气失宣，水湿泛溢肌肤，郁而化热', method: '发汗利水，清热健脾',
    tongue: '舌红，苔白或薄黄', pulse: '脉沉或浮',
    modern: '常见于急性肾炎水肿、肾病综合征水肿、特发性水肿属风水夹热者',
    key: { edema: 5, urination_issue: 3, sweat: 2, thirst: 2, body_heavy: 3, fever: 1, no_cold: 1, joint_pain: 1 },
    sec: { cough: 1, chest_opp: 1, tongue_yellow: 1, pulse_float: 1, pulse_fast: 1 },
    bad: { aversion_cold: 4, no_sweat: 4, pulse_tense: 3, cold_limbs: 3, pulse_fine: 3, no_thirst: 3, tongue_pale: 3 },
    logic: '麻黄宣肺开表、发越水气；石膏清里热、除烦；生姜、大枣、甘草和中；白术健脾燥湿（加术）。宣肺清热、健脾利水，使水湿从表里分消。',
    pairs: [
      ['麻黄', '石膏', '一温一寒：麻黄宣肺发越水气，石膏清郁热，表里分消'],
      ['麻黄', '白术', '宣肺健脾、发汗利水，水湿从汗与小便分消'],
      ['生姜', '大枣', '和中护胃，调和营卫']
    ],
    after: '水煎服，温服；得微汗、小便增多、肿消为效。',
    diff: ['与防己黄芪汤鉴别：本方为皮水夹热（一身面目洪肿、小便不利、汗出而渴、脉沉）；防己黄芪汤为表虚风水（汗出恶风、身重、脉浮虚）。', '表寒无汗、阳虚水肿者不宜。'],
    jg: [233]
  },
  {
    id: 'kb_射干麻黄汤', pat: '寒饮郁肺（咳而上气、喉中水鸡声）',
    path: '寒饮内伏于肺，肺失宣降，痰气搏结于气道', method: '宣肺祛痰，下气止咳',
    tongue: '舌淡，苔白滑', pulse: '脉浮紧或弦滑',
    modern: '常见于支气管哮喘、喘息型支气管炎、慢性阻塞性肺病急性加重、小儿喘息性支气管炎',
    key: { cough: 4, wheeze: 4, sputum_thin: 5, chest_opp: 2, aversion_cold: 2, fever: 1, nausea: 1 },
    sec: { tongue_white_thick: 2, pulse_float: 1, pulse_string: 1 },
    bad: { sputum_thick: 4, tongue_red: 3, tongue_yellow: 3, pulse_fast: 3, thirst_big: 3 },
    logic: '射干清热解毒、利咽消痰；麻黄宣肺平喘；生姜、细辛温肺散寒、化饮；紫菀、款冬花润肺下气、止咳化痰；五味子敛肺止咳（与麻黄一宣一敛）；半夏化痰降逆；大枣和中。宣肺祛痰、下气止咳，治寒饮郁肺之「咳而上气、喉中水鸡声」。',
    pairs: [
      ['射干', '麻黄', '一清一宣：射干消痰利咽、清热，麻黄宣肺平喘，痰鸣喘咳之要配'],
      ['麻黄', '五味子', '一宣一敛：麻黄宣肺平喘，五味子敛肺止咳，散而不耗、收而不留邪'],
      ['紫菀', '款冬花', '润肺下气、止咳化痰，寒热咳喘均可配用'],
      ['细辛', '生姜', '温肺化饮、散寒，治寒饮痰稀'],
      ['半夏', '大枣', '化痰降逆、和中，防辛散伤正']
    ],
    after: '水煎服，温服；喘平痰少为效。',
    diff: ['与小青龙汤鉴别：小青龙汤以表寒里饮并重（恶寒发热、无汗、脉浮紧）；本方以「喉中水鸡声」、痰鸣咳喘为主，表证较轻。', '痰热壅肺（痰黄稠、舌红苔黄）禁用。'],
    jg: [111]
  },
  {
    id: 'tingli_dazao_xiefei_tang', pat: '痰水壅肺（肺痈喘不得卧）',
    path: '痰涎水饮壅塞肺气，肺失肃降，气机逆乱', method: '泻肺行水，下气平喘',
    tongue: '舌淡红，苔白腻或黄腻', pulse: '脉沉滑或弦数',
    modern: '常见于心力衰竭肺水肿喘促、胸腔积液、哮喘持续状态、重症肺炎（须急诊评估）',
    key: { wheeze: 5, chest_opp: 4, cough: 3, sputum_thin: 2, sputum_thick: 2, edema: 3, fever: 1, insomnia: 1 },
    sec: { urination_issue: 1, tongue_yellow: 1, tongue_white_thick: 1, pulse_fast: 1, chest_full_pain: 1, palpitation: 1 },
    bad: { pulse_fine: 4, cold_limbs: 4, tongue_pale: 3, diarrhea_undigested: 4 },
    logic: '葶苈子苦寒泻肺、下气行水、消痰平喘，药力峻猛；大枣甘温益气、缓和药性、保护胃气。泻肺逐饮、下气平喘，使肺气通利、饮邪下行。',
    pairs: [
      ['葶苈子', '大枣', '一峻一缓：葶苈子泻肺逐饮平喘，大枣护胃缓峻，使泻不伤正'],
      ['葶苈子', '大枣', '（葶苈大枣泻肺汤）泻肺行水、下气平喘']
    ],
    after: '葶苈子捣丸或入煎，以大枣汤送服/同煎；中病即止，不可久服；体虚者慎。',
    diff: ['与栝蒌薤白半夏汤鉴别：本方以喘不得卧、胸满痰多、面目浮肿（痰水壅肺）为主；彼方以胸背痛、不得卧（胸痹痰浊）为主。', '肺虚喘促、肾不纳气者禁用；体虚者慎。'],
    jg: [115]
  },
  {
    id: 'dahuang_mudan_tang', pat: '肠痈初起（湿热瘀滞、热毒内结）',
    path: '湿热内蕴，瘀血凝滞，热毒壅结肠腑', method: '泻热破瘀，散结消肿',
    tongue: '舌红，苔黄腻', pulse: '脉滑数或洪数',
    modern: '常见于急性阑尾炎、阑尾周围脓肿早期、盆腔炎、附件炎、痔疮肿痛',
    key: { abdominal_pain_refuse: 5, constipation: 4, lower_abdomen_urgent: 3, fever: 2, abdominal_pain: 2, pulse_fast: 2, tongue_yellow: 2, lower_abdomen_mass: 2 },
    sec: { nausea: 1, thirst: 1, tongue_red: 1, urine_yellow: 1, abdominal_full: 1 },
    bad: { diarrhea: 4, cold_limbs: 4, pulse_fine: 4, tongue_pale: 4, pregnancy: 5 },
    logic: '大黄泻热逐瘀、通腑散结；牡丹皮清热凉血、活血散瘀；桃仁破血逐瘀；冬瓜子清热排脓、利湿；芒硝泻热软坚、散结消肿。泻热破瘀、散结消肿，治肠痈初起、湿热瘀滞者。',
    pairs: [
      ['大黄', '牡丹皮', '泻热逐瘀、散结消肿：肠痈初起之核心药对'],
      ['桃仁', '大黄', '破血逐瘀、通腑泄热，瘀热从下而出'],
      ['冬瓜子', '芒硝', '清热排脓、软坚散结，助消痈肿'],
      ['牡丹皮', '桃仁', '凉血活血、化瘀消痈']
    ],
    after: '水煎服，温服；得下为度。若痛势加剧、腹硬满、高热，提示阑尾穿孔可能，须立即就医手术。',
    diff: ['与薏苡附子败酱散鉴别：本方为肠痈初起、湿热瘀滞（少腹肿痞、按之即痛、发热、便秘、脉数）；彼方为肠痈脓已成、正气已伤（腹皮急、按之濡、身无热）。', '孕妇禁用；肠痈已穿孔、腹膜炎者须急诊手术。'],
    jg: [362]
  },
  {
    id: 'yiyi_fuzi_baijiang_san', pat: '肠痈脓成（正气已伤、余毒未清）',
    path: '肠痈日久，热毒壅聚，血败肉腐成脓，阳气不足', method: '排脓消肿，温阳祛湿',
    tongue: '舌淡红，苔白或微黄', pulse: '脉数而无力',
    modern: '常见于阑尾脓肿、慢性阑尾炎、盆腔脓肿、腹腔脓肿恢复期',
    key: { lower_abdomen_urgent: 4, abdominal_pain_press: 3, dry_skin: 2, emaciation: 1, fatigue: 2, pulse_fast: 2, lower_abdomen_mass: 2, edema: 1 },
    sec: { abdominal_full: 1, no_appetite: 1, cold_limbs: 1, tongue_pale: 1 },
    bad: { fever: 3, constipation: 3, abdominal_pain_refuse: 4, tongue_red: 3, tongue_yellow: 3, pulse_flood: 3, thirst_big: 3 },
    logic: '薏苡仁利湿排脓、健脾消肿为君；附子温阳散寒、助薏苡仁化湿排脓（用量轻，取辛热通阳而不助热）；败酱草清热解毒、排脓破瘀。排脓消肿、温阳祛湿，治肠痈脓已成而正气已伤、腹皮急、按之濡者。',
    pairs: [
      ['薏苡仁', '败酱草', '利湿排脓、清热解毒：脓已成而正气不足之排脓要配'],
      ['薏苡仁', '附子', '一利一温：薏苡仁排脓利湿，少量附子温阳通滞、助脓排出而不助热'],
      ['败酱草', '附子', '寒热并投，解毒排脓而不伤阳气']
    ],
    after: '原方为散，水煎服；脓已成者须结合外科评估，不可仅恃汤药。',
    diff: ['与大黄牡丹汤鉴别：本方为脓已成、正气已伤（腹皮急、按之濡如肿状、身无热、脉数无力）；大黄牡丹汤为肠痈初起、湿热瘀滞（少腹肿痞、按之即痛、发热便秘）。', '肠痈初起、热毒炽盛、便秘者非本方所宜。'],
    jg: [363]
  },
  {
    id: 'daxianxiong_tang_jj', pat: '寒积里实（寒实内结、阳气不运）',
    path: '寒邪内结，阳气不运，肠道传导失职，胁腹疼痛', method: '温阳散寒，泻下通便',
    tongue: '舌淡，苔白腻', pulse: '脉紧弦或沉弦',
    modern: '常见于慢性便秘（寒秘）、腹痛（受寒加重）、疝气痛、粘连性肠梗阻属寒实者',
    key: { hypochondriac: 5, abdominal_pain_refuse: 4, constipation: 5, pulse_tense: 3, cold_limbs: 3, cold_body: 2, fever: 1, abdominal_full: 1 },
    sec: { abdominal_pain: 1, tongue_pale: 1, tongue_white_thick: 1, pulse_deep: 1, no_thirst: 1 },
    bad: { pulse_flood: 4, tongue_red: 3, tongue_yellow: 3, thirst_big: 3, diarrhea: 4, pregnancy: 5 },
    logic: '附子大辛大热温阳散寒、止痛；大黄苦寒泻下攻积、通便；细辛辛温散寒止痛。辛热与苦寒并用，温阳散寒以治本、通便泻结以治标，使寒积去而胁腹痛除。',
    pairs: [
      ['附子', '大黄', '温下并行：附子温阳散寒，大黄泻下通便，寒积内结之核心药对'],
      ['附子', '细辛', '温经散寒止痛，助附子温通'],
      ['大黄', '细辛', '一寒一温，通便散寒，并行不悖']
    ],
    after: '附子先煎，大黄后下，温服；得大便通下、痛减为效。',
    diff: ['与大承气汤鉴别：本方为寒实内结（便秘腹痛、胁下偏痛、手足不温、脉紧弦、舌淡苔白）；大承气汤为阳明热实（潮热谵语、腹满痛拒按、舌红苔黄燥、脉沉实）。', '孕妇禁用；热实便秘者忌。'],
    jg: [148]
  },
  {
    id: 'shizao_tang', pat: '悬饮（水饮停聚胸胁、饮邪壅盛）',
    path: '水饮停聚胸胁，气机升降失常，饮邪迫肺', method: '攻逐水饮',
    tongue: '舌淡红，苔白滑或白腻', pulse: '脉沉弦',
    modern: '常见于渗出性胸膜炎、胸腔积液、腹水、心包积液、肾病水肿属实证者（须医师严密监控）',
    key: { chest_opp: 5, hypochondriac: 4, cough: 3, wheeze: 4, chest_full_pain: 3, headache: 3, sweat: 2, constipation: 1, abdominal_pain_refuse: 3 },
    sec: { sputum_thin: 2, dizziness: 1, urination_issue: 1, edema: 2, nausea: 1 },
    bad: { pulse_fine: 4, cold_limbs: 4, tongue_pale: 4, pulse_deep: 4, diarrhea_undigested: 5, pregnancy: 5 },
    logic: '甘遂善行经隧水湿；大戟善泄脏腑水湿；芫花善消胸胁伏饮痰癖。三药峻烈，等分为末，以大枣十枚煎汤送服，益气护胃、缓和毒烈，使下不伤正。攻逐水饮，治悬饮、实水。',
    pairs: [
      ['甘遂', '大戟', '相须为用：甘遂行经隧之水，大戟泄脏腑之水，逐水力峻'],
      ['芫花', '大枣', '一峻一缓：芫花消胸胁伏饮，大枣十枚补脾缓毒，使攻不伤正'],
      ['甘遂', '芫花', '（十枣汤三味）协同攻逐胸胁水饮']
    ],
    after: '三药研末，先煮大枣去滓，纳药末，平旦温服；不下者次日稍增，得快下后糜粥自养。峻下逐水，必须在医师指导下使用。',
    diff: ['与葶苈大枣泻肺汤鉴别：本方为悬饮（胸胁引痛、咳唾引痛、心下痞硬满、脉沉弦），偏于饮停胸胁；葶苈大枣汤为痰水壅肺（喘不得卧、胸满）。', '体虚、孕妇、脾胃虚寒者禁用；逐水峻剂须严格掌握剂量与监护。'],
    sh: [152]
  },
  {
    id: 'mufangji_tang', pat: '支饮（饮停胸膈、气虚郁热）',
    path: '饮停胸膈，气机不利，郁而化热，气虚水停', method: '行水化饮，益气清热',
    tongue: '舌淡，苔白滑或黄', pulse: '脉沉紧或沉弦',
    modern: '常见于慢性心力衰竭、胸腔积液、肺气肿、心脏扩大胸闷喘满',
    key: { wheeze: 4, chest_opp: 4, epigastric: 4, chest_full_pain: 3, sputum_thin: 2, urination_issue: 2, edema: 2, fatigue: 2, pulse_deep: 2, cough: 2 },
    sec: { palpitation: 1, tongue_white_thick: 1, pulse_string: 1, dizziness: 1 },
    bad: { pulse_flood: 3, tongue_yellow: 3, tongue_red: 2, thirst_big: 3, fever: 3 },
    logic: '木防己行水散饮；桂枝通阳化气、温布津液；石膏清郁热、重镇降逆；人参益气补虚。行水化饮、益气清热，治支饮喘满、心下痞坚、面色黧黑、脉沉紧者。',
    pairs: [
      ['木防己', '桂枝', '通阳化饮：木防己利水散饮，桂枝通阳化气，水饮得行'],
      ['石膏', '人参', '清热益气：石膏清郁热，人参益气补虚，虚实兼顾'],
      ['防己', '人参', '利水而不伤正，扶正以助行水']
    ],
    after: '水煎服，温服；虚者即愈，实者三日复发，可加茯苓、芒硝（木防己去石膏加茯苓芒硝汤）。',
    diff: ['与葶苈大枣泻肺汤鉴别：本方为支饮兼气虚郁热（喘满、心下痞坚、面色黧黑、脉沉紧、神疲）；葶苈大枣汤为痰水壅肺之喘不得卧。', '实证兼热盛者不宜单用；须与心衰西医评估配合。'],
    jg: [195]
  },
  {
    id: 'baihe_di_huang_tang', pat: '百合病（心肺阴虚内热）',
    path: '热病之后，余热未清，或情志不遂，心肺阴虚，百脉失养，神志不宁', method: '润养心肺，滋阴清热',
    tongue: '舌红少苔或薄黄', pulse: '脉微数或细数',
    modern: '常见于焦虑抑郁、植物神经功能紊乱、失眠、热病后虚烦、更年期情绪不稳',
    key: { insomnia: 3, no_appetite: 3, vexed: 2, fatigue: 2, hot_limbs: 3, dry_throat: 2, tongue_red: 3, pulse_fast: 2, urine_yellow: 1, sad_cry: 1 },
    sec: { constipation: 1, night_sweat: 1, dizziness: 1, pulse_fine: 1 },
    bad: { fever: 3, cold_limbs: 4, tongue_pale: 4, tongue_white_thick: 3, pulse_deep: 3, diarrhea_undigested: 4, cold_body: 3 },
    logic: '百合甘微寒，润肺清心、安神定志为君；生地黄滋阴清热、凉血生津。二药合用，润养心肺、滋阴清热，使神志安宁而百合病诸症自除。',
    pairs: [
      ['百合', '生地黄', '润养心肺、滋阴清热：心肺阴虚、神志不宁之核心药对'],
      ['百合', '知母', '（百合知母汤）清热除烦、润燥安神，治误汗后虚烦'],
      ['生地黄', '百合', '滋阴凉血、清心安神']
    ],
    after: '先煎百合，去水另煎生地黄取汁，二汁合和温服；中病即止，脾胃虚寒者慎。',
    diff: ['与甘麦大枣汤鉴别：本方为心肺阴虚内热（意欲食不能食、欲卧不能卧、如寒无寒如热无热、口苦小便赤、脉微数）；甘麦大枣汤为脏躁（悲伤欲哭、数欠伸），偏心神失养而无明显阴虚内热。', '脾胃虚寒、便溏者忌。'],
    jg: [51, 52]
  }
]
