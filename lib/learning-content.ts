export type Lesson = {
  day: number;
  stage: number;
  title: string;
  concept: string;
  practice: string;
  selfCheck: string;
  answer: string;
  workbook: string;
  duration: string;
  resource: { title: string; url: string };
};

export const learningStages = [
  { id: 1, days: "01-07", title: "建立核算框架", detail: "先把目标、气体、范围和边界讲清楚。" },
  { id: 2, days: "08-14", title: "收集数据与因子", detail: "让每个数字都有单位、来源和证据。" },
  { id: 3, days: "15-21", title: "完成排放计算", detail: "掌握范围一二三、计算公式和不确定性。" },
  { id: 4, days: "22-28", title: "形成报告与行动", detail: "从质控、热点分析走到报告和汇报。" },
  { id: 5, days: "29-30", title: "综合实训", detail: "复盘完整案例，再独立完成迷你盘查。" },
];

const standardUrl = "https://std.samr.gov.cn/gb/search/gbDetailed?id=473EBB99D6C3455EE06397BE0A0ABB9A";
const factorUrl = "https://www.mee.gov.cn/ywgz/ydqhbh/wsqtkz/202603/t20260301_1145117.shtml";
const corporateUrl = "https://ghgprotocol.org/corporate-standard";
const scope2Url = "https://ghgprotocol.org/scope-2-guidance";
const ipccUrl = "https://www.ipcc-nggip.iges.or.jp/public/2019rf/";
const marketUrl = "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202602/t20260209_1143900.html";

export const lessons: Lesson[] = [
  {
    day: 1, stage: 1, title: "先分清碳达峰与碳中和",
    concept: "碳达峰关注排放总量由增转降的拐点，碳中和关注剩余排放与清除、抵销之间实现平衡。企业盘查的第一步不是写承诺，而是摸清排放家底。",
    practice: "写下你想核算的企业、年度和核算目的，并判断它属于自愿盘查、客户披露还是强制履约。",
    selfCheck: "企业承诺碳中和，是否等于当前排放已经为零？", answer: "不是。碳中和仍可能存在残余排放，但必须说明减排、清除或抵销的边界和质量。",
    workbook: "Word：使用说明；Excel：00_开始这里", duration: "15 分钟",
    resource: { title: "“十五五”碳达峰行动方案", url: "https://www.mee.gov.cn/zcwj/gwywj/202607/t20260714_1161655.shtml" },
  },
  {
    day: 2, stage: 1, title: "认识七类主要温室气体",
    concept: "企业清单不能只盯住二氧化碳。甲烷、氧化亚氮、含氟气体等需要通过全球增温潜势换算为二氧化碳当量。",
    practice: "检查企业是否有燃料燃烧、制冷设备、灭火器或工业过程，并标出可能涉及的气体。",
    selfCheck: "制冷剂泄漏属于能源消耗吗？", answer: "通常不是能源消耗，而是范围一中的逸散排放。",
    workbook: "Excel：02_边界与排放源、05_范围1_过程逸散", duration: "15 分钟",
    resource: { title: "GHG Protocol 企业标准", url: corporateUrl },
  },
  {
    day: 3, stage: 1, title: "会用 CO2e 与 GWP",
    concept: "CO2e 是把不同温室气体按 GWP 换算到同一量纲。GWP 必须注明采用的评估报告版本，不能混用。",
    practice: "用“泄漏量 × GWP”写出一条制冷剂排放公式，并标注质量单位。",
    selfCheck: "50 kg 制冷剂能直接写成 50 kgCO2e 吗？", answer: "不能。必须乘以该制冷剂在选定 GWP 版本中的系数。",
    workbook: "Excel：03_因子与单位、10_公式目录", duration: "20 分钟",
    resource: { title: "IPCC 2019 精细化指南", url: ipccUrl },
  },
  {
    day: 4, stage: 1, title: "一次分清范围一、二、三",
    concept: "范围一是企业控制的直接排放，范围二是购入能源产生的间接排放，范围三是价值链其他间接排放。三类范围是管理分类，不直接等同于中国合规边界。",
    practice: "把锅炉天然气、外购电力、员工差旅、供应商运输分别放入对应范围。",
    selfCheck: "外购电力是企业厂区外发电，为什么仍要核算？", answer: "因为企业消费了这部分能源，按范围二披露其间接排放。",
    workbook: "Excel：02_边界与排放源", duration: "15 分钟",
    resource: { title: "GHG Protocol 企业标准", url: corporateUrl },
  },
  {
    day: 5, stage: 1, title: "明确核算对象和目的",
    concept: "组织年度盘查、产品碳足迹和全国碳市场履约是不同任务。对象不同，边界、公式、因子和报告要求都会改变。",
    practice: "为你的练习项目写一句口径：本次核算对象、报告年度、组织范围和用途。",
    selfCheck: "通用组织核算模板能否直接替代钢铁行业履约报告？", answer: "不能。履约报告必须遵循适用行业和年度技术规范。",
    workbook: "Excel：01_核算设置", duration: "15 分钟",
    resource: { title: "2026 年全国碳市场工作通知", url: marketUrl },
  },
  {
    day: 6, stage: 1, title: "划定组织边界",
    concept: "常见方法包括运营控制、财务控制和股权比例法。选定方法后，要把总部、工厂、仓库、租赁场所等逐一判断。",
    practice: "列出企业所有场所及控制关系，选择运营控制法并写出纳入或排除理由。",
    selfCheck: "租赁场所一定排除在组织边界外吗？", answer: "不一定，要根据控制方式、租赁安排和采用的核算规则判断。",
    workbook: "Excel：02_边界与排放源；Word：组织边界章节", duration: "20 分钟",
    resource: { title: "GB/T 32150-2025", url: standardUrl },
  },
  {
    day: 7, stage: 1, title: "形成排放源总清单",
    concept: "排放源清单是数据收集、因子匹配和证据管理的骨架。未纳入事项也要记录原因，不能悄悄消失。",
    practice: "至少列出 8 个排放源，填写场所、设施、范围、气体、数据来源和是否纳入。",
    selfCheck: "暂时没有数据的排放源能否从清单删除？", answer: "不能。应保留并标记为缺失、待补或未核算。",
    workbook: "Excel：02_边界与排放源", duration: "25 分钟",
    resource: { title: "GB/T 32150-2025", url: standardUrl },
  },
  {
    day: 8, stage: 2, title: "理解活动数据",
    concept: "活动数据是引起排放的可计量活动，例如燃料用量、购电量、制冷剂补充量和运输里程。",
    practice: "为每个排放源写出活动数据名称、单位、频率、责任部门和原始凭证。",
    selfCheck: "财务金额能否直接代替天然气用量？", answer: "优先使用物理量；只有适用方法允许且无法取得物理量时，才考虑支出法并说明限制。",
    workbook: "Excel：04_范围1_燃烧至07_范围3_可选", duration: "20 分钟",
    resource: { title: "国家排放因子库第二版", url: factorUrl },
  },
  {
    day: 9, stage: 2, title: "建立证据链",
    concept: "每条活动数据应能追溯到发票、仪表、台账、合同或业务系统，并通过证据编号与计算明细关联。",
    practice: "给三张模拟凭证编号，记录日期、归属期间、保管人和对应排放源。",
    selfCheck: "只有汇总数字、没有原始凭证，是否足够支撑核查？", answer: "通常不够。需要说明汇总过程并保留可追溯的原始证据。",
    workbook: "Excel：08_证据清单", duration: "20 分钟",
    resource: { title: "GB/T 32150-2025", url: standardUrl },
  },
  {
    day: 10, stage: 2, title: "设计数据责任矩阵",
    concept: "稳定盘查依赖明确的提供人、复核人、截止日期和更新频率，而不是年末临时找数据。",
    practice: "为能源、设备、差旅、采购四类数据分别指定提供部门和复核责任。",
    selfCheck: "同一人提供并最终批准全部数据是否理想？", answer: "不理想。关键数据应有适当的职责分离和复核。",
    workbook: "Word：数据收集流程；Excel：08_证据清单", duration: "15 分钟",
    resource: { title: "GHG Protocol 企业标准", url: corporateUrl },
  },
  {
    day: 11, stage: 2, title: "先统一单位再计算",
    concept: "活动数据和因子的分子分母必须匹配。kWh 与 MWh、kg 与 t、L 与 t 的错配会造成数量级错误。",
    practice: "完成 2 MWh 到 kWh、3 t 到 kg 的换算，并记录换算系数。",
    selfCheck: "电量用 MWh、因子用 kgCO2e/kWh，能否直接相乘？", answer: "不能，应先把 MWh 换算成 kWh，或把因子换成对应单位。",
    workbook: "Excel：03_因子与单位、10_公式目录", duration: "20 分钟",
    resource: { title: "国家排放因子库第二版", url: factorUrl },
  },
  {
    day: 12, stage: 2, title: "选择并记录排放因子",
    concept: "因子选择要记录来源、年份、地区、技术代表性、单位和适用范围。正式核算不能把教学因子当成永久默认值。",
    practice: "从国家因子库查找一项因子，记录名称、数值、单位、版本和网址。",
    selfCheck: "找到数值相同的因子就一定适用吗？", answer: "不一定，还要检查地区、年份、技术和边界是否适用。",
    workbook: "Excel：03_因子与单位", duration: "25 分钟",
    resource: { title: "国家温室气体排放因子数据库", url: "https://data.ncsc.org.cn/factories/index" },
  },
  {
    day: 13, stage: 2, title: "收集固定燃烧数据",
    concept: "锅炉、窑炉和应急发电机的燃料消耗通常属于范围一固定燃烧，要注意库存变化和低位发热量口径。",
    practice: "为天然气锅炉填一条月度数据，并检查表计、账单和采购记录是否一致。",
    selfCheck: "采购量是否永远等于实际消耗量？", answer: "不一定。存在库存变化时，应按适用方法调整并保留记录。",
    workbook: "Excel：04_范围1_燃烧", duration: "20 分钟",
    resource: { title: "国家排放因子库第二版", url: factorUrl },
  },
  {
    day: 14, stage: 2, title: "收集外购能源数据",
    concept: "外购电力、热力、蒸汽和冷量通常进入范围二。要避免同一能源在总表和分表中重复计入。",
    practice: "汇总一年电费账单，并检查场所、月份、计量点和缺失月份。",
    selfCheck: "外购蒸汽可以并入购电量后统一乘电力因子吗？", answer: "不能，应使用与蒸汽或热力相匹配的活动数据和因子。",
    workbook: "Excel：06_范围2_购入能源", duration: "25 分钟",
    resource: { title: "GHG Protocol 范围二指南", url: scope2Url },
  },
  {
    day: 15, stage: 3, title: "计算移动燃烧排放",
    concept: "自有或控制车辆燃油通常属于范围一移动燃烧。要区分车辆自有、租赁和外包运输的边界。",
    practice: "用燃油升数和 kgCO2e/L 因子计算一条柴油车辆排放。",
    selfCheck: "第三方物流公司的燃油一定属于本企业范围一吗？", answer: "通常不是范围一，可能属于范围三，需结合控制和合同判断。",
    workbook: "Excel：04_范围1_燃烧、09_计算明细", duration: "20 分钟",
    resource: { title: "国家排放因子库第二版", url: factorUrl },
  },
  {
    day: 16, stage: 3, title: "计算制冷剂逸散",
    concept: "制冷剂排放常用质量平衡或补充量方法，并按选定 GWP 换算为 CO2e。设备清单和维修记录是关键证据。",
    practice: "用 50 kg R134a 教学数据完成“泄漏量 × GWP ÷ 1000”的计算。",
    selfCheck: "设备铭牌的充注容量是否等于当年实际泄漏量？", answer: "不等于。应使用适用的泄漏估算方法和维护记录。",
    workbook: "Excel：05_范围1_过程逸散", duration: "25 分钟",
    resource: { title: "IPCC 2019 精细化指南", url: ipccUrl },
  },
  {
    day: 17, stage: 3, title: "识别工业过程排放",
    concept: "原料发生化学或物理转化可能产生过程排放，不能只核算燃料和用电。具体公式通常具有行业特征。",
    practice: "判断水泥、石灰、钢铁和铝生产中哪些环节可能产生过程排放。",
    selfCheck: "生产设备用电造成的排放属于过程排放吗？", answer: "通常属于范围二购入能源排放，不等同于工业过程直接排放。",
    workbook: "Excel：05_范围1_过程逸散", duration: "20 分钟",
    resource: { title: "GB/T 32150-2025", url: standardUrl },
  },
  {
    day: 18, stage: 3, title: "筛查范围三重要类别",
    concept: "范围三有多个价值链类别。初次盘查应先做完整筛查，再按规模、影响力和数据可得性确定优先级。",
    practice: "从采购、运输、废弃物、差旅、通勤和产品使用中选出三个优先类别，并写理由。",
    selfCheck: "范围三暂不核算时能否填 0？", answer: "不能，应显示“本期未核算”并说明覆盖范围和后续计划。",
    workbook: "Excel：07_范围3_可选", duration: "25 分钟",
    resource: { title: "GHG Protocol 企业价值链标准", url: "https://ghgprotocol.org/corporate-value-chain-scope-3-standard" },
  },
  {
    day: 19, stage: 3, title: "做一次商务差旅核算",
    concept: "差旅可以按里程、交通工具、舱位或支出估算。方法越粗，越要说明不确定性和数据限制。",
    practice: "用 200,000 人公里和教学因子 0.09 kgCO2e/人公里计算差旅排放。",
    selfCheck: "机票金额上涨是否一定代表飞行排放增加？", answer: "不一定，金额受票价影响；有条件时优先使用里程、舱位和航段数据。",
    workbook: "Excel：07_范围3_可选、09_计算明细", duration: "20 分钟",
    resource: { title: "GHG Protocol 范围三计算指南", url: "https://ghgprotocol.org/scope-3-calculation-guidance-2" },
  },
  {
    day: 20, stage: 3, title: "区分所在地法与市场法",
    concept: "范围二所在地法反映电网平均排放，市场法反映符合质量标准的契约工具。两种结果应分别报告，不能相加。",
    practice: "在示例报告中写明所在地法结果，并把未启用的市场法标为“本期未核算”。",
    selfCheck: "所在地法和市场法可以加在一起作为范围二总量吗？", answer: "不可以，两者是并列口径。",
    workbook: "Excel：06_范围2_购入能源、12_结果总览", duration: "25 分钟",
    resource: { title: "GHG Protocol 范围二指南", url: scope2Url },
  },
  {
    day: 21, stage: 3, title: "理解公式与不确定性",
    concept: "最常见公式是活动数据乘排放因子。复杂场景还涉及热值、氧化率、碳含量、GWP 和不确定性传播。",
    practice: "任选一条计算记录，从结果反向追溯到活动数据、单位、因子和证据。",
    selfCheck: "小数位很多是否代表结果一定准确？", answer: "不是。精度取决于数据质量、因子适用性和方法，而不是显示的小数位。",
    workbook: "Excel：09_计算明细、10_公式目录", duration: "25 分钟",
    resource: { title: "IPCC 2019 精细化指南", url: ipccUrl },
  },
  {
    day: 22, stage: 4, title: "运行质量检查",
    concept: "质控要主动寻找缺失因子、单位错配、重复记录、日期越界、证据缺失和范围二重复计算。",
    practice: "给教学数据故意制造一个单位错误和一个重复记录，观察它们应如何被拦截。",
    selfCheck: "发现阻断错误后能否先出报告、以后再修？", answer: "不应。阻断错误必须在发布结果前关闭。",
    workbook: "Excel：11_质量检查", duration: "25 分钟",
    resource: { title: "GB/T 32150-2025", url: standardUrl },
  },
  {
    day: 23, stage: 4, title: "识别排放热点",
    concept: "热点分析回答“排放主要来自哪里”。应同时看绝对量、占比、数据质量和企业可影响程度。",
    practice: "对范围一、范围二和已核算范围三排序，找出前三个排放源。",
    selfCheck: "排放量最大的项目一定最容易减排吗？", answer: "不一定，还要考虑技术可行性、成本、控制力和时间。",
    workbook: "Excel：12_结果总览", duration: "20 分钟",
    resource: { title: "腾讯碳中和中期报告", url: "https://www.tencent.com/zh-cn/climate/" },
  },
  {
    day: 24, stage: 4, title: "选择合适的排放强度",
    concept: "强度指标用排放量除以产量、收入、面积或服务量。分母必须与业务和边界匹配，并保持跨年可比。",
    practice: "用 1,643.94 tCO2e 和 10,000 t 产品计算单位产品排放强度。",
    selfCheck: "总排放下降但强度上升是否可能？", answer: "可能，例如产量下降幅度大于总排放下降幅度。",
    workbook: "Excel：12_结果总览、13_Word_PPT发布区", duration: "20 分钟",
    resource: { title: "阿里巴巴 ESG 报告资源", url: "https://www.alibabagroup.com/en-US/esg-resource" },
  },
  {
    day: 25, stage: 4, title: "确定基准年与重算规则",
    concept: "基准年用于跟踪目标进展。并购、剥离、边界变化或方法重大调整时，可能需要按预先规定的规则重算。",
    practice: "写出一条基准年政策，说明何种变化触发重算。",
    selfCheck: "组织边界发生重大变化后仍直接比较原基准年是否可靠？", answer: "通常不可靠，应判断是否触发基准年重算。",
    workbook: "Excel：01_核算设置、14_变更记录", duration: "20 分钟",
    resource: { title: "GHG Protocol 企业标准", url: corporateUrl },
  },
  {
    day: 26, stage: 4, title: "把热点变成减排措施",
    concept: "减排建议应包含对象、基线、动作、责任人、预算、时间和预期减排量，而不是只写“加强管理”。",
    practice: "围绕外购电力、天然气和制冷剂分别写一条可执行措施。",
    selfCheck: "购买抵销是否应排在节能和能源替代之前？", answer: "通常不应。应优先避免和减少排放，再处理残余排放。",
    workbook: "Word：减排建议章节；PPT：行动计划页", duration: "25 分钟",
    resource: { title: "腾讯碳中和中期报告", url: "https://www.tencent.com/zh-cn/climate/" },
  },
  {
    day: 27, stage: 4, title: "编写 Word 正式报告",
    concept: "正式报告至少要说明主体、期间、边界、方法、排放源、数据、因子、结果、质量、限制和改进计划。",
    practice: "根据模拟器结果完成一段 150 字报告摘要，并列出三个证据附件。",
    selfCheck: "报告只有总排放量和图表是否完整？", answer: "不完整，还需要边界、方法、数据质量、排除项和限制等信息。",
    workbook: "Word：正式报告模板；Excel：13_Word_PPT发布区", duration: "30 分钟",
    resource: { title: "GB/T 32150-2025", url: standardUrl },
  },
  {
    day: 28, stage: 4, title: "制作管理层 PPT",
    concept: "管理层汇报应突出总量、结构、热点、风险和下一步行动，所有数字都应来自 Excel 发布区。",
    practice: "用“一句话结论 + 三个关键数字 + 三项行动”搭出一页汇报。",
    selfCheck: "PPT 可以为了好看而重新手算一套数字吗？", answer: "不可以，应从统一计算源提取，避免跨文件数字不一致。",
    workbook: "PPT：管理层汇报模板；Excel：13_Word_PPT发布区", duration: "25 分钟",
    resource: { title: "阿里巴巴 ESG 报告资源", url: "https://www.alibabagroup.com/en-US/esg-resource" },
  },
  {
    day: 29, stage: 5, title: "复盘完整教学案例",
    concept: "教学企业按运营控制法核算两座工厂和公司差旅，范围一 416.34、范围二所在地法 1,209.60、已核算范围三 18.00 tCO2e。",
    practice: "从总量 1,643.94 tCO2e 出发，逐层追溯到范围、排放源、活动数据、因子和证据。",
    selfCheck: "为什么范围三只有 18.00 tCO2e 不能说明企业其他价值链排放为零？", answer: "因为示例只核算了商务差旅，其他范围三类别是未核算，不是零。",
    workbook: "Excel：09_计算明细、12_结果总览、13_Word_PPT发布区", duration: "35 分钟",
    resource: { title: "国家排放因子库第二版", url: factorUrl },
  },
  {
    day: 30, stage: 5, title: "独立完成迷你盘查",
    concept: "真正上手的标准是能独立说明边界、数据、因子、公式、结果和限制，并让另一位复核人重新得到同一结果。",
    practice: "选一个小型场景，完成边界说明、五条数据、因子台账、排放计算、质控清单和报告摘要。",
    selfCheck: "怎样判断这次练习已经达到可复核？", answer: "另一位人员能依据你的数据、因子、公式和证据独立复算，并理解所有排除项。",
    workbook: "完整使用 Word、Excel、PPT 模板套件", duration: "45 分钟",
    resource: { title: "GB/T 32150-2025", url: standardUrl },
  },
];

export const competencyChecklist = [
  "能说明核算对象、期间和用途",
  "能划定组织边界并解释排除项",
  "能建立范围一二三排放源清单",
  "能收集活动数据并建立证据链",
  "能选择因子并检查单位和版本",
  "能复算排放量并处理异常值",
  "能完成结果、热点和强度分析",
  "能形成 Word 报告与 PPT 汇报",
];

export const templates = [
  {
    kind: "Word", title: "核算流程与报告模板", detail: "69 页中文流程、填写说明、检查表和正式报告结构。",
    use: "先阅读流程，最后用它形成正式报告。", href: "/templates/enterprise-ghg-process-and-report-template.docx",
  },
  {
    kind: "Excel", title: "企业核算工作底稿", detail: "15 张工作表，负责数据、因子、计算、证据、质控和发布区。",
    use: "作为唯一计算源，实操时优先填写。", href: "/templates/enterprise-ghg-accounting-workbook.xlsx",
  },
  {
    kind: "PPT", title: "核算报告汇报模板", detail: "12 页管理层汇报结构，展示总量、构成、质量和行动。",
    use: "核算完成后，从 Excel 发布区提取结论。", href: "/templates/enterprise-ghg-report-presentation.pptx",
  },
];

export type LearningResource = {
  title: string;
  source: string;
  type: string;
  summary: string;
  read: string;
  url: string;
  verifiedOn: string;
};

const verifiedOn = "2026-08-25";

export const resourceGroups: { category: string; links: LearningResource[] }[] = [
  {
    category: "当前政策与国家标准",
    links: [
      { title: "“十五五”碳达峰行动方案", source: "国务院 / 生态环境部", type: "最新政策", summary: "了解 2026 至 2030 年节能降碳、碳市场、绿电和产业转型的总体安排。", read: "先看主要目标，再看重点行业和市场化机制。", url: "https://www.mee.gov.cn/zcwj/gwywj/202607/t20260714_1161655.shtml", verifiedOn },
      { title: "GB/T 32150-2025", source: "全国标准信息公共服务平台", type: "现行标准", summary: "工业企业温室气体排放核算和报告通则，2026 年 7 月起实施。", read: "重点理解边界、排放源、量化和报告要求。", url: standardUrl, verifiedOn },
      { title: "2026 年全国碳市场工作通知", source: "生态环境部", type: "碳市场", summary: "查看发电、钢铁、水泥、铝冶炼行业的名录、数据质量、配额和清缴要求。", read: "先确认强制履约与通用组织盘查的差别。", url: marketUrl, verifiedOn },
      { title: "加强全国碳市场建设的意见", source: "中共中央办公厅 / 国务院办公厅", type: "顶层设计", summary: "理解全国碳市场扩围、总量控制和自愿减排市场的发展方向。", read: "重点看 2027 和 2030 年目标。", url: "https://www.mee.gov.cn/zcwj/zyygwj/202508/t20250825_1126119.shtml", verifiedOn },
    ],
  },
  {
    category: "核算方法与排放因子",
    links: [
      { title: "国家排放因子库第二版", source: "生态环境部", type: "官方因子", summary: "第二版新增和更新 291 个因子，因子总数扩展至 576 个。", read: "先读发布说明，再进入数据库按领域查询。", url: factorUrl, verifiedOn },
      { title: "国家温室气体排放因子数据库", source: "国家气候战略中心", type: "查询工具", summary: "按能源、工业过程等领域查询因子和来源信息。", read: "练习记录因子数值、单位、年份和适用条件。", url: "https://data.ncsc.org.cn/factories/index", verifiedOn },
      { title: "GHG Protocol 企业标准", source: "GHG Protocol", type: "国际方法", summary: "企业范围一、范围二和组织清单的国际通用框架。", read: "重点看组织边界、运营边界和基准年。", url: corporateUrl, verifiedOn },
      { title: "GHG Protocol 范围二指南", source: "GHG Protocol", type: "国际方法", summary: "学习所在地法、市场法和契约工具质量要求。", read: "重点理解两种结果为什么不能相加。", url: scope2Url, verifiedOn },
      { title: "IPCC 2006 指南与 2019 精细化", source: "IPCC TFI", type: "国际方法", summary: "覆盖能源、工业过程、农业土地和废弃物核算方法。", read: "企业学习优先看总则和与自身排放源相关的卷册。", url: "https://www.ipcc-nggip.iges.or.jp/public/2019rf/", verifiedOn },
    ],
  },
  {
    category: "碳市场与行业动态",
    links: [
      { title: "全国碳市场管理平台", source: "全国碳市场", type: "官方平台", summary: "查询全国碳市场管理、履约和相关业务入口。", read: "先确认企业是否属于重点排放单位和适用行业。", url: "https://www.cets.org.cn", verifiedOn },
      { title: "全国碳市场发展报告（2025）", source: "生态环境部", type: "行业报告", summary: "系统了解强制碳市场与自愿减排市场的制度和运行进展。", read: "重点看覆盖行业、数据质量和市场建设章节。", url: "https://www.mee.gov.cn/ywgz/ydqhbh/wsqtkz/202509/W020250927515316322073.pdf", verifiedOn },
      { title: "上海环境能源交易所", source: "上海环境能源交易所", type: "交易机构", summary: "关注全国及地方碳市场规则、公告和市场信息。", read: "用于理解交易环节，不替代核算报告规范。", url: "https://www.cneeex.com/", verifiedOn },
    ],
  },
  {
    category: "国内企业前沿实践",
    links: [
      { title: "阿里巴巴 ESG 报告资源", source: "阿里巴巴集团", type: "企业案例", summary: "可查看最新 ESG 报告、碳中和行动报告和 Scope 3+ 实践。", read: "重点拆解目标、范围、年度进展和平台型减排方法。", url: "https://www.alibabagroup.com/en-US/esg-resource", verifiedOn },
      { title: "腾讯碳中和中期报告", source: "腾讯", type: "最新企业案例", summary: "展示数据中心、绿电、园区、供应链和 AI 时代减碳进展。", read: "重点看目标进度、能源结构和跨价值链行动。", url: "https://www.tencent.com/zh-cn/climate/", verifiedOn },
      { title: "vivo 可持续发展", source: "vivo", type: "制造企业案例", summary: "了解制造企业运营减排目标、绿色产品和供应链实践。", read: "重点看运营边界、目标年份和产品生命周期行动。", url: "https://www.vivo.com.cn/vivo/sustainability", verifiedOn },
    ],
  },
  {
    category: "产品与供应链视野",
    links: [
      { title: "产品碳足迹管理体系进展报告（2026）", source: "生态环境部", type: "官方进展", summary: "了解产品碳足迹因子、标识认证、国际衔接和平台建设进展。", read: "本课程不做产品核算，但可用于理解供应链要求。", url: "https://www.mee.gov.cn/ywgz/ydqhbh/wsqtkz/202606/W020260617335466326025.pdf", verifiedOn },
      { title: "GHG Protocol 范围三标准", source: "GHG Protocol", type: "价值链方法", summary: "学习 15 类范围三排放的筛查、边界和披露原则。", read: "先做完整性筛查，再选择优先核算类别。", url: "https://ghgprotocol.org/corporate-value-chain-scope-3-standard", verifiedOn },
    ],
  },
];

export const resourceVerifiedOn = verifiedOn;
