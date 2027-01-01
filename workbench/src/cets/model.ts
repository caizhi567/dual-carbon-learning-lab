import {
  ALUMINUM_CARBONATES, ALUMINUM_DEFAULTS, CEMENT_ALT_RAW, CEMENT_CLINKER_EF, CEMENT_EQUIPMENTS,
  CETS_GUIDES, CETS_THRESHOLD, STEEL_CARBONATES, STEEL_CARBON_PRODUCT, STEEL_CARBON_RAW, STEEL_ELECTRODE_EF,
  STEEL_PROCESS_PRODUCTS, STEEL_PROCESSES, cementOf, findFuelDefault, fuelDefaults,
} from "./factors";
import type {
  CetsAltRawRow, CetsBlendPowerRow, CetsClinkerLine, CetsData, CetsElectrolysisCell, CetsFactorRow, CetsFuelRow,
  CetsIndustry, CetsPowerUnitRow, CetsProcessProductRow, CetsProcessRow, CetsVerdictStatus,
} from "./types";

const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `cets-${Math.random().toString(36).slice(2)}`);

export function createDefaultCetsData(): CetsData {
  return {
    industry: "",
    scopeConfirmed: "",
    annualDirectEmission: 0,
    boundaryNote: "",
    profile: {},
    power: { units: [], fuels: [], powerGenMwh: 0, heatGj: 0, operatingHours: 0, boilerHeatGj: 0, boilerEfficiency: 0 },
    steel: {
      fuels: [], carbonates: [], electrode: { consumption: 0, ef: STEEL_ELECTRODE_EF, source: "", verified: false },
      carbonRaw: [], carbonProduct: [], processRows: [], blendPowerRows: [], crudeSteelOutput: 0, processProducts: [],
    },
    cement: { lines: [], altRaw: [], fuels: [], powerFacilityEmission: 0, otherFacilityEmission: 0 },
    aluminum: { cells: [], fuels: [], carbonates: [], powerFacilityEmission: 0, otherFacilityEmission: 0 },
    quality: { dqPlan: "", meterNote: "", evidenceNote: "", reviewer: "", reviewDate: "" },
  };
}

export function newPowerUnit(index = 0): CetsPowerUnitRow {
  return { id: uid(), unitName: `${index + 1}#机组`, fuelType: "燃煤", fuelName: "烟煤", unitClass: "常规燃煤机组", capacityMw: 0, boiler: "", boilerType: "", coolingType: "", source: "" };
}

export function newFuelRow(industry: CetsIndustry, options: { unitName?: string; equipment?: string } = {}): CetsFuelRow {
  const list = fuelDefaults(industry === "other" ? "" : industry);
  const first = list[0];
  const fuel = industry === "power" ? "燃煤（常规燃煤机组）" : first?.fuel || "";
  const def = findFuelDefault(industry === "other" ? "" : industry, fuel);
  return {
    id: uid(), unitName: options.unitName, fuel, amount: 0, ncv: def?.ncv || 0, cc: def?.cc || 0,
    of: industry === "cement" ? cementOf(options.equipment, fuel, def?.of || 99) : def?.of || 0,
    car: 0, equipment: industry === "cement" ? options.equipment || CEMENT_EQUIPMENTS[0] : undefined, source: "", verified: false,
  };
}

export function newSteelProcessRow(process = STEEL_PROCESSES[0]): CetsProcessRow {
  const fuel = process === "焦化工序" ? "洗精煤" : "焦炭";
  const def = findFuelDefault("steel", fuel);
  return { id: uid(), process, direction: "in", fuel, amount: 0, ncv: def?.ncv || 0, cc: def?.cc || 0, source: "", verified: false };
}

export function newSteelBlendRow(): CetsBlendPowerRow {
  const def = findFuelDefault("steel", "高炉煤气");
  return { id: uid(), unitName: "自备电厂 1# 机组", fuel: "高炉煤气", amount: 0, ncv: def?.ncv || 0, cc: def?.cc || 0, of: def?.of || 99, source: "", verified: false };
}

export function newFactorRow(list: Array<[string, number]>, type?: string): CetsFactorRow {
  const item = list.find(([name]) => name === type) || list[0];
  return { id: uid(), type: item?.[0] || "", amount: 0, ef: item?.[1] || 0, source: "", verified: false };
}

export function newProcessProduct(process = STEEL_PROCESSES[0]): CetsProcessProductRow {
  return { id: uid(), process, product: STEEL_PROCESS_PRODUCTS[process] || "", output: 0 };
}

export function newClinkerLine(index = 0): CetsClinkerLine {
  return { id: uid(), name: `${index + 1}#熟料生产线`, clinkerType: CEMENT_CLINKER_EF[0][0], clinkerOutput: 0, source: "" };
}

export function newAltRawRow(lineName = ""): CetsAltRawRow {
  return { id: uid(), lineName, material: CEMENT_ALT_RAW[0][0], amount: 0, source: "" };
}

export function newElectrolysisCell(index = 0): CetsElectrolysisCell {
  return { id: uid(), name: `${index + 1}#铝电解工序`, anodeConsumption: 0, liquidAluminum: 0, ...ALUMINUM_DEFAULTS, source: "", verified: false };
}

export function newAluminumCarbonate(): CetsFactorRow {
  return newFactorRow(ALUMINUM_CARBONATES);
}

export const STEEL_CARBONATE_LIST = STEEL_CARBONATES;
export const STEEL_RAW_LIST = STEEL_CARBON_RAW;
export const STEEL_PRODUCT_LIST = STEEL_CARBON_PRODUCT;
export const CEMENT_CLINKER_LIST = CEMENT_CLINKER_EF;
export const CEMENT_ALT_LIST = CEMENT_ALT_RAW;
export const ALUMINUM_CARBONATE_LIST = ALUMINUM_CARBONATES;

export interface CetsVerdict {
  status: CetsVerdictStatus;
  label: string;
  reason: string;
  guideLabel: string;
}

export function cetsVerdict(data: Pick<CetsData, "industry" | "scopeConfirmed" | "annualDirectEmission">): CetsVerdict {
  const { industry, scopeConfirmed, annualDirectEmission } = data;
  if (!industry) return { status: "pending", label: "待判定", reason: "请先选择企业所属行业。", guideLabel: "" };
  if (industry === "other") {
    return {
      status: "out", label: "未纳入",
      reason: "所选行业不属于全国碳市场配额履约的发电、钢铁、水泥、铝冶炼四个行业，不纳入配额履约管理（其他重点行业排放报告管理暂不开放，先空着）。",
      guideLabel: "",
    };
  }
  const guide = CETS_GUIDES[industry];
  if (!scopeConfirmed) return { status: "pending", label: "待判定", reason: "请确认企业是否属于本行业纳入全国碳市场管理的范围。", guideLabel: guide.label };
  if (scopeConfirmed === "out") {
    return { status: "out", label: "未纳入", reason: `经确认不属于${guide.label}纳入全国碳市场重点排放单位名录的范围，不适用本行业核算与报告流程（先空着）。`, guideLabel: guide.label };
  }
  if (!(annualDirectEmission > 0)) {
    return { status: "pending", label: "待判定", reason: "请填写年度直接排放量（tCO₂e），以判断是否达到 2.6 万吨二氧化碳当量的纳入门槛。", guideLabel: guide.label };
  }
  if (annualDirectEmission >= CETS_THRESHOLD) {
    return {
      status: "in", label: "已纳入",
      reason: `年度直接排放量 ${formatTon(annualDirectEmission)} tCO₂e，达到 ${formatTon(CETS_THRESHOLD)} tCO₂e（2.6 万吨二氧化碳当量）纳入门槛，应纳入全国碳市场${guide.label}重点排放单位名录。`,
      guideLabel: guide.label,
    };
  }
  return {
    status: "out", label: "未纳入",
    reason: `年度直接排放量 ${formatTon(annualDirectEmission)} tCO₂e，低于 ${formatTon(CETS_THRESHOLD)} tCO₂e（2.6 万吨二氧化碳当量）纳入门槛，未纳入全国碳市场重点排放单位名录（先空着）。`,
    guideLabel: guide.label,
  };
}

function formatTon(value: number) {
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 0 }).format(value);
}
