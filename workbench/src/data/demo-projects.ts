import type { CarbonProject, ProjectKind, SourceMeta } from "@/src/types/project";
import { migrateProject } from "@/src/migrations/project";

const demoSource = (source: string, unit: string): SourceMeta => ({
  source,
  reference: unit,
  sourceYear: 2025,
  verified: false,
  isDemo: true,
  owner: "example",
});

const now = "2026-09-26T14:32:00+08:00";

export const emissionDemo: CarbonProject = {
  id: "demo-emission-2025",
  schemaVersion: 2,
  kind: "emission",
  isDemo: true,
  status: "review",
  info: {
    name: "某制造企业 2025 年碳排放报告",
    client: "某制造企业有限公司",
    year: 2025,
    location: "中国 某省 某市",
    boundary: "组织控制边界内的固定燃烧、移动燃烧、外购电力及选定的其他间接排放。",
  },
  activities: [
    { id: "e1", scope: 2, category: "外购能源", name: "外购电力", quantity: 1_250_000, unit: "kWh", factor: 0.42, factorMassUnit: "kgCO2e", factorActivityUnit: "kWh", evidenceNo: "DL-2025", quality: "high", sourceMeta: demoSource("演示排放因子，请按项目所在地官方数据核实", "kgCO2e/kWh") },
    { id: "e2", scope: 1, category: "固定燃烧", name: "天然气", quantity: 248_000, unit: "m3", factor: 2.16, factorMassUnit: "kgCO2e", factorActivityUnit: "m3", evidenceNo: "RQ-2025", quality: "high", sourceMeta: demoSource("演示排放因子，请核实", "kgCO2e/m3") },
    { id: "e3", scope: 1, category: "移动燃烧", name: "柴油", quantity: 62_000, unit: "L", factor: 2.63, factorMassUnit: "kgCO2e", factorActivityUnit: "L", evidenceNo: "CY-2025", quality: "medium", sourceMeta: demoSource("演示排放因子，请核实", "kgCO2e/L") },
    { id: "e4", scope: 3, category: "上游运输", name: "原材料运输", quantity: 840_000, unit: "tkm", factor: 0.083, factorMassUnit: "kgCO2e", factorActivityUnit: "tkm", quality: "medium", sourceMeta: demoSource("演示运输因子，请核实", "kgCO2e/tkm") },
    { id: "e5", scope: 3, category: "采购商品", name: "原材料", quantity: 4_200, unit: "t", factor: 0.18, factorMassUnit: "tCO2e", factorActivityUnit: "t", quality: "low", sourceMeta: demoSource("演示材料因子，请核实", "tCO2e/t") },
  ],
  products: [],
  forestry: [],
  forestrySettings: { methodologyName: "不适用", methodologyVersion: "", creditingYears: 0, enabledPools: [] },
  scenarios: [{ id: "s1", name: "综合减排方案", reductions: { e1: 10, e2: 5, e3: 20, e4: 8, e5: 3 } }],
  report: { title: "温室气体排放核算与分析报告", client: "某制造企业有限公司", compiler: "待填写", date: "2026-09-26", hiddenSections: [] },
  createdAt: now,
  updatedAt: now,
};

export const productDemo: CarbonProject = {
  ...structuredClone(emissionDemo),
  id: "demo-product-2025",
  kind: "product",
  info: { ...emissionDemo.info, name: "产品 A 生命周期碳足迹分析", boundary: "从原材料获取到产品出厂。" },
  activities: [],
  products: [{
    id: "p1",
    name: "产品 A",
    output: 10_000,
    outputUnit: "件",
    functionalUnit: "1 件产品 A",
    stages: [
      { id: "st1", name: "原材料获取", order: 1, activities: [{ id: "pa1", stageId: "st1", category: "材料", name: "钢材", materialName: "钢材", quantity: 120, unit: "t", factor: 1.9, factorMassUnit: "tCO2e", factorActivityUnit: "t", quality: "medium", sourceMeta: demoSource("演示材料因子，请核实", "tCO2e/t") }] },
      { id: "st2", name: "生产制造", order: 2, activities: [{ id: "pa2", stageId: "st2", category: "能源", name: "生产电力", quantity: 86_000, unit: "kWh", factor: 0.42, factorMassUnit: "kgCO2e", factorActivityUnit: "kWh", quality: "high", sourceMeta: demoSource("演示电力因子，请核实", "kgCO2e/kWh") }] },
      { id: "st3", name: "运输", order: 3, activities: [{ id: "pa3", stageId: "st3", category: "运输", name: "成品运输", quantity: 42_000, unit: "tkm", factor: 0.083, factorMassUnit: "kgCO2e", factorActivityUnit: "tkm", quality: "medium", sourceMeta: demoSource("演示运输因子，请核实", "kgCO2e/tkm") }] },
    ],
  }],
  report: { ...emissionDemo.report, title: "产品碳足迹分析报告" },
};

export const forestryDemo: CarbonProject = migrateProject({
  id: "demo-forestry",
  schemaVersion: 1,
  kind: "forestry",
  isDemo: true,
  status: "review",
  info: { name: "某造林碳汇项目", client: "某生态建设有限公司", owner: "某生态建设有限公司", year: 2025, location: "中国 某省 某市 某县", boundary: "项目边界内三个林班、六个小班，共 1000 ha。", areaHa: 1000, startDate: "2025-01-01", longitude: 108.9, latitude: 34.3 },
  activities: [],
  products: [],
  forestrySettings: { methodologyName: "通用造林碳汇演示方法学配置", methodologyVersion: "DEMO-1.0（待核实）", creditingYears: 30, enabledPools: ["aboveground", "belowground"] },
  forestry: [
    forest("f1", "林班 01", "0101", 180, "油松", 2025, 46, 1.36, 0.24, 0.42, 0.47),
    forest("f2", "林班 01", "0102", 150, "侧柏", 2025, 40, 1.31, 0.25, 0.46, 0.47),
    forest("f3", "林班 02", "0201", 175, "栓皮栎", 2025, 52, 1.42, 0.28, 0.56, 0.47),
    forest("f4", "林班 02", "0202", 165, "刺槐", 2025, 49, 1.38, 0.26, 0.53, 0.47),
    forest("f5", "林班 03", "0301", 170, "油松", 2025, 45, 1.36, 0.24, 0.42, 0.47),
    forest("f6", "林班 03", "0302", 160, "侧柏", 2025, 41, 1.31, 0.25, 0.46, 0.47),
  ],
  scenarios: [],
  report: { title: "造林碳汇分析报告", client: "某生态建设有限公司", compiler: "待填写", date: "2026-09-26", hiddenSections: [] },
  createdAt: now,
  updatedAt: now,
});

function forest(id: string, forestUnit: string, code: string, areaHa: number, species: string, plantingYear: number, stockM3Ha: number, bef: number, rootShootRatio: number, woodDensityTPerM3: number, carbonFraction: number) {
  return { id, forestUnit, code, areaHa, species, plantingYear, initialAge: 1, densityPerHa: 1667, survivalRate: 0.9, preservationRate: 0.85, averageDbhCm: 12, averageHeightM: 8, stockM3Ha, bef, rootShootRatio, woodDensityTPerM3, carbonFraction, baselineTco2e: 0, projectEmissionsTco2e: areaHa * 0.35, leakageTco2e: 0, bufferRate: 0.1, sourceMeta: demoSource("演示树种参数，需以适用方法学或实测数据核实", "参数组合") };
}

export const demoProjects = [emissionDemo, productDemo, forestryDemo];

export function createBlankProject(kind: ProjectKind, name: string): CarbonProject {
  const created = new Date().toISOString();
  return migrateProject({
    id: crypto.randomUUID(), schemaVersion: 2, kind, isDemo: false, status: "draft",
    info: { name, client: "", year: new Date().getFullYear(), location: "", boundary: "" },
    activities: [], products: kind === "product" ? [{ id: crypto.randomUUID(), name: "产品 1", output: 0, outputUnit: "件", functionalUnit: "1 件产品", stages: [] }] : [],
    forestry: [], forestrySettings: { methodologyName: "待填写", methodologyVersion: "待核实", creditingYears: 30, enabledPools: ["aboveground", "belowground"] },
    scenarios: [], disclosure: kind === "disclosure" ? { sections: {}, evidence: "" } : undefined,
    enterpriseReport: kind === "emission" ? { fields: {}, equipment: [], meters: [], evidence: [] } : undefined,
    report: { title: kind === "forestry" ? "造林碳汇分析报告" : kind === "product" ? "产品碳足迹分析报告" : kind === "disclosure" ? "碳信息披露与 ESG 草稿" : "企业温室气体排放核算报告", client: "", compiler: "", date: created.slice(0, 10), hiddenSections: [] },
    createdAt: created, updatedAt: created,
  });
}
