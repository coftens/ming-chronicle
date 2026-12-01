/**
 * 大明纪年 · 金墨山河与兴趣典藏志（Vue 3 核心业务逻辑）
 * ============================================================
 * 小组成员与模块归属：
 *   - 陈子龙（组长）：本文件 Vue 3 响应式架构、四项必做功能逻辑、localStorage 持久化、Git 管理与故障复盘
 *   - 赵政        ：index.html 三视图页面骨架与 Bento 弹窗、css/style.css 黑金液态玻璃样式、js/gold-fx.js 粒子视差引擎
 *   - 马炜翔      ：十六帝史料与图文素材核校、readme.md 与 ai-log.md 文档整理、Live Server 功能测试与验收截图
 *
 * ------------------------------------------------------------
 * 【答辩速查地图 — 老师现场抽查定位】
 *   ★ 改默认标题/副标题：见 data() 中 `siteTitle` / `siteSubtitle`
 *   ★ 改主题配色/字号  ：见 css/style.css 顶部 `:root` CSS 变量区
 *   ★ 必做功能 1（v-model 输入框新增）    ：data.newItem + methods.addItem()
 *   ★ 必做功能 2（v-for 列表 + 点击变态） ：computed.filteredList + methods.toggleCollect(id)
 *   ★ 必做功能 3（v-if / v-else / v-show）：index.html 空状态/弹窗/批量栏 + data.activeItem / selectedIds
 *   ★ 必做功能 4（radio 单选 + checkbox） ：data.selectedCategory / onlyCollected / selectedIds + computed.isAllSelected
 *   ★ 数据同步机制：单一数据源 `items` 同时驱动「金墨长卷」与「典藏志」，并通过 watch 自动写入 localStorage
 * ============================================================
 */

// 浏览器本地持久化存储键名（刷新页面后自动恢复用户的收藏与自定义新增记录）
const STORAGE_KEY = 'ming-vue-gold-chronicle-v2';

// 明朝国祚精确起止公历年份（1368年正月至1644年三月，共约 276.26 年），供底部真实比例时间轴换算百分比
const MING_START_YEAR = 1368.06;
const MING_END_YEAR = 1644.32;
const MING_TOTAL_SPAN = MING_END_YEAR - MING_START_YEAR;

/**
 * 默认预置 20 条大明藏卷数据：
 *   - id 1~16  ：完整明朝十六帝本纪（均含 Bento Grid 考据所需的在位 KPI、3 条政绩、4 位名臣、3 条世界坐标及三维国运指标）
 *   - id 201~204：4 条代表性大明历史大事 / 传世典藏 / 制度文化，供「典藏志」跨分类筛选展示
 */
const DEFAULT_ITEMS = [
  {
    id: 1,
    emperorOrder: 1,
    personalName: '朱元璋',
    templeName: '明太祖 · 高皇帝',
    shortEra: '洪武',
    eraSymbol: 'hongwu',
    yearsRange: '1368 — 1398',
    startYear: 1368,
    endYear: 1398,
    timelineSpans: [[1368.06, 1398.48]],
    reignKpi: { value: '31', unit: '年', note: '开国定鼎 · 重塑华夏' },
    mood: 'imperial',
    keywords: ['废相集权', '洪武之治', '卫所黄册'],
    title: '明太祖 · 朱元璋',
    era: '洪武 · 1368–1398',
    category: '帝王本纪',
    summary: '白手起家的平民铁腕雄主，以雷霆手段重塑华夏秩序与底层民生，亦以废丞相与僵化祖制为帝国套上制度枷锁。',
    detail: '洪武十三年因胡惟庸案罢中书省、永不设相；颁行《大明律》《皇明祖训》，攒造赋役黄册与鱼鳞图册，奠定大明二百七十六年根基。',
    achievements: [
      { year: '1368', title: '应天称帝与北伐驱元', text: '正月初四于南京定国号大明，命徐达、常遇春北伐克元大都，终结蒙元中原统治并统一海宇。' },
      { year: '1380', title: '罢中书省与永废丞相', text: '借胡惟庸案废除千年宰相制，六部直隶皇帝，颁行《大明律》《皇明祖训》确立集权架构。' },
      { year: '1381', title: '攒造黄册与鱼鳞图册', text: '推行里甲、卫所与大规模屯田水利，战后户口田亩与底层农桑秩序得以迅速恢复。' },
    ],
    figures: [
      { name: '刘基', role: '开国谋士 · 运筹定策' },
      { name: '徐达', role: '开国名将 · 北伐主帅' },
      { name: '宋濂', role: '明初文臣之首 · 纂修《元史》' },
      { name: '李善长', role: '中书左丞相 · 筹饷理政' },
    ],
    worldEvents: [
      { year: '1370', region: '中亚', text: '帖木儿建立帖木儿帝国，横跨西亚与中亚，晚年曾东征大明。' },
      { year: '1378', region: '欧洲', text: '意大利文艺复兴于佛罗伦萨萌芽，彼特拉克等人文思潮渐兴。' },
      { year: '1392', region: '东亚', text: '李成桂建立朝鲜王朝并受明朝册封，奠定东亚宗藩格局。' },
    ],
    metrics: { governance: 90, military: 95, prosperity: 84, note: '开国创制宏阔、军威赫赫，集权严峻而农桑初复' },
    source: '台北故宫博物院南薰殿传世御容 · 黑金再制版',
    image: './assets/taizu.webp',
    isCollected: true,
  },
  {
    id: 2,
    emperorOrder: 2,
    personalName: '朱允炆',
    templeName: '明惠帝 · 让皇帝',
    shortEra: '建文',
    eraSymbol: 'jianwen',
    yearsRange: '1398 — 1402',
    startYear: 1398,
    endYear: 1402,
    timelineSpans: [[1398.49, 1402.53]],
    reignKpi: { value: '4', unit: '年', note: '宽政削藩 · 宫火留白' },
    mood: 'jianwen',
    keywords: ['削藩改制', '靖难之役', '金川宫火'],
    title: '明惠帝 · 朱允炆',
    era: '建文 · 1398–1402',
    category: '帝王本纪',
    summary: '怀宽仁儒雅之心而乏铁血驭变之术的书生天子，书斋式急切削藩激起靖难狂澜，化作明史最扑朔迷离的悲剧留白。',
    detail: '因靖难后年号遭革除，建文朝未存宫廷御容。此处严格不采网络伪像，以带裂纹的空御座与翼善冠金线剪影致敬历史真实。',
    achievements: [
      { year: '1398', title: '建文宽政与复古改制', text: '宽省洪武酷刑、减轻苏松重赋，依《周礼》更定六部与翰林官制，一时文风骤振。' },
      { year: '1398–1399', title: '急切削藩激化宗室危机', text: '采齐泰、黄子澄策连废周、代、岷、湘、齐五藩，促使燕王朱棣以清君侧为名起兵。' },
      { year: '1399–1402', title: '靖难之役与金川宫火', text: '朝廷将帅屡失战机，建文四年燕军渡江入京，大内起火、帝踪成明史第一悬案。' },
    ],
    figures: [
      { name: '方孝孺', role: '大儒侍讲 · 宁死不草诏' },
      { name: '齐泰', role: '兵部尚书 · 削藩主谋' },
      { name: '黄子澄', role: '太常寺卿 · 东宫谋臣' },
      { name: '铁铉', role: '山东参政 · 孤守济南' },
    ],
    worldEvents: [
      { year: '1397', region: '北欧', text: '丹麦、挪威、瑞典缔结卡尔马联盟，形成北欧共主联合。' },
      { year: '1401', region: '欧洲', text: '佛罗伦萨举行洗礼堂青铜门竞赛，文艺复兴雕塑正式启幕。' },
      { year: '1402', region: '西亚', text: '安卡拉之战帖木儿生擒奥斯曼苏丹，震动欧亚地缘格局。' },
    ],
    metrics: { governance: 68, military: 38, prosperity: 64, note: '宽仁文治有余，而临阵决断与驭变控局之力不足' },
    source: '缺像考辨 · 冠冕空御座金线剪影',
    image: './assets/huidi.webp',
    isCollected: true,
  },
  {
    id: 3,
    emperorOrder: 3,
    personalName: '朱棣',
    templeName: '明成祖 · 文皇帝',
    shortEra: '永乐',
    eraSymbol: 'yongle',
    yearsRange: '1402 — 1424',
    startYear: 1402,
    endYear: 1424,
    timelineSpans: [[1402.54, 1424.62]],
    reignKpi: { value: '22', unit: '年', note: '陆海并进 · 永乐盛世' },
    mood: 'imperial',
    keywords: ['迁都北京', '七下西洋', '永乐大典'],
    title: '明成祖 · 朱棣',
    era: '永乐 · 1402–1424',
    category: '帝王本纪',
    summary: '以武力逆取大位却开创弘极盛局的雄猜大帝，迁都北京、五征漠北、遣郑和下西洋，将大明推向陆海并进的东亚巅峰。',
    detail: '原庙号「太宗」，嘉靖十七年由世宗改尊为「成祖」。在位期间营建紫禁城、编纂《永乐大典》，同时设立东厂。',
    achievements: [
      { year: '1402–1408', title: '创立内阁与编纂《永乐大典》', text: '简拔解缙等七翰林入值文渊阁奠定内阁雏形，并倾力修成两万二千余卷中华百科全书。' },
      { year: '1405–1422', title: '郑和远航西洋与经略东北', text: '宝船巨舰六度远航印度洋至红海东非，同时设奴儿干都司、疏通会通河大运河。' },
      { year: '1410–1424', title: '营建紫禁城、迁都与五征漠北', text: '正式迁都北京确立「天子守国门」格局，五次亲征漠北，最终崩于榆木川归师途中。' },
    ],
    figures: [
      { name: '郑和', role: '下西洋统帅 · 三宝太监' },
      { name: '解缙', role: '《永乐大典》总裁 · 首入内阁' },
      { name: '姚广孝', role: '靖难首谋 · 黑衣宰相' },
      { name: '夏原吉', role: '户部尚书 · 统筹国计' },
    ],
    worldEvents: [
      { year: '1405', region: '印度洋', text: '郑和首下西洋比哥伦布横渡大西洋（1492）早 87 年，航海规模空前。' },
      { year: '1415', region: '欧洲', text: '葡萄牙攻占休达开启大航海前夜；英法爆发阿金库尔战役。' },
      { year: '1420', region: '欧洲', text: '佛罗伦萨圣母百花大教堂穹顶动工，恰与北京紫禁城落成同年。' },
    ],
    metrics: { governance: 88, military: 96, prosperity: 80, note: '武功与域外声威臻于明代巅峰，国库征发亦同步偏重' },
    source: '台北故宫博物院南薰殿坐像 · 黑金再制版',
    image: './assets/chengzu.webp',
    isCollected: true,
  },
  {
    id: 4,
    emperorOrder: 4,
    personalName: '朱高炽',
    templeName: '明仁宗 · 昭皇帝',
    shortEra: '洪熙',
    eraSymbol: 'hongxi',
    yearsRange: '1424 — 1425',
    startYear: 1424,
    endYear: 1425,
    timelineSpans: [[1424.68, 1425.41]],
    reignKpi: { value: '10', unit: '月', note: '仁政转向 · 仁宣启幕' },
    mood: 'imperial',
    keywords: ['仁宣初启', '赦免建文', '三杨入阁'],
    title: '明仁宗 · 朱高炽',
    era: '洪熙 · 1424–1425',
    category: '帝王本纪',
    summary: '在位仅十个月却扭转永乐穷兵黩武的仁厚君主，平反建文旧臣、停罢西洋宝船、重用「三杨」，为仁宣之治开篇。',
    detail: '监国二十年深谙民瘼，即位后大赦天下、减免赋税、提升内阁大学士品阶，惜天不假年，暴崩于钦安殿。',
    achievements: [
      { year: '1424.8', title: '登极即日止息疲民大役', text: '即位当日诏停西洋宝船与云贵采办，释放夏原吉等重臣，迅速缓解永乐末年财政透支。' },
      { year: '1424.11', title: '平反建文旧臣与广开言路', text: '赦免靖难忠臣遗族罪籍，允诺文武臣民直言朝政过失，开启明代宽和士风。' },
      { year: '1424–1425', title: '重用「三杨」提升内阁品阶', text: '晋杨士奇、杨荣、杨溥兼六部尚书衔，使内阁真正成为稳定帝国中枢的政治支柱。' },
    ],
    figures: [
      { name: '杨士奇', role: '内阁首辅 · 仁宣重臣' },
      { name: '杨荣', role: '文渊阁大学士 · 机敏善断' },
      { name: '夏原吉', role: '户部尚书 · 复职理财' },
      { name: '蹇义', role: '吏部尚书 · 铨选名臣' },
    ],
    worldEvents: [
      { year: '1424', region: '欧洲', text: '意大利美第奇家族崛起金融网络，广泛资助人文与建筑革新。' },
      { year: '1425', region: '欧洲', text: '比利时鲁汶大学创立，成为低地国家最早的近代学术中心。' },
      { year: '1425', region: '东亚', text: '朝鲜世宗整备历算与农书，东亚儒家文治进入并行兴盛期。' },
    ],
    metrics: { governance: 86, military: 66, prosperity: 85, note: '虽仅十月而拨乱反正，奠定休养生息的文治转向' },
    source: '台北故宫博物院南薰殿坐像 · 黑金再制版',
    image: './assets/renzong.webp',
    isCollected: false,
  },
  {
    id: 5,
    emperorOrder: 5,
    personalName: '朱瞻基',
    templeName: '明宣宗 · 章皇帝',
    shortEra: '宣德',
    eraSymbol: 'xuande',
    yearsRange: '1425 — 1435',
    startYear: 1425,
    endYear: 1435,
    timelineSpans: [[1425.49, 1435.08]],
    reignKpi: { value: '10', unit: '年', note: '仁宣之治 · 黄金十年' },
    mood: 'imperial',
    keywords: ['仁宣之治', '内阁票拟', '司礼批红'],
    title: '明宣宗 · 朱瞻基',
    era: '宣德 · 1425–1435',
    category: '帝王本纪',
    summary: '文治武功兼擅、丹青妙绝一时的守成明君，平定汉王叛乱并息兵养民，将「仁宣之治」推向明代最安定丰裕的黄金十年。',
    detail: '宣德年间内阁票拟制度正式成熟，同时设内书堂教宦官读书，无意间埋下此后司礼监干政的制度伏笔。',
    achievements: [
      { year: '1426', title: '御驾亲征速平汉王之乱', text: '果断亲征乐安，旬日生擒叔父朱高煦，彻底消除永乐遗留的宗室武力隐患。' },
      { year: '1426–1435', title: '票拟成熟与「仁宣之治」极盛', text: '确立内阁票拟、派遣巡抚理政，同时设内书堂教宦官读书，埋下司礼批红伏笔。' },
      { year: '1430–1433', title: '郑和七下西洋与工艺巅峰', text: '遣郑和完成最后一次远航；宣德青花与宣德铜炉成为明代宫廷审美的传世标杆。' },
    ],
    figures: [
      { name: '杨士奇', role: '三杨首辅 · 稳健守成' },
      { name: '杨溥', role: '内阁大学士 · 清正持重' },
      { name: '于谦', role: '河南山西巡抚 · 崭露头角' },
      { name: '况钟', role: '苏州知府 · 减赋青天' },
    ],
    worldEvents: [
      { year: '1429', region: '欧洲', text: '圣女贞德解奥尔良之围，扭转英法百年战争战局。' },
      { year: '1434', region: '大西洋', text: '葡萄牙航海家绕过非洲博哈多尔角，冲破欧洲传统航海心理边界。' },
      { year: '1434', region: '欧洲', text: '科西莫·德·美第奇执掌佛罗伦萨，文艺复兴步入黄金资助期。' },
    ],
    metrics: { governance: 92, military: 82, prosperity: 94, note: '海内富庶、君臣相得，堪称明代最安稳丰裕的黄金十年' },
    source: '台北故宫博物院南薰殿坐像 · 黑金再制版',
    image: './assets/xuanzong.webp',
    isCollected: false,
  },
  {
    id: 6,
    emperorOrder: 6,
    personalName: '朱祁镇',
    templeName: '明英宗 · 睿皇帝',
    shortEra: '正统/天顺',
    eraSymbol: 'zhengtong',
    secondaryEraSymbol: 'tianshun',
    yearsRange: '1435 — 1449 · 1457 — 1464',
    startYear: 1435,
    endYear: 1449,
    secondStartYear: 1457,
    secondEndYear: 1464,
    timelineSpans: [[1435.1, 1449.72], [1457.11, 1464.15]],
    reignKpi: { value: '22', unit: '年', note: '两度登基 · 跌宕转折' },
    mood: 'twilight',
    keywords: ['土木之变', '南宫复辟', '废止殉葬'],
    title: '明英宗 · 朱祁镇',
    era: '正统 / 天顺 · 两任共22年',
    category: '帝王本纪',
    summary: '一生跌宕于九五至尊、漠北俘虏与南宫幽囚之间的戏剧性君主，土木丧师与冤杀于谦铸成恨事，遗诏罢除人殉又留人道微光。',
    detail: '明代唯一两度登基、使用两个年号（正统、天顺）的皇帝，按通史体例合算为明朝第六帝。',
    achievements: [
      { year: '1449.8', title: '土木之变与明朝国运分水岭', text: '轻信王振亲征瓦剌，二十万京营精锐覆没、天子被俘，大明由盛极扩张转入边防守势。' },
      { year: '1457.1', title: '南宫幽禁七载与「夺门之变」', text: '乘景泰帝病重夜夺南宫门复辟，改元天顺并冤杀于谦，酿成朝堂剧烈政治震荡。' },
      { year: '1464', title: '委政李贤与遗诏永废人殉', text: '天顺后期倚重贤相李贤稳定政局，临终遗诏彻底罢除宫妃殉葬制度，青史留仁。' },
    ],
    figures: [
      { name: '李贤', role: '天顺首辅 · 调和朝局' },
      { name: '王振', role: '司礼监太监 · 明代阉祸之始' },
      { name: '徐有贞', role: '夺门主谋 · 旋遭罢黜' },
      { name: '石亨', role: '武清侯 · 夺门武将' },
    ],
    worldEvents: [
      { year: '1453', region: '欧亚', text: '奥斯曼帝国攻陷君士坦丁堡，拜占庭帝国终结，陆路商道受阻。' },
      { year: '1455', region: '欧洲', text: '古腾堡金属活字印刷《圣经》问世，掀起欧洲近代印刷革命。' },
      { year: '1455', region: '欧洲', text: '英格兰红白玫瑰战争爆发，王权与贵族势力经历三十年重塑。' },
    ],
    metrics: { governance: 56, military: 36, prosperity: 62, note: '土木堡重创帝国精锐，天顺后期渐趋平复并以废人殉垂范' },
    source: '台北故宫博物院南薰殿坐像 · 黑金再制版',
    image: './assets/yingzong.webp',
    isCollected: false,
  },
  {
    id: 7,
    emperorOrder: 7,
    personalName: '朱祁钰',
    templeName: '明代宗 · 景皇帝',
    shortEra: '景泰',
    eraSymbol: 'jingtai',
    yearsRange: '1449 — 1457',
    startYear: 1449,
    endYear: 1457,
    timelineSpans: [[1449.73, 1457.11]],
    reignKpi: { value: '7.5', unit: '年', note: '临危救国 · 悲情终局' },
    mood: 'twilight',
    keywords: ['北京保卫', '力挽社稷', '易储夺门'],
    title: '明代宗 · 朱祁钰',
    era: '景泰 · 1449–1457',
    category: '帝王本纪',
    summary: '土木堡危局中临危受命的郕王，力排南迁之议、任用于谦赢得北京保卫战，却因易储执念在「夺门之变」中黯然废逝。',
    detail: '夺门之变后遭英宗降回郕王并毁弃帝制礼器，故无传世宫廷坐像，以端正空御座与翼善冠剪影呈现。',
    achievements: [
      { year: '1449.9', title: '危局监国登极与痛斥南迁', text: '土木堡大败京师震恐之际挺身即位，诛除王振余党，力排南迁之议稳住社稷中枢。' },
      { year: '1449.10', title: '倾力任用于谦赢得北京保卫战', text: '全权委任兵部尚书于谦重整防务，德胜门外击退瓦剌也先大军，挽狂澜于既倒。' },
      { year: '1452–1457', title: '团营军改与易储夺门风波', text: '推行京军团营提升实战机动，却因易储执念激化皇位隐忧，终在夺门之变中废逝。' },
    ],
    figures: [
      { name: '于谦', role: '兵部尚书 · 社稷砥柱' },
      { name: '陈循', role: '内阁首辅 · 赞襄危局' },
      { name: '范广', role: '抗瓦剌名将 · 德胜门血战' },
      { name: '王文', role: '内阁大学士 · 辅政遇害' },
    ],
    worldEvents: [
      { year: '1453', region: '欧洲', text: '英法百年战争正式落幕，法兰西迈向统一民族王国。' },
      { year: '1453', region: '地中海', text: '君士坦丁堡易手后，西欧被迫全力探索通往东方的新航路。' },
      { year: '1456', region: '中欧', text: '贝尔格莱德保卫战爆发，匈牙利暂时阻遏奥斯曼西进。' },
    ],
    metrics: { governance: 76, military: 80, prosperity: 74, note: '危急存亡之际力挽社稷，惟易储与南宫猜忌留千古遗憾' },
    source: '缺像考辨 · 冠冕空御座金线剪影',
    image: './assets/daizong.webp',
    isCollected: false,
  },
  {
    id: 8,
    emperorOrder: 8,
    personalName: '朱见深',
    templeName: '明宪宗 · 纯皇帝',
    shortEra: '成化',
    eraSymbol: 'chenghua',
    yearsRange: '1464 — 1487',
    startYear: 1464,
    endYear: 1487,
    timelineSpans: [[1464.16, 1487.69]],
    reignKpi: { value: '23', unit: '年', note: '宽弛并存 · 器艺巅峰' },
    mood: 'twilight',
    keywords: ['犁庭扫穴', '增设西厂', '成化斗彩'],
    title: '明宪宗 · 朱见深',
    era: '成化 · 1464–1487',
    category: '帝王本纪',
    summary: '即位即平反于谦、恢复景泰帝号，成化犁庭震慑辽东，却又沉溺万贵妃与西厂汪直，开启明中叶政风宽弛的矛盾时代。',
    detail: '成化朝景德镇官窑斗彩鸡缸杯登峰造极，同时流民起义与「纸糊三阁老」亦显现帝国治理的松动。',
    achievements: [
      { year: '1464–1475', title: '平反于谦与恢复景泰帝号', text: '登极初年宽和弥合夺门旧怨，追复于谦官爵、复叔父景泰帝号，士心渐安。' },
      { year: '1465–1476', title: '「成化犁庭」与筑延绥边墙', text: '出兵重创辽东建州女真、抚定荆襄百万流民，并修筑延绥边墙开启明长城体系。' },
      { year: '1477–1482', title: '设罢西厂与成化斗彩传世', text: '任汪直设西厂且滥授传奉官导致吏治松弛；景德镇官窑斗彩瓷艺却攀上旷世高峰。' },
    ],
    figures: [
      { name: '商辂', role: '三元首辅 · 力谏罢西厂' },
      { name: '项忠', role: '兵部尚书 · 安抚荆襄流民' },
      { name: '余子俊', role: '延绥巡抚 · 明边墙先驱' },
      { name: '汪直', role: '西厂提督 · 宦官监军' },
    ],
    worldEvents: [
      { year: '1467', region: '东亚', text: '日本爆发应仁之乱，室町幕府式微，正式步入百年战国时代。' },
      { year: '1469', region: '欧洲', text: '卡斯蒂利亚与阿拉贡联姻，奠定统一西班牙与环球扩张基石。' },
      { year: '1480', region: '欧亚', text: '莫斯科大公伊凡三世摆脱金帐汗国控制，俄罗斯统一国家崛起。' },
    ],
    metrics: { governance: 68, military: 76, prosperity: 76, note: '边防有成、窑艺与市井繁盛，而传奉官与厂卫渐生积弊' },
    source: '台北故宫博物院南薰殿坐像 · 黑金再制版',
    image: './assets/xianzong.webp',
    isCollected: false,
  },
  {
    id: 9,
    emperorOrder: 9,
    personalName: '朱祐樘',
    templeName: '明孝宗 · 敬皇帝',
    shortEra: '弘治',
    eraSymbol: 'hongzhi',
    yearsRange: '1487 — 1505',
    startYear: 1487,
    endYear: 1505,
    timelineSpans: [[1487.72, 1505.44]],
    reignKpi: { value: '18', unit: '年', note: '弘治中兴 · 清平令主' },
    mood: 'imperial',
    keywords: ['弘治中兴', '清平守成', '一夫一妻'],
    title: '明孝宗 · 朱祐樘',
    era: '弘治 · 1487–1505',
    category: '帝王本纪',
    summary: '深宫历劫而仁厚宽明的「中兴令主」，开言路、亲贤臣缔造「弘治中兴」，亦是中国帝王史上罕见一生仅娶一后的君主。',
    detail: '史家赞其「三代以下称贤主者，必首孝宗」，但土地兼并与卫所废弛等结构性顽疾仍在其身后继续累积。',
    achievements: [
      { year: '1487–1488', title: '冷宫储君登极与尽革宿弊', text: '即位即罢黜传奉官、裁抑外戚宦官、斥逐万安等佞臣，朝堂积弊一扫而空。' },
      { year: '1488–1504', title: '平台召对与「弘治中兴」', text: '重启御门听政与文华殿平台召对，刘健、李东阳、谢迁同心辅政，政治清明。' },
      { year: '1494–1502', title: '张秋治河与纂修《大明会典》', text: '委任刘大夏疏治黄河决口力保运河漕运，并系统编纂大明首部国家行政法典。' },
    ],
    figures: [
      { name: '刘健', role: '内阁首辅 · 弘治贤相' },
      { name: '李东阳', role: '内阁大学士 · 文坛领袖' },
      { name: '谢迁', role: '内阁大学士 · 清正敢言' },
      { name: '刘大夏', role: '兵部尚书 · 张秋治河' },
    ],
    worldEvents: [
      { year: '1492', region: '美洲', text: '哥伦布率船队抵达美洲新大陆，全球生态与白银大交换启幕。' },
      { year: '1498', region: '印度洋', text: '葡萄牙达·伽马绕好望角直抵印度，欧洲海权首度深入亚洲。' },
      { year: '1503', region: '欧洲', text: '达·芬奇创作《蒙娜丽莎》，意大利盛期文艺复兴群星璀璨。' },
    ],
    metrics: { governance: 90, military: 68, prosperity: 86, note: '君臣相得、政治宽平，是大明中叶最为温润克制的中兴时代' },
    source: '台北故宫博物院南薰殿坐像 · 黑金再制版',
    image: './assets/xiaozong.webp',
    isCollected: true,
  },
  {
    id: 10,
    emperorOrder: 10,
    personalName: '朱厚照',
    templeName: '明武宗 · 毅皇帝',
    shortEra: '正德',
    eraSymbol: 'zhengde',
    yearsRange: '1505 — 1521',
    startYear: 1505,
    endYear: 1521,
    timelineSpans: [[1505.47, 1521.30]],
    reignKpi: { value: '16', unit: '年', note: '叛逆奇主 · 皇统易脉' },
    mood: 'twilight',
    keywords: ['豹房巡幸', '应州大捷', '崩而无嗣'],
    title: '明武宗 · 朱厚照',
    era: '正德 · 1505–1521',
    category: '帝王本纪',
    summary: '最叛逆的少年天子，筑豹房、自封威武大将军御驾应州击退蒙古，却因崩而无嗣终结孝宗大宗血脉，改写大明皇统走向。',
    detail: '官修《明史》斥其荒嬉无度，近世史学则同时指出其借豹房与亲征冲破文官礼教束缚的复杂面相。',
    achievements: [
      { year: '1506–1510', title: '营建豹房与谈笑诛刘瑾', text: '前期纵容「八虎」刘瑾专权，识破其不轨后雷霆诛杀，并在豹房另建决策中心抗衡礼教。' },
      { year: '1517', title: '微服出关与「应州大捷」', text: '自封威武大将军驻宣府，于应州正面指挥明军击退蒙古达延汗精骑，展现尚武本色。' },
      { year: '1519–1521', title: '王阳明平宁王与崩而无嗣', text: '王阳明三十五日速平宸濠之乱并开阳明心学；武宗南巡落水驾崩无嗣，孝宗绝脉。' },
    ],
    figures: [
      { name: '王阳明', role: '心学宗师 · 速平宁王之乱' },
      { name: '杨廷和', role: '内阁首辅 · 稳控国柄' },
      { name: '江彬', role: '边军将领 · 随侍豹房' },
      { name: '刘瑾', role: '司礼监太监 · 一度窃权' },
    ],
    worldEvents: [
      { year: '1517', region: '欧洲', text: '马丁·路德发表《九十五条论纲》，宗教改革风暴席卷欧洲。' },
      { year: '1519', region: '全球', text: '麦哲伦船队启航完成人类首次环球航行，地理大发现高潮来临。' },
      { year: '1521', region: '珠江口', text: '屯门海战明军击退葡萄牙武装船队，中西海权首度正面交锋。' },
    ],
    metrics: { governance: 50, military: 72, prosperity: 66, note: '礼法松弛而个性桀骜，然亲征退敌与阳明心学交织生辉' },
    source: '台北故宫博物院南薰殿坐像 · 黑金再制版',
    image: './assets/wuzong.webp',
    isCollected: false,
  },
  {
    id: 11,
    emperorOrder: 11,
    personalName: '朱厚熜',
    templeName: '明世宗 · 肃皇帝',
    shortEra: '嘉靖',
    eraSymbol: 'jiajing',
    yearsRange: '1521 — 1567',
    startYear: 1521,
    endYear: 1567,
    timelineSpans: [[1521.40, 1567.06]],
    reignKpi: { value: '45', unit: '年', note: '权术御朝 · 晚明前奏' },
    mood: 'twilight',
    keywords: ['大礼之议', '南倭北虏', '壬寅宫变'],
    title: '明世宗 · 朱厚熜',
    era: '嘉靖 · 1521–1567',
    category: '帝王本纪',
    summary: '十四岁以小宗藩王入继大统，借「大礼议」重塑绝对皇权，深居西苑修道二十余年却以严嵩、徐阶权衡朝局牢控天下。',
    detail: '嘉靖朝遭遇「南倭北虏」夹击，戚继光台州九战九捷、海瑞备棺直谏均发生于此朝，是晚明大变局的前奏。',
    achievements: [
      { year: '1521–1524', title: '「大礼议」重塑绝对皇权', text: '以兴献王世子入继大统，力挫杨廷和等文官集团尊生父为皇考，确立强势独断帝权。' },
      { year: '1542–1562', title: '壬寅宫变与西苑修道御朝', text: '遇宫女勒颈之变后移居西苑二十余年不上朝，却借严嵩、徐阶相互制衡牢控朝纲。' },
      { year: '1550–1565', title: '「南倭北虏」与戚家军抗倭', text: '北遇俺答庚戌之变、南逢东南倭患，戚继光台州九战九捷荡平倭寇，海瑞备棺直谏。' },
    ],
    figures: [
      { name: '徐阶', role: '内阁首辅 · 隐忍倒严' },
      { name: '严嵩', role: '青词宰相 · 专政二十年' },
      { name: '戚继光', role: '抗倭名将 · 台州九捷' },
      { name: '海瑞', role: '天下清官 · 备棺直谏' },
    ],
    worldEvents: [
      { year: '1543', region: '欧洲', text: '哥白尼发表《天体运行论》，近代天文学与科学革命正式发轫。' },
      { year: '1545', region: '美洲', text: '波托西巨型银矿开发，美洲白银借全球航路源源流入中国市场。' },
      { year: '1553', region: '珠江口', text: '葡萄牙人获准泊居澳门，成为大明联通海外贸易与西学的新窗口。' },
    ],
    metrics: { governance: 64, military: 66, prosperity: 74, note: '皇权高度收束而国势暗转，江南商贸与抗倭名将并起' },
    source: '台北故宫博物院南薰殿坐像 · 黑金再制版',
    image: './assets/shizong.webp',
    isCollected: false,
  },
  {
    id: 12,
    emperorOrder: 12,
    personalName: '朱载坖',
    templeName: '明穆宗 · 庄皇帝',
    shortEra: '隆庆',
    eraSymbol: 'longqing',
    yearsRange: '1567 — 1572',
    startYear: 1567,
    endYear: 1572,
    timelineSpans: [[1567.09, 1572.51]],
    reignKpi: { value: '6', unit: '年', note: '开海和边 · 垂拱任贤' },
    mood: 'imperial',
    keywords: ['月港开关', '俺答封贡', '高张辅政'],
    title: '明穆宗 · 朱载坖',
    era: '隆庆 · 1567–1572',
    category: '帝王本纪',
    summary: '深谙「垂拱任贤」之道的过渡君主，短短六年任用高拱、张居正促成「隆庆开关」与「俺答封贡」两大战略转折。',
    detail: '名讳考辨：《明史》误刻为「朱载垕」，据《明实录》及定陵出土实证，本字确为「坖」（音 jì）。',
    achievements: [
      { year: '1567', title: '隆庆新政与垂拱任贤', text: '即位即罢斋醮道士、释放海瑞平反谏臣，倚重徐阶、高拱、张居正整饬晚明吏治。' },
      { year: '1567', title: '「隆庆开关」接入全球贸易', text: '开放福建漳州月港允许民间出海通商，美洲与日本白银海量涌入，激活晚明经济。' },
      { year: '1570–1571', title: '「俺答封贡」终结两百年北患', text: '册封俺答汗为顺义王并开放宣大马市，换来北部边疆长达半个多世纪的和平通商。' },
    ],
    figures: [
      { name: '高拱', role: '内阁首辅 · 力促开关封贡' },
      { name: '张居正', role: '内阁次辅 · 擘画新政蓝图' },
      { name: '谭纶', role: '兵部侍郎 · 整饬蓟辽防务' },
      { name: '王崇古', role: '宣大总督 · 促成俺答和议' },
    ],
    worldEvents: [
      { year: '1571', region: '太平洋', text: '马尼拉大帆船航线正式贯通，串联中国丝瓷与墨西哥白银贸易。' },
      { year: '1568', region: '东亚', text: '织田信长拥兵上洛，日本战国迈向安土桃山统一前夜。' },
      { year: '1571', region: '地中海', text: '勒班陀海战欧洲神圣同盟击败奥斯曼海军，改写地中海制海权。' },
    ],
    metrics: { governance: 84, military: 78, prosperity: 86, note: '短短六载以开关与和边两大战略远见为大明续命数十年' },
    source: '台北故宫博物院南薰殿坐像 · 黑金再制版',
    image: './assets/muzong.webp',
    isCollected: false,
  },
  {
    id: 13,
    emperorOrder: 13,
    personalName: '朱翊钧',
    templeName: '明神宗 · 显皇帝',
    shortEra: '万历',
    eraSymbol: 'wanli',
    yearsRange: '1572 — 1620',
    startYear: 1572,
    endYear: 1620,
    timelineSpans: [[1572.55, 1620.63]],
    reignKpi: { value: '48', unit: '年', note: '在位最长 · 盛衰剧转' },
    mood: 'twilight',
    keywords: ['一条鞭法', '万历三大征', '深宫怠政'],
    title: '明神宗 · 朱翊钧',
    era: '万历 · 1572–1620',
    category: '帝王本纪',
    summary: '在位四十八年为明朝最长，前期倚重张居正中兴改革、中期打出万历三大征，后期因「争国本」近三十年不上朝，令国力由盛转衰。',
    detail: '万历末年萨尔浒之战明军精锐折损殆尽，后金（清）崛起辽东，史家多叹「明之亡，实亡于神宗」。',
    achievements: [
      { year: '1572–1582', title: '张居正改革与「一条鞭法」', text: '推行考成法整肃官僚、清丈全国田亩、赋役合并折银征收，太仓积银逾四百万两。' },
      { year: '1592–1600', title: '决胜「万历三大征」', text: '先后平定宁夏、播州之乱并援朝抗日击退丰臣秀吉，捍卫东亚秩序与西南版图。' },
      { year: '1586–1619', title: '三十年怠政与萨尔浒覆师', text: '因「争国本」与文官僵持近三十年不上朝且矿税扰民；末年萨尔浒大败，后金崛起。' },
    ],
    figures: [
      { name: '张居正', role: '改革首辅 · 万历中兴缔造者' },
      { name: '戚继光', role: '蓟州总兵 · 修筑长城敌台' },
      { name: '李如松', role: '抗倭名将 · 平壤大捷主帅' },
      { name: '利玛窦', role: '耶稣会士 · 西学东渐桥梁' },
    ],
    worldEvents: [
      { year: '1588', region: '欧洲', text: '英格兰击败西班牙无敌舰队，全球海上霸权格局悄然易势。' },
      { year: '1600–1602', region: '欧洲', text: '英荷东印度公司先后成立；莎士比亚创作四大悲剧传世。' },
      { year: '1609', region: '欧洲', text: '伽利略用望远镜观测星空；同期徐光启与利玛窦合译《几何原本》。' },
    ],
    metrics: { governance: 60, military: 74, prosperity: 78, note: '前十年改革璀璨、中期三大征扬威，后三十年怠政耗尽国本' },
    source: '台北故宫博物院南薰殿坐像 · 黑金再制版',
    image: './assets/shenzong.webp',
    isCollected: true,
  },
  {
    id: 14,
    emperorOrder: 14,
    personalName: '朱常洛',
    templeName: '明光宗 · 贞皇帝',
    shortEra: '泰昌',
    eraSymbol: 'taichang',
    yearsRange: '1620 · 在位二十九日',
    startYear: 1620,
    endYear: 1620,
    yearsSuffix: ' · 在位二十九日',
    timelineSpans: [[1620.65, 1620.85]],
    reignKpi: { value: '29', unit: '天', note: '一月天子 · 流星新政' },
    mood: 'twilight',
    keywords: ['一月天子', '红丸移宫', '党争激化'],
    title: '明光宗 · 朱常洛',
    era: '泰昌 · 1620（仅29日）',
    category: '帝王本纪',
    summary: '苦熬「争国本」二十年方登大宝，即位后立罢矿税、饷边起废气象一新，却仅在位二十九日便因「红丸案」暴崩。',
    detail: '梃击、红丸、移宫「明末三案」皆围绕朱常洛展开，成为东林党与阉党全面决裂的导火索。',
    achievements: [
      { year: '1615.5', title: '慈庆宫「梃击案」', text: '潜居东宫十九载历经冷遇，张差持棍闯宫震动朝野，成为晚明三大宫廷谜案之首。' },
      { year: '1620.8', title: '旬日新政雷厉风行', text: '即位立罢万历矿监税使、发内帑二百万两犒辽东边军、起用东林废臣，天下望治。' },
      { year: '1620.9', title: '「红丸案」暴崩与移宫风波', text: '仅在位二十九日便因误服泻药与红丸骤逝，直接引爆东林党与阉党水火之争。' },
    ],
    figures: [
      { name: '杨涟', role: '兵科给事中 · 护驾移宫' },
      { name: '方从哲', role: '内阁首辅 · 卷入红丸争议' },
      { name: '叶向高', role: '东林重臣 · 奉召复相' },
      { name: '孙慎行', role: '礼部尚书 · 追劾红丸案' },
    ],
    worldEvents: [
      { year: '1620.11', region: '北美', text: '「五月花号」抵达北美普利茅斯，签署《五月花号公约》。' },
      { year: '1620', region: '欧洲', text: '三十年战争白山战役爆发，德意志深陷惨烈宗教与地缘混战。' },
      { year: '1620', region: '欧洲', text: '弗朗西斯·培根出版《新工具》，奠定近代实验归纳科学方法。' },
    ],
    metrics: { governance: 72, military: 52, prosperity: 60, note: '二十九日善政沛然如流星一闪，惜未展宏图便骤然陨落' },
    source: '台北故宫博物院南薰殿坐像 · 黑金再制版',
    image: './assets/guangzong.webp',
    isCollected: false,
  },
  {
    id: 15,
    emperorOrder: 15,
    personalName: '朱由校',
    templeName: '明熹宗 · 悊皇帝',
    shortEra: '天启',
    eraSymbol: 'tianqi',
    yearsRange: '1620 — 1627',
    startYear: 1620,
    endYear: 1627,
    timelineSpans: [[1620.86, 1627.75]],
    reignKpi: { value: '7', unit: '年', note: '木艺阉祸 · 宁远孤城' },
    mood: 'twilight',
    keywords: ['魏阉专权', '宁远大捷', '天启大爆炸'],
    title: '明熹宗 · 朱由校',
    era: '天启 · 1620–1627',
    category: '帝王本纪',
    summary: '醉心木艺营造的年轻皇帝，将朝柄委于魏忠贤掀起血腥阉祸，东林六君子遇害、辽沈危急，唯袁崇焕宁远大捷力撑孤城。',
    detail: '在位七年诸子皆夭，临终遗诏召五弟信王朱由检入继大统，留下千疮百孔的残局。',
    achievements: [
      { year: '1620–1624', title: '沉迷木作与「客魏集团」窃柄', text: '十五岁仓促登基痴迷斧锯营造，将批红朝柄委于乳母客氏与魏忠贤，朝纲剧烈崩坏。' },
      { year: '1624–1626', title: '杨涟弹劾与东林六君子惨案', text: '杨涟奏劾魏忠贤二十四大罪反遭构陷，六君子等清流惨死诏狱，铸成最暗阉祸。' },
      { year: '1626', title: '袁崇焕「宁远大捷」与王恭厂灾变', text: '孙承宗筑关宁防线，袁崇焕凭红夷大炮重创努尔哈赤守住宁远；同年爆发天启大爆炸。' },
    ],
    figures: [
      { name: '袁崇焕', role: '关宁督师 · 宁远大捷守城' },
      { name: '孙承宗', role: '辽东经略 · 构筑关宁防线' },
      { name: '杨涟', role: '左副都御史 · 劾阉殉节' },
      { name: '魏忠贤', role: '司礼监秉笔 · 专权窃国' },
    ],
    worldEvents: [
      { year: '1624', region: '台湾', text: '荷兰东印度公司占领台湾南部筑热兰遮城，东亚海贸角力加剧。' },
      { year: '1624', region: '欧洲', text: '法国黎塞留出任首相，大力强化中央王权、重塑欧陆均势。' },
      { year: '1626', region: '北美', text: '荷兰人购得曼哈顿岛建立新阿姆斯特丹（今纽约前身）。' },
    ],
    metrics: { governance: 30, military: 54, prosperity: 44, note: '阉党诏狱摧残朝纲士气，唯赖关宁防线与宁远孤城勉力擎天' },
    source: '台北故宫博物院南薰殿坐像 · 黑金再制版',
    image: './assets/xizong.webp',
    isCollected: false,
  },
  {
    id: 16,
    emperorOrder: 16,
    personalName: '朱由检',
    templeName: '明思宗 · 庄烈愍皇帝',
    shortEra: '崇祯',
    eraSymbol: 'chongzhen',
    yearsRange: '1627 — 1644',
    startYear: 1627,
    endYear: 1644,
    timelineSpans: [[1627.76, 1644.32]],
    reignKpi: { value: '17', unit: '年', note: '勤政焦灼 · 死社稷终局' },
    mood: 'twilight',
    keywords: ['手诛魏阉', '内忧外患', '煤山殉国'],
    title: '明思宗 · 朱由检',
    era: '崇祯 · 1627–1644',
    category: '帝王本纪',
    summary: '勤政节俭却刚愎多疑的悲情末代君主，以十七年焦灼折腾耗尽晚明最后一丝转圜生机，终以天子死社稷的惨烈挽歌谢幕。',
    detail: '甲申国变后宫廷档案散佚，崇祯无传世官方朝服像；此处以微倾翼善冠与暗红裂座、煤山枯枝剪影呈现其末路风骨。',
    achievements: [
      { year: '1627', title: '孤身入宫与手诛魏忠贤', text: '十七岁即位沉机独断，不动声色迅速剪除客魏阉党，一度令天下重燃中兴希望。' },
      { year: '1629–1642', title: '小冰期大灾、三饷加派与松锦覆没', text: '特大旱蝗叠加两线作战，冤杀袁崇焕且十七年更换五十位阁臣，关宁精锐尽丧松锦。' },
      { year: '1644.4', title: '甲申国变与煤山殉国', text: '大顺军破京师，崇祯自缢于煤山并留遗言「勿伤百姓一人」，大明二百七十六年社稷终幕。' },
    ],
    figures: [
      { name: '袁崇焕', role: '督师辽东 · 悲剧抗清名将' },
      { name: '卢象升', role: '天雄军统帅 · 巨鹿殉国' },
      { name: '徐光启', role: '礼部尚书 · 《农政全书》与西学' },
      { name: '宋应星', role: '科学家 · 著《天工开物》' },
    ],
    worldEvents: [
      { year: '1628–1644', region: '全球气候', text: '十七世纪全球小冰河期达峰值，欧亚多地同步爆发严重灾荒与动荡。' },
      { year: '1637', region: '欧洲', text: '笛卡尔发表《方法论》；同年明代宋应星刊行工艺巨著《天工开物》。' },
      { year: '1642', region: '欧洲', text: '英国内战爆发、伽利略逝世而牛顿诞生，世界迈向近代分水岭。' },
    ],
    metrics: { governance: 46, military: 42, prosperity: 26, note: '勤俭宵衣而刚愎多疑，叠加全球小冰期与两线危局，大厦终倾' },
    source: '缺像考辨 · 微倾冠冕御座与煤山枯枝剪影',
    image: './assets/sizong.webp',
    isCollected: true,
  },
  {
    id: 201,
    title: '郑和七下西洋',
    era: '永乐三年–宣德八年 · 1405–1433',
    category: '历史大事',
    summary: '两万七千人宝船巨舰自太仓刘家港扬帆，远航东南亚、印度洋直至东非红海沿岸，比哥伦布早八十余年。',
    detail: '七次远航建立起明朝在印度洋的朝贡与航海网络，后因国库耗费巨大及海防北移而停止。',
    source: '《明史·郑和传》',
    image: './assets/chengzu.webp',
    isCollected: true,
  },
  {
    id: 202,
    title: '明景泰款掐丝珐琅（景泰蓝）',
    era: '景泰朝 · 1450–1457',
    category: '传世典藏',
    summary: '铜胎掐丝填釉烧制的宫廷重器，因景泰年间工艺精绝且御用极盛，后世遂统称「景泰蓝」。',
    detail: '在代宗朱祁钰缺像的情况下，存世景泰年款掐丝珐琅成为触摸景泰宫廷审美的珍贵一手实物。',
    source: '博物馆公开典藏文物',
    image: './assets/cloisonne.jpg',
    isCollected: false,
  },
  {
    id: 203,
    title: '崇祯御笔《九思轴》真迹',
    era: '崇祯年间 · 1627–1644',
    category: '传世典藏',
    summary: '朱由检亲书《论语》「君子有九思」立轴，笔力劲挺峭拔，映照末代帝王的刚毅与焦灼。',
    detail: '在无传世宫廷画像的前提下，崇祯帝亲笔墨迹与批红是最具历史温度的当朝实物见证。',
    source: '台北故宫博物院公开藏品（CC BY 4.0）',
    image: './assets/jiusi.jpg',
    isCollected: true,
  },
  {
    id: 204,
    title: '张居正改革与一条鞭法',
    era: '万历初年 · 1573–1582',
    category: '制度文化',
    summary: '推行考成法整顿吏治、清丈全国田亩，将繁杂赋役合并折银征收，顺应全球白银浪潮使晚明国库一度中兴。',
    detail: '一条鞭法极大简化明代基层征税流程，推动商品货币经济繁荣，是晚明最重要的财政改革。',
    source: '《明史·张居正传》《食货志》',
    image: '',
    isCollected: false,
  },
];

/**
 * 深拷贝默认藏卷数据：
 * 防止重置或初始化时直接引用原始常量对象，造成响应式修改污染 DEFAULT_ITEMS。
 */
function cloneDefaultItems() {
  return DEFAULT_ITEMS.map(item => JSON.parse(JSON.stringify(item)));
}

/** 获取当前 HH:MM:SS 时间戳，写入底部 Vue 生命周期与交互日志观察台 */
function getTimeStamp() {
  const now = new Date();
  return [now.getHours(), now.getMinutes(), now.getSeconds()]
    .map(n => String(n).padStart(2, '0'))
    .join(':');
}

/**
 * 初始化数据并做无损版本迁移：
 * 1. 若浏览器首次访问，直接载入默认 20 条藏卷；
 * 2. 若浏览器已存有旧版缓存，按 id 合并保留用户的 `isCollected` 收藏状态及自定义新增条目，
 *    同时自动补齐新版本新增的 Bento Grid 结构化史料字段，避免旧缓存引起弹窗缺字段报错。
 */
function loadInitialItems() {
  const defaultMap = new Map(DEFAULT_ITEMS.map(item => [item.id, item]));
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaultItems();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map(cached => {
        const base = defaultMap.get(cached.id);
        if (!base) return cached;
        return {
          ...JSON.parse(JSON.stringify(base)),
          ...cached,
          // 确保升级后的结构化史料字段始终齐全
          startYear: base.startYear,
          endYear: base.endYear,
          secondStartYear: base.secondStartYear,
          secondEndYear: base.secondEndYear,
          yearsSuffix: base.yearsSuffix,
          timelineSpans: base.timelineSpans,
          reignKpi: base.reignKpi,
          achievements: base.achievements,
          figures: base.figures,
          worldEvents: base.worldEvents,
          metrics: base.metrics,
        };
      });
    }
  } catch (err) {
    console.warn('读取本地缓存失败，已恢复默认藏卷：', err);
  }
  return cloneDefaultItems();
}

// 从全局本地 Vue 3 完整构建库（js/vue.js）解构 createApp，无需打包工具即可离线运行
const { createApp } = Vue;

createApp({
  // ==================== 1. 响应式数据（data） ====================
  data() {
    const initialItems = loadInitialItems();
    const firstEmp = initialItems.find(item => item.emperorOrder === 1) || DEFAULT_ITEMS[0];
    return {
      // 【答辩改字快捷区】修改以下两项即可实时更改全站品牌标题与序章副标题
      siteTitle: '大明纪年',
      siteSubtitle: '十六位帝王，二百七十六年山河。',

      // 主视图状态：'opening'（序章）| 'stage'（金墨长卷）| 'collection'（典藏志 Vue 功能区）
      currentView: 'opening',
      activeEmperorIndex: 0,  // 金墨长卷当前实际展示的帝王下标（0~15）
      pendingEmperorIndex: 0, // 快速连点或连按方向键时的目标下标，用于打断转场时防丢步
      fxEnabled: true,        // 顶部「粒子光效：开/关」按钮绑定的布尔开关

      // 精密仪表式滚动年份状态（切帝时通过 requestAnimationFrame 平滑跳变到新年份）
      displayStartYear: firstEmp.startYear || 1368,
      displayEndYear: firstEmp.endYear || 1398,
      displaySecondStart: 1457, // 专供明英宗第二任期（天顺 1457-1464）使用
      displaySecondEnd: 1464,
      yearRafId: 0,             // 保存当前年份滚动动画帧句柄，便于快速切章时取消旧帧

      // macOS / iOS 风格平滑滑动胶囊指示器内联样式（顶部三入口导航 + 底部 16 帝切换栏）
      navPillStyle: { opacity: 0, width: '0px', transform: 'translate3d(0, 0, 0)' },
      empPillStyle: { opacity: 0, width: '0px', transform: 'translate3d(0, 0, 0)' },

      // 舞台鼠标滚轮 / 触控板横向轻扫防抖切章状态（防止一次惯性滑动跳过多位皇帝）
      wheelAccum: 0,
      wheelLastTime: 0,
      wheelCooldownUntil: 0,

      // 典藏志四大分类（同时驱动新增表单 <select> 下拉项与筛选区 radio 单选按钮）
      categories: ['帝王本纪', '历史大事', '传世典藏', '制度文化'],

      // 核心共享藏卷列表：驱动 v-for 渲染，并由 watch 自动持久化到 localStorage
      items: initialItems,

      // 【必做功能 1】v-model 双向绑定的新增藏卷表单对象
      newItem: {
        title: '',
        era: '',
        category: '帝王本纪',
        summary: '',
      },
      formError: '', // 空名称提交时的校验提示（v-if 条件渲染）

      // 【必做功能 4】radio 单选分类 + checkbox 复选筛选与批量勾选数组
      selectedCategory: '全部', // radio 绑定值
      onlyCollected: false,     // checkbox「仅看已典藏」布尔绑定值
      searchKeyword: '',        // 实时关键词检索框 v-model 绑定值
      selectedIds: [],          // 卡片多选框 v-model 数组（存放被勾选条目的唯一 id）

      // 【必做功能 3】考据详览弹窗对象（非空时 v-if 渲染弹窗）与三维指标条弹簧展开标志
      activeItem: null,
      modalBarsReady: false,

      // 底部 Vue 生命周期观察台显隐开关（v-show 折叠）及日志列表
      showLifecyclePanel: true,
      lifecycleLogs: [],
    };
  },

  // ==================== 2. 计算属性（computed） ====================
  computed: {
    /** 筛选出全部 16 位帝王并按登基序次 1~16 排序，供「金墨长卷」舞台渲染 */
    emperorChapters() {
      return this.items
        .filter(item => typeof item.emperorOrder === 'number')
        .sort((a, b) => a.emperorOrder - b.emperorOrder);
    },

    /** 当前在「金墨长卷」舞台居中展示的帝王数据对象 */
    currentEmperor() {
      if (this.emperorChapters.length === 0) return null;
      const safeIdx = Math.min(this.activeEmperorIndex, this.emperorChapters.length - 1);
      return this.emperorChapters[Math.max(0, safeIdx)];
    },

    /** 从 js/gold-fx.js 读取当前帝王对应的「一帝一气象」粒子与氛围预设 */
    currentFxProfile() {
      if (!this.currentEmperor || !window.MingGoldFX) return null;
      return window.MingGoldFX.getProfile(this.currentEmperor.eraSymbol);
    },

    /** 将当前帝王色温、光束倾角、雾气节奏等 CSS 变量绑定到 .stage-view 舞台根节点 */
    stageAtmosphereStyle() {
      return this.currentFxProfile ? this.currentFxProfile.cssVars : {};
    },

    // 276 年大明国运时间轴（1368–1644）刻度点
    timelineTicks() {
      const years = [1368, 1435, 1505, 1572, 1644];
      return years.map(y => ({
        year: y,
        left: Math.max(0, Math.min(100, ((y - MING_START_YEAR) / MING_TOTAL_SPAN) * 100)),
      }));
    },

    // 时间轴底轨上全部 16 帝真实比例可点击区间（含英宗双任期）
    timelineBaseSegments() {
      const segs = [];
      this.emperorChapters.forEach((emp, idx) => {
        const spans = emp.timelineSpans || [[emp.startYear || 1368, emp.endYear || 1369]];
        spans.forEach(([s, e], sIdx) => {
          const left = Math.max(0, ((s - MING_START_YEAR) / MING_TOTAL_SPAN) * 100);
          const rawWidth = ((e - s) / MING_TOTAL_SPAN) * 100;
          const width = Math.max(0.42, rawWidth);
          segs.push({
            key: `${emp.id}-${sIdx}`,
            empIdx: idx,
            title: `${emp.shortEra}（${emp.personalName} · ${emp.reignKpi ? emp.reignKpi.value + emp.reignKpi.unit : emp.yearsRange}）`,
            left,
            width: Math.min(100 - left, width),
            isCurrent: idx === this.activeEmperorIndex,
          });
        });
      });
      return segs;
    },

    // 当前帝王在 276 年时间轴上的高亮区间（英宗自动高亮两段）
    currentTimelineSpans() {
      const emp = this.currentEmperor;
      if (!emp) return [];
      const spans = emp.timelineSpans || [[emp.startYear || 1368, emp.endYear || 1369]];
      return spans.map(([s, e], idx) => {
        const left = Math.max(0, ((s - MING_START_YEAR) / MING_TOTAL_SPAN) * 100);
        const rawWidth = ((e - s) / MING_TOTAL_SPAN) * 100;
        const width = Math.max(0.55, rawWidth);
        return {
          key: `${emp.id}-hi-${idx}`,
          left,
          width: Math.min(100 - left, width),
          dotLeft: Math.min(99.6, left + Math.min(100 - left, width) * 0.5),
          isBrief: rawWidth < 0.7,
        };
      });
    },

    // 当前帝王在位时长占明朝 276 年国祚百分比
    currentReignPercent() {
      const emp = this.currentEmperor;
      if (!emp) return '0.0';
      if (emp.eraSymbol === 'taichang') return '0.03';
      const spans = emp.timelineSpans || [];
      const total = spans.reduce((acc, [s, e]) => acc + Math.max(0, e - s), 0);
      const pct = (total / MING_TOTAL_SPAN) * 100;
      return pct < 1 ? pct.toFixed(2) : pct.toFixed(1);
    },

    // 考据弹窗中当前对象是否为结构化 Bento 帝王档案
    isBentoEmperor() {
      return Boolean(
        this.activeItem &&
          this.activeItem.emperorOrder &&
          this.activeItem.reignKpi &&
          this.activeItem.metrics
      );
    },

    // 弹窗中帝王三维国运指标数组
    activeMetricsList() {
      if (!this.isBentoEmperor) return [];
      const m = this.activeItem.metrics;
      return [
        { key: 'governance', label: '文治制度', value: m.governance },
        { key: 'military', label: '武功疆域', value: m.military },
        { key: 'prosperity', label: '民生国力', value: m.prosperity },
      ];
    },

    /** 全部藏卷总数（响应式驱动统计栏与空状态判断） */
    totalCount() {
      return this.items.length;
    },

    /** 已收入典藏的条目总数（实时同步至顶部导航栏数字徽章与统计栏） */
    collectedCount() {
      return this.items.filter(item => item.isCollected).length;
    },

    /**
     * 【必做功能 2 & 4 联合驱动】综合筛选后的列表：
     * 依次按 radio 分类（selectedCategory）、checkbox 仅看已典藏（onlyCollected）
     * 与搜索关键词（searchKeyword）过滤，供卡片网格 v-for 渲染。
     */
    filteredList() {
      const kw = this.searchKeyword.toLowerCase();
      return this.items.filter(item => {
        const matchCategory =
          this.selectedCategory === '全部' || item.category === this.selectedCategory;
        const matchCollected = !this.onlyCollected || item.isCollected;
        const matchKeyword =
          !kw ||
          item.title.toLowerCase().includes(kw) ||
          item.era.toLowerCase().includes(kw) ||
          item.summary.toLowerCase().includes(kw);
        return matchCategory && matchCollected && matchKeyword;
      });
    },

    /**
     * 【必做功能 4】「全选当前列表」双向计算属性（getter + setter）：
     * - get：当前筛选结果每一项的 id 都在 selectedIds 中时返回 true；
     * - set：用户勾选/取消全选复选框时，批量填入或清空 selectedIds。
     */
    isAllSelected: {
      get() {
        if (this.filteredList.length === 0) return false;
        return this.filteredList.every(item => this.selectedIds.includes(item.id));
      },
      set(checked) {
        this.selectedIds = checked ? this.filteredList.map(item => item.id) : [];
      },
    },
  },

  // ==================== 3. 侦听器（watch） ====================
  watch: {
    // 深度监听 items 任意增删或收藏状态变更，实时持久化写入浏览器 localStorage
    items: {
      deep: true,
      handler(newList) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(newList));
        } catch (err) {
          console.warn('写入 localStorage 失败：', err);
        }
      },
    },
    // 主视图切换完成后，等待 DOM 更新（$nextTick）再重新测量顶部/底部滑动胶囊坐标
    currentView() {
      this.$nextTick(() => {
        this.updateNavPill();
        if (this.currentView === 'stage') {
          this.updateEmpPill(false);
        }
      });
    },
    // 收藏总数变化可能改变导航徽章宽度，顺带重新校准顶部胶囊宽度
    collectedCount() {
      this.$nextTick(() => this.updateNavPill());
    },
    // 帝王切换时同步触发年份滚动动画并滑动吸附底部胶囊高亮
    currentEmperor(nextEmp) {
      if (!nextEmp) return;
      this.animateYearsTo(nextEmp);
      this.$nextTick(() => this.updateEmpPill(true));
    },
  },

  // ==================== 4. 交互方法 ====================
  methods: {
    pushLog(hook, message) {
      this.lifecycleLogs.unshift({
        time: getTimeStamp(),
        hook,
        message,
      });
      if (this.lifecycleLogs.length > 14) {
        this.lifecycleLogs.pop();
      }
    },

    syncFxState() {
      if (!window.MingGoldFX) return;
      const emperorKey = this.currentEmperor ? this.currentEmperor.eraSymbol : 'hongwu';
      window.MingGoldFX.setMode(this.currentView, emperorKey);
    },

    // 年份数字精密仪表式平滑滚动（Apple 缓动曲线）
    animateYearsTo(emp) {
      if (!emp) return;
      const targetStart = emp.startYear || 1368;
      const targetEnd = emp.endYear || targetStart;
      const targetSecStart = emp.secondStartYear || targetStart;
      const targetSecEnd = emp.secondEndYear || targetEnd;

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (this.yearRafId) cancelAnimationFrame(this.yearRafId);
      if (reduced) {
        this.displayStartYear = targetStart;
        this.displayEndYear = targetEnd;
        this.displaySecondStart = targetSecStart;
        this.displaySecondEnd = targetSecEnd;
        return;
      }

      const fromStart = this.displayStartYear;
      const fromEnd = this.displayEndYear;
      const fromSecStart = this.displaySecondStart || fromStart;
      const fromSecEnd = this.displaySecondEnd || fromEnd;
      const t0 = performance.now();
      const duration = 520;

      const tick = now => {
        const p = Math.min(1, (now - t0) / duration);
        const ease = 1 - Math.pow(1 - p, 4);
        this.displayStartYear = Math.round(fromStart + (targetStart - fromStart) * ease);
        this.displayEndYear = Math.round(fromEnd + (targetEnd - fromEnd) * ease);
        if (emp.secondStartYear) {
          this.displaySecondStart = Math.round(fromSecStart + (targetSecStart - fromSecStart) * ease);
          this.displaySecondEnd = Math.round(fromSecEnd + (targetSecEnd - fromSecEnd) * ease);
        }
        if (p < 1) {
          this.yearRafId = requestAnimationFrame(tick);
        } else {
          this.displayStartYear = targetStart;
          this.displayEndYear = targetEnd;
          this.displaySecondStart = targetSecStart;
          this.displaySecondEnd = targetSecEnd;
          this.yearRafId = 0;
        }
      };
      this.yearRafId = requestAnimationFrame(tick);
    },

    // 校准顶部导航栏滑动胶囊位置与宽度
    updateNavPill() {
      const nav = this.$refs.mainNav;
      if (!nav) return;
      const activeBtn = nav.querySelector('button.is-active');
      if (!activeBtn) return;
      this.navPillStyle = {
        opacity: 1,
        width: `${activeBtn.offsetWidth}px`,
        transform: `translate3d(${activeBtn.offsetLeft}px, 0, 0)`,
      };
    },

    // 校准底部 16 帝切章栏滑动胶囊位置与宽度
    updateEmpPill(scrollCenter) {
      const list = this.$refs.empPills;
      if (!list) return;
      const activeBtn = list.querySelector('.emp-pill.is-current');
      if (!activeBtn) return;
      this.empPillStyle = {
        opacity: 1,
        width: `${activeBtn.offsetWidth}px`,
        transform: `translate3d(${activeBtn.offsetLeft}px, 0, 0)`,
      };
      if (scrollCenter && typeof activeBtn.scrollIntoView === 'function') {
        activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    },

    // Apple Card 风格镜面流光边框指针追踪（写入局部 --mx / --my CSS 变量）
    handleSpecularMove(event) {
      const el = event.currentTarget;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${(event.clientX - rect.left).toFixed(1)}px`);
      el.style.setProperty('--my', `${(event.clientY - rect.top).toFixed(1)}px`);
      el.classList.add('is-specular-hover');
    },

    handleSpecularLeave(event) {
      const el = event.currentTarget;
      if (!el) return;
      el.classList.remove('is-specular-hover');
    },

    // 舞台鼠标滚轮 / 触控板横向轻扫防抖切章
    handleStageWheel(event) {
      if (this.currentView !== 'stage' || this.activeItem) return;
      if (event.target && event.target.closest && event.target.closest('.emperor-pills')) return;

      const now = performance.now();
      if (now < this.wheelCooldownUntil) return;

      const dominant =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (Math.abs(dominant) < 6) return;

      if (now - this.wheelLastTime > 160) {
        this.wheelAccum = 0;
      }
      this.wheelLastTime = now;
      this.wheelAccum += dominant;

      if (Math.abs(this.wheelAccum) >= 34) {
        const dir = this.wheelAccum > 0 ? 1 : -1;
        this.wheelAccum = 0;
        this.wheelCooldownUntil = now + 460;
        this.stepEmperor(dir);
      }
    },

    // 切换主入口视图（智能匹配四态明史转场）
    switchView(viewName) {
      if (viewName === this.currentView) return;
      if (viewName === 'stage' && this.emperorChapters.length === 0) {
        this.resetDefaultData();
      }
      const prevView = this.currentView;
      const direction = viewName === 'opening' ? -1 : 1;

      const applySwap = () => {
        this.currentView = viewName;
        this.closeDetail();
        window.scrollTo({ top: 0 });
        this.$nextTick(() => {
          this.syncFxState();
          this.updateNavPill();
          if (viewName === 'stage') this.updateEmpPill(false);
        });
        const labelMap = { opening: '序章', stage: '金墨长卷', collection: '典藏志' };
        this.pushLog('methods.switchView', `切换至「${labelMap[viewName]}」入口`);
      };

      if (window.MingGoldFX && this.fxEnabled) {
        window.MingGoldFX.triggerTransition(applySwap, {
          reason: 'view-switch',
          direction,
          targetEmperorKey: this.currentEmperor ? this.currentEmperor.eraSymbol : 'hongwu',
          forceType: prevView === 'opening' && viewName === 'stage' ? 'candle-wipe' : undefined,
        });
      } else {
        applySwap();
      }
    },

    // 在「金墨长卷」中切换指定帝王（智能选择四态转场，支持快速连点无缝打断）
    selectEmperor(index, forceType) {
      const maxIdx = this.emperorChapters.length - 1;
      if (maxIdx < 0) return;
      const safeIdx = Math.max(0, Math.min(maxIdx, index));
      if (safeIdx === this.pendingEmperorIndex && this.currentView === 'stage' && !forceType) return;

      const prevIdx = this.pendingEmperorIndex;
      const delta = safeIdx - prevIdx;
      const targetEmp = this.emperorChapters[safeIdx];
      this.pendingEmperorIndex = safeIdx;

      if (targetEmp && targetEmp.image) {
        const pre = new Image();
        pre.src = targetEmp.image;
      }

      const applySwap = () => {
        this.activeEmperorIndex = safeIdx;
        this.pendingEmperorIndex = safeIdx;
        this.currentView = 'stage';
        this.closeDetail();
        this.$nextTick(() => {
          this.syncFxState();
          this.updateNavPill();
          this.updateEmpPill(true);
        });
        if (targetEmp) {
          const profile = window.MingGoldFX ? window.MingGoldFX.getProfile(targetEmp.eraSymbol) : null;
          this.pushLog(
            'methods.selectEmperor',
            `切章 → 第 ${targetEmp.emperorOrder} 帝「${targetEmp.title}」（气象：${profile ? profile.motif : '默认'}）`
          );
        }
      };

      if (window.MingGoldFX && this.fxEnabled) {
        window.MingGoldFX.triggerTransition(applySwap, {
          reason: Math.abs(delta) > 1 ? 'jump' : 'step',
          direction: delta >= 0 ? 1 : -1,
          targetEmperorKey: targetEmp ? targetEmp.eraSymbol : 'hongwu',
          forceType,
        });
      } else {
        applySwap();
      }
    },

    /** 相对当前目标帝王前进一步或后退一步（基于 pendingEmperorIndex，防快按丢步） */
    stepEmperor(delta) {
      this.selectEmperor(this.pendingEmperorIndex + delta);
    },

    /** 从「典藏志」帝王卡片一键跳转至「金墨长卷」中对应皇帝的粒子特效大幕 */
    jumpToEmperorStage(itemId) {
      const idx = this.emperorChapters.findIndex(emp => emp.id === itemId);
      if (idx === -1) return;
      this.selectEmperor(idx);
    },

    /** 切换背景 Canvas 粒子光效开关（关闭时自动清空画布，零渲染消耗） */
    toggleFx() {
      this.fxEnabled = !this.fxEnabled;
      if (window.MingGoldFX) {
        window.MingGoldFX.setEnabled(this.fxEnabled);
      }
      this.pushLog('methods.toggleFx', `背景粒子光效已${this.fxEnabled ? '开启' : '关闭'}`);
    },

    /** 统计指定分类在当前 items 中的条目数，供 radio 单选按钮括号计数展示 */
    categoryCount(cat) {
      return this.items.filter(item => item.category === cat).length;
    },

    /**
     * 【必做功能 1】通过 v-model 双向绑定表单新增大明藏卷：
     * 1. 校验必填项 title，若为空则写入 formError 触发 v-if 错误提示；
     * 2. 生成以时间戳为唯一 id 的新条目并 unshift 插入列表首位；
     * 3. 清空输入框并自动解除可能遮蔽新条目的筛选状态，让用户立即看到新增结果。
     */
    addItem() {
      if (!this.newItem.title) {
        this.formError = '请先输入条目名称（例如：戚继光抗倭 或 永乐大典）';
        return;
      }
      this.formError = '';

      const created = {
        id: Date.now(),
        title: this.newItem.title,
        era: this.newItem.era || '大明时期 · 1368–1644',
        category: this.newItem.category,
        summary:
          this.newItem.summary ||
          '由小组成员通过 v-model 录入的大明藏卷，点击卡片即可切换典藏状态。',
        detail: '此条目通过 Vue 表单双向绑定动态新增，并已自动持久化到浏览器 localStorage。',
        source: '小组自定义录入',
        image: '',
        isCollected: false,
      };

      this.items.unshift(created);
      this.pushLog('methods.addItem', `新增藏卷「${created.title}」（${created.category}）`);

      // 清空输入表单（因 v-model 双向绑定，页面输入框随之清空）
      this.newItem.title = '';
      this.newItem.era = '';
      this.newItem.summary = '';

      // 若当前正筛选其他分类或「仅看已典藏」，自动切回可见视图以免用户误以为新增失败
      if (this.selectedCategory !== '全部' && this.selectedCategory !== created.category) {
        this.selectedCategory = '全部';
      }
      if (this.onlyCollected) {
        this.onlyCollected = false;
      }
    },

    /**
     * 【必做功能 2】点击列表卡片或按钮，切换「未典藏 / 已典藏」状态：
     * 修改 target.isCollected 后，卡片 :class="{ 'is-collected': item.isCollected }" 立即变色，
     * 同时顶部徽章、统计栏与「金墨长卷」舞台按钮实时同步更新。
     */
    toggleCollect(id) {
      const target = this.items.find(item => item.id === id);
      if (!target) return;
      target.isCollected = !target.isCollected;
      this.pushLog(
        'methods.toggleCollect',
        `「${target.title}」切换为：${target.isCollected ? '★ 已典藏' : '☆ 未典藏'}`
      );
    },

    /**
     * 按唯一 id 精准删除单条藏卷：
     * 注意不能按过滤后列表的数组下标删除，否则筛选状态下会删错原始数组项。
     */
    removeItem(id) {
      const target = this.items.find(item => item.id === id);
      this.items = this.items.filter(item => item.id !== id);
      this.selectedIds = this.selectedIds.filter(sid => sid !== id);
      if (this.activeItem && this.activeItem.id === id) {
        this.closeDetail();
      }
      if (target) {
        this.pushLog('methods.removeItem', `已移除藏卷「${target.title}」`);
      }
    },

    // 【必做功能 4】批量设置勾选条目的「已典藏 / 未典藏」状态
    batchSetCollected(flag) {
      const count = this.selectedIds.length;
      if (count === 0) return;
      this.items.forEach(item => {
        if (this.selectedIds.includes(item.id)) {
          item.isCollected = flag;
        }
      });
      this.pushLog(
        'methods.batchSetCollected',
        `批量将 ${count} 项设为「${flag ? '已典藏' : '未典藏'}」`
      );
      this.selectedIds = [];
    },

    // 【必做功能 4】批量移除勾选条目（使用 Set 提升查找效率并同步清理弹窗状态）
    batchDelete() {
      const count = this.selectedIds.length;
      if (count === 0) return;
      const removeSet = new Set(this.selectedIds);
      this.items = this.items.filter(item => !removeSet.has(item.id));
      if (this.activeItem && removeSet.has(this.activeItem.id)) {
        this.closeDetail();
      }
      this.selectedIds = [];
      this.pushLog('methods.batchDelete', `批量移除了 ${count} 项藏卷`);
    },

    /**
     * 打开 Bento Grid 考据详览弹窗：
     * 先重置 modalBarsReady 为 false，待弹窗挂载后通过双帧 requestAnimationFrame 置 true，
     * 确保三维国运指标条每次打开都能从 0 平滑弹簧展开至目标刻度。
     */
    openDetail(item) {
      this.activeItem = item;
      this.modalBarsReady = false;
      this.$nextTick(() => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (this.activeItem) this.modalBarsReady = true;
          });
        });
      });
    },

    /** 关闭考据详览弹窗并复位进度条动画标志 */
    closeDetail() {
      this.activeItem = null;
      this.modalBarsReady = false;
    },

    /** 一键重置所有筛选条件（在筛选无结果的空状态中调用） */
    resetFilters() {
      this.selectedCategory = '全部';
      this.onlyCollected = false;
      this.searchKeyword = '';
    },

    /** 清空全部条目，用于课堂答辩现场演示 v-else 空状态（「暂无数据」）效果 */
    clearAllItems() {
      this.items = [];
      this.selectedIds = [];
      this.closeDetail();
      this.pushLog('methods.clearAllItems', '列表已清空，触发 v-else 空状态渲染');
    },

    /** 一键恢复预置 20 条完整藏卷数据（含全部 16 帝 Bento 史料） */
    resetDefaultData() {
      this.items = cloneDefaultItems();
      this.selectedIds = [];
      this.activeEmperorIndex = 0;
      this.pendingEmperorIndex = 0;
      this.resetFilters();
      this.pushLog('methods.resetDefaultData', '已恢复默认 20 条大明藏卷（含全 16 帝完整 Bento 史料）');
    },
  },

  // ==================== 5. Vue 生命周期钩子 ====================
  created() {
    const msg = `Vue 实例创建完成，已载入 ${this.items.length} 条大明藏卷（已典藏 ${this.collectedCount} 条）`;
    this.pushLog('created', msg);
    // 在 F12 控制台输出简洁清晰的生命周期自检信息（0 报错、0 警告）
    console.log(`[大明纪年 · Vue 3] created — ${msg}`);
  },

  mounted() {
    // 1. 挂载双画布 Canvas 引擎（底层常态氛围粒子 + 顶层四态明史转场 + 3D 视差）
    const ambientCanvas = document.getElementById('gold-fx-canvas');
    const transitionCanvas = document.getElementById('gold-fx-transition');
    if (window.MingGoldFX && ambientCanvas) {
      window.MingGoldFX.init(ambientCanvas, transitionCanvas);
      this.syncFxState();
    }
    const mountMsg = 'DOM 与双画布粒子/空间视差引擎挂载完成，全部交互就绪';
    this.pushLog('mounted', mountMsg);
    console.log(`[大明纪年 · Vue 3] mounted — ${mountMsg}`);

    // 2. 校准顶部与底部滑动胶囊坐标（字体加载完与窗口缩放时自动复测）
    const recalibratePills = () => {
      this.updateNavPill();
      if (this.currentView === 'stage') this.updateEmpPill(false);
    };
    this.$nextTick(recalibratePills);
    window.addEventListener('resize', recalibratePills);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(recalibratePills);
    }

    // 3. 绑定舞台滚轮/触控板防抖切章监听（passive: true 保障滚动帧率）
    window.addEventListener('wheel', this.handleStageWheel, { passive: true });

    // 暴露轻量调试接口供自动化检验全部新特性
    window.__vueMingApp = {
      selectEmperor: (idx, forceType) => this.selectEmperor(idx, forceType),
      stepEmperor: delta => this.stepEmperor(delta),
      switchView: v => this.switchView(v),
      openDetailById: id => {
        const target = this.items.find(i => i.id === id);
        if (target) this.openDetail(target);
      },
      closeDetail: () => this.closeDetail(),
      getState: () => ({
        view: this.currentView,
        activeEmperorIndex: this.activeEmperorIndex,
        pendingEmperorIndex: this.pendingEmperorIndex,
        emperorKey: this.currentEmperor ? this.currentEmperor.eraSymbol : null,
        motif: this.currentFxProfile ? this.currentFxProfile.motif : null,
        displayStartYear: this.displayStartYear,
        displayEndYear: this.displayEndYear,
        reignPercent: this.currentReignPercent,
        timelineSpanCount: this.currentTimelineSpans.length,
        timelineSpans: this.currentTimelineSpans.map(s => ({ ...s })),
        navPillStyle: { ...this.navPillStyle },
        empPillStyle: { ...this.empPillStyle },
        modalOpen: Boolean(this.activeItem),
        isBentoEmperor: this.isBentoEmperor,
        modalBarsReady: this.modalBarsReady,
        fx: window.MingGoldFX ? window.MingGoldFX.getDebugState() : null,
      }),
    };

    window.addEventListener('keydown', event => {
      if (event.key === 'Escape' && this.activeItem) {
        this.closeDetail();
        return;
      }
      if (this.currentView === 'stage' && !this.activeItem) {
        if (event.key === 'ArrowRight') this.stepEmperor(1);
        else if (event.key === 'ArrowLeft') this.stepEmperor(-1);
      }
    });
  },
}).mount('#app');
