import type { CarbonProject } from "@/src/types/project";
import { calculateCets, fmt, fuelRowCar, type CetsCalcResult } from "./calc";
import {
  CEMENT_ALT_RAW, CEMENT_CLINKER_EF, CETS_NOTICE_LINK, cementOf, cetsGuide, findFuelDefault, fuelUnit,
} from "./factors";
import type { CetsData, CetsFuelRow } from "./types";

export interface CetsReportTable {
  id: string;
  title: string;
  columns: string[];
  rows: string[][];
  note?: string;
}

const dash = (value: string | undefined | null) => (value && value.trim() ? value.trim() : "—");
const yn = (value?: boolean) => (value ? "是" : "否");
const pendingCell = "【待填写】";

/** 基本信息行（附表 C.1 / E.1） */
export function cetsProfileRows(project: CarbonProject, data: CetsData): Array<[string, string]> {
  const guide = cetsGuide(data.industry);
  const p = data.profile;
  const rows: Array<[string, string]> = [
    ["单位名称", dash(project.info.client || project.info.name)],
    ["统一社会信用代码", dash(p.creditCode)],
    ["单位地址", dash(p.address || project.info.location)],
    ["行业分类代码及名称", dash(p.industryCode || (guide ? `${guide.code} ${guide.label}` : ""))],
    ["法定代表人", dash(p.legalRep)],
    ["联系人及联系电话", [p.contact, p.phone].filter((v) => v && v.trim()).join(" / ") || "—"],
    ["主要产品及产能", dash(p.mainProduct)],
    ["报告年度", `${project.info.year || "—"} 年`],
    ["是否首次纳入全国碳市场", dash(p.firstYear)],
    ["核算边界说明", dash(data.boundaryNote || project.info.boundary)],
  ];
  if (p.remark && p.remark.trim()) rows.push(["其他说明", p.remark.trim()]);
  return rows;
}

export function cetsProfileFieldDefs() {
  return [
    { key: "creditCode", label: "统一社会信用代码" },
    { key: "address", label: "单位地址" },
    { key: "industryCode", label: "行业分类代码及名称" },
    { key: "legalRep", label: "法定代表人" },
    { key: "contact", label: "联系人" },
    { key: "phone", label: "联系电话" },
    { key: "mainProduct", label: "主要产品及产能" },
    { key: "firstYear", label: "是否首次纳入（是 / 否）" },
    { key: "remark", label: "其他说明" },
  ];
}

function fuelRowCells(row: CetsFuelRow, industry: CetsData["industry"], useOf: boolean): string[] {
  const of = useOf ? (row.of && row.of > 0 ? row.of : cementOf(row.equipment, row.fuel, findFuelDefault(industry === "other" ? "" : industry, row.fuel)?.of ?? 99)) : 100;
  return [
    row.unitName || "—",
    row.fuel || "—",
    fmt(row.amount, 2),
    fuelUnit(row.fuel, industry === "other" ? "" : industry),
    fmt(row.ncv, 3),
    fmt(row.cc, 5),
    fmt(fuelRowCar(row), 5),
    useOf ? fmt(of, 1) : "—",
  ];
}

function fuelColumns(industry: "power" | "cement" | "aluminum" | "steel"): string[] {
  return ["机组 / 生产线", "燃料品种", "消耗量", "单位", "低位发热量", "单位热值含碳量", "元素碳含量", industry === "steel" ? "碳氧化率(%)" : "碳氧化率(%)"];
}

/** 按行业生成官方附表（预览与 Word 共用） */
export function cetsReportTables(project: CarbonProject, data: CetsData, calc: CetsCalcResult = calculateCets(data)): CetsReportTable[] {
  const tables: CetsReportTable[] = [];
  const profileRows = cetsProfileRows(project, data).map(([k, v]) => [k, v]);
  const guide = cetsGuide(data.industry);
  if (!guide || calc.verdict.status !== "in") return tables;

  if (data.industry === "power") {
    tables.push({ id: "C.1", title: "附表 C.1 重点排放单位基本信息", columns: ["项目", "内容"], rows: profileRows });
    tables.push({
      id: "C.2", title: "附表 C.2 机组及生产设施信息",
      columns: ["机组名称", "燃料类型", "燃料名称", "机组类别", "装机容量(MW)", "锅炉 / 燃气轮机", "数据来源"],
      rows: data.power.units.map((u) => [dash(u.unitName), dash(u.fuelType), dash(u.fuelName), dash(u.unitClass), fmt(u.capacityMw, 2), dash(u.boiler), dash(u.source)]),
      note: "按机组逐台填写；自备电厂一并填列。",
    });
    tables.push({
      id: "C.3", title: "附表 C.3 化石燃料燃烧排放表",
      columns: [...fuelColumns("power"), "排放量(tCO₂)"],
      rows: data.power.fuels.filter((r) => r.amount > 0).map((r) => [
        ...fuelRowCells(r, "power", true),
        fmt(calculateRowEmission(r, "power"), 2),
      ]),
      note: "E燃烧 = Σ（FCi × Car,i × OFi × 44/12）；实测元素碳时直接使用 Car，未实测时 Car = NCVar × CC。",
    });
    const total = calc.total;
    const loadFactor = calc.metrics.find((m) => m.label.includes("负荷"))?.value || "—";
    const biomass = calc.metrics.find((m) => m.label.includes("掺烧"))?.value || "—";
    tables.push({
      id: "C.4", title: "附表 C.4 生产数据及排放量汇总表",
      columns: ["项目", "数值", "单位"],
      rows: [
        ["发电量", fmt(data.power.powerGenMwh, 2), "MW·h"],
        ["供热量", fmt(data.power.heatGj, 2), "GJ"],
        ["运行小时数", fmt(data.power.operatingHours, 1), "h"],
        ["负荷（出力）系数", loadFactor, "%"],
        ["掺烧生物质热量占比", biomass, "%"],
        ["化石燃料燃烧排放量", fmt(total, 2), "tCO₂"],
        ["年度温室气体排放总量", fmt(total, 2), "tCO₂"],
      ],
      note: "2026 年度起不再核算购入使用电力排放，购入使用电量在附表 C.6 辅助参数中报告。",
    });
    tables.push({
      id: "C.5", title: "附表 C.5 元素碳含量和低位发热量的确定方式",
      columns: ["燃料品种", "低位发热量确定方式", "元素碳含量确定方式", "数据来源", "是否已核实"],
      rows: data.power.fuels.filter((r) => r.amount > 0).map((r) => [
        r.fuel,
        r.car && r.car > 0 ? "实测（收到基）" : `缺省值 / 实测（NCV ${fmt(r.ncv, 3)}）`,
        r.car && r.car > 0 ? "实测元素碳（收到基）" : "NCV × 单位热值含碳量",
        dash(r.source),
        yn(r.verified),
      ]),
    });
    tables.push({
      id: "C.6", title: "附表 C.6 辅助参数报告项",
      columns: ["参数", "数值", "单位"],
      rows: [
        ["锅炉产热量 Qcr", fmt(data.power.boilerHeatGj, 2), "GJ"],
        ["锅炉效率 η", fmt(data.power.boilerEfficiency, 1), "%"],
        ["购入使用电量", dash(data.profile.purchasedPower), "MW·h"],
        ["运行小时数", fmt(data.power.operatingHours, 1), "h"],
        ["负荷（出力）系数", loadFactor, "%"],
      ],
    });
  }

  if (data.industry === "steel") {
    const s = data.steel;
    tables.push({ id: "C.1", title: "附表 C.1 企业基本信息表", columns: ["项目", "内容"], rows: profileRows });
    tables.push({
      id: "C.2", title: "附表 C.2 工序生产设施信息表",
      columns: ["工序名称", "主要产品", "产品产量(t)", "燃料输入行数", "燃料输出行数"],
      rows: Array.from(new Set(s.processRows.map((r) => r.process))).map((process) => {
        const product = s.processProducts.find((p) => p.process === process);
        return [process, product?.product || "—", product ? fmt(product.output, 2) : "—", String(s.processRows.filter((r) => r.process === process && r.direction === "in").length), String(s.processRows.filter((r) => r.process === process && r.direction === "out").length)];
      }),
    });
    const rows: string[][] = [];
    s.fuels.filter((r) => r.amount > 0).forEach((r) => rows.push(["化石燃料燃烧", r.fuel, fmt(r.amount, 2), fuelUnit(r.fuel, "steel"), `NCV ${fmt(r.ncv, 3)} / CC ${fmt(r.cc, 5)}`, fmt(r.amount * r.ncv * r.cc * 44 / 12, 2)]));
    s.carbonates.filter((r) => r.amount > 0).forEach((r) => rows.push(["碳酸盐分解", r.type, fmt(r.amount, 2), "t", `EF ${fmt(r.ef, 4)}`, fmt(r.amount * r.ef, 2)]));
    if (s.electrode.consumption > 0) rows.push(["电极消耗", "电极", fmt(s.electrode.consumption, 2), "t", `EF ${fmt(s.electrode.ef, 3)}`, fmt(s.electrode.consumption * s.electrode.ef, 2)]);
    s.carbonRaw.filter((r) => r.amount > 0).forEach((r) => rows.push(["含碳原料", r.type, fmt(r.amount, 2), "t", `EF ${fmt(r.ef, 4)}`, fmt(r.amount * r.ef, 2)]));
    s.carbonProduct.filter((r) => r.amount > 0).forEach((r) => rows.push(["含碳产品（扣减）", r.type, fmt(r.amount, 2), "t", `EF ${fmt(r.ef, 4)}`, `-${fmt(r.amount * r.ef, 2)}`]));
    tables.push({ id: "C.3", title: "附表 C.3 企业层级生产数据及排放量表", columns: ["排放类别", "品种", "活动数据", "单位", "参数", "排放量(tCO₂)"], rows });
    tables.push({
      id: "C.4", title: "附表 C.4 工序生产数据及排放量表",
      columns: ["工序名称", "输入排放(tCO₂)", "输出排放(tCO₂)", "净排放(tCO₂)", "产品产量(t)", "单位产品排放(tCO₂/t)"],
      rows: Array.from(new Set(s.processRows.map((r) => r.process))).map((process) => {
        const inSum = s.processRows.filter((r) => r.process === process && r.direction === "in").reduce((sum, r) => sum + r.amount * r.ncv * r.cc * 44 / 12, 0);
        const outSum = s.processRows.filter((r) => r.process === process && r.direction === "out").reduce((sum, r) => sum + r.amount * r.ncv * r.cc * 44 / 12, 0);
        const output = s.processProducts.find((p) => p.process === process)?.output || 0;
        return [process, fmt(inSum, 2), fmt(outSum, 2), fmt(inSum - outSum, 2), output > 0 ? fmt(output, 2) : "—", output > 0 ? fmt((inSum - outSum) / output, 4) : "—"];
      }),
    });
    const sectionTotal = (key: string) => calc.sections.find((x) => x.key === key)?.total ?? 0;
    tables.push({
      id: "C.5", title: "附表 C.5 排放量汇总表",
      columns: ["层级 / 类别", "排放量(tCO₂)", "占比"],
      rows: [
        ["企业层级排放量 E企业", fmt(calc.total, 2), calc.total > 0 ? "100.00%" : "—"],
        ["其中：工序层级排放合计", fmt(sectionTotal("steel-process"), 2), calc.total > 0 ? `${fmt((sectionTotal("steel-process") / calc.total) * 100, 2)}%` : "—"],
        ["其中：掺烧发电设施排放合计", fmt(sectionTotal("steel-blend"), 2), calc.total > 0 ? `${fmt((sectionTotal("steel-blend") / calc.total) * 100, 2)}%` : "—"],
        ["其中：其他排放", fmt(sectionTotal("steel-other"), 2), calc.total > 0 ? `${fmt((sectionTotal("steel-other") / calc.total) * 100, 2)}%` : "—"],
      ],
    });
    tables.push({
      id: "C.6", title: "附表 C.6 辅助报告项",
      columns: ["参数", "数值", "单位"],
      rows: [
        ["粗钢产量", fmt(s.crudeSteelOutput, 2), "t"],
        ["单位粗钢碳排放量", s.crudeSteelOutput > 0 ? fmt(calc.total / s.crudeSteelOutput, 4) : "—", "tCO₂/t"],
        ["掺烧发电设施排放量", fmt(sectionTotal("steel-blend"), 2), "tCO₂"],
      ],
    });
  }

  if (data.industry === "cement") {
    const c = data.cement;
    tables.push({ id: "E.1", title: "附表 E.1 企业基本信息", columns: ["项目", "内容"], rows: profileRows });
    tables.push({
      id: "E.2", title: "附表 E.2 生产线及排放设施信息",
      columns: ["生产线名称", "熟料类别", "熟料产量(t)", "数据来源"],
      rows: c.lines.map((l) => [dash(l.name), dash(l.clinkerType), fmt(l.clinkerOutput, 2), dash(l.source)]),
    });
    tables.push({
      id: "E.3", title: "附表 E.3 熟料生产化石燃料燃烧排放表",
      columns: ["生产线", "燃料品种", "燃烧设备", "消耗量", "单位", "低位发热量", "单位热值含碳量", "碳氧化率(%)", "排放量(tCO₂)"],
      rows: c.fuels.filter((r) => r.amount > 0).map((r) => [
        dash(r.unitName), r.fuel, dash(r.equipment), fmt(r.amount, 2), fuelUnit(r.fuel, "cement"), fmt(r.ncv, 3), fmt(r.cc, 5),
        fmt(r.of && r.of > 0 ? r.of : cementOf(r.equipment, r.fuel, 99), 1), fmt(calculateRowEmission(r, "cement"), 2),
      ]),
      note: "固体燃料碳氧化率按燃烧设备取值：水泥窑 99%、发电锅炉 95%、工业锅炉 85%；液体 98%、气体 99%。",
    });
    const processRows: string[][] = [];
    c.lines.forEach((l) => {
      const ef = CEMENT_CLINKER_EF.find(([name]) => name === l.clinkerType)?.[1] ?? 0;
      processRows.push([l.name, l.clinkerType, fmt(l.clinkerOutput, 2), fmt(ef, 3), "—", "—", "—", fmt(l.clinkerOutput * ef, 2)]);
    });
    c.altRaw.filter((r) => r.amount > 0).forEach((r) => {
      const factor = CEMENT_ALT_RAW.find(([name]) => name === r.material)?.[1] ?? 0;
      processRows.push([dash(r.lineName), "非碳酸盐替代原料扣减", "—", "—", r.material, fmt(r.amount, 2), fmt(factor, 3), `-${fmt(r.amount * factor, 2)}`]);
    });
    tables.push({
      id: "E.4", title: "附表 E.4 熟料生产过程排放表",
      columns: ["生产线", "熟料类别 / 项目", "熟料产量(t)", "过程排放因子", "替代原料", "消耗量(t)", "扣减系数", "排放量(tCO₂)"],
      rows: processRows,
      note: "E过程,j = Qck,j × EFck,j − Σ（Qa,p,j × EFa,p）",
    });
    const processTotal = calc.sections.find((x) => x.key === "cement-process")?.total ?? 0;
    const fuelTotal = calc.sections.find((x) => x.key === "cement-fuel")?.total ?? 0;
    tables.push({
      id: "E.5", title: "附表 E.5 熟料生产数据及排放量汇总表",
      columns: ["项目", "数值", "单位"],
      rows: [
        ["熟料产量合计", fmt(c.lines.reduce((sum, l) => sum + l.clinkerOutput, 0), 2), "t"],
        ["化石燃料燃烧排放", fmt(fuelTotal, 2), "tCO₂"],
        ["熟料生产过程排放", fmt(processTotal, 2), "tCO₂"],
        ["水泥熟料生产排放量 Eck", fmt(fuelTotal + processTotal, 2), "tCO₂"],
        ["吨熟料碳排放量", c.lines.reduce((sum, l) => sum + l.clinkerOutput, 0) > 0 ? fmt((fuelTotal + processTotal) / c.lines.reduce((sum, l) => sum + l.clinkerOutput, 0), 4) : "—", "tCO₂/t"],
      ],
    });
    tables.push({
      id: "E.7", title: "附表 E.7 企业层级生产数据、排放量汇总及辅助参数报告表",
      columns: ["项目", "数值", "单位"],
      rows: [
        ["水泥熟料生产排放量 Ec", fmt(fuelTotal + processTotal, 2), "tCO₂"],
        ["发电设施排放量", fmt(c.powerFacilityEmission, 2), "tCO₂"],
        ["其他设施排放量", fmt(c.otherFacilityEmission, 2), "tCO₂"],
        ["企业层级排放总量 E总", fmt(calc.total, 2), "tCO₂"],
      ],
    });
  }

  if (data.industry === "aluminum") {
    const a = data.aluminum;
    tables.push({ id: "C.1", title: "附表 C.1 企业基本信息表", columns: ["项目", "内容"], rows: profileRows });
    tables.push({
      id: "C.2", title: "附表 C.2 铝电解工序生产设施信息表",
      columns: ["铝电解工序", "阳极消耗量(t)", "铝液产量(tAl)", "阳极损失率(%)", "阳极含硫量(%)", "阳极灰分含量(%)", "数据来源", "是否已核实"],
      rows: a.cells.map((c) => [dash(c.name), fmt(c.anodeConsumption, 2), fmt(c.liquidAluminum, 2), fmt(c.lossRate, 2), fmt(c.sulfur, 2), fmt(c.ash, 2), dash(c.source), yn(c.verified)]),
    });
    tables.push({
      id: "C.3", title: "附表 C.3 铝电解工序能源作为原材料用途的排放表",
      columns: ["铝电解工序", "阳极消耗量(t)", "阳极损失率(%)", "阳极净耗(t)", "含硫量(%)", "灰分含量(%)", "排放量(tCO₂)"],
      rows: a.cells.filter((c) => c.anodeConsumption > 0).map((c) => {
        const net = c.anodeConsumption * (1 - c.lossRate / 100);
        const emission = net * (1 - c.sulfur / 100 - c.ash / 100) * 44 / 12;
        return [dash(c.name), fmt(c.anodeConsumption, 2), fmt(c.lossRate, 2), fmt(net, 2), fmt(c.sulfur, 2), fmt(c.ash, 2), fmt(emission, 2)];
      }),
      note: "E原材料,j = C阳极净耗,j ×（1 − S阳极 − A阳极）× 44/12；C阳极净耗 = C阳极 ×（1 − NC损失率）。",
    });
    tables.push({
      id: "C.4", title: "附表 C.4 铝电解工序阳极效应排放表",
      columns: ["铝电解工序", "铝液产量(tAl)", "EF CF₄(kgCF₄/tAl)", "EF C₂F₆(kgC₂F₆/tAl)", "GWP CF₄", "GWP C₂F₆", "排放量(tCO₂e)"],
      rows: a.cells.filter((c) => c.liquidAluminum > 0).map((c) => {
        const emission = c.efCf4 * c.liquidAluminum * c.gwpCf4 * 1e-3 + c.efC2f6 * c.liquidAluminum * c.gwpC2f6 * 1e-3;
        return [dash(c.name), fmt(c.liquidAluminum, 2), fmt(c.efCf4, 4), fmt(c.efC2f6, 4), fmt(c.gwpCf4, 0), fmt(c.gwpC2f6, 0), fmt(emission, 2)];
      }),
      note: "E阳极效应,j = EFCF4 × P × GWPCF4 × 10⁻³ + EFC2F6 × P × GWPC2F6 × 10⁻³。",
    });
    const rawTotal = calc.sections.find((x) => x.key === "al-raw")?.total ?? 0;
    const effectTotal = calc.sections.find((x) => x.key === "al-effect")?.total ?? 0;
    const liquid = a.cells.reduce((sum, c) => sum + c.liquidAluminum, 0);
    tables.push({
      id: "C.5", title: "附表 C.5 铝电解工序生产数据及排放量汇总表",
      columns: ["项目", "数值", "单位"],
      rows: [
        ["铝液产量合计", fmt(liquid, 2), "tAl"],
        ["能源作为原材料用途排放", fmt(rawTotal, 2), "tCO₂"],
        ["阳极效应排放", fmt(effectTotal, 2), "tCO₂e"],
        ["铝电解工序排放量", fmt(rawTotal + effectTotal, 2), "tCO₂e"],
        ["吨铝碳排放量", liquid > 0 ? fmt((rawTotal + effectTotal) / liquid, 4) : "—", "tCO₂e/tAl"],
      ],
    });
    tables.push({
      id: "C.7", title: "附表 C.7 企业层级化石燃料燃烧排放表",
      columns: ["燃料品种", "消耗量", "单位", "低位发热量", "单位热值含碳量", "元素碳含量", "碳氧化率(%)", "排放量(tCO₂)"],
      rows: a.fuels.filter((r) => r.amount > 0).map((r) => [
        r.fuel, fmt(r.amount, 2), fuelUnit(r.fuel, "aluminum"), fmt(r.ncv, 3), fmt(r.cc, 5), fmt(fuelRowCar(r), 5),
        fmt(r.of && r.of > 0 ? r.of : findFuelDefault("aluminum", r.fuel)?.of ?? 98, 1), fmt(calculateRowEmission(r, "aluminum"), 2),
      ]),
    });
    tables.push({
      id: "C.8", title: "附表 C.8 企业层级碳酸盐分解排放表",
      columns: ["碳酸盐种类", "消耗量(t)", "排放因子(tCO₂/t)", "排放量(tCO₂)"],
      rows: a.carbonates.filter((r) => r.amount > 0).map((r) => [r.type, fmt(r.amount, 2), fmt(r.ef, 4), fmt(r.amount * r.ef, 2)]),
    });
    tables.push({
      id: "C.9", title: "附表 C.9 铝冶炼设施排放量汇总表",
      columns: ["项目", "排放量(tCO₂e)"],
      rows: [
        ["化石燃料燃烧排放", fmt(calc.sections.find((x) => x.key === "al-fuel")?.total ?? 0, 2)],
        ["能源作为原材料用途排放", fmt(rawTotal, 2)],
        ["阳极效应排放", fmt(effectTotal, 2)],
        ["碳酸盐分解排放", fmt(calc.sections.find((x) => x.key === "al-carbonate")?.total ?? 0, 2)],
        ["铝冶炼设施排放量合计", fmt((calc.sections.find((x) => x.key === "al-fuel")?.total ?? 0) + rawTotal + effectTotal + (calc.sections.find((x) => x.key === "al-carbonate")?.total ?? 0), 2)],
      ],
    });
    tables.push({
      id: "C.10", title: "附表 C.10 企业层级排放量汇总表",
      columns: ["项目", "排放量(tCO₂e)"],
      rows: [
        ["铝冶炼设施排放量", fmt((calc.sections.find((x) => x.key === "al-fuel")?.total ?? 0) + rawTotal + effectTotal + (calc.sections.find((x) => x.key === "al-carbonate")?.total ?? 0), 2)],
        ["发电设施排放量", fmt(a.powerFacilityEmission, 2)],
        ["其他非铝冶炼产品设施排放量", fmt(a.otherFacilityEmission, 2)],
        ["企业层级排放总量 E总", fmt(calc.total, 2)],
      ],
    });
  }

  return tables;
}

function calculateRowEmission(row: CetsFuelRow, industry: "power" | "steel" | "cement" | "aluminum"): number {
  const useOf = industry !== "steel";
  const of = useOf ? (row.of && row.of > 0 ? row.of : cementOf(row.equipment, row.fuel, findFuelDefault(industry, row.fuel)?.of ?? 99)) : 100;
  return row.amount * fuelRowCar(row) * (of / 100) * 44 / 12;
}

/** 报告用：指南与官方来源 */
export function cetsSources(data: CetsData) {
  const guide = cetsGuide(data.industry);
  if (!guide) return [];
  return [
    { name: guide.guidelineTitle, code: guide.guidelineCode, date: guide.guidelineDate, url: guide.guidelineUrl },
    { name: guide.noticeTitle, code: "", date: "", url: guide.noticeUrl },
    { name: "《关于做好 2026 年全国碳排放权交易市场有关工作的通知》（环办气候函〔2026〕32号）", code: "", date: "纳入门槛：年度直接排放量 2.6 万吨 CO₂e", url: CETS_NOTICE_LINK },
  ];
}

export { pendingCell };
