const regionalPdf = "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk05/202601/W020260104720924663816.pdf";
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
