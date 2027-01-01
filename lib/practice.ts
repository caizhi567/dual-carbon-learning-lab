export const PROJECT_STORAGE_KEY = "dual-carbon-practice-projects-v1";

export type ProjectKind = "enterprise" | "energy" | "product" | "ccer" | "park" | "assets" | "cbam" | "esg" | "epd";
export type DataKind = "user" | "official" | "example" | "estimate";

export type ActivityRow = {
  id: string;
  name: string;
  group: string;
  amount: string;
  unit: string;
  factor: string;
  factorUnit: string;
  factorSource: string;
  factorYear: string;
  factorRegion: string;
  factorVersion: string;
  dataKind: DataKind;
  evidence: string;
  coalFactor: string;
  alternativeAmount: string;
};

export type PlotRow = { id: string; code: string; design: string; actual: string; accepted: string; source: string; ownership: string };

export type PracticeProject = {
  id: string;
  kind: ProjectKind;
  name: string;
  organization: string;
  year: string;
  boundary: string;
  standard: string;
  standardVersion: string;
  rows: ActivityRow[];
  plots: PlotRow[];
  fields: Record<string, string>;
  createdAt: string;
  updatedAt: string;
  history: { at: string; summary: string }[];
};

export const moduleNames: Record<ProjectKind, string> = {
  enterprise: "企业碳排放核算",
  energy: "能源与能碳管理",
  product: "产品碳足迹",
  ccer: "CCER 造林碳汇",
  park: "零碳园区",
  assets: "碳资产管理",
  cbam: "CBAM 辅助测算",
  esg: "ESG 环境数据",
  epd: "EPD 资料准备",
};

export const moduleDescriptions: Record<ProjectKind, string> = {
  enterprise: "逐项录入活动数据与排放因子，汇总范围一、范围二，并保留计算依据。",
  energy: "整理能耗台账，计算综合能源消费、排放和能源强度。",
  product: "按生命周期阶段整理活动数据，比较产品方案的内部碳足迹。",
  ccer: "管理地块资料、方法学与 PDD 进度，进行有边界的 40 年情景测算。",
  park: "比较基线与绿电、光伏、节能改造方案的排放和经济结果。",
  assets: "记录配额、CCER 和交易，试算履约缺口及资产价值。",
  cbam: "区分简单/复杂货物，记录直接、间接与前驱体隐含排放，测算单位隐含排放、CBAM 证书数与成本情景。",
  esg: "收集环境指标与证据，形成内部披露草稿。",
  epd: "汇集产品生命周期数据和证明材料，形成 EPD 准备清单。",
};

export const supportedKinds = Object.keys(moduleNames) as ProjectKind[];

export function newRow(group = "范围一"): ActivityRow {
  return {
    id: crypto.randomUUID(), name: "", group, amount: "", unit: "", factor: "",
    factorUnit: "", factorSource: "", factorYear: "", factorRegion: "", factorVersion: "",
    dataKind: "user", evidence: "", coalFactor: "", alternativeAmount: "",
  };
}

export function newProject(kind: ProjectKind): PracticeProject {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(), kind, name: `${moduleNames[kind]}项目`, organization: "",
    year: String(new Date().getFullYear()), boundary: "", standard: "", standardVersion: "",
    rows: [newRow(kind === "product" || kind === "epd" ? "原材料" : kind === "cbam" ? "直接排放" : kind === "energy" ? "电力" : "范围一")],
    plots: [],
    fields: kind === "cbam" ? { goodsType: "简单货物", freeAllocation: "0", originCarbonPrice: "0", originPaidEmission: "0" } : {},
    createdAt: now, updatedAt: now, history: [],
  };
}

export type RowResult = { row: ActivityRow; value: number | null; formula: string; error: string | null };

function numberOrError(value: string, label: string, allowNegative = false): number {
  if (value.trim() === "") throw new Error(`${label}未填写`);
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || (!allowNegative && parsed < 0)) throw new Error(`${label}必须是${allowNegative ? "有效" : "非负"}数字`);
  return parsed;
}

export function calculateRows(rows: ActivityRow[]): RowResult[] {
  return rows.map((row) => {
    if (!row.name && !row.amount && !row.factor) return { row, value: null, formula: "", error: null };
    try {
      const amount = numberOrError(row.amount, "活动数据");
      const factor = numberOrError(row.factor, "因子");
      if (!row.name.trim()) throw new Error("请填写排放源或活动名称");
      if (!row.unit.trim() || !row.factorUnit.trim() || row.unit.trim() !== row.factorUnit.trim()) {
        throw new Error("活动数据单位与因子分母单位必须相同");
      }
      if (!row.factorSource.trim() || !row.factorYear.trim()) throw new Error("请填写因子来源和适用年度");
      if (row.dataKind === "official" && !row.factorVersion.trim()) throw new Error("正式依据需注明版本");
      const value = amount * factor / 1000;
      return { row, value, formula: `${amount} ${row.unit} × ${factor} kgCO₂e/${row.factorUnit} ÷ 1000 = ${value.toFixed(4)} tCO₂e`, error: null };
    } catch (error) {
      return { row, value: null, formula: "", error: (error as Error).message };
    }
  });
}

export function sumRows(results: RowResult[], group?: string): number | null {
  const relevant = results.filter((item) => item.row.name.trim() && (!group || item.row.group === group));
  if (relevant.length === 0 || relevant.some((item) => item.error || item.value === null)) return null;
  return relevant.reduce((sum, item) => sum + (item.value ?? 0), 0);
}

export function calculateEnergy(rows: ActivityRow[], output: string) {
  const results = calculateRows(rows);
  if (results.some((item) => item.error)) return { tce: null, intensity: null, emissions: null, error: "请先修正活动数据或因子" };
  try {
    let tce = 0;
    let hasRow = false;
    for (const row of rows) {
      if (!row.name.trim()) continue;
      hasRow = true;
      tce += numberOrError(row.amount, "能耗量") * numberOrError(row.coalFactor, "折标煤系数");
    }
    if (!hasRow) throw new Error("请先添加能源数据");
    const production = numberOrError(output, "产值或产品产量");
    return { tce, intensity: production === 0 ? null : tce / production, emissions: sumRows(results), error: null };
  } catch (error) {
    return { tce: null, intensity: null, emissions: null, error: (error as Error).message };
  }
}

export function calculateAlternative(rows: ActivityRow[]) {
  const alternative = rows.map((row) => ({ ...row, amount: row.alternativeAmount }));
  return sumRows(calculateRows(alternative));
}

export type CcerYear = { year: number; project: number; baseline: number; emissions: number; leakage: number; net: number; cumulative: number };

export function calculateCcer(fields: Record<string, string>): { years: CcerYear[]; error: string | null } {
  try {
    const area = numberOrError(fields.area ?? "", "项目面积");
    const uptake = numberOrError(fields.uptake ?? "", "单位面积年度清除量");
    const baseline = numberOrError(fields.baseline ?? "", "单位面积基准线清除量");
    const emissions = numberOrError(fields.emissions ?? "", "年度项目排放");
    const leakage = numberOrError(fields.leakage ?? "", "年度泄漏量");
    const growth = numberOrError(fields.growth ?? "0", "年度变化率", true);
    const period = numberOrError(fields.period ?? "40", "计入期");
    const start = numberOrError(fields.start ?? "", "起始年份");
    if (!Number.isInteger(period) || period < 1 || period > 40 || !Number.isInteger(start) || start < 1900 || start > 2200) {
      throw new Error("计入期须为 1–40 年，起始年份须为有效年份");
    }
    if (growth < -50 || growth > 50) throw new Error("年度变化率须在 -50% 至 50% 之间");
    const years: CcerYear[] = [];
    let cumulative = 0;
    for (let index = 0; index < period; index++) {
      const project = area * uptake * (1 + growth / 100) ** index;
      const baselineTotal = area * baseline;
      const net = project - baselineTotal - emissions - leakage;
      cumulative += net;
      years.push({ year: start + index, project, baseline: baselineTotal, emissions, leakage, net, cumulative });
    }
    return { years, error: null };
  } catch (error) {
    return { years: [], error: (error as Error).message };
  }
}

export function calculatePark(fields: Record<string, string>) {
  try {
    if (!fields.factorSource?.trim() || !fields.factorYear?.trim()) throw new Error("请填写电力因子来源和适用年度");
    const electricity = numberOrError(fields.electricity ?? "", "基线外购电量");
    const factor = numberOrError(fields.factor ?? "", "电力排放因子");
    const retrofit = numberOrError(fields.retrofit ?? "0", "节电量");
    const solar = numberOrError(fields.solar ?? "0", "光伏自用电量");
    const green = numberOrError(fields.green ?? "0", "绿电替代电量");
    const price = numberOrError(fields.price ?? "0", "电价");
    const investment = numberOrError(fields.investment ?? "0", "投资额");
    if (retrofit + solar + green > electricity) throw new Error("节电、光伏自用与绿电替代合计不得超过基线外购电量");
    const baseline = electricity * factor / 1000;
    const scenario = (electricity - retrofit - solar - green) * factor / 1000;
    return { baseline, scenario, reduction: baseline - scenario, annualSaving: (retrofit + solar) * price, investment, error: null };
  } catch (error) {
    return { baseline: null, scenario: null, reduction: null, annualSaving: null, investment: null, error: (error as Error).message };
  }
}

export type CbamResult = {
  goodsType: string;
  sector: string;
  direct: number | null;
  indirect: number | null;
  precursor: number | null;
  attrEm: number | null;
  activityLevel: number | null;
  importQty: number | null;
  see: number | null;
  totalEmbedded: number | null;
  freeAllocation: number | null;
  freeAllocationTotal: number | null;
  certificatesBeforeCredit: number | null;
  originCarbonPrice: number | null;
  euPrice: number | null;
  originCoveredEmission: number | null;
  originCredit: number | null;
  certificates: number | null;
  cost: number | null;
  fallbackCost: number | null;
  warnings: string[];
  seeFormula: string;
  certificateFormula: string;
  error: string | null;
};

function optionalNumber(value: string | undefined, label: string): number | null {
  if (value === undefined || value.trim() === "") return null;
  return numberOrError(value, label);
}

/**
 * CBAM 课程口径辅助测算：
 * 简单货物 SEE_g = AttrEm_g / AL_g；复杂货物 SEE_g = (AttrEm_g + EE_inpMat) / AL_g。
 * AttrEm_g = 直接排放 + 生产耗电间接排放；EE_inpMat = CBAM 前驱体隐含排放。
 * 应清缴证书数 = 进口数量 ×（SEE_g − 欧盟同类商品免费排放额度）− 原产国碳价折算的证书数（不小于 0）。
 * 该结果为内部学习与情景测算，不构成欧盟官方申报、核查或证书结论。
 */
export function calculateCbam(fields: Record<string, string>, results: RowResult[]): CbamResult {
  const empty: CbamResult = {
    goodsType: fields.goodsType?.trim() || "简单货物", sector: fields.sector?.trim() || "未选择",
    direct: null, indirect: null, precursor: null, attrEm: null, activityLevel: null, importQty: null,
    see: null, totalEmbedded: null, freeAllocation: null, freeAllocationTotal: null,
    certificatesBeforeCredit: null, originCarbonPrice: null, originCoveredEmission: null,
    euPrice: null, originCredit: null, certificates: null, cost: null, fallbackCost: null,
    warnings: [], seeFormula: "", certificateFormula: "", error: null,
  };
  try {
    const groupSum = (group: string) => {
      const relevant = results.filter((item) => item.row.name.trim() && item.row.group === group);
      if (!relevant.length) return 0;
      if (relevant.some((item) => item.error || item.value === null)) throw new Error(`${group}存在未填完整或未通过校验的数据行`);
      return relevant.reduce((sum, item) => sum + (item.value ?? 0), 0);
    };
    const direct = groupSum("直接排放");
    const indirect = groupSum("间接排放");
    const precursor = groupSum("前驱体隐含排放");
    const attrEm = direct + indirect;
    const goodsType = fields.goodsType?.trim() || (precursor > 0 ? "复杂货物" : "简单货物");
    const activityLevel = optionalNumber(fields.activityLevel, "报告期产量/活动水平");
    if (activityLevel !== null && activityLevel <= 0) throw new Error("报告期产量/活动水平必须大于 0");
    const importQty = optionalNumber(fields.importQty, "商品进口数量");
    const freeAllocation = optionalNumber(fields.freeAllocation, "欧盟同类商品免费排放额度") ?? 0;
    const originCarbonPrice = optionalNumber(fields.originCarbonPrice, "原产国碳价") ?? 0;
    const originCoveredEmission = optionalNumber(fields.originPaidEmission, "原产国碳价覆盖排放量") ?? 0;
    const euPrice = optionalNumber(fields.carbonPrice, "欧盟 ETS 情景碳价");
    if (euPrice !== null && euPrice <= 0) throw new Error("欧盟 ETS 情景碳价必须大于 0");
    const warnings: string[] = [];
    if (goodsType === "简单货物" && precursor > 0) warnings.push("简单货物通常不含 CBAM 前驱体，当前已录入前驱体隐含排放，请确认商品类型或移除前驱体行。");
    if (goodsType === "复杂货物" && precursor === 0) warnings.push("复杂货物应识别并录入 CBAM 前驱体隐含排放，当前前驱体为 0，请确认是否遗漏。");
    const see = activityLevel !== null && activityLevel > 0 ? (attrEm + precursor) / activityLevel : null;
    const seeFormula = see === null
      ? "填报告期产量/活动水平后计算 SEE"
      : `${goodsType === "复杂货物" ? `(${fmtNumber(attrEm)} + ${fmtNumber(precursor)})` : fmtNumber(attrEm)} ÷ ${fmtNumber(activityLevel)} = ${fmtNumber(see, 4)} tCO₂e/单位`;
    const totalEmbedded = see !== null && importQty !== null ? see * importQty : null;
    const freeAllocationTotal = importQty !== null ? importQty * freeAllocation : null;
    const certificatesBeforeCredit = see !== null && importQty !== null ? Math.max(0, importQty * (see - freeAllocation)) : null;
    let originCredit: number | null = 0;
    let effectiveOriginCredit: number | null = 0;
    if (originCoveredEmission > 0) {
      if (euPrice === null) {
        originCredit = null;
        effectiveOriginCredit = null;
        warnings.push("填写欧盟 ETS 情景碳价后，才能将原产国碳价折算为减少清缴的 CBAM 证书数量。");
      } else {
        originCredit = originCoveredEmission * originCarbonPrice / euPrice;
        effectiveOriginCredit = certificatesBeforeCredit !== null ? Math.min(originCredit, certificatesBeforeCredit) : originCredit;
        if (certificatesBeforeCredit !== null && originCredit > certificatesBeforeCredit) warnings.push("原产国碳价折算的抵扣证书数超过应清缴需求，最终按不超过应清缴证书数处理。");
      }
    }
    if (originCoveredEmission > 0 && totalEmbedded !== null && originCoveredEmission > totalEmbedded + 1e-9) warnings.push("原产国碳价覆盖的排放量超过进口商品隐含排放总量，请复核。");
    const certificates = certificatesBeforeCredit !== null && effectiveOriginCredit !== null ? Math.max(0, certificatesBeforeCredit - effectiveOriginCredit) : null;
    const certificateFormula = certificates === null
      ? "填写报告期产量（AL）、进口数量和欧盟碳价后计算证书数"
      : `进口数量 ${fmtNumber(importQty ?? 0)} ×（SEE ${fmtNumber(see ?? 0, 4)} − 免费额度 ${fmtNumber(freeAllocation, 4)}）− 原产国碳价抵扣 ${fmtNumber(effectiveOriginCredit ?? 0)} = ${fmtNumber(certificates)} 张`;
    const cost = certificates !== null && euPrice !== null ? certificates * euPrice : null;
    const fallbackCost = euPrice !== null ? (attrEm + precursor) * euPrice : null;
    return {
      goodsType, sector: fields.sector?.trim() || "未选择", direct, indirect, precursor, attrEm, activityLevel, importQty,
      see, totalEmbedded, freeAllocation, freeAllocationTotal, certificatesBeforeCredit,
      originCarbonPrice, euPrice, originCoveredEmission, originCredit: effectiveOriginCredit, certificates, cost, fallbackCost,
      warnings, seeFormula, certificateFormula, error: null,
    };
  } catch (error) {
    return { ...empty, warnings: [], error: (error as Error).message };
  }
}

function fmtNumber(value: number, digits = 2) {
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
}

export function calculateAssets(fields: Record<string, string>) {
  try {
    const allowance = numberOrError(fields.allowance ?? "", "持有配额");
    const emissions = numberOrError(fields.emissions ?? "", "履约排放量");
    const credit = numberOrError(fields.credit ?? "0", "可用 CCER 数量");
    const price = numberOrError(fields.price ?? "", "情景碳价");
    const limit = numberOrError(fields.creditLimit ?? "", "抵销比例上限");
    if (limit > 100) throw new Error("抵销比例上限不得超过 100%");
    const eligible = Math.min(credit, emissions * limit / 100);
    const gap = emissions - allowance - eligible;
    return { eligible, gap, value: gap * price, error: null };
  } catch (error) {
    return { eligible: null, gap: null, value: null, error: (error as Error).message };
  }
}

export function parseProjects(raw: string | null): PracticeProject[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is PracticeProject =>
      item && typeof item === "object" && typeof item.id === "string" &&
      supportedKinds.includes(item.kind) && typeof item.name === "string" &&
      item.fields && typeof item.fields === "object" && !Array.isArray(item.fields) &&
      Array.isArray(item.rows) && Array.isArray(item.plots) && Array.isArray(item.history) &&
      item.rows.every((row: ActivityRow) => row && typeof row.id === "string" && typeof row.name === "string" && typeof row.amount === "string" && typeof row.factor === "string" && typeof row.group === "string") &&
      item.plots.every((plot: PlotRow) => plot && typeof plot.id === "string" && typeof plot.code === "string") &&
      item.history.every((entry: { at: string; summary: string }) => entry && typeof entry.at === "string" && typeof entry.summary === "string")
    );
  } catch {
    return [];
  }
}
