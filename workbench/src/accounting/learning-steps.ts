const regionalPdf = "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk05/202601/W020260104720924663816.pdf";
const industrialStandard = "https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=6E4997D6B3118055931BC13C71B9A452";
const cetsNotice = "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202602/t20260209_1143900.html";
const powerUpdate = "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202606/t20260629_1160473.html";
const ghgProtocol = "https://ghgprotocol.org/sites/default/files/standards/ghg-protocol-revised.pdf";
const factorDatabase = "https://data.ncsc.org.cn/factories/index";
const qualityStandard = "https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=11800A9E56C178063933BB43464C5557";
const pdfPage = (page: number) => `${regionalPdf}#page=${page}`;

export interface LearningStep {
  id: string;
  title: string;
  summary: string;
  action: string;
  output: string;
  indicators: Array<{ label: string; source: string; url: string }>;
}

export const regionalLearningSteps: LearningStep[] = [
  { id: "boundary", title: "确定清单边界", summary: "先弄清地区、年份、气体和责任分工。", action: "写明行政区域、清单年度、温室气体种类、编制单位；市县级先核对当地要求。", output: "清单范围说明与工作分工表", indicators: [
    { label: "区域与年度", source: "指南第一章", url: pdfPage(6) },
    { label: "温室气体及源汇", source: "指南第一章", url: pdfPage(6) },
    { label: "未计算／不适用等标记", source: "指南术语", url: pdfPage(7) },
  ] },
  { id: "data", title: "建立资料与类别台账", summary: "逐类判断是否存在，列出数据来源。", action: "收集统计年鉴、能源平衡表、行业数据、土地利用资料、废弃物资料及往年清单。", output: "五领域类别清单、资料来源和缺口表", indicators: [
    { label: "数据收集方式", source: "指南第一章第三节", url: pdfPage(16) },
    { label: "关键类别优先级", source: "指南第一章第二节", url: pdfPage(10) },
    { label: "时间序列一致性", source: "指南第一章第四节", url: pdfPage(18) },
  ] },
  { id: "energy", title: "能源活动", summary: "按燃料、逸散、CO₂ 储运及电力调入调出逐类识别。", action: "按存在的能源类别收集活动水平与因子，区分直接排放和信息项。", output: "能源活动分气体、分来源结果表", indicators: [
    { label: "化石燃料燃烧", source: "指南第二章第二节", url: pdfPage(30) },
    { label: "生物质燃料燃烧", source: "指南第二章第三节", url: pdfPage(46) },
    { label: "逸散排放", source: "指南第二章第四节", url: pdfPage(49) },
    { label: "CO₂ 运输、注入与地质储存", source: "指南第二章第五节", url: pdfPage(68) },
    { label: "电力调入调出", source: "指南第二章第六节", url: pdfPage(70) },
  ] },
  { id: "industry", title: "工业生产过程和产品使用", summary: "按本地产业识别过程排放，避免与燃料燃烧重复。", action: "逐项核对矿物、化工、金属、非能源产品和含氟气体使用。", output: "工业过程与产品使用类别结果表", indicators: [
    { label: "非金属矿物制品", source: "指南第三章第二节", url: pdfPage(74) },
    { label: "化学工业", source: "指南第三章第三节", url: pdfPage(77) },
    { label: "金属制品", source: "指南第三章第四节", url: pdfPage(91) },
    { label: "非能源产品使用", source: "指南第三章第五节", url: pdfPage(97) },
    { label: "含氟气体使用", source: "指南第三章第六节", url: pdfPage(98) },
  ] },
  { id: "agriculture", title: "农业活动", summary: "按畜牧、稻田、农用地和秸秆类别收集数据。", action: "核对每类活动是否发生，并按指南分别识别 CH₄ 和 N₂O。", output: "农业活动分来源结果表", indicators: [
    { label: "动物肠道发酵", source: "指南第四章第二节", url: pdfPage(107) },
    { label: "动物粪便管理", source: "指南第四章第三节", url: pdfPage(111) },
    { label: "稻田", source: "指南第四章第四节", url: pdfPage(120) },
    { label: "农用地", source: "指南第四章第五节", url: pdfPage(125) },
    { label: "秸秆田间焚烧", source: "指南第四章第六节", url: pdfPage(133) },
  ] },
  { id: "land", title: "土地利用、土地利用变化和林业", summary: "同时看排放和吸收汇。", action: "取得各土地类型面积、变化和碳储量资料，并记录源汇计算依据。", output: "土地利用分类型源汇结果表", indicators: [
    { label: "林地", source: "指南第五章第二节", url: pdfPage(143) },
    { label: "农地", source: "指南第五章第三节", url: pdfPage(153) },
    { label: "草地", source: "指南第五章第四节", url: pdfPage(156) },
    { label: "湿地", source: "指南第五章第五节", url: pdfPage(160) },
    { label: "建设用地", source: "指南第五章第六节", url: pdfPage(164) },
    { label: "其他土地", source: "指南第五章第七节", url: pdfPage(166) },
    { label: "收获木产品", source: "指南第五章第八节", url: pdfPage(168) },
    { label: "其他生物质", source: "指南第五章第九节", url: pdfPage(171) },
  ] },
  { id: "waste", title: "废弃物处理", summary: "分处理方式和废水类别。", action: "收集垃圾处理量、处理工艺、生活污水和工业废水数据。", output: "废弃物处理分来源结果表", indicators: [
    { label: "填埋处理", source: "指南第六章第二节", url: pdfPage(174) },
    { label: "生物处理", source: "指南第六章第三节", url: pdfPage(178) },
    { label: "焚烧处理", source: "指南第六章第四节", url: pdfPage(180) },
    { label: "生活污水", source: "指南第六章第五节", url: pdfPage(183) },
    { label: "工业废水", source: "指南第六章第六节", url: pdfPage(185) },
    { label: "废水处理 N₂O", source: "指南第六章第七节", url: pdfPage(186) },
  ] },
  { id: "quality", title: "汇总与质量检查", summary: "核对缺项、跨领域重复、趋势和不确定度。", action: "逐类别复核来源、单位、计算过程；解释重算和异常变化。", output: "完整性与质量控制记录", indicators: [
    { label: "关键类别分析", source: "指南第一章第二节", url: pdfPage(10) },
    { label: "不确定度分析", source: "指南第一章第五节", url: pdfPage(21) },
    { label: "质量控制和保证", source: "指南第一章第六节", url: pdfPage(25) },
  ] },
  { id: "report", title: "形成清单报告", summary: "按报告大纲说明方法、数据、结果和改进。", action: "写组织安排、总体趋势、五领域、交叉问题和改进计划，并附结果表。", output: "区域温室气体清单报告草稿", indicators: [
    { label: "报告大纲", source: "指南附录 H", url: pdfPage(254) },
    { label: "领域附表", source: "指南附录 A—E", url: pdfPage(188) },
  ] },
];

export const organizationLearningSteps: LearningStep[] = [
  { id: "purpose", title: "确定用途和适用依据", summary: "先分清一般盘查、行业报告和碳市场履约。", action: "写明行业、报告年度、报告用途，并选择适用标准及版本。", output: "核算依据清单", indicators: [
    { label: "工业企业通则 GB/T 32150-2025", source: "国家标准全文公开系统", url: industrialStandard },
    { label: "全国碳市场行业规范清单", source: "生态环境部 2026 年通知", url: cetsNotice },
    { label: "发电设施 2026 年度起技术要求更新", source: "生态环境部 环办气候函〔2026〕237号", url: powerUpdate },
    { label: "自愿组织盘查标准", source: "GHG Protocol 企业标准", url: ghgProtocol },
  ] },
  { id: "organization-boundary", title: "界定组织和报告边界", summary: "明确哪些法人、设施、活动纳入。", action: "确定组织边界、核算期间、排除项和理由；采用 Scope 时说明分类依据。", output: "边界图与纳入／排除说明", indicators: [
    { label: "组织边界", source: "GHG Protocol 企业标准", url: ghgProtocol },
    { label: "Scope 1、2、3 的划分", source: "GHG Protocol 企业标准", url: ghgProtocol },
    { label: "行业适用边界", source: "国家标准信息", url: industrialStandard },
  ] },
  { id: "sources", title: "识别排放源和气体", summary: "按实际工艺列源，说明不适用项。", action: "梳理燃料、工艺、购入能源及其他间接活动；核对对应温室气体。", output: "排放源识别表", indicators: [
    { label: "一般工业企业排放源", source: "GB/T 32150-2025", url: industrialStandard },
    { label: "碳市场行业排放源", source: "生态环境部行业规范清单", url: cetsNotice },
    { label: "间接排放类别", source: "GHG Protocol 企业标准", url: ghgProtocol },
  ] },
  { id: "activity", title: "收集活动数据和证据", summary: "每个数字都能追到台账、票据或计量记录。", action: "记录数据期间、数量、单位、计量方式、资料编号及缺项。", output: "活动数据台账与证据索引", indicators: [
    { label: "活动数据和计量资料", source: "GB/T 32150-2025", url: industrialStandard },
    { label: "数据质量管理", source: "GB/T 46907-2025", url: qualityStandard },
  ] },
  { id: "factors", title: "确定方法、因子和参数", summary: "按行业、年份、地区和单位核对适用性。", action: "逐源记录计算方法、因子来源、版本、GWP 和单位换算。", output: "方法与参数台账", indicators: [
    { label: "行业核算方法", source: "GB/T 32150-2025", url: industrialStandard },
    { label: "排放因子查询（第二版已发布，核对因子适用范围）", source: "国家温室气体排放因子数据库", url: factorDatabase },
    { label: "碳市场专项更新", source: "生态环境部 2026 年通知", url: cetsNotice },
    { label: "发电设施 2026 年度起核算更新", source: "生态环境部 环办气候函〔2026〕237号", url: powerUpdate },
  ] },
  { id: "calculate", title: "逐源计算并汇总", summary: "先逐项核对，再形成分来源结果。", action: "对照选定规范计算，检查单位、重复计入和缺失值；保留计算过程。", output: "逐源计算表与汇总表", indicators: [
    { label: "一般工业企业核算", source: "GB/T 32150-2025", url: industrialStandard },
    { label: "履约行业核算", source: "生态环境部行业规范清单", url: cetsNotice },
  ] },
  { id: "review", title: "做数据质量检查", summary: "检查数据是否完整、合理、可追溯。", action: "核对异常值、期间、台账与票据、因子适用性，并记录修订。", output: "问题清单与复核记录", indicators: [
    { label: "数据质量管理规范", source: "GB/T 46907-2025", url: qualityStandard },
    { label: "碳市场质量管理要求", source: "生态环境部 2026 年通知", url: cetsNotice },
  ] },
  { id: "organization-report", title: "编写并审阅报告", summary: "把边界、方法、数据、结果和证据写完整。", action: "编写报告正文与附件索引，说明缺项和限制，完成内部审阅。", output: "组织温室气体排放报告草稿", indicators: [
    { label: "一般工业企业报告依据", source: "GB/T 32150-2025", url: industrialStandard },
    { label: "碳市场报告要求", source: "生态环境部 2026 年通知", url: cetsNotice },
  ] },
];
