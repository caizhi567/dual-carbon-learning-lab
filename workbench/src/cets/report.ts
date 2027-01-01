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

/** 数据质量文字内容：用户未填写时生成与所选指南附录对应的通用方案条款，避免正式导出出现空白叙事。 */
export function cetsQualityNarrative(data: CetsData) {
  const guide = cetsGuide(data.industry);
  const basis = guide ? `${guide.guidelineTitle}${guide.qualityAppendix}` : "适用的行业核算与报告指南";
  return {
    dqPlan: (data.quality.dqPlan || "").trim() || `本单位按照${basis}建立并执行数据质量控制方案，覆盖数据确定方式、计量器具配备与检定/校准、检测频次、缺失数据处理、数据内部质量控制和质量保证、采样制样（如适用）、原始凭证和台账记录管理以及月度信息化存证等要求。关键参数按指南规定开展月度信息化存证；当核算边界、生产工艺、燃料品种、计量器具或数据来源发生重大变化时，及时修订本方案并保留修订记录。`,
    meterNote: (data.quality.meterNote || "").trim() || "计量器具按指南和相应计量标准配备，依法经检定合格或校准并在有效期内使用；燃料消耗量、产量等优先采用计量器具实测值或结算凭证数据；燃料发热量、元素碳含量等按指南规定频次检测，保留检测报告编号、检测日期和能力资质等溯源信息；不具备检测条件时按指南采用缺省值并说明原因。",
    evidenceNote: (data.quality.evidenceNote || "").trim() || "原始记录、购销存台账、计量记录、结算凭证、检测报告、数据审核记录和月度存证记录按指南要求归档保存，确保数据可追溯、可复核。",
  };
}

const dash = (value: string | undefined | null) => (value && value.trim() ? value.trim() : "—");
const yn = (value?: boolean) => (value ? "是" : "否");
const pendingCell = "【待填写】";
const MONTH_LABELS = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
const monthlyColumns = (prefix: string[]) => [...prefix, "单位", ...MONTH_LABELS, "全年", "获取方式", "数据来源", "支撑材料"];
const monthlyRow = (prefix: string[], unit: string) => [...prefix, unit, ...MONTH_LABELS.map(() => "—"), "—", "—", "—", "—"];
const otherInfoTables = (prefix: "C.7" | "E.8" | "C.14"): CetsReportTable[] => [
  {
    id: prefix,
    title: `附表 ${prefix} 其他信息（计量器具检定/校准信息）`,
    columns: ["序号", "设备名称", "设备型号", "安装位置", "检定/校准方式", "检定/校准日期"],
    rows: [["1", "—", "—", "—", "自校/外检", "—"]],
    note: "按实际计量器具逐项填写；可从“数据质量”步骤的计量器具说明中整理。",
  },
  {
    id: `${prefix}-2`,
    title: `附表 ${prefix} 其他信息（续：人员培训信息）`,
    columns: ["序号", "培训内容", "培训方式", "参加人员姓名", "参加人员职务", "培训日期"],
    rows: [["1", "—", "线下/线上", "—", "—", "—"]],
    note: "填写报告年度内与温室气体排放核算、报告相关的培训信息。",
  },
];
const cemsColumns = (first: string[]) => [...first, "报告月份", "厂家名称", "设备型号", "日期", "二氧化碳体积浓度(%)", "标准状态下干基二氧化碳质量浓度(g/m³)", "标准状态下干烟气平均流速(m/s)", "标准状态下干烟气体积流量(10⁴Nm³/d)", "二氧化碳排放量(t/d)", "干基含氧量(%)", "烟气温度(℃)", "烟气湿度(%)", "固定源直接相关的生产设施负荷(%)"];

/** 基本信息行（附表 C.1 / E.1） */
export function cetsProfileRows(project: CarbonProject, data: CetsData): Array<[string, string]> {
  const guide = cetsGuide(data.industry);
  const p = data.profile;
  const isPower = data.industry === "power";
  const isCement = data.industry === "cement";
  const isAluminum = data.industry === "aluminum";
  const rows: Array<[string, string]> = [];
  const add = (label: string, value?: string) => rows.push([label, dash(value)]);

  add(isPower ? "重点排放单位名称" : "企业名称", project.info.client || project.info.name);
  add("统一社会信用代码", p.creditCode);
  add(isPower ? "单位性质（营业执照）" : "企业类型", p.enterpriseType);
  add("企业住所", p.registeredAddress);
  add("法定代表人", p.legalRep);
  add("注册资本（万元人民币）", p.registeredCapital);
  add(isPower ? "注册日期" : "成立日期", p.establishmentDate);
  add(isPower ? "生产经营场所地址（省、市、县详细地址）" : "生产经营场所地址", p.address || project.info.location);
  add("排污许可证编号", p.permitNo);
  if (isCement) {
    add("生产许可证编号", p.productionPermitNo);
    add("生产许可证产品名称", p.productionPermitProduct);
    add("所属集团名称", p.groupName);
  }
  if (isPower) {
    add("生产经营场所经纬度", [p.longitude, p.latitude].filter((value) => value && value.trim()).join("，"));
    add("生产经营场所经纬度对应的海拔高度（m）", p.altitude);
    add("行业分类", guide?.label);
  } else {
    add("企业主营业务所属行业", p.businessIndustry || ({
      steel: "钢铁", cement: "建材", aluminum: "有色", other: "",
    } as Record<string, string>)[data.industry]);
    add("企业层级行业分类及代码", p.industryCode);
    add("企业层级行业子类", p.subIndustry);
    add("企业层级主营产品统计代码", p.productCode);
    add("纳入全国碳排放权交易市场的行业分类及代码", guide?.code);
  }
  add("纳入全国碳排放权交易市场的行业子类", p.cetsSubClass || (isPower ? guide?.code : guide?.facility));
  if (!isPower) add("纳入全国碳排放权交易市场的主营产品统计代码", p.cetsProductCode);
  add("报送主管部门", p.supervisingAuthority);
  add("报告联系人", p.contact);
  add("联系电话", p.phone);
  add("电子邮箱", p.email);
  add("生产经营变化情况", p.productionChanges);
  add(isPower ? "本年度编制温室气体排放报告的技术服务机构名称" : "企业委托编制本年度温室气体排放报告的技术服务机构名称", p.technicalServiceAgency);
  add(isPower ? "本年度编制温室气体排放报告的技术服务机构统一社会信用代码" : "企业委托编制本年度温室气体排放报告的技术服务机构统一社会信用代码", p.technicalServiceAgencyCode);
  if (isPower) {
    add("本年度提供煤质分析报告的检验检测机构／实验室名称", p.coalTestingAgency);
    add("本年度提供煤质分析报告的检验检测机构／实验室统一社会信用代码", p.coalTestingAgencyCode);
  } else {
    add("企业委托提供检验检测和计量器具维护校准服务的技术服务机构名称", p.testingServiceAgency);
    add("企业委托提供检验检测和计量器具维护校准服务的技术服务机构统一社会信用代码", p.testingServiceAgencyCode);
  }
  if (isCement || isAluminum) {
    const facility = isCement ? data.cement : data.aluminum;
    add("工业总产值（万元）", p.industrialOutput);
    add("纳入全国碳排放权交易市场的发电设施经核算的二氧化碳排放量（tCO₂）", fmt(facility.powerFacilityEmission, 2));
    add("未纳入全国碳排放权交易市场的发电设施二氧化碳排放量（tCO₂）", p.nonCetsPowerFacilityEmission);
    add("其他非本行业产品生产设施温室气体排放量（tCO₂e）", fmt(facility.otherFacilityEmission, 2));
  }
  if (data.industry === "steel") {
    add("纳入发电行业全国碳排放权交易市场的发电设施经核算的二氧化碳排放量（tCO₂）", p.cetsPowerFacilityEmission);
  }
  if (p.remark && p.remark.trim()) rows.push(["其他说明", p.remark.trim()]);
  return rows;
}

export function cetsProfileFieldDefs(): Array<{ key: string; label: string; wide?: boolean }> {
  return [
    { key: "creditCode", label: "统一社会信用代码" },
    { key: "enterpriseType", label: "企业类型（营业执照）" },
    { key: "registeredAddress", label: "企业住所", wide: true },
    { key: "legalRep", label: "法定代表人" },
    { key: "registeredCapital", label: "注册资本（万元人民币）" },
    { key: "establishmentDate", label: "成立日期" },
    { key: "address", label: "生产经营场所地址", wide: true },
    { key: "permitNo", label: "排污许可证编号", wide: true },
    { key: "productionPermitNo", label: "生产许可证编号（水泥等）" },
    { key: "productionPermitProduct", label: "生产许可证产品名称（水泥等）" },
    { key: "groupName", label: "所属集团名称" },
    { key: "industryCode", label: "企业层级行业分类及代码" },
    { key: "subIndustry", label: "企业层级行业子类" },
    { key: "productCode", label: "企业层级主营产品统计代码" },
    { key: "cetsSubClass", label: "纳入全国碳市场的行业子类" },
    { key: "cetsProductCode", label: "纳入全国碳市场的主营产品统计代码" },
    { key: "supervisingAuthority", label: "报送主管部门" },
    { key: "contact", label: "联系人" },
    { key: "phone", label: "联系电话" },
    { key: "email", label: "电子邮箱" },
    { key: "technicalServiceAgency", label: "编制报告的技术服务机构名称", wide: true },
    { key: "technicalServiceAgencyCode", label: "编制报告的技术服务机构统一社会信用代码" },
    { key: "testingServiceAgency", label: "检验检测和计量器具维护校准服务机构名称", wide: true },
    { key: "testingServiceAgencyCode", label: "检验检测和计量器具维护校准服务机构统一社会信用代码" },
    { key: "coalTestingAgency", label: "煤质分析检验检测机构／实验室名称（发电）", wide: true },
    { key: "coalTestingAgencyCode", label: "煤质分析检验检测机构／实验室统一社会信用代码（发电）" },
    { key: "postalCode", label: "生产经营场所邮政编码" },
    { key: "carbonReductionName", label: "碳市场减排成效：节能降碳技术措施名称", wide: true },
    { key: "carbonReductionInvestment", label: "碳市场减排成效：一次性投资（万元）" },
    { key: "carbonReductionOpex", label: "碳市场减排成效：运维成本（万元/年）" },
    { key: "carbonReductionTarget", label: "碳市场减排成效：实施对象（锅炉、汽轮机、发电机、辅机系统等）" },
    { key: "carbonReductionEnergy", label: "碳市场减排成效：改造增加能耗（吨标煤/年）" },
    { key: "carbonReductionReduction", label: "碳市场减排成效：年度温室气体减排量（万吨CO₂）" },
    { key: "productionChanges", label: "生产经营变化情况", wide: true },
    { key: "industrialOutput", label: "工业总产值（万元）" },
    { key: "latitude", label: "生产经营场所纬度" },
    { key: "longitude", label: "生产经营场所经度" },
    { key: "altitude", label: "生产经营场所海拔高度（m）" },
    { key: "mainProduct", label: "主要产品及产能" },
    { key: "firstYear", label: "是否首次纳入（是 / 否）" },
    { key: "remark", label: "其他说明", wide: true },
    { key: "nonCetsPowerFacilityEmission", label: "未纳入全国碳市场的发电设施排放量（tCO₂，钢铁 / 水泥 / 铝冶炼）" },
    { key: "cetsPowerFacilityEmission", label: "纳入全国碳市场的发电设施排放量（tCO₂，钢铁）" },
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
      columns: ["机组名称", "燃料类型", "燃料名称", "机组类别", "装机容量(MW)", "锅炉 / 燃气轮机", "锅炉类型", "汽轮机排汽冷却方式", "数据来源"],
      rows: data.power.units.map((u) => [dash(u.unitName), dash(u.fuelType), dash(u.fuelName), dash(u.unitClass), fmt(u.capacityMw, 2), dash(u.boiler), dash(u.boilerType), dash(u.coolingType), dash(u.source)]),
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
    tables.push(...otherInfoTables("C.7"));
    tables.push({
      id: "C.8", title: "附表 C.8 烟气二氧化碳排放自动监测日平均值月报表",
      columns: cemsColumns(["排放源所属工序", "排放源名称", "排放源编号"]),
      rows: [],
      note: "仅适用于按指南要求采用烟气二氧化碳排放自动监测的排放源；未采用自动监测的，可不填报本表。",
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
    const clinkerAuxRows = c.lines.flatMap((line) => [
      monthlyRow([dash(line.name), "总消耗电量"], "MW·h"),
      monthlyRow([dash(line.name), "余热电站发电量"], "MW·h"),
      monthlyRow([dash(line.name), "总消耗热量"], "GJ"),
      monthlyRow([dash(line.name), "入磨煤消耗量"], "t"),
      monthlyRow([dash(line.name), "替代燃料消耗量"], "t 或 10⁴Nm³"),
    ]);
    tables.push({
      id: "E.6", title: "附表 E.6 熟料生产辅助参数报告表",
      columns: monthlyColumns(["生产线名称", "信息项"]),
      rows: clinkerAuxRows,
      note: "电量保留到小数点后三位，热量保留到小数点后两位，煤和替代燃料消耗量保留到小数点后两位；替代燃料多于一种时应分别填报。",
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
    tables.push(...otherInfoTables("E.8"));
    tables.push({
      id: "E.9", title: "附表 E.9 烟气二氧化碳排放自动监测日平均值月报表",
      columns: cemsColumns(["排放源名称（生产线 j）", "排放源编号"]),
      rows: [],
      note: "仅适用于按指南要求采用烟气二氧化碳排放自动监测的排放源；未采用自动监测的，可不填报本表。",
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
      id: "C.6", title: "附表 C.6 企业层级生产设施信息表",
      columns: ["产品名称", "产能（t/年）", "产量（t）", "支撑材料", "备注"],
      rows: [
        ["氧化铝", "—", "—", "—", "—"],
        ["铝液", "—", fmt(liquid, 2), "—", "电解工序铝液产量合计"],
        ["阳极", "—", fmt(a.cells.reduce((sum, c) => sum + c.anodeConsumption, 0), 2), "—", "电解工序阳极消耗量合计"],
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
    tables.push({
      id: "C.11", title: "附表 C.11 辅助参数报告项1：铝电解工序交流电耗",
      columns: monthlyColumns(["铝电解工序", "信息项"]),
      rows: a.cells.map((cell) => monthlyRow([dash(cell.name), "铝电解工序交流电耗"], "MW·h")),
      note: "提供每月电量统计原始记录；电量单位为 MW·h，保留到小数点后三位。",
    });
    tables.push({
      id: "C.12", title: "附表 C.12 辅助参数报告项2：企业层级净购入使用电量",
      columns: monthlyColumns(["信息项"]),
      rows: [
        monthlyRow(["企业层级净购入使用电量"], "MW·h"),
        monthlyRow(["购入电量"], "MW·h"),
        monthlyRow(["转供输出电量"], "MW·h"),
      ],
      note: "净购入使用电量 = 购入电量 − 转供输出电量。",
    });
    tables.push({
      id: "C.13", title: "附表 C.13 辅助参数报告项3：企业层级净购入使用热量",
      columns: monthlyColumns(["信息项"]),
      rows: [
        monthlyRow(["企业层级净购入使用热量"], "GJ"),
        monthlyRow(["购入热量"], "GJ"),
        monthlyRow(["外供热量"], "GJ"),
      ],
      note: "净购入使用热量 = 购入热量 − 外供热量。",
    });
    tables.push(...otherInfoTables("C.14"));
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
