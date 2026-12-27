export const ceaBoundaryStatement = "以企业法人或视同法人的独立核算单位为边界，核算和报告其生产系统产生的温室气体排放。";
export const ceaBoundaryBasis = "依据 GB/T 32150《工业企业温室气体排放核算和报告通则》：报告主体为具有温室气体排放行为的法人企业或视同法人的独立核算单位；CEA 合规核算按此法人边界执行。";

export interface ProductionSystemGroup {
  id: string;
  label: string;
  note: string;
  items: string[];
}

export const productionSystemGroups: ProductionSystemGroup[] = [
  { id: "main", label: "主要生产系统", note: "直接生产产品的工艺与装置", items: ["生产线"] },
  { id: "auxiliary", label: "辅助生产系统", note: "为生产提供动力与配套服务", items: ["动力", "供电", "供水", "化验", "机修", "库房", "运输"] },
  { id: "attached", label: "附属生产系统", note: "直接为生产服务的厂内部门", items: ["厂部（生产指挥系统）", "职工食堂", "车间浴室", "保健站"] },
];

export const allProductionSystemItems = productionSystemGroups.flatMap((group) => group.items);

export function buildCeaBoundaryText(selected: string[]): string {
  const parts = productionSystemGroups
    .map((group) => {
      const items = group.items.filter((item) => selected.includes(item));
      return items.length ? `${group.label}：${items.join("、")}` : "";
    })
    .filter(Boolean);
  if (!parts.length) return `${ceaBoundaryStatement}尚未勾选纳入的生产系统设施。`;
  return `${ceaBoundaryStatement}本次纳入——${parts.join("；")}。未勾选设施不纳入本次核算边界，排除项及理由在报告中另行说明。`;
}

export interface EsgBoundaryMethod {
  id: string;
  label: string;
  question: string;
  rule: string;
  example: string;
}

export const esgBoundaryMethods: EsgBoundaryMethod[] = [
  {
    id: "operational",
    label: "运营控制法",
    question: "谁在管？",
    rule: "对有权提出并执行运营政策的设施计入其100%排放，不控制的不计；租入自用的设施默认由承租方计入。",
    example: "例：持股40%但由我方承包运营的工厂，排放全额计入；租出由他人经营的场所不计。",
  },
  {
    id: "financial",
    label: "财务控制法",
    question: "谁说了算？",
    rule: "能主导财务和经营政策并获取经济利益（通常并入合并报表）的设施计入100%排放；经济实质优先于持股比例。",
    example: "例：持股60%并表的子公司全额计入；参股不并表但承包运营的工厂不计。",
  },
  {
    id: "equity",
    label: "股权比例法",
    question: "我占多少？",
    rule: "按在业务中的经济利益比例（通常等于持股比例）分摊排放，不论是否控制。",
    example: "例：持股60%的工厂按60%计入其排放，不控制的参股设施也要按权益计入。",
  },
];

export function buildEsgBoundaryText(methodId: string): string {
  const method = esgBoundaryMethods.find((item) => item.id === methodId);
  if (!method) return "";
  return `组织边界采用${method.label}（${method.question}）：${method.rule}依据 GHG Protocol《企业核算与报告标准》（ISO 14064-1 沿用同一框架），全集团统一使用该方法，逐年保持一致；变更口径将在报告中说明原因。`;
}

export const esgGeneratedBoundaryTexts = esgBoundaryMethods.map((method) => buildEsgBoundaryText(method.id));