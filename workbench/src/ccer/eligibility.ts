// CCER 项目准入判断的数据基础。
// 领域划分、准入条件与开发流程依据《温室气体自愿减排交易管理办法（试行）》，
// 并对照教材第 4 章“减排碳资产的开发”（4.3.2 项目准入资格、4.6 减排碳资产开发及交易流程）整理。
// 方法学清单与官网链接收录截至 2026 年 12 月已公开发布的主要方法学，具体适用条件以生态环境部原文为准。

export type CcerField = {
  id: number;
  name: string;
  short: string;
  description: string;
};

export type MethodologyGuide = {
  applicability?: string[];
  period?: string;
  baseline?: string;
  additionality?: string;
  accounting?: string;
  monitoring?: string;
  caveats?: string[];
};

export type CcerMethodology = {
  id: string;
  code: string;
  name: string;
  fields: number[];
  noticeTitle: string;
  noticeUrl: string;
  noticeDate: string;
  scope: string;
  guide?: MethodologyGuide;
};

export type ConditionSource = "auto" | "manual";

export type ConditionDef = {
  id: string;
  title: string;
  detail: string;
  source: ConditionSource;
  auto?: "field" | "start-date" | "method" | "reduction-date" | "window";
};

export const OFFICIAL_METHODOLOGY_COLUMN = "https://www.mee.gov.cn/ywgz/ydqhbh/wsqtkz/";

export const CCER_FIELDS: CcerField[] = [
  { id: 1, name: "能源工业（可再生能源/不可再生能源）", short: "能源工业", description: "风电、光伏、光热、地热、水电、氢能等能源生产与转换项目。" },
  { id: 2, name: "能源分配", short: "能源分配", description: "输配电、供热与燃气管网等能源输配环节的减排项目。" },
  { id: 3, name: "能源需求", short: "能源需求", description: "建筑、工业、交通等用能环节的节能与能效提升项目。" },
  { id: 4, name: "制造业", short: "制造业", description: "化工、建材等制造业工艺过程减排或低碳原料、燃料替代项目。" },
  { id: 5, name: "化工行业", short: "化工行业", description: "化工生产过程中的减排、废塑料化学再生等资源循环利用项目。" },
  { id: 6, name: "建筑行业", short: "建筑行业", description: "既有建筑节能改造、可再生能源建筑应用等建筑领域减排项目。" },
  { id: 7, name: "交通运输业", short: "交通运输业", description: "公路、铁路、水运、航空等运输工具与交通基础设施节能项目。" },
  { id: 8, name: "矿产品", short: "矿产品", description: "矿山开采、矿山运输等矿产品生产环节的减排项目。" },
  { id: 9, name: "金属生产", short: "金属生产", description: "钢铁、有色等金属生产过程中的减排项目。" },
  { id: 10, name: "燃料的飞逸性排放（固体燃料、石油和天然气）", short: "燃料逸散排放", description: "煤矿瓦斯、油气田伴生气与放喷气回收利用等甲烷减排项目。" },
  { id: 11, name: "碳卤化合物和六氟化硫的生产和消费产生的飞逸性排放", short: "碳卤化合物 / SF₆", description: "六氟化硫等含氟气体的回收、净化与替代项目。" },
  { id: 12, name: "溶剂的使用", short: "溶剂使用", description: "溶剂替代、回收等减少溶剂使用排放的项目。" },
  { id: 13, name: "废物处置", short: "废物处置", description: "厨余垃圾、生活垃圾、污泥等处理处置及沼气利用项目。" },
  { id: 14, name: "造林和再造林", short: "造林和再造林", description: "造林碳汇、红树林营造、森林经营、淤地坝碳汇等林业碳汇项目。" },
  { id: 15, name: "农业", short: "农业", description: "畜禽粪污、农业废弃物资源化利用等农业减排项目。" },
  { id: 16, name: "碳捕获与储存", short: "碳捕获与储存", description: "碳捕集、利用与封存（CCUS）项目。" },
];

const FIRST_BATCH = {
  noticeTitle: "关于印发《温室气体自愿减排项目方法学 造林碳汇（CCER-14-001-V01）》等4项方法学的通知",
  noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202310/t20231024_1043877.html",
  noticeDate: "2023-10-24",
};

export const CCER_METHODOLOGIES: CcerMethodology[] = [
  {
    id: "ccer-14-001-v02",
    code: "CCER-14-001-V02",
    name: "造林碳汇",
    fields: [14],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 造林碳汇（CCER—14—001—V02）》的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202610/t20261010_1175960.html",
    noticeDate: "2026-10-10",
    scope: "适用于乔木、竹子和灌木造林，不包括经济林造林；土地在造林前至少连续三年为不符合森林定义的土地，单个地块连续面积不小于 400 m²，土地权属和减排量权属清晰。",
    guide: {
      applicability: [
        "乔木、竹子和灌木造林，不包括经济林造林。",
        "项目土地在造林活动开始前至少连续三年为不符合森林定义的土地。",
        "单个地块土地连续面积不小于 400 m²。",
        "项目土地权属和减排量权属清晰；减排量属于林木所有权人，业主不是所有权人时须提供减排量转让协议。",
      ],
      period: "计入期最短不低于 20 年、最长不超过 40 年；项目结束时间为计入期结束后至少再延续 10 年；项目开始时间为首次实施整地、播种或植苗的开工日期。",
      baseline: "维持造林活动开始前的土地利用与管理方式；基准线清除量计为 0。",
      additionality: "符合下列条件之一可免予论证：年均降水量≤400 mm 的地区、国家重点生态功能区、公益林、计入期内未达到主伐年龄。其他项目按额外性论证工具进行一般论证。",
      accounting: "项目减排量 =（项目清除量－基准线清除量－泄漏量）×（1－非持久性风险扣减率）。碳库包括林木生物质、死有机质、土壤有机碳和木竹产品；泄漏量和项目情景排放计为 0；非持久性风险扣减率统一取 6%。",
      monitoring: "生物质碳储量监测应达到 90% 可靠性水平下 90% 的精度要求；数据电子存档至最后一期减排量登记后至少保存 10 年；计入期结束后继续监测 10 年。",
      caveats: [
        "V02 自印发之日起 30 天后施行；施行前按 V01 已登记的项目继续适用原方法学。",
        "项目业主应取得林木所有权人出具的项目寿命期内不皆伐承诺证明。",
        "本平台保留原“CCER 造林碳汇项目开发”工具（碳层划分、40 年计算模板、PDD 逐节填写与导出），可从本页直接进入。",
      ],
    },
  },
  {
    id: "ccer-14-002-v02",
    code: "CCER-14-002-V02",
    name: "红树林营造",
    fields: [14],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 红树林营造（CCER—14—002—V02）》的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202610/t20261010_1175958.html",
    noticeDate: "2026-10-10",
    scope: "适用于在无植被潮滩和退养的养殖塘等适宜红树林生长的区域人工种植红树林的项目；V02 修订后的具体适用条件以官网原文为准。",
  },
  {
    id: "ccer-14-005-v01",
    code: "CCER-14-005-V01",
    name: "淤地坝碳汇",
    fields: [14],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 淤地坝碳汇（CCER—14—005—V01）》的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202512/t20251202_1136958.html",
    noticeDate: "2025-12-02",
    scope: "适用于按照水利行业淤地坝技术规范建设的淤地坝项目，坝地可种植作物或水土保持林。",
  },
  {
    id: "ccer-14-006-v01",
    code: "CCER-14-006-V01",
    name: "更新造林碳汇",
    fields: [14],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 乔木林经营碳汇（CCER—13—001—V01）》等2项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202611/t20261109_1185815.html",
    noticeDate: "2026-11-09",
    scope: "更新造林碳汇项目；适用条件、计入期与核算要求以官网发布的方法学原文为准。",
  },
  {
    id: "ccer-13-001-v01",
    code: "CCER-13-001-V01",
    name: "乔木林经营碳汇",
    fields: [14],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 乔木林经营碳汇（CCER—13—001—V01）》等2项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202611/t20261109_1185815.html",
    noticeDate: "2026-11-09",
    scope: "乔木林经营（森林经营）碳汇项目；适用条件、计入期与核算要求以官网发布的方法学原文为准。",
  },
  {
    id: "ccer-01-001-v01",
    code: "CCER-01-001-V01",
    name: "并网光热发电",
    fields: [1],
    noticeTitle: FIRST_BATCH.noticeTitle,
    noticeUrl: FIRST_BATCH.noticeUrl,
    noticeDate: FIRST_BATCH.noticeDate,
    scope: "适用于独立的并网光热发电项目，以及“光热+”一体化项目中的并网光热发电部分。",
  },
  {
    id: "ccer-01-002-v01",
    code: "CCER-01-002-V01",
    name: "并网海上风力发电",
    fields: [1],
    noticeTitle: FIRST_BATCH.noticeTitle,
    noticeUrl: FIRST_BATCH.noticeUrl,
    noticeDate: FIRST_BATCH.noticeDate,
    scope: "适用于离岸 30 公里以外，或者水深大于 30 米的并网海上风力发电项目。",
  },
  {
    id: "ccer-01-003-v01",
    code: "CCER-01-003-V01",
    name: "中深层地热能井下换热供暖技术应用工程",
    fields: [1, 6],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 中深层地热能井下换热供暖技术应用工程（CCER—01—003—V01）》的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202512/t20251226_1139063.html",
    noticeDate: "2025-12-26",
    scope: "利用井下换热技术开发中深层地热能为供暖区域或建筑物供暖并计价收费；不包括既有工程新增地热井、以其他能源向地热井补热等情形；属于能源产业和建筑业领域方法学。",
    guide: {
      applicability: [
        "利用井下换热技术开发中深层地热能，为民用建筑及工业建筑供暖并计价收费。",
        "不包括既有技术应用工程新增地热井部分，也不包括以其他能源向地热井补热的情形。",
        "使用热泵机组、板式换热器提取热能，并设置一次、二次输配管网。",
        "与其他热源共用管网时，地热能用量须具备独立连续监测和记录系统。",
        "项目监测数据应与全国碳市场管理平台联网，减排量产生于联网之后。",
      ],
    },
  },
  {
    id: "ccer-01-004-v01",
    code: "CCER-01-004-V01",
    name: "可再生能源电解水制氢",
    fields: [1, 4],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 可再生能源电解水制氢（CCER—01—004—V01）》等2项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202512/t20251226_1139056.html",
    noticeDate: "2025-12-26",
    scope: "适用于自建风力、光伏发电设施，并利用可再生能源电力驱动电解水反应制取氢气的项目；从电网获得的电量不计入减排量计算。",
  },
  {
    id: "ccer-01-005-v01",
    code: "CCER-01-005-V01",
    name: "中深层地热能水热型供暖技术应用工程",
    fields: [1, 6],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 中深层地热能水热型供暖技术应用工程（CCER—01—005—V01）》的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202612/t20261216_1189609.html",
    noticeDate: "2026-12-16",
    scope: "中深层地热能水热型供暖技术应用工程；具体适用条件、计入期和监测要求以官网原文为准。",
  },
  {
    id: "ccer-04-001-v01",
    code: "CCER-04-001-V01",
    name: "可再生能源合成氨",
    fields: [4, 5],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 可再生能源合成氨（CCER—04—001—V01）》等5项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202612/t20261218_1190217.html",
    noticeDate: "2026-12-18",
    scope: "可再生能源合成氨项目；监测数据按方法学要求与全国碳市场管理平台联网，具体适用条件以原文为准。",
  },
  {
    id: "ccer-04-002-v01",
    code: "CCER-04-002-V01",
    name: "农林剩余物气化制甲醇",
    fields: [4, 5],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 可再生能源合成氨（CCER—04—001—V01）》等5项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202612/t20261218_1190217.html",
    noticeDate: "2026-12-18",
    scope: "农林剩余物气化制甲醇项目；具体适用条件与核算边界以官网原文为准。",
  },
  {
    id: "ccer-04-003-v01",
    code: "CCER-04-003-V01",
    name: "农林剩余物气化耦合绿氢制甲醇",
    fields: [4, 5],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 可再生能源合成氨（CCER—04—001—V01）》等5项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202612/t20261218_1190217.html",
    noticeDate: "2026-12-18",
    scope: "农林剩余物气化耦合绿氢制甲醇项目；具体适用条件与核算边界以官网原文为准。",
  },
  {
    id: "ccer-04-004-v01",
    code: "CCER-04-004-V01",
    name: "利用废弃油脂生产烃基生物柴油作为燃料使用",
    fields: [4, 5],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 可再生能源合成氨（CCER—04—001—V01）》等5项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202612/t20261218_1190217.html",
    noticeDate: "2026-12-18",
    scope: "利用废弃油脂生产烃基生物柴油并作为燃料使用的项目；具体适用条件以官网原文为准。",
  },
  {
    id: "ccer-04-005-v01",
    code: "CCER-04-005-V01",
    name: "利用废弃油脂生产酯基生物柴油作为燃料使用",
    fields: [4, 5],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 可再生能源合成氨（CCER—04—001—V01）》等5项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202612/t20261218_1190217.html",
    noticeDate: "2026-12-18",
    scope: "利用废弃油脂生产酯基生物柴油并作为燃料使用的项目；具体适用条件以官网原文为准。",
  },
  {
    id: "ccer-05-001-v01",
    code: "CCER-05-001-V01",
    name: "低值废塑料化学再生",
    fields: [5, 13],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 低值废塑料化学再生（CCER—05—001—V01）》等2项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202612/t20261221_1190251.html",
    noticeDate: "2026-12-21",
    scope: "低值废塑料化学再生项目；具体适用条件、核算边界与监测要求以官网原文为准。",
  },
  {
    id: "ccer-06-001-v01",
    code: "CCER-06-001-V01",
    name: "既有公共建筑围护结构与供暖通风空调系统能效提升",
    fields: [6, 3],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 既有公共建筑围护结构与供暖通风空调系统能效提升（CCER—06—001—V01）》的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202512/t20251223_1138457.html",
    noticeDate: "2025-12-23",
    scope: "对办公、旅馆、商场、文教、医疗、观演、交通、体育、博览等既有公共建筑实施围护结构改造、门窗/幕墙更换、冷热源与空调机组更换等节能改造的项目；具体适用条件以原文为准。",
  },
  {
    id: "ccer-07-001-v01",
    code: "CCER-07-001-V01",
    name: "公路隧道照明系统节能",
    fields: [7, 3],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 公路隧道照明系统节能（CCER—07—001—V01）》的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202501/t20250103_1099966.html",
    noticeDate: "2025-01-03",
    scope: "适用于新改建或在役公路隧道的照明系统节能，采用初始光效不小于 150 lm/W 的高光效隧道照明灯具并可选配智能照明控制系统，项目监测数据应与全国碳市场管理平台联网。",
  },
  {
    id: "ccer-08-001-v01",
    code: "CCER-08-001-V01",
    name: "矿山运输用车电动化",
    fields: [8, 7],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 矿山运输用车电动化（CCER—08—001—V01）》的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202612/t20261218_1190159.html",
    noticeDate: "2026-12-18",
    scope: "矿山运输用车电动化项目；具体适用条件、边界与监测要求以官网原文为准。",
  },
  {
    id: "ccer-10-001-v01",
    code: "CCER-10-001-V01",
    name: "甲烷体积浓度低于 8% 的煤矿低浓度瓦斯和风排瓦斯利用",
    fields: [10],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 甲烷体积浓度低于 8% 的煤矿低浓度瓦斯和风排瓦斯利用（CCER—10—001—V01）》的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202501/t20250103_1099965.html",
    noticeDate: "2025-01-03",
    scope: "对甲烷体积浓度低于 8% 的煤矿低浓度瓦斯和风排瓦斯采用无焰氧化技术分解销毁，并利用分解热能发电、供热等的项目；不适用于人为稀释后的瓦斯或浓度不低于 8% 的瓦斯利用项目；免予额外性论证。",
  },
  {
    id: "ccer-10-002-v01",
    code: "CCER-10-002-V01",
    name: "海上油田伴生气回收利用",
    fields: [10],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 海上油田伴生气回收利用（CCER—10—002—V01）》等3项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202511/t20251121_1134574.html",
    noticeDate: "2025-11-21",
    scope: "回收海上油田伴生气并用于生产管输天然气、液化天然气、压缩天然气、液化石油气等产品；要求项目获得批复前生产设施与陆地之间无海底输气管道。",
  },
  {
    id: "ccer-10-003-v01",
    code: "CCER-10-003-V01",
    name: "陆上气田试气放喷气回收利用",
    fields: [10],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 海上油田伴生气回收利用（CCER—10—002—V01）》等3项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202511/t20251121_1134574.html",
    noticeDate: "2025-11-21",
    scope: "适用于常规天然气井、页岩气井和致密气井的试气放喷阶段，回收的放喷气处理为管输天然气、压缩天然气、液化天然气等产品的项目。",
  },
  {
    id: "ccer-10-004-v01",
    code: "CCER-10-004-V01",
    name: "陆上油田低气量伴生气回收利用",
    fields: [10],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 海上油田伴生气回收利用（CCER—10—002—V01）》等3项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202511/t20251121_1134574.html",
    noticeDate: "2025-11-21",
    scope: "适用于陆上油田产生的伴生气，且同一站场内伴生气处理系统设计总规模小于 3 万立方米/天的项目；回收的伴生气用于生产管输天然气、液化天然气、压缩天然气、液化石油气、稳定轻烃、混烃等产品。",
  },
  {
    id: "ccer-11-001-v01",
    code: "CCER-11-001-V01",
    name: "电气设备六氟化硫回收和净化",
    fields: [11],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 可再生能源电解水制氢（CCER—01—004—V01）》等2项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202512/t20251226_1139056.html",
    noticeDate: "2025-12-26",
    scope: "适用于电网、发电、交通运输领域的 66 千伏及以上电压等级电气设备，在退役、检修时对排放的六氟化硫气体进行回收净化，并将回收净化后的气体回用的项目。",
  },
  {
    id: "ccer-12-001-v01",
    code: "CCER-12-001-V01",
    name: "厨余垃圾集中厌氧处理沼气工程",
    fields: [13],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 低值废塑料化学再生（CCER—05—001—V01）》等2项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202612/t20261221_1190251.html",
    noticeDate: "2026-12-21",
    scope: "厨余垃圾集中厌氧处理沼气工程；具体适用条件、核算边界与监测要求以官网原文为准。",
  },
  {
    id: "ccer-15-001-v01",
    code: "CCER-15-001-V01",
    name: "规模化猪场粪污沼气回收利用工程",
    fields: [15],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 规模化猪场粪污沼气回收利用工程（CCER—15—001—V01）》等2项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202512/t20251217_1138026.html",
    noticeDate: "2025-12-17",
    scope: "适用于使用厌氧消化反应器处理规模化猪场粪污，并对所产生的沼气进行回收利用的项目。",
  },
  {
    id: "ccer-15-002-v01",
    code: "CCER-15-002-V01",
    name: "农业废弃物集中处理工程",
    fields: [15],
    noticeTitle: "关于发布《温室气体自愿减排项目方法学 规模化猪场粪污沼气回收利用工程（CCER—15—001—V01）》等2项方法学的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202512/t20251217_1138026.html",
    noticeDate: "2025-12-17",
    scope: "适用于将畜禽粪污、作物秸秆、尾菜等农业废弃物通过厌氧消化反应器处理，并对所产生的沼气进行发电、供应沼气或生产生物天然气等的项目。",
  },
];

export function methodologiesForField(fieldId: number | null): CcerMethodology[] {
  if (fieldId === null) return [];
  return CCER_METHODOLOGIES.filter((method) => method.fields.includes(fieldId));
}

// 《管理办法》第 4.3.2.1 条：申请登记的 CCER 项目应当具备的条件。
export const PROJECT_CONDITIONS: ConditionDef[] = [
  {
    id: "reg-real",
    title: "具备真实性、唯一性和额外性",
    detail: "项目及减排量真实发生；唯一性指项目未参与其他国内外温室气体减排交易机制，不存在项目重复认定或减排量重复计算；同时应满足方法学规定的额外性要求。",
    source: "manual",
  },
  {
    id: "reg-field",
    title: "属于生态环境部发布的项目方法学支持领域",
    detail: "申请登记的项目必须属于生态环境部已发布方法学支持的领域；尚未发布方法学的领域暂不能申请登记。",
    source: "auto",
    auto: "field",
  },
  {
    id: "reg-date",
    title: "于 2012 年 11 月 8 日之后开工建设",
    detail: "该日期为《暂行办法》印发实施的时间，也是我国自愿减排交易机制建立的时间；此前开工建设的项目未考虑自愿减排交易政策激励，不具有 CCER 项目所必需的额外性。",
    source: "auto",
    auto: "start-date",
  },
  {
    id: "reg-other",
    title: "符合生态环境部规定的其他条件",
    detail: "包括申请主体应为中国境内依法成立的法人和其他组织，项目符合法律法规、国家政策和行业发展要求，温室气体种类属于 CO₂、CH₄、N₂O、PFCs、HFCs、SF₆、NF₃ 等规定范围等。",
    source: "manual",
  },
  {
    id: "reg-duty",
    title: "不属于法律法规、国家政策规定有温室气体减排义务的项目",
    detail: "该类项目减排是国家强制要求的，并非项目业主自愿开发，因而不具备 CCER 项目所需的额外性。",
    source: "manual",
  },
  {
    id: "reg-quota",
    title: "不属于纳入全国和地方碳排放权交易市场配额管理的项目",
    detail: "纳入强制碳排放权交易配额管理的项目，其减排同样属于强制要求，不得再申请 CCER 登记。",
    source: "manual",
  },
];

// 《管理办法》第 4.3.2.2 条：申请登记的 CCER 项目减排量应当具备的条件。
export const REDUCTION_CONDITIONS: ConditionDef[] = [
  {
    id: "red-conservative",
    title: "符合保守性原则",
    detail: "缺少有效技术手段或技术规范、存在不确定性而难以精准判断相关参数和技术路径时，应采用保守方式估计、取值，确保项目减排量不被过高计算。",
    source: "manual",
  },
  {
    id: "red-method",
    title: "符合生态环境部发布的项目方法学",
    detail: "减排量应依据生态环境部新发布的方法学开发得到，而非依据此前国家发展改革委发布的 CCER 项目方法学。",
    source: "auto",
    auto: "method",
  },
  {
    id: "red-time",
    title: "产生于 2020 年 9 月 22 日之后",
    detail: "2020 年 9 月 22 日我国提出碳达峰碳中和目标；自愿减排交易市场以服务双碳目标为根本目的，因此支持该目标提出后产生的减排量。",
    source: "auto",
    auto: "reduction-date",
  },
  {
    id: "red-window",
    title: "在可申请项目减排量登记的时间期限内",
    detail: "项目业主可以分期申请减排量登记，每期申请登记的减排量产生时间应当在其申请登记之日前五年内。",
    source: "auto",
    auto: "window",
  },
  {
    id: "red-other",
    title: "符合生态环境部规定的其他条件",
    detail: "包括监测数据按方法学要求联网、监测记录与台账保存、核查要求等，具体以方法学和主管部门规定为准。",
    source: "manual",
  },
];

export type FlowRecordField = {
  key: string;
  label: string;
  type: "date" | "text" | "textarea";
  placeholder?: string;
};

export type CcerFlowStep = {
  id: string;
  no: number;
  phaseNo: string;
  phaseTitle: string;
  title: string;
  railTitle: string;
  basis: string;
  summary: string;
  timeframe?: string;
  deliverables?: string[];
  keyPoints: string[];
  checklist: string[];
  recordFields?: FlowRecordField[];
};

export const FLOW_STEPS: CcerFlowStep[] = [
  {
    id: "prep",
    no: 1,
    phaseNo: "一",
    phaseTitle: "前期准备与项目设计",
    title: "项目前期准备",
    railTitle: "项目前期准备",
    basis: "《管理办法》4.3.2 项目准入资格 · 教材 4.6.1 项目前期准备",
    summary: "完成可行性研究报告、项目初设、环评等材料编制及政府部门备案批复，并在其中体现项目额外性；先判断项目所属领域与准入条件，确认能否开展。",
    deliverables: ["可行性研究报告", "项目初步设计", "环境影响评价及备案/批复文件", "准入判断结论"],
    keyPoints: [
      "在可行性研究报告和项目初设中体现额外性：a. 突出减排是项目建设的唯一目的；b. 通过内部收益率等财务指标论证，不考虑减排收益时存在财务运行障碍；c. 财务论证存在困难时，可定性说明没有 CCER 支持将面临投资/融资障碍、技术障碍。",
      "同步完成项目初步设计、环境影响评价等材料的编制及政府部门备案批复。",
      "在正式投入前期费用前，先用下方准入判断核对：16 个专业领域、申请登记项目的 6 项条件、申请登记减排量的 5 项条件。",
      "申请主体应为中国境内依法成立的法人和其他组织；交易主体可以是符合国家有关规定的法人、其他组织和自然人。",
    ],
    checklist: [
      "已编制可行性研究报告、项目初设、环评等前期材料",
      "已在可研/初设中体现项目额外性（减排目的、财务指标或定性论证）",
      "已完成相关政府部门备案/批复",
      "已完成下方所属领域选择与准入判断",
    ],
  },
  {
    id: "pdd",
    no: 2,
    phaseNo: "一",
    phaseTitle: "前期准备与项目设计",
    title: "项目设计文件编制",
    railTitle: "方法学与设计文件",
    basis: "《管理办法》· 教材 4.6.2 项目设计文件编制",
    summary: "识别项目开工时间、减排量产生时间和禁止性情形，选择适用方法学，按生态环境部规定模板编制项目设计文件（PDD）。可由业主自行编制，也可委托第三方机构编制。",
    deliverables: ["方法学选择与适用性核对", "方法学原文与分析指南", "项目设计文件（PDD）及支撑材料"],
    keyPoints: [
      "第 2 步按项目类别套用生态环境部《温室气体自愿减排项目设计与实施指南》模板：林业和其他碳汇类（领域 14）用附 4《林业和其他碳汇类型》PDD 模板，避免、减少排放类（其他领域）用附 3《避免、减少排放类项目》PDD 模板，逐节填写并导出 Word 草稿。",
      "主要内容包括 8 个部分：项目活动概述、方法学适用性分析、基准线情景和项目边界识别、额外性论证、减排量计算、项目监测计划、项目计入期、项目环境影响分析。",
      "项目设计文件所涉数据和信息的原始记录、管理台账，应当在该项目最后一期减排量登记后至少保存十年。",
      "造林碳汇（CCER-14-001-V02）继续使用本平台原有的 PDD 逐节填写（按 Word 模板）、碳层划分与 40 年减排量计算工具；其他方法学在对应模板中填写，方法学原文另有要求的从其规定。",
    ],
    checklist: [
      "已选定适用方法学并逐条核对方法学适用条件",
      "已从生态环境部官网下载方法学原文并形成分析指南",
      "已按生态环境部模板编制项目设计文件（PDD）",
      "已整理权属、开工、土地/资源、监测凭证等支撑材料",
    ],
    recordFields: [
      { key: "method", label: "采用的方法学（名称/编号/版本）", type: "text", placeholder: "例如：CCER-14-001-V02 造林碳汇" },
      { key: "pddDate", label: "PDD 完成日期", type: "date" },
      { key: "pddVersion", label: "PDD 版本 / 编制单位", type: "text", placeholder: "例如：V1.0 / 自行编制" },
    ],
  },
  {
    id: "publicity",
    no: 3,
    phaseNo: "二",
    phaseTitle: "项目审定与登记",
    title: "项目公示",
    railTitle: "项目公示",
    basis: "《管理办法》· 教材 4.6.3 项目公示",
    timeframe: "20 个工作日",
    summary: "项目业主申请项目登记前，应当通过注册登记系统公示项目设计文件，并同时公示其委托的审定与核查机构名称；公示期为 20 个工作日。",
    deliverables: ["注册登记系统公示记录", "公众意见处理说明"],
    keyPoints: [
      "公示内容：项目设计文件，以及项目业主委托的审定与核查机构名称。",
      "项目业主对公示材料的真实性、完整性和有效性负责。",
      "公示期间，公众可以通过注册登记系统提出意见；收到的意见应在后续审定、登记环节作出说明或处理。",
    ],
    checklist: [
      "已在注册登记系统提交项目设计文件公示",
      "已同步公示委托的审定与核查机构名称",
      "已处理公示期间收到的公众意见",
    ],
    recordFields: [
      { key: "start", label: "公示开始日期", type: "date" },
      { key: "end", label: "公示结束日期（20 个工作日）", type: "date" },
      { key: "org", label: "公示的审定与核查机构", type: "text" },
    ],
  },
  {
    id: "validation",
    no: 4,
    phaseNo: "二",
    phaseTitle: "项目审定与登记",
    title: "项目审定",
    railTitle: "项目审定",
    basis: "《管理办法》· 《审定与核查规则》· 教材 4.6.4 项目审定",
    timeframe: "原则上不超过 100 天",
    summary: "审定与核查机构对申请登记的项目进行审定，出具项目审定报告，上传注册登记系统，同时向社会公开。",
    deliverables: ["审定委托合同", "文件评审与现场评审记录", "项目审定报告"],
    keyPoints: [
      "审定事项：① 是否符合相关法律法规、国家政策；② 是否属于生态环境部发布的项目方法学支持领域；③ 项目方法学的选择和使用是否得当；④ 是否具备真实性、唯一性和额外性；⑤ 是否符合可持续发展要求，是否对可持续发展各方面产生不利影响。",
      "程序：提出审定委托 → 签订委托合同 → 审定策划（制定审定方案、组建审定组）→ 文件评审 → 现场评审 → 整改要求和观察项 → 编写审定报告 → 复核 → 决定与签发 → 记录保存。",
      "审定组至少由两名专职人员组成，其中至少一人具备相应行业领域专业能力，且不得与项目存在利益关系。",
      "现场评审：现场（场所、样地）数量不超过五个的全部覆盖；超过五个的按规定抽样，且数量不少于五个（方法学另有规定的从其规定）。",
      "时限：自公示项目设计文件之日起至出具审定报告之日止，原则上不超过 100 天（业主未及时提交资料、未按规定整改等导致的延长不计入）。",
      "记录保存：自出具审定报告之日起保存至少十年。",
    ],
    checklist: [
      "已选择审定与核查机构并签订委托合同",
      "已提交项目设计文件及支撑材料",
      "已完成文件评审与现场评审",
      "已完成整改并取得项目审定报告",
    ],
    recordFields: [
      { key: "org", label: "审定与核查机构", type: "text" },
      { key: "start", label: "委托日期", type: "date" },
      { key: "reportDate", label: "审定报告日期", type: "date" },
      { key: "reportNo", label: "审定报告编号", type: "text" },
    ],
  },
  {
    id: "registration",
    no: 5,
    phaseNo: "二",
    phaseTitle: "项目审定与登记",
    title: "项目登记",
    railTitle: "项目登记",
    basis: "《管理办法》· 教材 4.6.5 项目登记",
    timeframe: "15 个工作日内审核登记",
    summary: "审定报告出具后，项目业主向注册登记机构申请项目登记；注册登记机构对材料完整性、规范性审核，15 个工作日内对审核通过的项目予以登记并公开。",
    deliverables: ["项目登记申请表", "项目设计文件与审定报告", "真实性、完整性、有效性承诺书", "项目登记结果"],
    keyPoints: [
      "提交材料：项目申请表，审定与核查机构上传的项目设计文件、项目审定报告，并附对项目唯一性以及所提供材料真实性、完整性、有效性负责的承诺书。",
      "注册登记机构在收到申请材料之日起 15 个工作日内对审核通过的项目进行登记，并向社会公开项目登记情况及项目业主提交的全部材料。",
      "申请材料不完整、不规范的，不予登记，并告知项目业主。",
      "已登记项目出现项目业主主体灭失、项目不再存在等情形，经核实后注销并公开；注销后不得再次申请登记。",
    ],
    checklist: [
      "已提交项目登记申请表、PDD、审定报告及承诺书",
      "已收到注册登记机构审核通过通知",
      "已取得项目登记并核对公开信息",
    ],
    recordFields: [
      { key: "applyDate", label: "申请日期", type: "date" },
      { key: "regDate", label: "登记日期", type: "date" },
      { key: "regNo", label: "项目登记编号", type: "text" },
    ],
  },
  {
    id: "monitor",
    no: 6,
    phaseNo: "三",
    phaseTitle: "实施与减排量管理",
    title: "项目实施、监测与减排量核算",
    railTitle: "监测与核算",
    basis: "《管理办法》· 教材 4.6.6 项目实施、监测与减排量核算",
    summary: "按方法学及相关技术规范实施项目、开展日常监测，编制减排量核算报告（监测报告），确保项目减排量可测量、可追溯、可核查。",
    deliverables: ["监测计划与监测记录", "原始记录和管理台账", "减排量核算报告"],
    keyPoints: [
      "减排量核算报告（监测报告）通常包括项目实施情况、温室气体减排量核算结果等内容；注意与审定与核查机构编写的核查报告区分。",
      "项目设计文件所涉数据和信息的原始记录、管理台账，应当在最后一期减排量登记后至少保存十年。",
      "项目业主应加强日常监测，确保项目减排量数据可测量、可追溯、可核查；鼓励采用信息化、智能化手段管理数据。",
      "方法学要求监测数据与全国碳市场管理平台联网的，应在完成联网后产生减排量；监测报告模板以生态环境部最新发布版本为准。",
    ],
    checklist: [
      "已制定并执行监测计划",
      "已完整保存原始记录与数据管理台账",
      "已按方法学要求完成监测数据联网与质量控制",
      "已编制减排量核算报告（监测报告）",
    ],
    recordFields: [
      { key: "period", label: "核算期", type: "text", placeholder: "例如：2026-01-01 至 2026-12-31" },
      { key: "reportDate", label: "核算报告日期", type: "date" },
      { key: "amount", label: "核算减排量（tCO₂e）", type: "text" },
    ],
  },
  {
    id: "reduction-publicity",
    no: 7,
    phaseNo: "三",
    phaseTitle: "实施与减排量管理",
    title: "项目减排量公示",
    railTitle: "减排量公示",
    basis: "《管理办法》· 教材 4.6.7 项目减排量公示",
    timeframe: "20 个工作日",
    summary: "项目业主申请减排量登记前，应当通过注册登记系统对减排量核算报告及其委托的审定与核查机构名称进行为期 20 个工作日的公示。",
    deliverables: ["减排量核算报告公示记录", "公众意见处理说明"],
    keyPoints: [
      "公示内容：减排量核算报告、委托的审定与核查机构名称。",
      "项目业主对公示材料及信息的真实性、完整性和有效性负责。",
      "公示期间，公众可以通过注册登记系统提出意见。",
    ],
    checklist: [
      "已提交减排量核算报告公示",
      "已同步公示委托的审定与核查机构名称",
      "已处理公示期间收到的公众意见",
    ],
    recordFields: [
      { key: "start", label: "公示开始日期", type: "date" },
      { key: "end", label: "公示结束日期（20 个工作日）", type: "date" },
      { key: "org", label: "公示的审定与核查机构", type: "text" },
    ],
  },
  {
    id: "verification",
    no: 8,
    phaseNo: "三",
    phaseTitle: "实施与减排量管理",
    title: "项目减排量核查",
    railTitle: "减排量核查",
    basis: "《管理办法》· 《审定与核查规则》· 教材 4.6.8 项目减排量核查",
    timeframe: "原则上不超过 100 天",
    summary: "审定与核查机构对减排量核算报告进行核查，出具减排量核查报告，上传注册登记系统，同时向社会公开；同一个项目不得由同一机构既审定又核查。",
    deliverables: ["核查委托合同", "文件评审与现场评审记录", "减排量核查报告"],
    keyPoints: [
      "核查事项：① 是否符合项目方法学等相关技术规范要求；② 项目是否按照项目设计文件实施；③ 减排量核算是否符合保守性原则。",
      "核查程序与审定一致：提出核查委托 → 签订委托合同 → 核查策划（制定核查方案、组建核查组）→ 文件评审 → 现场评审 → 整改要求和观察项 → 编写核查报告 → 复核 → 决定与签发 → 记录保存。",
      "核查组至少由两名专职人员组成，其中至少一人具备相应行业领域专业能力，且不得与项目存在利益关系。",
      "现场评审数量不超过五个的全部覆盖；超过五个的按规定抽样，且数量不少于五个。核查时限原则上不超过 100 天。",
      "审定与核查机构不得对同一个项目既进行审定又进行核查；记录保存至该项目最后一期减排量登记后不少于十年。",
    ],
    checklist: [
      "已委托审定与核查机构（不得与审定机构相同）",
      "已完成文件评审与现场评审",
      "已完成整改并取得减排量核查报告",
    ],
    recordFields: [
      { key: "org", label: "核查机构", type: "text" },
      { key: "reportDate", label: "核查报告日期", type: "date" },
      { key: "amount", label: "核查减排量（tCO₂e）", type: "text" },
    ],
  },
  {
    id: "reduction-registration",
    no: 9,
    phaseNo: "三",
    phaseTitle: "实施与减排量管理",
    title: "项目减排量登记",
    railTitle: "减排量登记",
    basis: "《管理办法》· 教材 4.6.9 项目减排量登记",
    timeframe: "15 个工作日内审核登记",
    summary: "项目业主向注册登记机构申请减排量登记，申请登记的减排量应当与核查报告确定的减排量一致；审核通过后 15 个工作日内登记并公开。",
    deliverables: ["减排量登记申请表", "核算报告与核查报告", "承诺书", "减排量登记结果"],
    keyPoints: [
      "提交材料：减排量登记申请表、审定与核查机构上传的减排量核算报告和减排量核查报告，并附对核算报告真实性、完整性、有效性负责的承诺书。",
      "注册登记机构对材料完整性、规范性审核，在收到申请材料之日起 15 个工作日内对审核通过的减排量进行登记，并公开登记情况及提交的全部材料。",
      "申请登记的减排量应当与减排量核查报告确定的减排量一致；材料不完整、不规范的不予登记并告知。",
    ],
    checklist: [
      "已提交减排量登记申请表、核算报告、核查报告及承诺书",
      "已核对申请登记的减排量与核查报告一致",
      "已取得减排量登记并核对公开信息",
    ],
    recordFields: [
      { key: "applyDate", label: "申请日期", type: "date" },
      { key: "regDate", label: "登记日期", type: "date" },
      { key: "amount", label: "登记减排量（tCO₂e）", type: "text" },
    ],
  },
  {
    id: "trading",
    no: 10,
    phaseNo: "三",
    phaseTitle: "实施与减排量管理",
    title: "项目减排量交易",
    railTitle: "减排量交易",
    basis: "《管理办法》· 教材 4.6.10 项目减排量交易",
    summary: "CCER 项目减排量可依法依规用于抵销碳排放权交易市场配额清缴、大型活动碳中和、抵销企业温室气体排放等；交易主体应在注册登记系统和交易系统开户。",
    deliverables: ["交易账户", "交易凭证与结算记录"],
    keyPoints: [
      "用途：可用于抵销全国和地方碳排放权交易市场配额清缴，可用于大型活动碳中和、抵销企业温室气体排放；鼓励用于公益目的自愿注销。",
      "抵销比例：重点排放单位每年使用 CCER 抵销配额清缴的比例不得超过应清缴碳排放配额的 5%（依据《碳排放权交易管理办法（试行）》等规定，具体以最新政策为准）。",
      "交易主体：符合国家有关规定的法人、其他组织和自然人，应当在注册登记系统和交易系统开户。",
      "交易方式：可以采取挂牌协议、大宗协议、单向竞价及其他符合规定的交易方式。",
      "注册登记机构根据交易机构提供的成交结果，通过注册登记系统为交易主体及时变更 CCER 持有数量和持有状态；违规交易可被采取限制交易措施。",
    ],
    checklist: [
      "已在注册登记系统和交易系统开户",
      "已确定交易方式、数量与价格",
      "已完成交易并核对持有数量与状态",
      "已保存交易凭证与结算记录",
    ],
    recordFields: [
      { key: "way", label: "交易方式", type: "text", placeholder: "挂牌协议 / 大宗协议 / 单向竞价 / 其他" },
      { key: "amount", label: "成交量（tCO₂e）", type: "text" },
      { key: "price", label: "成交价（元 / tCO₂e）", type: "text" },
      { key: "date", label: "成交日期", type: "date" },
      { key: "note", label: "交易对手与备注", type: "textarea" },
    ],
  },
];

export const FLOW_PHASES = [
  { no: "一", title: "前期准备与项目设计", steps: [1, 2] },
  { no: "二", title: "审定与登记", steps: [3, 4, 5] },
  { no: "三", title: "实施与减排量管理", steps: [6, 7, 8, 9, 10] },
];
