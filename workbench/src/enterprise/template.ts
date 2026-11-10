import type { CarbonProject, EnterpriseReport } from "@/src/types/project";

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
    ["limitations", "结果限制与待核实事项", "说明缺项、估算、未核实因子及报告用途限制；不把内部复核写成第三方核查结论。"],
  ] },
  { id: "measures", title: "四、节能减排措施", fields: [
    ["management", "能源与碳排放管理制度", "填写企业已实行或计划实行的制度，区分现状与建议。"],
    ["monitoring", "生产运行与数据监测管理", "填写计量、记录、异常处理和归档措施。"],
    ["training", "员工培训与意识提升", "填写实际开展的培训和后续安排。"],
    ["actions", "企业节能降碳措施", "填写具体工艺、设备、办公或其他措施及证据。"],
  ] },
  { id: "commitment", title: "报告主体真实性承诺", fields: [
    ["commitment", "真实性承诺正文", "由报告主体确认最终文字；草稿中不预置承诺。"],
    ["signatory", "法人或授权代表", "填写签字人。"],
    ["signedDate", "签署日期", "填写签署日期。"],
  ] },
] as const;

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
  const required = ["purpose", "basis", "scope", "period", "team", "collection", "boundaryReview", "sources", "method", "activitySource", "factorSource", "result", "commitment"];
  const missing = required.filter((key) => !(key === "scope" ? content.fields[key] || project.info.boundary : content.fields[key])?.trim());
  const labels = Object.fromEntries(enterpriseFieldGroups.flatMap((group) => group.fields.map(([id, label]) => [id, label])));
  const problems = missing.map((key) => `${labels[key] || key}尚未填写`);
  if (project.activities.some((activity) => !activity.sourceMeta.verified || activity.sourceMeta.isDemo)) problems.push("存在未核实或演示排放因子");
  if (project.isDemo) problems.push("演示项目不能出具正式报告");
  return problems;
}
