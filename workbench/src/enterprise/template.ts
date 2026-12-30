import type { CarbonProject, EnterpriseReport } from "@/src/types/project";

/**
 * 企业温室气体排放核算报告章节。
 *
 * 章节顺序与课程资料中的报告章节对应：组织与核算边界、核算方法与数据、
 * 排放量结果、基准年与历史数据、数据质量与不确定性、保证/核查声明、
 * 管理与减排行动；最后保留报告主体真实性承诺。
 */
export const enterpriseFieldGroups = [
  { id: "overview", title: "一、企业核算概述", fields: [
    ["purpose", "核算目的", "说明本次核算的业务目的，不要写成第三方核查结论。"],
    ["basis", "核算依据", "填写经核实、适用于本企业及报告期的方法学或标准名称与版本。"],
    ["scope", "核算范围与排除项", "说明纳入的设施、业务与温室气体种类；排除项写明理由。"],
    ["boundaryMethod", "组织边界确定方法", "说明法人、厂区及设施如何纳入；采用控制权或股权比例等方法时写明依据，不默认套用 Scope 口径。"],
    ["excludedItems", "排除事项及理由", "逐项列出未纳入的设施、活动和排放源，并说明判断依据及可能影响。"],
    ["period", "核算与报告期间", "填写起止日期，与活动数据期间保持一致。"],
    ["organization", "组织机构与职责", "说明参与部门及各自提供的数据和职责。"],
    ["site", "企业平面分布", "说明厂区、建筑和主要设施的位置，并在资料清单上传平面图。"],
  ] },
  { id: "execution", title: "二、企业核算开展", fields: [
    ["team", "组建核算工作组", "填写人员、分工和工作计划。"],
    ["collection", "文件资料收集与检查", "记录资料范围、缺项及检查过程。"],
    ["visit", "现场走访", "记录现场查看、访谈和核对情况；未走访则如实说明。"],
    ["boundaryReview", "边界确认", "说明组织与设施边界的确认过程和证据。"],
    ["sources", "排放源和气体种类", "逐项确认实际存在与不适用的排放源，不套用样例企业结论。"],
    ["dataGaps", "资料缺口与替代数据", "记录未取得的原始资料、替代数据的来源、期间和采用理由；尚未核实的事项明确标注。"],
    ["metering", "排放计量器具", "说明计量点、设备状态、读数和校验情况。"],
  ] },
  { id: "calculation", title: "三、温室气体排放量的计算", fields: [
    ["method", "核算方法", "说明适用方法、计算路径、单位换算及边界，不直接复制样例公式。"],
    ["activitySource", "活动数据获取与来源", "说明台账、票据、抄表记录等数据来源及期间。"],
    ["factorSource", "排放因子的获取和来源", "说明各因子的发布机构、年份、适用地区与核实状态。"],
    ["qualityControl", "计算与数据质量控制", "记录活动量、因子、单位、重复计入和异常波动的复核过程，以及修订人和日期。"],
    ["result", "排放量计算与汇总说明", "解释计算结果和异常值；数据表由项目活动记录自动生成。"],
    ["intensity", "排放强度指标", "填写报告期采用的排放强度指标及计算口径，例如单位产品、单位产值或单位服务量排放强度；注明分母数据来源。无适用指标时请说明原因。"],
    ["breakdown", "按设施、业务单元、地理区域或产品线划分的排放数据", "按管理需要列示分维度排放量（如设施/生产线、业务单元、厂区、产品线），说明归属口径及与总量的关系；不适用时请说明。"],
    ["limitations", "结果限制与待核实事项", "说明缺项、估算、未核实因子及报告用途限制；不把内部复核写成第三方核查结论。"],
  ] },
  { id: "baseline", title: "四、基准年与历史数据", fields: [
    ["baselineYear", "基准年", "填写基准年；首次核算可填写“首个核算年度（无历史数据）”并说明。"],
    ["baselineTotal", "基准年排放量", "填写基准年排放量（tCO2e）及对应边界；与当前年度口径应可比。"],
    ["baselineBoundary", "基准年边界与口径", "说明基准年组织边界、排放源、数据来源和计算方法，与当前年度是否一致。"],
    ["baselineRecalculation", "基准年重算说明", "如因并购、剥离、边界或方法变化需要重算基准年，说明变化原因、影响和重算结果；未重算请说明理由。"],
    ["historyTrend", "历史数据与趋势分析", "按年度列示可比历史排放数据（至少报告年度与基准年），解释变化原因；无历史数据时说明数据缺口。"],
  ] },
  { id: "quality", title: "五、数据质量与不确定性评估", fields: [
    ["qualityEvaluation", "数据质量评估", "从代表性、完整性、准确性、一致性、可追溯性等方面评估活动数据和排放因子质量，说明高/中/低质量数据的分布及影响。"],
    ["uncertaintyMethod", "不确定性评估方法", "说明采用定量估计、半定量分级或定性判断，并覆盖参数不确定性（如活动数据、排放因子）、场景不确定性和模型不确定性。"],
    ["uncertaintyResult", "不确定性结果与原因", "填写主要不确定性来源、量化结果（如区间或百分比）或定性等级，并说明可能偏大或偏小的方向；无法量化时说明原因。"],
  ] },
  { id: "assurance", title: "六、保证/核查声明（如适用）", fields: [
    ["assuranceStatus", "保证/核查情况", "说明是否开展内部复核、第三方核查或其他保证；未开展请如实填写“未开展”，不得写成已核查。"],
    ["assuranceStatement", "保证/核查机构、范围与结论", "如开展，填写机构、依据标准、覆盖的边界与期间、核查意见或保证等级及其限制；内部复核不作为第三方核查声明。"],
  ] },
  { id: "measures", title: "七、管理与减排行动", fields: [
    ["governance", "治理机制与职责", "说明管理层和部门的碳管理职责、决策与监督机制，以及报告期内的履职情况。"],
    ["management", "能源与碳排放管理制度", "填写企业已实行或计划实行的制度，区分现状与建议。"],
    ["monitoring", "生产运行与数据监测管理", "填写计量、记录、异常处理和归档措施。"],
    ["training", "员工培训与意识提升", "填写实际开展的培训和后续安排。"],
    ["strategy", "战略与减排目标", "说明已批准或拟议的低碳战略、减排目标、覆盖范围与进度评估口径，区分现状与建议。"],
    ["targets", "目标进展与减排成效", "说明目标完成进度、已实现减排量及核算方法；尚未量化时说明原因。"],
    ["actions", "企业节能降碳措施", "填写具体工艺、设备、办公或其他措施及证据。"],
  ] },
  { id: "commitment", title: "八、报告主体真实性承诺", fields: [
    ["commitment", "真实性承诺正文", "由报告主体确认最终文字；草稿中不预置承诺。"],
    ["signatory", "法人或授权代表", "填写签字人。"],
    ["signedDate", "签署日期", "填写签署日期。"],
  ] },
] as const;

export type EnterpriseFieldGroup = {
  id: string;
  title: string;
  fields: ReadonlyArray<readonly [string, string, string]>;
};

export function enterpriseFieldGroup(id: string): EnterpriseFieldGroup {
  const group: EnterpriseFieldGroup | undefined = enterpriseFieldGroups.find((item) => item.id === id);
  if (!group) throw new Error(`未知的报告章节：${id}`);
  return group;
}

export const enterpriseProfileFields = [
  ["creditCode", "统一社会信用代码"], ["companyNature", "单位性质"], ["industry", "所属行业"],
  ["legalRepresentative", "法定代表人"], ["registrationDate", "注册日期"], ["registeredCapital", "注册资本"],
  ["city", "所在市／州"], ["county", "所在区／县"], ["address", "详细地址"],
  ["postalCode", "邮政编码"], ["contact", "联系人"], ["telephone", "联系电话"],
  ["email", "电子邮箱"], ["industryMethod", "核算指南行业分类"], ["introduction", "企业简介"],
] as const;

export const equipmentColumns = ["序号", "设备名称", "设备型号", "功率", "数量", "使用年限", "保障产品工艺／质量的作用", "最佳工艺参数"];
export const meterColumns = ["序号", "计量点", "计量设备", "计量对象", "校验／运行情况", "证据编号"];

export const evidenceItems = [
  "企业营业执照", "企业组织架构图", "企业简介材料、企业 Logo", "厂区平面图、电气接入图及产权或租赁证明",
  "产品生产流程图", "主要用能设备设施和系统清单", "能源计量点及设备清单", "核算年度能耗管理台账",
  "台账对应的发票、结算单及抄表等证明材料", "综合信息平台及能源管理平台情况", "ISO 14001 环境管理体系认证情况",
  "节能技改措施、工艺及设备情况", "绿色、环境、低碳及可持续发展奖项", "废弃污染物处理及危废暂存间情况",
  "公益植树情况（若有）", "其他低碳、绿色、环保行动",
].map((title, index) => ({ id: String(index + 1), title }));

export function enterpriseContent(project: CarbonProject): EnterpriseReport {
  return project.enterpriseReport || { fields: {}, equipment: [], meters: [], evidence: [] };
}

export function enterpriseFormalProblems(project: CarbonProject): string[] {
  const content = enterpriseContent(project);
  const required = [
    "purpose", "basis", "scope", "period", "team", "collection", "boundaryReview", "sources",
    "method", "activitySource", "factorSource", "result",
    // 课程资料新增的报告章节：正式版至少要对基准年、数据质量与不确定性、保证/核查情况作出明确说明。
    "baselineYear", "historyTrend", "qualityEvaluation", "uncertaintyResult", "assuranceStatus",
    "commitment",
  ];
  const missing = required.filter((key) => !(key === "scope" ? content.fields[key] || project.info.boundary : content.fields[key])?.trim());
  const labels = Object.fromEntries(enterpriseFieldGroups.flatMap((group) => group.fields.map(([id, label]) => [id, label])));
  const problems = missing.map((key) => `${labels[key] || key}尚未填写`);
  if (project.activities.some((activity) => !activity.sourceMeta.verified || activity.sourceMeta.isDemo)) problems.push("存在未核实或演示排放因子");
  if (project.isDemo) problems.push("演示项目不能出具正式报告");
  return problems;
}
