import {
  ALUMINUM_DEFAULTS, CEMENT_ALT_RAW, CEMENT_CLINKER_EF, cementOf, CETS_THRESHOLD, findFuelDefault, fuelUnit,
} from "./factors";
import { cetsVerdict, type CetsVerdict } from "./model";
import type { CetsData, CetsFuelRow, CetsIndustry } from "./types";

/** 44/12：碳转化为二氧化碳的分子量之比 */
export const CO2_RATIO = 44 / 12;

export interface CetsCalcLine {
  label: string;
  formula: string;
  result: number;
  unit: string;
}

export interface CetsCalcSection {
  key: string;
  title: string;
  lines: CetsCalcLine[];
  total: number;
  unit: string;
  note?: string;
}

export interface CetsCalcMetric {
  label: string;
  value: string;
  hint?: string;
}

export interface CetsCalcResult {
  verdict: CetsVerdict;
  sections: CetsCalcSection[];
  /** 公式链（报告“计算过程”章节直接引用） */
  audits: CetsCalcLine[];
  /** 年度温室气体排放总量（tCO2e） */
  total: number;
  totalLabel: string;
  metrics: CetsCalcMetric[];
  warnings: string[];
  progress: { filled: number; total: number; percent: number };
  /** 是否具备出报告的最低数据条件（已纳入 + 至少一项有效活动数据） */
  dataComplete: boolean;
}

const num = (v: number | undefined | null) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

export function fmt(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString("zh-CN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function fuelStateLabel(industry: CetsIndustry | "", fuel: string): string {
  const def = findFuelDefault(industry === "other" ? "" : industry, fuel);
  return def?.state === "gas" ? "10⁴Nm³" : "t";
}

/** 单行化石燃料燃烧排放：E = FC × Car × OF × 44/12，未实测元素碳时 Car = NCV × CC */
function combustionLine(
  row: CetsFuelRow,
  industry: CetsIndustry | "",
  options: { useOf: boolean; defaultOf?: number },
): CetsCalcLine & { car: number; heat: number } {
  const amount = num(row.amount);
  const ncv = num(row.ncv);
  const cc = num(row.cc);
  const measured = num(row.car) > 0;
  const car = measured ? num(row.car) : ncv * cc;
  const of = options.useOf ? (num(row.of) > 0 ? num(row.of) : options.defaultOf ?? 0) : 100;
  const result = amount * car * (of / 100) * CO2_RATIO;
  const unit = fuelStateLabel(industry, row.fuel);
  const carText = measured ? `${fmt(car, 5)}（实测元素碳）` : `${fmt(ncv, 3)} × ${fmt(cc, 5)}`;
  const label = `${row.fuel || "未选燃料"}${row.unitName ? `（${row.unitName}）` : ""}`;
  return {
    label,
    formula: `${fmt(amount, 2)} ${unit} × ${carText} × ${fmt(of, 1)}% × 44/12`,
    result,
    unit: "tCO₂",
    car,
    heat: amount * ncv,
  };
}

function defaultOf(industry: CetsIndustry | "", fuel: string): number {
  const def = findFuelDefault(industry === "other" ? "" : industry, fuel);
  return def?.of ?? 99;
}

// ───────────────────────────── 发电设施 ─────────────────────────────

function calcPower(data: CetsData): Pick<CetsCalcResult, "sections" | "total" | "totalLabel" | "metrics" | "warnings"> & { extraAudits: CetsCalcLine[] } {
  const warnings: string[] = [];
  const { power } = data;
  const lines: CetsCalcLine[] = [];
  const audits: CetsCalcLine[] = [];
  let total = 0;
  let fossilHeat = 0;

  power.fuels.forEach((row) => {
    if (num(row.amount) <= 0) return;
    const line = combustionLine(row, "power", { useOf: true, defaultOf: defaultOf("power", row.fuel) });
    lines.push({ label: line.label, formula: line.formula, result: line.result, unit: line.unit });
    audits.push({ label: line.label, formula: line.formula, result: line.result, unit: line.unit });
    total += line.result;
    fossilHeat += line.heat;
    if (!row.verified) warnings.push(`燃料行“${line.label}”尚未标记为已核实（请核对检测报告 / 计量记录）。`);
  });
  if (lines.length === 0) warnings.push("尚未填写化石燃料消耗量：请至少添加一行燃料并填写消耗量。");
  if (power.fuels.length > 0 && lines.length === 0) warnings.push("已添加燃料行但消耗量为 0，请填写活动数据。");

  // 掺烧生物质热量占比 P =（Qcr/η − ΣFC×NCV）/（Qcr/η）×100%
  let biomassShare = 0;
  if (power.boilerHeatGj > 0 && power.boilerEfficiency > 0) {
    const inputHeat = power.boilerHeatGj / (power.boilerEfficiency / 100);
    biomassShare = inputHeat > 0 ? ((inputHeat - fossilHeat) / inputHeat) * 100 : 0;
    audits.push({
      label: "掺烧生物质热量占比 P",
      formula: `(${fmt(power.boilerHeatGj, 2)} ÷ ${fmt(power.boilerEfficiency, 1)}% − ${fmt(fossilHeat, 2)}) ÷ (${fmt(power.boilerHeatGj, 2)} ÷ ${fmt(power.boilerEfficiency, 1)}%) × 100%`,
      result: biomassShare,
      unit: "%",
    });
    if (biomassShare < 0) warnings.push("掺烧生物质热量占比计算结果为负：请检查锅炉产热量、锅炉效率或燃料消耗量。");
  }

  // 负荷系数 X = 发电量 / Σ(Pe × t) × 100%
  const capacitySum = power.units.reduce((sum, unit) => sum + num(unit.capacityMw), 0);
  let loadFactor = 0;
  if (capacitySum > 0 && power.operatingHours > 0) {
    loadFactor = (power.powerGenMwh / (capacitySum * power.operatingHours)) * 100;
    audits.push({
      label: "负荷（出力）系数 X",
      formula: `${fmt(power.powerGenMwh, 2)} ÷ (${fmt(capacitySum, 2)} × ${fmt(power.operatingHours, 1)}) × 100%`,
      result: loadFactor,
      unit: "%",
    });
    if (loadFactor > 100) warnings.push("负荷系数超过 100%：请核对发电量、机组容量与运行小时数。");
  }

  if (power.powerGenMwh <= 0) warnings.push("尚未填写发电量（MW·h），无法计算负荷系数与单位供电碳排放。");
  if (power.units.length === 0) warnings.push("尚未填写机组及生产设施信息（附表 C.2）。");

  const metrics: CetsCalcMetric[] = [
    { label: "化石燃料燃烧排放", value: `${fmt(total, 2)} tCO₂` },
    { label: "发电量", value: `${fmt(power.powerGenMwh, 2)} MW·h` },
    { label: "供热量", value: `${fmt(power.heatGj, 2)} GJ` },
    { label: "运行小时数", value: `${fmt(power.operatingHours, 1)} h` },
    { label: "负荷（出力）系数", value: loadFactor > 0 ? `${fmt(loadFactor, 2)} %` : "—" },
    { label: "掺烧生物质热量占比", value: biomassShare !== 0 ? `${fmt(biomassShare, 2)} %` : "—" },
  ];
  if (power.powerGenMwh > 0 && total > 0) {
    metrics.push({ label: "单位发电量碳排放", value: `${fmt(total / power.powerGenMwh, 4)} tCO₂/MW·h` });
  }

  const sections: CetsCalcSection[] = [
    {
      key: "power-combustion",
      title: "化石燃料燃烧排放",
      lines,
      total,
      unit: "tCO₂",
      note: "2026 年度起不再核算购入使用电力排放；购入使用电量纳入附表 C.6 辅助参数报告项。",
    },
  ];
  const extraAudits = audits.filter((a) => !lines.some((l) => l.label === a.label));
  return { sections, total, totalLabel: "发电设施化石燃料燃烧排放量", metrics, warnings, extraAudits };
}

// ───────────────────────────── 钢铁行业 ─────────────────────────────

function calcSteel(data: CetsData): Pick<CetsCalcResult, "sections" | "total" | "totalLabel" | "metrics" | "warnings"> & { extraAudits: CetsCalcLine[] } {
  const warnings: string[] = [];
  const { steel } = data;
  const audits: CetsCalcLine[] = [];

  // 企业层级：化石燃料（物料平衡法，不乘碳氧化率）
  const fuelLines: CetsCalcLine[] = [];
  let fuelTotal = 0;
  steel.fuels.forEach((row) => {
    if (num(row.amount) <= 0) return;
    const line = combustionLine(row, "steel", { useOf: false });
    fuelLines.push({ label: line.label, formula: `${fmt(num(row.amount), 2)} ${fuelStateLabel("steel", row.fuel)} × ${fmt(num(row.ncv), 3)} × ${fmt(num(row.cc), 5)} × 44/12`, result: line.result, unit: "tCO₂" });
    fuelTotal += line.result;
    if (!row.verified) warnings.push(`企业层级燃料行“${line.label}”尚未标记为已核实。`);
  });

  const factorSection = (key: string, title: string, rows: Array<{ type: string; amount: number; ef: number; verified?: boolean }>, note?: string): CetsCalcSection => {
    const lines: CetsCalcLine[] = [];
    let sum = 0;
    rows.forEach((row) => {
      if (num(row.amount) <= 0) return;
      const result = num(row.amount) * num(row.ef);
      lines.push({ label: row.type || "未选种类", formula: `${fmt(num(row.amount), 2)} t × ${fmt(num(row.ef), 4)}`, result, unit: "tCO₂" });
      sum += result;
      if (!row.verified) warnings.push(`${title}“${row.type || "未选种类"}”尚未标记为已核实。`);
    });
    return { key, title, lines, total: sum, unit: "tCO₂", note };
  };

  const carbonate = factorSection("steel-carbonate", "过程排放：碳酸盐分解", steel.carbonates, "排放因子取指南附录 A 附表 A.2 缺省值。");
  const electrodeResult = num(steel.electrode.consumption) * num(steel.electrode.ef);
  const electrodeSection: CetsCalcSection = {
    key: "steel-electrode",
    title: "过程排放：电极消耗",
    lines: steel.electrode.consumption > 0
      ? [{ label: "电极消耗", formula: `${fmt(num(steel.electrode.consumption), 2)} t × ${fmt(num(steel.electrode.ef), 3)}`, result: electrodeResult, unit: "tCO₂" }]
      : [],
    total: electrodeResult,
    unit: "tCO₂",
    note: "电极消耗量来自生产台账；排放因子缺省值 3.663 tCO₂/t。",
  };
  if (steel.electrode.consumption > 0 && !steel.electrode.verified) warnings.push("电极消耗数据尚未标记为已核实。");

  const rawSection = factorSection("steel-raw", "过程排放：外购含碳原料", steel.carbonRaw, "含碳原料按物料平衡法计入，排放因子取附表 A.2。");
  const productSection = factorSection("steel-product", "扣减：含碳产品隐含排放", steel.carbonProduct, "固化在粗钢及外销生铁、粗苯、焦油中的碳予以扣减（不扣减外销冶金渣）。");

  const enterpriseTotal = fuelTotal + carbonate.total + electrodeResult + rawSection.total - productSection.total;
  audits.push({
    label: "企业层级排放量 E企业",
    formula: `${fmt(fuelTotal, 2)} + ${fmt(carbonate.total, 2)} + ${fmt(electrodeResult, 2)} + ${fmt(rawSection.total, 2)} − ${fmt(productSection.total, 2)}`,
    result: enterpriseTotal,
    unit: "tCO₂",
  });

  if (fuelLines.length === 0) warnings.push("尚未填写企业层级化石燃料消耗量。");

  // 工序层级
  const processLines: CetsCalcLine[] = [];
  const processTotals: Record<string, number> = {};
  const processMap = new Map<string, { inSum: number; outSum: number; parts: string[] }>();
  steel.processRows.forEach((row) => {
    if (num(row.amount) <= 0) return;
    const key = row.process || "未选工序";
    const entry = processMap.get(key) || { inSum: 0, outSum: 0, parts: [] };
    const value = num(row.amount) * num(row.ncv) * num(row.cc) * CO2_RATIO;
    if (row.direction === "in") entry.inSum += value;
    else entry.outSum += value;
    entry.parts.push(`${row.direction === "in" ? "+" : "−"}${fmt(num(row.amount), 2)} ${fuelStateLabel("steel", row.fuel)}×${fmt(num(row.ncv), 3)}×${fmt(num(row.cc), 5)}×44/12`);
    processMap.set(key, entry);
    if (!row.verified) warnings.push(`工序行“${key} · ${row.fuel}”尚未标记为已核实。`);
  });
  let processTotal = 0;
  processMap.forEach((entry, key) => {
    const value = entry.inSum - entry.outSum;
    processTotals[key] = value;
    processTotal += value;
    processLines.push({ label: key, formula: `${fmt(entry.inSum, 2)} − ${fmt(entry.outSum, 2)}（${entry.parts.join(" ")}）`, result: value, unit: "tCO₂" });
    if (value < 0) warnings.push(`工序“${key}”净消耗排放为负：请检查输入 / 输出燃料行是否填反。`);
  });

  // 掺烧自产二次能源的化石燃料发电设施
  const blendLines: CetsCalcLine[] = [];
  let blendTotal = 0;
  steel.blendPowerRows.forEach((row) => {
    if (num(row.amount) <= 0) return;
    const of = num(row.of) > 0 ? num(row.of) : 99;
    const result = num(row.amount) * num(row.ncv) * num(row.cc) * (of / 100) * CO2_RATIO;
    blendLines.push({
      label: `${row.unitName || "掺烧发电设施"}（${row.fuel || "未选燃料"}）`,
      formula: `${fmt(num(row.amount), 2)} ${fuelStateLabel("steel", row.fuel)} × ${fmt(num(row.ncv), 3)} × ${fmt(num(row.cc), 5)} × ${fmt(of, 1)}% × 44/12`,
      result,
      unit: "tCO₂",
    });
    blendTotal += result;
    if (!row.verified) warnings.push(`掺烧发电设施“${row.unitName || "未命名"}”尚未标记为已核实。`);
  });
  const otherTotal = enterpriseTotal - processTotal - blendTotal;
  audits.push({
    label: "其他排放 E其他",
    formula: `${fmt(enterpriseTotal, 2)} − ${fmt(processTotal, 2)} − ${fmt(blendTotal, 2)}`,
    result: otherTotal,
    unit: "tCO₂",
  });
  if (processTotal + blendTotal > enterpriseTotal && enterpriseTotal > 0) {
    warnings.push("工序层级与掺烧发电设施排放量之和大于企业层级排放量，E其他 为负，请检查各层级数据口径。");
  }

  const metrics: CetsCalcMetric[] = [
    { label: "企业层级排放量", value: `${fmt(enterpriseTotal, 2)} tCO₂` },
    { label: "粗钢产量", value: `${fmt(steel.crudeSteelOutput, 2)} t` },
    {
      label: "单位粗钢碳排放量",
      value: steel.crudeSteelOutput > 0 ? `${fmt(enterpriseTotal / steel.crudeSteelOutput, 4)} tCO₂/t` : "—",
    },
    { label: "工序层级排放合计", value: `${fmt(processTotal, 2)} tCO₂` },
    { label: "掺烧发电设施排放合计", value: `${fmt(blendTotal, 2)} tCO₂` },
    { label: "其他排放", value: `${fmt(otherTotal, 2)} tCO₂` },
  ];
  if (steel.crudeSteelOutput <= 0) warnings.push("尚未填写粗钢产量，无法计算单位粗钢碳排放量。");
  if (steel.processRows.length === 0) warnings.push("尚未填写工序层级输入 / 输出数据（焦化、烧结、球团、炼铁、转炉、电炉六工序）。");

  // 工序产品产量 → 单位产品排放
  const productMetrics: CetsCalcMetric[] = [];
  steel.processProducts.forEach((row) => {
    if (num(row.output) <= 0 || !row.process) return;
    const value = processTotals[row.process];
    if (typeof value === "number") {
      productMetrics.push({ label: `${row.process}单位${row.product || "产品"}排放`, value: `${fmt(value / num(row.output), 4)} tCO₂/t` });
    }
  });

  const sections: CetsCalcSection[] = [
    { key: "steel-fuel", title: "企业层级：化石燃料燃烧（物料平衡法）", lines: fuelLines, total: fuelTotal, unit: "tCO₂" },
    carbonate,
    electrodeSection,
    rawSection,
    productSection,
    { key: "steel-process", title: "工序层级：化石燃料净消耗排放", lines: processLines, total: processTotal, unit: "tCO₂", note: "E工序,j = Σ 输入 − Σ 输出" },
    { key: "steel-blend", title: "掺烧自产二次能源的化石燃料发电设施", lines: blendLines, total: blendTotal, unit: "tCO₂" },
    { key: "steel-other", title: "其他排放", lines: [{ label: "E其他", formula: `E企业 − ΣE工序 − ΣE掺烧`, result: otherTotal, unit: "tCO₂" }], total: otherTotal, unit: "tCO₂" },
  ];
  return { sections, total: enterpriseTotal, totalLabel: "钢铁企业层级温室气体排放量", metrics: [...metrics, ...productMetrics], warnings, extraAudits: audits };
}

// ───────────────────────────── 水泥行业 ─────────────────────────────

function calcCement(data: CetsData): Pick<CetsCalcResult, "sections" | "total" | "totalLabel" | "metrics" | "warnings"> & { extraAudits: CetsCalcLine[] } {
  const warnings: string[] = [];
  const { cement } = data;
  const audits: CetsCalcLine[] = [];

  // 熟料生产线过程排放
  const lineLines: CetsCalcLine[] = [];
  const lineTotals: Record<string, number> = {};
  let grossProcess = 0;
  let clinkerTotal = 0;
  cement.lines.forEach((line) => {
    const output = num(line.clinkerOutput);
    if (output <= 0) return;
    const ef = CEMENT_CLINKER_EF.find(([name]) => name === line.clinkerType)?.[1] ?? CEMENT_CLINKER_EF[0][1];
    const gross = output * ef;
    const deducted = cement.altRaw
      .filter((row) => row.lineName === line.name && num(row.amount) > 0)
      .reduce((sum, row) => {
        const factor = CEMENT_ALT_RAW.find(([name]) => name === row.material)?.[1] ?? 0;
        return sum + num(row.amount) * factor;
      }, 0);
    const net = gross - deducted;
    lineTotals[line.name] = net;
    clinkerTotal += output;
    grossProcess += gross;
    lineLines.push({
      label: line.name || "熟料生产线",
      formula: `${fmt(output, 2)} t × ${fmt(ef, 3)}${deducted > 0 ? ` − ${fmt(deducted, 2)}（非碳酸盐替代原料扣减）` : ""}`,
      result: net,
      unit: "tCO₂",
    });
    if (net < 0) warnings.push(`熟料生产线“${line.name || "未命名"}”过程排放为负：请检查替代原料消耗量。`);
  });
  // 未指定生产线的替代原料扣减
  let unassignedDeduct = 0;
  cement.altRaw.forEach((row) => {
    if (num(row.amount) <= 0) return;
    if (row.lineName && lineTotals[row.lineName] !== undefined) return;
    const factor = CEMENT_ALT_RAW.find(([name]) => name === row.material)?.[1] ?? 0;
    unassignedDeduct += num(row.amount) * factor;
    if (!row.lineName) warnings.push(`替代原料“${row.material}”未指定所属生产线，已按企业层级统一扣减。`);
  });
  const processTotal = grossProcess - cement.altRaw.reduce((sum, row) => {
    if (num(row.amount) <= 0) return sum;
    const factor = CEMENT_ALT_RAW.find(([name]) => name === row.material)?.[1] ?? 0;
    return sum + num(row.amount) * factor;
  }, 0);
  if (unassignedDeduct > 0) {
    lineLines.push({ label: "企业层级统一扣减（未指定生产线）", formula: `− ${fmt(unassignedDeduct, 2)}`, result: -unassignedDeduct, unit: "tCO₂" });
  }
  audits.push({
    label: "熟料生产过程排放 ΣE过程,j",
    formula: `${fmt(grossProcess, 2)} − 替代原料扣减 ${fmt(grossProcess - processTotal, 2)}`,
    result: processTotal,
    unit: "tCO₂",
  });

  // 化石燃料燃烧排放（熟料生产 + 企业层级其他燃料）
  const fuelLines: CetsCalcLine[] = [];
  let fuelTotal = 0;
  cement.fuels.forEach((row) => {
    if (num(row.amount) <= 0) return;
    const of = num(row.of) > 0 ? num(row.of) : cementOf(row.equipment, row.fuel, defaultOf("cement", row.fuel));
    const line = combustionLine({ ...row, of }, "cement", { useOf: true, defaultOf: of });
    fuelLines.push({
      label: `${row.fuel || "未选燃料"}${row.unitName ? `（${row.unitName}）` : ""}${row.equipment ? ` · ${row.equipment}` : ""}`,
      formula: `${line.formula}`,
      result: line.result,
      unit: "tCO₂",
    });
    fuelTotal += line.result;
    if (!row.verified) warnings.push(`燃料行“${row.fuel}${row.unitName ? `（${row.unitName}）` : ""}”尚未标记为已核实。`);
  });
  if (fuelLines.length === 0) warnings.push("尚未填写熟料生产化石燃料消耗量。");
  if (cement.lines.length === 0) warnings.push("尚未填写熟料生产线及熟料产量（附表 E.4 必需）。");

  const ec = fuelTotal + processTotal;
  const total = ec + num(cement.powerFacilityEmission) + num(cement.otherFacilityEmission);
  audits.push({ label: "企业层级水泥熟料生产排放 Ec", formula: `${fmt(fuelTotal, 2)} + ${fmt(processTotal, 2)}`, result: ec, unit: "tCO₂" });
  audits.push({
    label: "企业层级排放总量 E总",
    formula: `${fmt(ec, 2)} + 发电设施 ${fmt(num(cement.powerFacilityEmission), 2)} + 其他设施 ${fmt(num(cement.otherFacilityEmission), 2)}`,
    result: total,
    unit: "tCO₂",
  });

  const metrics: CetsCalcMetric[] = [
    { label: "熟料生产排放量 Eck", value: `${fmt(ec, 2)} tCO₂` },
    { label: "熟料产量", value: `${fmt(clinkerTotal, 2)} t` },
    { label: "吨熟料碳排放量", value: clinkerTotal > 0 ? `${fmt(ec / clinkerTotal, 4)} tCO₂/t` : "—" },
    { label: "熟料过程排放", value: `${fmt(processTotal, 2)} tCO₂` },
    { label: "发电设施排放量", value: `${fmt(num(cement.powerFacilityEmission), 2)} tCO₂` },
    { label: "其他设施排放量", value: `${fmt(num(cement.otherFacilityEmission), 2)} tCO₂` },
  ];

  const sections: CetsCalcSection[] = [
    { key: "cement-fuel", title: "熟料生产化石燃料燃烧排放", lines: fuelLines, total: fuelTotal, unit: "tCO₂", note: "固体燃料碳氧化率按燃烧设备取值：水泥窑 99%、发电锅炉 95%、工业锅炉 85%；液体 98%、气体 99%。" },
    { key: "cement-process", title: "熟料生产过程排放", lines: lineLines, total: processTotal, unit: "tCO₂", note: "E过程,j = Qck,j × EFck,j − Σ（Qa,p,j × EFa,p）" },
    {
      key: "cement-summary",
      title: "企业层级汇总",
      lines: [
        { label: "水泥熟料生产排放 Ec", formula: `${fmt(fuelTotal, 2)} + ${fmt(processTotal, 2)}`, result: ec, unit: "tCO₂" },
        { label: "发电设施排放量", formula: "引用发电行业核算结果或自备电厂核算", result: num(cement.powerFacilityEmission), unit: "tCO₂" },
        { label: "其他非水泥熟料产品设施排放量", formula: "按适用行业指南核算", result: num(cement.otherFacilityEmission), unit: "tCO₂" },
      ],
      total,
      unit: "tCO₂",
    },
  ];
  return { sections, total, totalLabel: "水泥企业层级温室气体排放总量", metrics, warnings, extraAudits: audits };
}

// ───────────────────────────── 铝冶炼行业 ─────────────────────────────

function calcAluminum(data: CetsData): Pick<CetsCalcResult, "sections" | "total" | "totalLabel" | "metrics" | "warnings"> & { extraAudits: CetsCalcLine[] } {
  const warnings: string[] = [];
  const { aluminum } = data;
  const audits: CetsCalcLine[] = [];

  const rawLines: CetsCalcLine[] = [];
  const effectLines: CetsCalcLine[] = [];
  let rawTotal = 0;
  let effectTotal = 0;
  let liquidTotal = 0;
  let anodeTotal = 0;

  aluminum.cells.forEach((cell) => {
    if (num(cell.anodeConsumption) <= 0 && num(cell.liquidAluminum) <= 0) return;
    const lossRate = num(cell.lossRate) > 0 ? num(cell.lossRate) : ALUMINUM_DEFAULTS.lossRate;
    const sulfur = num(cell.sulfur) >= 0 && cell.sulfur !== undefined ? num(cell.sulfur) : ALUMINUM_DEFAULTS.sulfur;
    const ash = num(cell.ash) >= 0 && cell.ash !== undefined ? num(cell.ash) : ALUMINUM_DEFAULTS.ash;
    const efCf4 = num(cell.efCf4) > 0 ? num(cell.efCf4) : ALUMINUM_DEFAULTS.efCf4;
    const efC2f6 = num(cell.efC2f6) > 0 ? num(cell.efC2f6) : ALUMINUM_DEFAULTS.efC2f6;
    const gwpCf4 = num(cell.gwpCf4) > 0 ? num(cell.gwpCf4) : ALUMINUM_DEFAULTS.gwpCf4;
    const gwpC2f6 = num(cell.gwpC2f6) > 0 ? num(cell.gwpC2f6) : ALUMINUM_DEFAULTS.gwpC2f6;
    const netAnode = num(cell.anodeConsumption) * (1 - lossRate / 100);
    const raw = netAnode * (1 - sulfur / 100 - ash / 100) * CO2_RATIO;
    const effect = efCf4 * num(cell.liquidAluminum) * gwpCf4 * 1e-3 + efC2f6 * num(cell.liquidAluminum) * gwpC2f6 * 1e-3;
    const name = cell.name || "铝电解工序";
    if (num(cell.anodeConsumption) > 0) {
      rawLines.push({
        label: name,
        formula: `${fmt(num(cell.anodeConsumption), 2)} × (1 − ${fmt(lossRate, 2)}%) × (1 − ${fmt(sulfur, 2)}% − ${fmt(ash, 2)}%) × 44/12`,
        result: raw,
        unit: "tCO₂",
      });
      rawTotal += raw;
    }
    if (num(cell.liquidAluminum) > 0) {
      effectLines.push({
        label: name,
        formula: `${fmt(efCf4, 4)} × ${fmt(num(cell.liquidAluminum), 2)} × ${fmt(gwpCf4, 0)} × 10⁻³ + ${fmt(efC2f6, 4)} × ${fmt(num(cell.liquidAluminum), 2)} × ${fmt(gwpC2f6, 0)} × 10⁻³`,
        result: effect,
        unit: "tCO₂e",
      });
      effectTotal += effect;
    }
    liquidTotal += num(cell.liquidAluminum);
    anodeTotal += num(cell.anodeConsumption);
    if (!cell.verified) warnings.push(`铝电解工序“${name}”尚未标记为已核实。`);
  });
  if (aluminum.cells.length === 0) warnings.push("尚未填写铝电解工序（阳极消耗量、铝液产量）。");

  const fuelLines: CetsCalcLine[] = [];
  let fuelTotal = 0;
  aluminum.fuels.forEach((row) => {
    if (num(row.amount) <= 0) return;
    const of = num(row.of) > 0 ? num(row.of) : defaultOf("aluminum", row.fuel);
    const line = combustionLine({ ...row, of }, "aluminum", { useOf: true, defaultOf: of });
    fuelLines.push({ label: line.label, formula: line.formula, result: line.result, unit: line.unit });
    fuelTotal += line.result;
    if (!row.verified) warnings.push(`企业层级燃料行“${line.label}”尚未标记为已核实。`);
  });

  const carbonateLines: CetsCalcLine[] = [];
  let carbonateTotal = 0;
  aluminum.carbonates.forEach((row) => {
    if (num(row.amount) <= 0) return;
    const result = num(row.amount) * num(row.ef);
    carbonateLines.push({ label: row.type || "未选种类", formula: `${fmt(num(row.amount), 2)} t × ${fmt(num(row.ef), 4)}`, result, unit: "tCO₂" });
    carbonateTotal += result;
    if (!row.verified) warnings.push(`碳酸盐“${row.type || "未选种类"}”尚未标记为已核实。`);
  });

  const processTotal = rawTotal + effectTotal;
  const smelting = fuelTotal + rawTotal + effectTotal + carbonateTotal;
  const total = smelting + num(aluminum.powerFacilityEmission) + num(aluminum.otherFacilityEmission);
  audits.push({ label: "铝电解工序排放合计 E工序", formula: `${fmt(rawTotal, 2)} + ${fmt(effectTotal, 2)}`, result: processTotal, unit: "tCO₂e" });
  audits.push({
    label: "铝冶炼设施排放量 E铝冶炼",
    formula: `${fmt(fuelTotal, 2)} + ${fmt(rawTotal, 2)} + ${fmt(effectTotal, 2)} + ${fmt(carbonateTotal, 2)}`,
    result: smelting,
    unit: "tCO₂e",
  });
  audits.push({
    label: "企业层级排放总量 E总",
    formula: `${fmt(smelting, 2)} + 发电设施 ${fmt(num(aluminum.powerFacilityEmission), 2)} + 其他设施 ${fmt(num(aluminum.otherFacilityEmission), 2)}`,
    result: total,
    unit: "tCO₂e",
  });

  const metrics: CetsCalcMetric[] = [
    { label: "铝电解工序排放量", value: `${fmt(processTotal, 2)} tCO₂e` },
    { label: "铝液产量", value: `${fmt(liquidTotal, 2)} tAl` },
    { label: "吨铝碳排放量", value: liquidTotal > 0 ? `${fmt(processTotal / liquidTotal, 4)} tCO₂e/tAl` : "—" },
    { label: "阳极消耗量", value: `${fmt(anodeTotal, 2)} t` },
    { label: "企业层级燃烧排放", value: `${fmt(fuelTotal, 2)} tCO₂` },
    { label: "碳酸盐分解排放", value: `${fmt(carbonateTotal, 2)} tCO₂` },
    { label: "发电设施排放量", value: `${fmt(num(aluminum.powerFacilityEmission), 2)} tCO₂e` },
    { label: "其他设施排放量", value: `${fmt(num(aluminum.otherFacilityEmission), 2)} tCO₂e` },
  ];

  const sections: CetsCalcSection[] = [
    { key: "al-raw", title: "铝电解工序：能源作为原材料用途的排放", lines: rawLines, total: rawTotal, unit: "tCO₂", note: "C阳极净耗 = C阳极 ×（1 − NC损失率）；E原材料 = C阳极净耗 ×（1 − S − A）× 44/12。" },
    { key: "al-effect", title: "铝电解工序：阳极效应排放", lines: effectLines, total: effectTotal, unit: "tCO₂e", note: "E阳极效应 = EFCF4 × P × GWPCF4 × 10⁻³ + EFC2F6 × P × GWPC2F6 × 10⁻³。" },
    { key: "al-fuel", title: "企业层级：化石燃料燃烧排放", lines: fuelLines, total: fuelTotal, unit: "tCO₂", note: "未实测元素碳时 Car = NCV × CC；碳氧化率固体 / 液体 98%、气体 99%。" },
    { key: "al-carbonate", title: "企业层级：碳酸盐分解排放", lines: carbonateLines, total: carbonateTotal, unit: "tCO₂", note: "石灰石 0.44 tCO₂/t、纯碱 0.4149 tCO₂/t。" },
    {
      key: "al-summary",
      title: "企业层级汇总",
      lines: [
        { label: "铝冶炼设施排放量 E铝冶炼", formula: `${fmt(fuelTotal, 2)} + ${fmt(rawTotal, 2)} + ${fmt(effectTotal, 2)} + ${fmt(carbonateTotal, 2)}`, result: smelting, unit: "tCO₂e" },
        { label: "发电设施排放量", formula: "引用发电行业核算结果或自备电厂核算", result: num(aluminum.powerFacilityEmission), unit: "tCO₂e" },
        { label: "其他非铝冶炼产品设施排放量", formula: "按适用行业指南核算", result: num(aluminum.otherFacilityEmission), unit: "tCO₂e" },
      ],
      total,
      unit: "tCO₂e",
    },
  ];
  return { sections, total, totalLabel: "铝冶炼企业层级温室气体排放总量", metrics, warnings, extraAudits: audits };
}

// ───────────────────────────── 进度 ─────────────────────────────

function progressOf(data: CetsData): { filled: number; total: number; percent: number } {
  const items: boolean[] = [!!data.industry, !!data.scopeConfirmed, data.annualDirectEmission > 0];
  if (data.industry === "power") {
    items.push(data.power.units.length > 0, data.power.fuels.some((r) => r.amount > 0), data.power.powerGenMwh > 0, !!data.quality.dqPlan.trim());
  } else if (data.industry === "steel") {
    items.push(
      data.steel.fuels.some((r) => r.amount > 0),
      data.steel.carbonates.some((r) => r.amount > 0) || data.steel.electrode.consumption > 0 || data.steel.carbonRaw.some((r) => r.amount > 0),
      data.steel.processRows.some((r) => r.amount > 0),
      data.steel.crudeSteelOutput > 0,
      !!data.quality.dqPlan.trim(),
    );
  } else if (data.industry === "cement") {
    items.push(data.cement.lines.some((r) => r.clinkerOutput > 0), data.cement.fuels.some((r) => r.amount > 0), !!data.quality.dqPlan.trim());
  } else if (data.industry === "aluminum") {
    items.push(
      data.aluminum.cells.some((c) => c.anodeConsumption > 0 || c.liquidAluminum > 0),
      data.aluminum.fuels.some((r) => r.amount > 0) || data.aluminum.carbonates.some((r) => r.amount > 0),
      !!data.quality.dqPlan.trim(),
    );
  } else {
    items.push(false, false);
  }
  const filled = items.filter(Boolean).length;
  const total = items.length;
  return { filled, total, percent: total ? Math.round((filled / total) * 100) : 0 };
}

export function calculateCets(data: CetsData): CetsCalcResult {
  const verdict = cetsVerdict(data);
  const progress = progressOf(data);
  const base = { verdict, audits: [] as CetsCalcLine[], sections: [] as CetsCalcSection[], total: 0, totalLabel: "年度温室气体排放量", metrics: [] as CetsCalcMetric[], warnings: [] as string[], progress, dataComplete: false };

  if (!data.industry || data.industry === "other" || verdict.status !== "in") {
    if (verdict.status === "out") base.warnings.push("当前判定为“未纳入”：按全国碳市场现行规定，未纳入配额履约管理的单位先不开展本行业核算（界面留空）。");
    return base;
  }

  const calc = data.industry === "power" ? calcPower(data)
    : data.industry === "steel" ? calcSteel(data)
    : data.industry === "cement" ? calcCement(data)
    : calcAluminum(data);

  const hasData = calc.sections.some((section) => section.lines.some((line) => Math.abs(line.result) > 0));
  const warnings = [...calc.warnings];
  if (hasData && calc.total >= CETS_THRESHOLD && data.annualDirectEmission > 0 && data.annualDirectEmission < CETS_THRESHOLD) {
    warnings.push(`核算排放量 ${fmt(calc.total, 0)} tCO₂e 与纳入判定所填年度直接排放量 ${fmt(data.annualDirectEmission, 0)} tCO₂e 不一致，请核对判定数据或核算结果。`);
  }
  return {
    verdict,
    sections: calc.sections,
    audits: [...calc.sections.flatMap((section) => section.lines.filter((line) => line.result !== 0)), ...calc.extraAudits],
    total: calc.total,
    totalLabel: calc.totalLabel,
    metrics: calc.metrics,
    warnings,
    progress,
    dataComplete: hasData,
  };
}

/** 单行燃料排放（界面实时预览用） */
export function fuelRowEmission(industry: CetsIndustry, row: CetsFuelRow, useOf: boolean, fallbackOf?: number): number {
  return combustionLine(row, industry, { useOf, defaultOf: fallbackOf ?? defaultOf(industry, row.fuel) }).result;
}

/** 单行收到基元素碳含量（实测优先，否则 NCV × CC） */
export function fuelRowCar(row: CetsFuelRow): number {
  return num(row.car) > 0 ? num(row.car) : num(row.ncv) * num(row.cc);
}
