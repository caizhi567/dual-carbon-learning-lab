import {
  A3_PARAMS, B_PARAMS, C1_PARAMS, MU_PER_HA, RISK_RATE, T_TO_CO2,
  a3Rate, bRatio, c1Delta,
} from "./params";

export type StandType = "纯林" | "针阔混交";

export interface AreaRow {
  id: string;
  year: number;
  projectName: string;
  township: string;
  forestCategory: string;
  designSpecies: string;
  mixRatio: string;
  operationMu: number;
  qualifiedMu: number;
  coniferRatio: number;
  broadleafRatio: number;
  shrubRatio: number;
  group: string;
  note: string;
}

export interface AreaRowCalc extends AreaRow {
  layerLabel: string;
  coniferMu: number;
  broadleafMu: number;
  shrubMu: number;
  includedMu: number;
  checkMu: number;
  includedHa: number;
  shrubHa: number;
}

export interface LayerParam {
  species: string;
  stand: StandType;
  cover: number;
  tbe: number;
  cf: number;
  clearYear: number;
  clearRatio: number;
  harvestYear: number;
  harvestRatio: number;
  initialC: number;
  forestType: string;
  soilType: string;
  seedlingAge: number;
}

export interface ToolkitProject {
  name: string;
  location: string;
  region: string;
  methodology: string;
  startDate: string;
  creditingStartDate: string;
  creditingYears: number;
  riskRate: number;
  areaRows: AreaRow[];
  layers: Record<string, LayerParam>;
  updatedAt?: string;
}

export interface LayerGroup {
  key: string;
  year: number;
  group: string;
  label: string;
  stand: StandType;
  count: number;
  qualifiedMu: number;
  coniferMu: number;
  broadleafMu: number;
  shrubMu: number;
  includedMu: number;
  includedHa: number;
  shrubHa: number;
}

export interface AreaTotals {
  rows: number;
  operationMu: number;
  qualifiedMu: number;
  coniferMu: number;
  broadleafMu: number;
  shrubMu: number;
  includedMu: number;
  checkMu: number;
  includedHa: number;
  shrubHa: number;
}

export interface LayerYearRow {
  seq: number;
  year: number;
  startDate: string;
  endDate: string;
  age: number;
  areaHa: number;
  cover: number;
  rate: number | null;
  gain: number;
  lossE: number;
  lossP: number;
  biom: number;
  dom: number;
  soc: number;
  removal: number;
  cbiom: number;
}

export interface LayerCalc {
  layer: LayerParam;
  key: string;
  year: number;
  areaGroup: string;
  layerNo: number;
  title: string;
  areaHa: number;
  age0: number;
  effectiveGroup: string;
  validation: "ok" | "missing-rate" | "no-area";
  annual: LayerYearRow[];
  totals: { biom: number; dom: number; soc: number; removal: number };
}

export interface AnnualRow {
  seq: number;
  year: number;
  startDate: string;
  endDate: string;
  biom: number;
  dom: number;
  soc: number;
  removal: number;
  baseline: number;
  leakage: number;
  riskDeduction: number;
  net: number;
  intensity: number;
}

export interface ToolkitResult {
  areaRows: AreaRowCalc[];
  areaTotals: AreaTotals;
  layerGroups: LayerGroup[];
  layers: LayerCalc[];
  annual: AnnualRow[];
  totalAreaHa: number;
  totals: {
    biom: number;
    dom: number;
    soc: number;
    removal: number;
    baseline: number;
    leakage: number;
    riskDeduction: number;
    net: number;
    average: number;
    intensity: number;
  };
  endDate: string;
  warnings: string[];
}

export const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
export const round4 = (value: number) => Math.round((value + Number.EPSILON) * 10000) / 10000;

export function standOfGroup(group: string): StandType {
  return group === "针阔混" ? "针阔混交" : "纯林";
}

export function layerLabel(group: string): string {
  return group === "针阔混" ? "针阔混交林" : `针叶${group}纯林`;
}

export function layerTitle(year: number, group: string): string {
  return `${year} · ${layerLabel(group)}`;
}

export function calcAreaRow(row: AreaRow): AreaRowCalc {
  const qualified = Number(row.qualifiedMu) || 0;
  const broadleafMu = round2(qualified * (Number(row.broadleafRatio) || 0));
  const shrubMu = round2(qualified * (Number(row.shrubRatio) || 0));
  const coniferMu = round2(qualified - broadleafMu - shrubMu);
  const includedMu = round2(qualified - shrubMu);
  const checkMu = round2(qualified - coniferMu - broadleafMu - shrubMu);
  return {
    ...row,
    layerLabel: layerLabel(row.group),
    coniferMu,
    broadleafMu,
    shrubMu,
    includedMu,
    checkMu,
    includedHa: round4(includedMu / MU_PER_HA),
    shrubHa: round4(shrubMu / MU_PER_HA),
  };
}

export function calcAreaTotals(rows: AreaRowCalc[]): AreaTotals {
  const sum = (pick: (row: AreaRowCalc) => number) => rows.reduce((total, row) => total + pick(row), 0);
  return {
    rows: rows.length,
    operationMu: round2(sum((row) => Number(row.operationMu) || 0)),
    qualifiedMu: round2(sum((row) => Number(row.qualifiedMu) || 0)),
    coniferMu: round2(sum((row) => row.coniferMu)),
    broadleafMu: round2(sum((row) => row.broadleafMu)),
    shrubMu: round2(sum((row) => row.shrubMu)),
    includedMu: round2(sum((row) => row.includedMu)),
    checkMu: round2(sum((row) => row.checkMu)),
    includedHa: round4(sum((row) => row.includedHa)),
    shrubHa: round4(sum((row) => row.shrubHa)),
  };
}

export function buildLayerGroups(rows: AreaRowCalc[]): LayerGroup[] {
  const map = new Map<string, LayerGroup>();
  for (const row of rows) {
    if (!row.year || !row.group) continue;
    const key = `${row.year}|${row.group}`;
    const found = map.get(key) || {
      key,
      year: Number(row.year),
      group: row.group,
      label: layerLabel(row.group),
      stand: standOfGroup(row.group),
      count: 0,
      qualifiedMu: 0,
      coniferMu: 0,
      broadleafMu: 0,
      shrubMu: 0,
      includedMu: 0,
      includedHa: 0,
      shrubHa: 0,
    };
    found.count += 1;
    found.qualifiedMu = round2(found.qualifiedMu + row.qualifiedMu);
    found.coniferMu = round2(found.coniferMu + row.coniferMu);
    found.broadleafMu = round2(found.broadleafMu + row.broadleafMu);
    found.shrubMu = round2(found.shrubMu + row.shrubMu);
    found.includedMu = round2(found.includedMu + row.includedMu);
    found.includedHa = round4(found.includedHa + row.includedHa);
    found.shrubHa = round4(found.shrubHa + row.shrubHa);
    map.set(key, found);
  }
  return [...map.values()].sort((a, b) => a.year - b.year || (a.stand === "纯林" ? 0 : 1) - (b.stand === "纯林" ? 0 : 1) || a.group.localeCompare(b.group, "zh"));
}

export function defaultLayer(year: number, group: string, region: string): LayerParam {
  const stand = standOfGroup(group);
  const forestType = stand === "纯林"
    ? (region === "全国" ? "北方针叶" : "北方针叶")
    : "北方针阔混";
  return {
    species: stand === "纯林" ? group : "",
    stand,
    cover: 0.1,
    tbe: 0,
    cf: 0,
    clearYear: year,
    clearRatio: 1,
    harvestYear: 0,
    harvestRatio: 0,
    initialC: 0,
    forestType,
    soilType: "针叶",
    seedlingAge: 0,
  };
}

/** 让碳层参数与「面积拆分」里的碳层一一对应：新增层补默认值，已删除层移除。 */
export function syncLayers(project: ToolkitProject, groups: LayerGroup[]): Record<string, LayerParam> {
  const next: Record<string, LayerParam> = {};
  for (const group of groups) {
    next[group.key] = project.layers[group.key] || defaultLayer(group.year, group.group, project.region);
  }
  return next;
}

export function parseDate(value: string): Date {
  const [y, m, d] = String(value || "").split("-").map(Number);
  if (!y || !m || !d) return new Date(Number.NaN);
  return new Date(y, m - 1, d);
}

export function formatDate(date: Date): string {
  if (Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Excel EDATE 口径：按整月数推进，目标月没有对应日时落到该月最后一天。 */
export function addMonths(value: string, months: number): Date {
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return date;
  const y = date.getFullYear();
  const m = date.getMonth() + months;
  const targetYear = y + Math.floor(m / 12);
  const targetMonth = ((m % 12) + 12) % 12;
  const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
  return new Date(targetYear, targetMonth, Math.min(date.getDate(), lastDay));
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function creditingEndDate(start: string, years: number): string {
  if (!start || !years) return "";
  return formatDate(addDays(addMonths(start, 12 * years), -1));
}

export function effectiveGroup(layer: LayerParam): string {
  return layer.stand === "纯林" ? layer.species.trim() : "针阔混";
}

export function calculateForestry(project: ToolkitProject, precomputedRows?: AreaRowCalc[], precomputedGroups?: LayerGroup[]): ToolkitResult {
  const warnings: string[] = [];
  const areaRows = precomputedRows || project.areaRows.map(calcAreaRow);
  const areaTotals = calcAreaTotals(areaRows);
  const layerGroups = precomputedGroups || buildLayerGroups(areaRows);
  const years = Math.min(40, Math.max(1, Math.round(Number(project.creditingYears) || 20)));
  if (Number(project.creditingYears) < 20 || Number(project.creditingYears) > 40) warnings.push("计入期长度应在 20—40 年范围内。");
  const startYear = Number(String(project.creditingStartDate || "").slice(0, 4));
  if (!startYear) warnings.push("尚未填写有效的计入期开始日期。");
  if (!project.startDate) warnings.push("尚未填写项目开工日期。");

  const layers: LayerCalc[] = layerGroups.map((group, index) => {
    const layer = project.layers[group.key] || defaultLayer(group.year, group.group, project.region);
    const groupForLookup = effectiveGroup(layer);
    const areaHa = group.includedHa;
    const age0 = startYear ? startYear - group.year + 1 : 0;
    const hasRate = Boolean(A3_PARAMS[project.region]?.[groupForLookup]);
    const validation: LayerCalc["validation"] = areaHa <= 0 ? "no-area" : !hasRate ? "missing-rate" : "ok";
    const annual: LayerYearRow[] = [];
    let previousC = Number(layer.initialC) || 0;
    let previousHarvest = 0;
    for (let seq = 1; seq <= years; seq += 1) {
      const start = addMonths(project.creditingStartDate, 12 * (seq - 1));
      const end = addDays(addMonths(project.creditingStartDate, 12 * seq), -1);
      const year = Number.isNaN(start.getTime()) ? startYear + seq - 1 : start.getFullYear();
      const age = age0 + seq - 1;
      const rate = hasRate ? a3Rate(project.region, groupForLookup, age) : null;
      const rateValue = rate ?? 0;
      const cover = Math.min(1, Math.max(0, Number(layer.cover) || 0));
      const gain = areaHa * (1 - cover) * rateValue * T_TO_CO2;
      const lossE = layer.clearYear > 0 && year === Number(layer.clearYear)
        ? areaHa * (Number(layer.tbe) || 0) * (Number(layer.cf) || 0) * (Number(layer.clearRatio) || 0) * T_TO_CO2
        : 0;
      const cbiom = previousC * (1 - previousHarvest) + rateValue * (1 - cover);
      const lossP = layer.harvestYear > 0 && year === Number(layer.harvestYear)
        ? areaHa * cbiom * (Number(layer.harvestRatio) || 0) * T_TO_CO2
        : 0;
      const biom = gain - lossE - lossP;
      const deltaBiomass = areaHa * (1 - cover) * rateValue;
      const ratio = bRatio(layer.forestType, age);
      const dom = deltaBiomass * (ratio.litter + ratio.dead) * T_TO_CO2;
      const soc = areaHa * c1Delta(layer.soilType, age) * T_TO_CO2;
      const removal = biom + dom + soc;
      annual.push({
        seq, year, startDate: formatDate(start), endDate: formatDate(end),
        age, areaHa, cover, rate, gain, lossE, lossP, biom, dom, soc, removal, cbiom,
      });
      previousC = cbiom;
      previousHarvest = layer.harvestYear > 0 && year === Number(layer.harvestYear) ? (Number(layer.harvestRatio) || 0) : 0;
    }
    const sum = (pick: (row: LayerYearRow) => number) => annual.reduce((total, row) => total + pick(row), 0);
    if (validation === "missing-rate") {
      warnings.push(`第 ${index + 1} 层（${group.year} · ${layer.species || "未填树种"}）：表 A.3「${project.region}」查不到树种组「${groupForLookup}」，该层固碳速率为 0。纯林请填写表 A.3 原名（如油松、落叶松）；混交林请把林分改为「针阔混交」。`);
    }
    if (validation === "no-area") warnings.push(`第 ${index + 1} 层（${group.year} · ${group.group}）面积为 0，请检查面积拆分表。`);
    if (layer.stand === "纯林" && layer.species && !hasRate && groupForLookup) {
      // 提示已在 missing-rate 中给出
    }
    return {
      layer, key: group.key, year: group.year, areaGroup: group.group, layerNo: index + 1,
      title: `${group.year} · ${layer.stand === "纯林" ? layer.species || "未填树种" : "针阔混交林"}`,
      areaHa, age0, effectiveGroup: groupForLookup, validation, annual,
      totals: { biom: sum((row) => row.biom), dom: sum((row) => row.dom), soc: sum((row) => row.soc), removal: sum((row) => row.removal) },
    };
  });

  const totalAreaHa = layerGroups.reduce((total, group) => total + group.includedHa, 0);
  const riskRate = Number.isFinite(project.riskRate) ? project.riskRate : RISK_RATE;
  const annual: AnnualRow[] = [];
  for (let seq = 1; seq <= years; seq += 1) {
    const first = layers[0]?.annual[seq - 1];
    const start = addMonths(project.creditingStartDate, 12 * (seq - 1));
    const end = addDays(addMonths(project.creditingStartDate, 12 * seq), -1);
    const sum = (pick: (item: LayerCalc) => number) => layers.reduce((total, item) => total + pick(item), 0);
    const biom = sum((item) => item.annual[seq - 1]?.biom || 0);
    const dom = sum((item) => item.annual[seq - 1]?.dom || 0);
    const soc = sum((item) => item.annual[seq - 1]?.soc || 0);
    const removal = biom + dom + soc;
    const baseline = 0;
    const leakage = 0;
    const riskDeduction = removal * riskRate;
    const net = (removal - baseline - leakage) * (1 - riskRate);
    annual.push({
      seq,
      year: Number.isNaN(start.getTime()) ? startYear + seq - 1 : start.getFullYear(),
      startDate: formatDate(start),
      endDate: formatDate(end),
      biom, dom, soc, removal, baseline, leakage, riskDeduction, net,
      intensity: totalAreaHa > 0 ? net / totalAreaHa : 0,
    });
    if (!first) continue;
  }
  const sumAnnual = (pick: (row: AnnualRow) => number) => annual.reduce((total, row) => total + pick(row), 0);
  const removalTotal = sumAnnual((row) => row.removal);
  const netTotal = sumAnnual((row) => row.net);
  const average = years > 0 ? netTotal / years : 0;
  const endDate = creditingEndDate(project.creditingStartDate, years);
  if (areaTotals.checkMu !== 0) warnings.push(`面积拆分表合计校核为 ${areaTotals.checkMu.toFixed(2)} 亩，应为 0；请检查每行「合格面积 = 针叶 + 阔叶 + 灌木」。`);
  return {
    areaRows, areaTotals, layerGroups, layers, annual, totalAreaHa, endDate,
    totals: {
      biom: sumAnnual((row) => row.biom),
      dom: sumAnnual((row) => row.dom),
      soc: sumAnnual((row) => row.soc),
      removal: removalTotal,
      baseline: 0,
      leakage: 0,
      riskDeduction: sumAnnual((row) => row.riskDeduction),
      net: netTotal,
      average,
      intensity: totalAreaHa > 0 ? average / totalAreaHa : 0,
    },
    warnings: [...new Set(warnings)],
  };
}

export function newAreaRow(): AreaRow {
  return {
    id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    year: new Date().getFullYear(),
    projectName: "",
    township: "",
    forestCategory: "防护林",
    designSpecies: "",
    mixRatio: "7:3",
    operationMu: 0,
    qualifiedMu: 0,
    coniferRatio: 0.7,
    broadleafRatio: 0.3,
    shrubRatio: 0,
    group: "油松",
    note: "",
  };
}

export function normalizeProject(input: unknown): ToolkitProject | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<ToolkitProject>;
  if (!Array.isArray(raw.areaRows) || !raw.layers) return null;
  const areaRows: AreaRow[] = raw.areaRows.map((row, index) => ({
    id: String(row?.id || `row-${index + 1}`),
    year: Number(row?.year) || 0,
    projectName: String(row?.projectName || ""),
    township: String(row?.township || ""),
    forestCategory: String(row?.forestCategory || ""),
    designSpecies: String(row?.designSpecies || ""),
    mixRatio: String(row?.mixRatio || ""),
    operationMu: Number(row?.operationMu) || 0,
    qualifiedMu: Number(row?.qualifiedMu) || 0,
    coniferRatio: Number(row?.coniferRatio) || 0,
    broadleafRatio: Number(row?.broadleafRatio) || 0,
    shrubRatio: Number(row?.shrubRatio) || 0,
    group: String(row?.group || "油松"),
    note: String(row?.note || ""),
  }));
  const layers: Record<string, LayerParam> = {};
  for (const [key, value] of Object.entries(raw.layers)) {
    const layer = value as Partial<LayerParam>;
    layers[key] = {
      species: String(layer.species || ""),
      stand: layer.stand === "针阔混交" ? "针阔混交" : "纯林",
      cover: Number(layer.cover) || 0,
      tbe: Number(layer.tbe) || 0,
      cf: Number(layer.cf) || 0,
      clearYear: Number(layer.clearYear) || 0,
      clearRatio: Number(layer.clearRatio) || 0,
      harvestYear: Number(layer.harvestYear) || 0,
      harvestRatio: Number(layer.harvestRatio) || 0,
      initialC: Number(layer.initialC) || 0,
      forestType: String(layer.forestType || "北方针叶"),
      soilType: String(layer.soilType || "针叶"),
      seedlingAge: Number(layer.seedlingAge) || 0,
    };
  }
  const project: ToolkitProject = {
    name: String(raw.name || ""),
    location: String(raw.location || ""),
    region: A3_PARAMS[String(raw.region || "")] ? String(raw.region) : "京津晋冀鲁",
    methodology: String(raw.methodology || "CCER—14—001—V02"),
    startDate: String(raw.startDate || ""),
    creditingStartDate: String(raw.creditingStartDate || ""),
    creditingYears: Math.min(40, Math.max(20, Number(raw.creditingYears) || 40)),
    riskRate: Number.isFinite(Number(raw.riskRate)) ? Number(raw.riskRate) : RISK_RATE,
    areaRows,
    layers,
    updatedAt: raw.updatedAt,
  };
  const groups = buildLayerGroups(project.areaRows.map(calcAreaRow));
  project.layers = syncLayers(project, groups);
  return project;
}

export function blankProject(): ToolkitProject {
  return {
    name: "",
    location: "",
    region: "京津晋冀鲁",
    methodology: "CCER—14—001—V02",
    startDate: "",
    creditingStartDate: "",
    creditingYears: 40,
    riskRate: RISK_RATE,
    areaRows: [],
    layers: {},
  };
}

export function countGroups(project: ToolkitProject) {
  return buildLayerGroups(project.areaRows.map(calcAreaRow)).length;
}

export { A3_PARAMS, B_PARAMS, C1_PARAMS, RISK_RATE, MU_PER_HA, T_TO_CO2 };
