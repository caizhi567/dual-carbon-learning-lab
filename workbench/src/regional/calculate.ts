import { defaultGwp, domains, gasLabels, type DomainKey, type GasKey, type InventorySheet, type RegionalProject, type RegionalRow, type UncertaintyRow } from "./model";

export interface RowResult {
  id: string;
  label: string;
  sheetId: string;
  sheetTitle: string;
  domain: DomainKey;
  gas: GasKey;
  gasTons: number;   // 气体实物量（吨，可为负，表示净吸收）
  co2e: number;      // 二氧化碳当量（吨）
  inputs: RegionalRow["values"];
  gwp: number;
  note: string;
}

export interface DomainResult {
  key: DomainKey;
  name: string;
  short: string;
  color: string;
  co2e: number;
  share: number;
  gases: Record<GasKey, number>;
  rows: RowResult[];
}

export interface KeyCategory extends RowResult { share: number; cumulative: number; key: boolean; }

export interface UncertaintyResult extends UncertaintyRow { combined: number; contribution: number; linkedCo2e: number; }

export interface InventoryResult {
  rows: RowResult[];
  domains: DomainResult[];
  totalCo2e: number;
  gasTotals: Record<GasKey, number>;
  keyCategories: KeyCategory[];
  uncertainty: UncertaintyResult[];
  filledRows: number;
  totalRows: number;
}

const zeroGases = (): Record<GasKey, number> => ({ CO2: 0, CH4: 0, N2O: 0, HFCs: 0, PFCs: 0, SF6: 0, NF3: 0 });

// 每张表的公式与《碳配额一本通》第 44～49、75、88 页及教材式 3-1～3-36 对应。
// 输出统一为「气体实物量（吨）」，再由 row.gwp 折算 CO₂e，保证可复核。
export function rowGasTons(sheet: InventorySheet, r: RegionalRow): number {
  const { a, b, c, d } = r.values;
  switch (sheet.id) {
    case "energy-fuel":
      return a * b * c * d * 44 / 12;
    case "energy-power":
      return a * b * c * d;
    case "energy-fugitive":
      return a * b * c - d;
    case "energy-biomass":
      return a * b * c * d;
    case "industry":
      return a * b * c * d;
    case "agriculture":
      return a * b * c * d;
    case "lulucf":
      return a * b * c * d * 44 / 12;
    case "waste":
      return a * b * c - d;
    default:
      return a * b * c - d;
  }
}

export function rowFormulaText(sheet: InventorySheet, r?: RegionalRow): string {
  const v = r?.values;
  const f = (n: number) => Number.isFinite(n) ? new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 6 }).format(n) : "0";
  const vals = v ? `（当前取值 ${f(v.a)} × ${f(v.b)} × ${f(v.c)} × ${f(v.d)}）` : "";
  switch (sheet.id) {
    case "energy-fuel": return `① × ② × ③ × ④ × 44/12${vals}`;
    case "energy-power": return `① × ② × 方向系数 × 修正系数${vals}`;
    case "energy-fugitive": return `① × ② × 换算 − 扣减${vals}`;
    case "lulucf": return `① × ② × ③ × 符号 × 44/12${vals}`;
    case "waste": return `① × ② × 系数 − 扣减${vals}`;
    default: return `① × ② × 系数 × 修正${vals}`;
  }
}

export function calculateInventory(project: RegionalProject, uncertaintyRows?: UncertaintyRow[]): InventoryResult {
  const rows: RowResult[] = [];
  for (const sheet of project.sheets) {
    for (const r of sheet.rows) {
      const gasTons = rowGasTons(sheet, r);
      rows.push({
        id: r.id, label: r.label, sheetId: sheet.id, sheetTitle: sheet.title, domain: sheet.domain, gas: r.gas,
        gasTons, co2e: gasTons * (Number.isFinite(r.gwp) ? r.gwp : defaultGwp[r.gas]),
        inputs: { ...r.values }, gwp: r.gwp, note: r.note,
      });
    }
  }
  const gasTotals = zeroGases();
  for (const row of rows) gasTotals[row.gas] += row.gasTons;
  const totalCo2e = rows.reduce((sum, row) => sum + row.co2e, 0);

  const domainResults: DomainResult[] = domains.map((d) => {
    const dRows = rows.filter((r) => r.domain === d.key);
    const gases = zeroGases();
    for (const r of dRows) gases[r.gas] += r.gasTons;
    const co2e = dRows.reduce((sum, r) => sum + r.co2e, 0);
    return { key: d.key, name: d.name, short: d.short, color: d.color, co2e, share: totalCo2e ? co2e / totalCo2e : 0, gases, rows: dRows };
  });

  // 关键类别：按 |CO₂e| 排序，累计占比首次达到 80% 之前（含）为关键类别
  const sorted = [...rows].filter((r) => r.co2e !== 0).sort((x, y) => Math.abs(y.co2e) - Math.abs(x.co2e));
  const basis = sorted.reduce((sum, r) => sum + Math.abs(r.co2e), 0);
  let cumulative = 0;
  let reached = false;
  const keyCategories: KeyCategory[] = sorted.map((r) => {
    const share = basis ? Math.abs(r.co2e) / basis : 0;
    cumulative += share;
    const key = !reached;
    if (cumulative >= 0.8) reached = true;
    return { ...r, share, cumulative, key };
  });

  const uncertainty: UncertaintyResult[] = [];
  for (const u of uncertaintyRows ?? defaultUncertaintyRows()) {
    const linked = rows.find((r) => r.id === u.linkId);
    const linkedCo2e = linked?.co2e ?? 0;
    const combined = Math.sqrt(u.activityU ** 2 + u.factorU ** 2);
    uncertainty.push({ ...u, combined, contribution: basis ? (Math.abs(linkedCo2e) / basis) * combined : 0, linkedCo2e });
  }

  return {
    rows, domains: domainResults, totalCo2e, gasTotals, keyCategories, uncertainty,
    filledRows: rows.filter((r) => r.co2e !== 0).length, totalRows: rows.length,
  };
}

// 不确定度表可随项目保存（localStorage 键 regional-inventory-uncertainty:v1）
export const UNCERTAINTY_KEY = "regional-inventory-uncertainty:v1";
export { gasLabels };

function defaultUncertaintyRows(): UncertaintyRow[] {
  try {
    const raw = JSON.parse(localStorage.getItem(UNCERTAINTY_KEY) || "null");
    if (Array.isArray(raw)) {
      return raw.filter((u) => u && typeof u.id === "string").map((u) => ({
        id: String(u.id), label: String(u.label ?? ""), method: String(u.method ?? ""),
        activityU: Number(u.activityU) || 0, factorU: Number(u.factorU) || 0, linkId: String(u.linkId ?? ""),
      }));
    }
  } catch { /* 忽略损坏的本地记录 */ }
  return [
    { id: "u-fuel", label: "化石燃料燃烧", method: "部门法（排放因子法）", activityU: 0, factorU: 0, linkId: "fuel-power" },
    { id: "u-industry", label: "工业过程 · 水泥/钢铁", method: "排放因子法", activityU: 0, factorU: 0, linkId: "ind-cement" },
    { id: "u-agri", label: "农业 · 稻田/畜禽", method: "排放因子法", activityU: 0, factorU: 0, linkId: "agr-rice-single" },
    { id: "u-landfill", label: "废弃物 · 填埋", method: "一阶衰减模型", activityU: 0, factorU: 0, linkId: "wst-landfill" },
    { id: "u-fugitive", label: "逸散排放", method: "排放因子法", activityU: 0, factorU: 0, linkId: "fug-underground-key" },
  ];
}

export function formatNumber(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
}
