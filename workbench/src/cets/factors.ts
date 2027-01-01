import type { CetsIndustry } from "./types";

/** 纳入门槛：年度直接排放量 2.6 万吨二氧化碳当量（tCO2e） */
export const CETS_THRESHOLD = 26_000;

export type FuelState = "solid" | "liquid" | "gas";

export interface FuelDefault {
  fuel: string;
  state: FuelState;
  /** 收到基低位发热量 GJ/t 或 GJ/10^4Nm3 */
  ncv: number;
  /** 单位热值含碳量 tC/GJ */
  cc: number;
  /** 碳氧化率 %（缺省值，可修改） */
  of: number;
}

/** 发电设施附录 A（2026 版）+ 6.2.3/6.2.4 缺省值。碳氧化率 2026 年度起取自国家温室气体排放因子数据库，此处给出常用缺省值供填写，可修改。 */
const POWER_FUELS: FuelDefault[] = [
  { fuel: "燃煤（常规燃煤机组）", state: "solid", ncv: 26.7, cc: 0.03085, of: 99 },
  { fuel: "燃煤（非常规燃煤机组）", state: "solid", ncv: 26.7, cc: 0.02858, of: 99 },
  { fuel: "原油", state: "liquid", ncv: 41.816, cc: 0.02008, of: 98 },
  { fuel: "燃料油", state: "liquid", ncv: 41.816, cc: 0.0211, of: 98 },
  { fuel: "汽油", state: "liquid", ncv: 43.07, cc: 0.0189, of: 98 },
  { fuel: "煤油", state: "liquid", ncv: 43.07, cc: 0.0196, of: 98 },
  { fuel: "柴油", state: "liquid", ncv: 42.652, cc: 0.0202, of: 98 },
  { fuel: "其它石油制品", state: "liquid", ncv: 41.031, cc: 0.02, of: 98 },
  { fuel: "液化石油气", state: "liquid", ncv: 50.179, cc: 0.0172, of: 98 },
  { fuel: "液化天然气", state: "liquid", ncv: 51.498, cc: 0.0172, of: 98 },
  { fuel: "炼厂干气", state: "liquid", ncv: 45.998, cc: 0.0182, of: 98 },
  { fuel: "天然气", state: "gas", ncv: 389.31, cc: 0.01532, of: 99 },
  { fuel: "焦炉煤气", state: "gas", ncv: 173.54, cc: 0.0121, of: 99 },
  { fuel: "高炉煤气", state: "gas", ncv: 33.0, cc: 0.0708, of: 99 },
  { fuel: "转炉煤气", state: "gas", ncv: 84.0, cc: 0.0496, of: 99 },
  { fuel: "其它煤气", state: "gas", ncv: 52.27, cc: 0.0122, of: 99 },
];

/** 钢铁行业附录 A 附表 A.1 */
const STEEL_FUELS: FuelDefault[] = [
  { fuel: "无烟煤", state: "solid", ncv: 25.024, cc: 0.02749, of: 99 },
  { fuel: "烟煤", state: "solid", ncv: 23.736, cc: 0.02618, of: 99 },
  { fuel: "褐煤", state: "solid", ncv: 15.25, cc: 0.02797, of: 99 },
  { fuel: "洗精煤", state: "solid", ncv: 26.344, cc: 0.02541, of: 99 },
  { fuel: "其他洗煤", state: "solid", ncv: 12.545, cc: 0.02541, of: 99 },
  { fuel: "煤矸石", state: "solid", ncv: 8.374, cc: 0.02541, of: 99 },
  { fuel: "煤泥", state: "solid", ncv: 12.545, cc: 0.02541, of: 99 },
  { fuel: "焦炭", state: "solid", ncv: 28.435, cc: 0.02942, of: 99 },
  { fuel: "石油焦", state: "solid", ncv: 32.5, cc: 0.0275, of: 99 },
  { fuel: "其他煤制品", state: "solid", ncv: 17.46, cc: 0.03356, of: 99 },
  { fuel: "原油", state: "liquid", ncv: 41.816, cc: 0.02008, of: 98 },
  { fuel: "燃料油", state: "liquid", ncv: 41.816, cc: 0.0211, of: 98 },
  { fuel: "汽油", state: "liquid", ncv: 43.07, cc: 0.0189, of: 98 },
  { fuel: "柴油", state: "liquid", ncv: 42.652, cc: 0.0202, of: 98 },
  { fuel: "煤油", state: "liquid", ncv: 43.07, cc: 0.0196, of: 98 },
  { fuel: "其他石油制品", state: "liquid", ncv: 41.031, cc: 0.02, of: 98 },
  { fuel: "液化天然气", state: "liquid", ncv: 51.498, cc: 0.0172, of: 98 },
  { fuel: "液化石油气", state: "liquid", ncv: 50.179, cc: 0.0172, of: 98 },
  { fuel: "煤焦油", state: "liquid", ncv: 33.453, cc: 0.022, of: 98 },
  { fuel: "炼厂干气", state: "liquid", ncv: 45.998, cc: 0.0182, of: 98 },
  { fuel: "天然气", state: "gas", ncv: 389.31, cc: 0.01532, of: 99 },
  { fuel: "高炉煤气", state: "gas", ncv: 33.0, cc: 0.0708, of: 99 },
  { fuel: "转炉煤气", state: "gas", ncv: 84.0, cc: 0.0496, of: 99 },
  { fuel: "焦炉煤气", state: "gas", ncv: 173.854, cc: 0.0121, of: 99 },
  { fuel: "其它煤气", state: "gas", ncv: 52.27, cc: 0.0122, of: 99 },
];

/** 水泥行业附录 A 附表 A.1 */
const CEMENT_FUELS: FuelDefault[] = [
  { fuel: "无烟煤", state: "solid", ncv: 22.867, cc: 0.02749, of: 99 },
  { fuel: "烟煤", state: "solid", ncv: 23.076, cc: 0.02618, of: 99 },
  { fuel: "褐煤", state: "solid", ncv: 14.759, cc: 0.02797, of: 99 },
  { fuel: "煤矸石", state: "solid", ncv: 8.374, cc: 0.02541, of: 99 },
  { fuel: "煤泥", state: "solid", ncv: 12.545, cc: 0.02541, of: 99 },
  { fuel: "焦炭", state: "solid", ncv: 28.435, cc: 0.02942, of: 99 },
  { fuel: "石油焦", state: "solid", ncv: 32.5, cc: 0.0275, of: 99 },
  { fuel: "原油", state: "liquid", ncv: 41.816, cc: 0.02008, of: 98 },
  { fuel: "燃料油", state: "liquid", ncv: 41.816, cc: 0.0211, of: 98 },
  { fuel: "汽油", state: "liquid", ncv: 43.07, cc: 0.0189, of: 98 },
  { fuel: "柴油", state: "liquid", ncv: 42.652, cc: 0.0202, of: 98 },
  { fuel: "煤油", state: "liquid", ncv: 43.07, cc: 0.0196, of: 98 },
  { fuel: "液化天然气", state: "liquid", ncv: 51.498, cc: 0.0172, of: 98 },
  { fuel: "液化石油气", state: "liquid", ncv: 50.179, cc: 0.0172, of: 98 },
  { fuel: "煤焦油", state: "liquid", ncv: 33.453, cc: 0.022, of: 98 },
  { fuel: "炼厂干气", state: "liquid", ncv: 45.998, cc: 0.0182, of: 98 },
  { fuel: "天然气", state: "gas", ncv: 389.31, cc: 0.01532, of: 99 },
  { fuel: "高炉煤气", state: "gas", ncv: 33.0, cc: 0.0708, of: 99 },
  { fuel: "转炉煤气", state: "gas", ncv: 84.0, cc: 0.0496, of: 99 },
  { fuel: "焦炉煤气", state: "gas", ncv: 173.854, cc: 0.0121, of: 99 },
];

/** 铝冶炼行业附录 A 附表 A.1 */
const ALUMINUM_FUELS: FuelDefault[] = [
  { fuel: "无烟煤", state: "solid", ncv: 25.873, cc: 0.02749, of: 98 },
  { fuel: "烟煤", state: "solid", ncv: 23.337, cc: 0.02618, of: 98 },
  { fuel: "褐煤", state: "solid", ncv: 13.901, cc: 0.02797, of: 98 },
  { fuel: "洗精煤", state: "solid", ncv: 26.344, cc: 0.02541, of: 98 },
  { fuel: "其他洗煤", state: "solid", ncv: 12.545, cc: 0.02541, of: 98 },
  { fuel: "煤矸石", state: "solid", ncv: 8.374, cc: 0.02541, of: 98 },
  { fuel: "煤泥", state: "solid", ncv: 12.545, cc: 0.02541, of: 98 },
  { fuel: "焦炭", state: "solid", ncv: 28.435, cc: 0.02942, of: 98 },
  { fuel: "石油焦", state: "solid", ncv: 32.5, cc: 0.0275, of: 98 },
  { fuel: "其他煤制品", state: "solid", ncv: 17.46, cc: 0.03356, of: 98 },
  { fuel: "原油", state: "liquid", ncv: 41.816, cc: 0.02008, of: 98 },
  { fuel: "燃料油", state: "liquid", ncv: 41.816, cc: 0.0211, of: 98 },
  { fuel: "汽油", state: "liquid", ncv: 43.07, cc: 0.0189, of: 98 },
  { fuel: "柴油", state: "liquid", ncv: 42.652, cc: 0.0202, of: 98 },
  { fuel: "煤油", state: "liquid", ncv: 43.07, cc: 0.0196, of: 98 },
  { fuel: "其他石油制品", state: "liquid", ncv: 41.031, cc: 0.02, of: 98 },
  { fuel: "液化天然气", state: "liquid", ncv: 51.498, cc: 0.0172, of: 98 },
  { fuel: "液化石油气", state: "liquid", ncv: 50.179, cc: 0.0172, of: 98 },
  { fuel: "煤焦油", state: "liquid", ncv: 33.453, cc: 0.022, of: 98 },
  { fuel: "炼厂干气", state: "liquid", ncv: 45.998, cc: 0.0182, of: 98 },
  { fuel: "天然气", state: "gas", ncv: 389.31, cc: 0.01532, of: 99 },
  { fuel: "高炉煤气", state: "gas", ncv: 33.0, cc: 0.0708, of: 99 },
  { fuel: "转炉煤气", state: "gas", ncv: 84.0, cc: 0.0496, of: 99 },
  { fuel: "焦炉煤气", state: "gas", ncv: 173.854, cc: 0.0121, of: 99 },
  { fuel: "其它煤气", state: "gas", ncv: 52.27, cc: 0.0122, of: 99 },
];

export type CetsFuelIndustry = Exclude<CetsIndustry, "other">;

export function fuelDefaults(industry: CetsFuelIndustry | ""): FuelDefault[] {
  if (industry === "power") return POWER_FUELS;
  if (industry === "steel") return STEEL_FUELS;
  if (industry === "cement") return CEMENT_FUELS;
  if (industry === "aluminum") return ALUMINUM_FUELS;
  return [];
}

export function findFuelDefault(industry: CetsFuelIndustry | "", fuel: string): FuelDefault | undefined {
  return fuelDefaults(industry).find((item) => item.fuel === fuel);
}

export function fuelUnit(fuel: string, industry: CetsFuelIndustry | ""): string {
  const item = findFuelDefault(industry, fuel);
  return item?.state === "gas" ? "10⁴Nm³" : "t";
}

/** 钢铁附录 A 附表 A.2：碳酸盐、电极、含碳原料、含碳产品缺省排放因子（tCO2/t） */
export const STEEL_CARBONATES: Array<[string, number]> = [["石灰石", 0.44], ["白云石", 0.476]];
export const STEEL_ELECTRODE_EF = 3.663;
export const STEEL_CARBON_RAW: Array<[string, number]> = [
  ["生铁", 0.172], ["直接还原铁", 0.073], ["废钢", 0.037], ["镍铁", 0.037], ["钼铁", 0.018],
  ["硅铁", 0.007], ["锰硅合金", 0.092], ["低碳锰硅合金", 0.011], ["高炉锰铁", 0.275],
  ["电炉高碳锰铁", 0.275], ["微碳锰铁", 0.004], ["高碳铬铁", 0.348],
];
export const STEEL_CARBON_PRODUCT: Array<[string, number]> = [["粗钢", 0.037], ["生铁", 0.172], ["焦油", 2.699], ["粗苯", 3.382]];
export const STEEL_PROCESSES = ["焦化工序", "烧结工序", "球团工序", "炼铁工序", "转炉炼钢工序", "电炉炼钢工序"];
export const STEEL_PROCESS_PRODUCTS: Record<string, string> = {
  焦化工序: "焦炭", 烧结工序: "烧结铁矿", 球团工序: "球团铁矿", 炼铁工序: "生铁", 转炉炼钢工序: "粗钢（转炉钢）", 电炉炼钢工序: "粗钢（电炉钢）",
};

/** 水泥附录 C 附表 C.1：熟料过程排放因子（tCO2/t） */
export const CEMENT_CLINKER_EF: Array<[string, number]> = [
  ["硅酸盐水泥熟料", 0.535], ["白色硅酸盐水泥熟料", 0.55], ["硫（铁）铝酸盐水泥熟料", 0.413], ["铝酸盐水泥熟料（有过程排放）", 0.292],
];
/** 水泥附录 C 附表 C.2：常用非碳酸盐替代原料扣减系数（tCO2/t） */
export const CEMENT_ALT_RAW: Array<[string, number]> = [
  ["脱硫粉剂（氢氧化钙）、熟石灰", 0.6], ["电石渣、镁渣", 0.48], ["造纸白泥、氟化钙污泥、磷渣", 0.375],
  ["钒钛渣、氮渣、飞灰、铁合金炉渣", 0.305], ["脱硫石膏、磷石膏、钛石膏、氟石膏、硼石膏、模型石膏、柠檬酸渣", 0.245],
  ["钢渣、镍渣", 0.215], ["锰渣、锌渣、锡渣", 0.135], ["市政污泥、铝渣、硫酸渣、铜渣、铅锌渣、粉煤灰、赤泥", 0.055],
];
export const CEMENT_EQUIPMENTS = ["水泥窑", "发电锅炉", "工业锅炉"];
/** 水泥固体燃料碳氧化率按燃烧设备取值（%）：水泥窑 99、发电锅炉 95、工业锅炉 85 */
export function cementOf(equipment: string | undefined, fuel: string, fallback = 99): number {
  const item = findFuelDefault("cement", fuel);
  if (!item || item.state !== "solid") return item ? item.of : fallback;
  if (equipment === "发电锅炉") return 95;
  if (equipment === "工业锅炉") return 85;
  return 99;
}

/** 铝冶炼附录 A 附表 A.2 / A.3 */
export const ALUMINUM_DEFAULTS = { lossRate: 15.18, sulfur: 2, ash: 0.4, efCf4: 0.02, efC2f6: 0.0011, gwpCf4: 6630, gwpC2f6: 11100 };
export const ALUMINUM_CARBONATES: Array<[string, number]> = [["石灰石", 0.44], ["纯碱", 0.4149]];

export interface CetsSourceDef { name: string; desc: string; gas: string; basis: string; }
export interface CetsGuideStep { title: string; points: string[]; }
export interface CetsScopeOption { value: "in" | "out"; label: string; note: string; }
export interface CetsAppendixDef { code: string; title: string; }

export interface CetsIndustryGuide {
  id: CetsFuelIndustry;
  /** 行业名称：发电行业 */
  label: string;
  /** 报告名称中的设施 / 行业名：发电设施 / 钢铁行业 */
  facility: string;
  /** 简称：发电 / 钢铁 / 水泥 / 铝冶炼 */
  short: string;
  /** 行业分类代码 */
  code: string;
  gases: string;
  scope: string;
  scopeOptions: CetsScopeOption[];
  guidelineTitle: string;
  guidelineCode: string;
  guidelineDate: string;
  guidelineUrl: string;
  noticeTitle: string;
  noticeUrl: string;
  applyNote: string;
  boundary: string;
  sources: CetsSourceDef[];
  steps: CetsGuideStep[];
  checklist: string[];
  reportTables: string[];
  /** 报告正文所依据的附录（发电/钢铁/铝冶炼为附录 C，水泥为附录 E） */
  reportAppendix: string;
  /** 数据质量控制方案所依据的附录（水泥为附录 D，其余为附录 B） */
  qualityAppendix: string;
  /** 报告信息公开格式所依据的附录（水泥为附录 F，其余为附录 D） */
  disclosureAppendix: string;
  /** 指南附录索引 */
  appendixIndex: CetsAppendixDef[];
  /** 主要公式（供界面展示） */
  formula: string;
}

const CETS_NOTICE_URL = "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202602/t20260209_1143900.html";

export const CETS_GUIDES: Record<CetsFuelIndustry, CetsIndustryGuide> = {
  power: {
    id: "power",
    label: "发电行业",
    facility: "发电设施",
    short: "发电",
    code: "4411、4412（含自备电厂）",
    gases: "二氧化碳（CO₂）",
    scope: "国民经济行业分类代码 4411（火力发电）、4412（热电联产）的电力生产企业（含自备电厂）；未纳入发电名录但含掺烧自产二次能源化石燃料发电设施的自备电厂，纳入钢铁、水泥、铝冶炼行业名录。",
    scopeOptions: [
      { value: "in", label: "属于电力生产企业（4411 / 4412，含自备电厂）", note: "纳入发电行业重点排放单位名录管理范围" },
      { value: "out", label: "不属于发电行业纳入范围", note: "如生物质发电（4417）等非化石燃料发电，或非电力生产企业" },
    ],
    guidelineTitle: "《企业温室气体排放核算与报告指南 发电设施》",
    guidelineCode: "CETS-AG-01.01-V04-2026",
    guidelineDate: "2026-06-23 更新，自 2026 年度起适用（环办气候函〔2026〕237号）",
    guidelineUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202606/W020260629673485282202.pdf",
    noticeTitle: "关于更新《企业温室气体排放核算与报告指南 发电设施》和《企业温室气体排放核查技术指南 发电设施》有关技术要求的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202606/t20260629_1160473.html",
    applyNote: "2026 年度起：碳氧化率采用国家温室气体排放因子数据库中的发电行业相应排放因子；不再核算购入使用电力排放（购入使用电量纳入辅助报告项）；新增碳市场减排成效信息公开。",
    boundary: "核算边界为发电设施，主要包括燃烧系统、汽水系统、电气系统、控制系统和除尘及脱硫脱硝等装置的集合，不包括厂区内其他辅助生产系统以及附属生产系统。核算和报告范围为化石燃料燃烧产生的二氧化碳排放。",
    sources: [
      { name: "化石燃料燃烧排放", desc: "发电锅炉（含启动锅炉）、燃气轮机等主要生产系统消耗的化石燃料燃烧，以及脱硫脱硝等装置使用化石燃料加热烟气的排放；不包括应急柴油发电机组、移动源、食堂等其他设施消耗化石燃料产生的排放。", gas: "CO₂", basis: "指南 5.2" },
      { name: "掺烧生物质（含垃圾、污泥）", desc: "仅统计燃料中化石燃料的二氧化碳排放；应计算掺烧生物质热量占比 P生物质 =（Q锅炉产热量 ÷ η锅炉效率 − Σ FCi×NCVar,i）÷（Q锅炉产热量 ÷ η锅炉效率）×100%。", gas: "CO₂", basis: "指南 5.2、6.1.4" },
    ],
    steps: [
      { title: "确定核算边界与排放源", points: ["以发电设施（燃烧系统、汽水系统、电气系统、控制系统、除尘脱硫脱硝装置）为核算边界，不含辅助与附属生产系统。", "排放源为化石燃料燃烧排放；应急柴油发电机组、移动源、食堂等不计入。"] },
      { title: "收集化石燃料消耗量", points: ["燃煤：优先采用校验合格的皮带秤或耐压式计量给煤机入炉煤计量数据；不具备条件的采用购销存台账消耗量。", "燃油、燃气：优先采用每月连续测量结果；否则采用购销存台账月度消耗量。"] },
      { title: "确定元素碳含量与低位发热量", points: ["燃煤元素碳含量：每日入炉煤检测加权平均，或每批次入厂煤检测加权平均，或每月缩分样检测；按公式 Car = Cad ×（100−Mar）/（100−Mad）或 Car = Cd ×（100−Mar）/100 换算为收到基。", "未实测时：Car = NCV × CC；燃煤低位发热量无实测时取 26.7 GJ/t；单位热值含碳量取 0.03085 tC/GJ（常规）或 0.02858 tC/GJ（非常规）。", "燃油、燃气低位发热量与元素碳含量至少每月检测，无实测采用附录 A 缺省值。"] },
      { title: "确定单位热值含碳量与碳氧化率", points: ["单位热值含碳量：未实测时燃煤取 0.03085 / 0.02858 tC/GJ，燃油燃气取附录 A 缺省值。", "碳氧化率：采用国家温室气体排放因子数据库中的全国碳市场发电行业相应排放因子（本工具给出常用缺省值，可按数据库最新值修改）。"] },
      { title: "逐月计算并汇总年度排放量", points: ["E燃烧 = Σ（FCi × Car,i × OFi × 44/12）；实测元素碳时直接使用 Car，未实测时 Car = NCVar × CC。", "年度排放量 = 各月化石燃料燃烧排放量之和（各月 = 各燃料品种排放量之和）。"] },
      { title: "统计生产数据", points: ["发电量（MW·h，发电机端输出总电量）、供热量（GJ）、运行小时数（h）。", "负荷（出力）系数 X = 发电量 ÷ Σ（机组容量 Pe × 运行小时数 t）× 100%。", "掺烧生物质机组：统计锅炉产热量 Qcr、锅炉效率 η，计算生物质热量占比。"] },
      { title: "数据质量控制与年度报告", points: ["制定数据质量控制方案，开展关键参数月度信息化存证（每月结束后 40 个自然日内上传全国碳市场管理平台）。", "按附录 C 格式编制年度排放报告：附表 C.1—C.6，并附支撑材料与声明。"] },
    ],
    checklist: [
      "燃料消耗量原始记录（每日 / 每月）及购（产）销存台账、结算凭证",
      "燃煤低位发热量检测记录（每日 / 每月，CMA 或 CNAS 检测报告）",
      "燃煤元素碳含量检测记录及收到基水分、基换算计算表",
      "燃油、燃气低位发热量与元素碳含量每月检测记录",
      "发电量、供热量生产报表或结算凭证",
      "运行小时数、负荷（出力）系数生产报表",
      "掺烧生物质机组锅炉产热量报表、锅炉效率检测报告",
      "数据质量控制方案及月度信息化存证记录",
    ],
    reportTables: ["附表 C.1 重点排放单位基本信息", "附表 C.2 机组及生产设施信息", "附表 C.3 化石燃料燃烧排放表", "附表 C.4 生产数据及排放量汇总表", "附表 C.5 元素碳含量和低位发热量的确定方式", "附表 C.6 辅助参数报告项"],
    reportAppendix: "附录 C", qualityAppendix: "附录 B", disclosureAppendix: "附录 D",
    appendixIndex: [
      { code: "A", title: "常用化石燃料相关参数缺省值" },
      { code: "B", title: "数据质量控制方案要求" },
      { code: "C", title: "报告内容及格式要求（附表 C.1—C.6）" },
      { code: "D", title: "温室气体重点排放单位信息公开格式" },
      { code: "E", title: "排放报告辅助参数计算方法" },
    ],
    formula: "E燃烧 = Σ（FCi × Car,i × OFi × 44/12），未实测元素碳时 Car,i = NCVar,i × CCi",
  },
  steel: {
    id: "steel",
    label: "钢铁行业",
    facility: "钢铁行业",
    short: "钢铁",
    code: "3110、3120（高炉—转炉长流程）",
    gases: "二氧化碳（CO₂）",
    scope: "国民经济行业分类代码 3110（炼铁）、3120（炼钢）的高炉—转炉长流程钢铁生产企业；不包括独立电炉短流程钢铁生产企业、独立钢压延加工企业和铸造用炼铁企业。同一设区的市级行政区域内多法人联合生产企业可联合报告。",
    scopeOptions: [
      { value: "in", label: "高炉—转炉长流程钢铁生产企业（3110 / 3120）", note: "纳入钢铁行业重点排放单位名录管理范围" },
      { value: "out", label: "独立电炉短流程、独立钢压延加工或铸造用炼铁企业", note: "不属于钢铁行业重点排放单位名录范围" },
    ],
    guidelineTitle: "《企业温室气体排放核算与报告指南 钢铁行业》",
    guidelineCode: "CETS-AG-03.01-V01-2024",
    guidelineDate: "2025-01-21 印发，自印发之日起施行",
    guidelineUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202501/W020250124388842647934.pdf",
    noticeTitle: "关于印发《企业温室气体排放核算与报告指南 钢铁行业（CETS—AG—03.01—V01—2024）》等 2 项全国碳排放权交易市场技术规范的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202501/t20250124_1101316.html",
    applyNote: "同时开展企业层级与工序层级排放核算：企业层级采用物料平衡法（输入碳 − 输出碳）；工序层级核算焦化、烧结、球团、炼铁、转炉炼钢、电炉炼钢六大工序化石燃料净消耗排放，以及掺烧自产二次能源的化石燃料发电设施排放。",
    boundary: "企业层级核算边界包括主要生产系统、辅助生产系统和附属生产系统：主要生产系统包括焦化工序、烧结工序、球团工序、炼铁工序、转炉炼钢工序、电炉炼钢工序、精炼工序、连铸工序、钢压延加工工序、石灰工序、掺烧自产二次能源的化石燃料发电设施等；辅助生产系统包括动力、供水、机修、库房、化验、计量、水处理、运输和环保设施等；附属生产系统包括办公生活等设施。已按发电行业纳入全国碳市场管理的发电设施不纳入本指南边界。",
    sources: [
      { name: "消耗化石燃料排放", desc: "外购燃料在焦炉、高炉等各类生产设备中用作原料或燃料产生的 CO₂ 排放，不包括点火助燃、运输设施和附属生产系统使用的化石燃料排放。", gas: "CO₂", basis: "指南 5.2.1 a)" },
      { name: "过程排放", desc: "碳酸盐分解（石灰石、白云石）、电极消耗、外购含碳原料（生铁、直接还原铁、铁合金、废钢等）消耗产生的 CO₂ 排放。", gas: "CO₂", basis: "指南 5.2.1 b)" },
      { name: "含碳产品隐含的排放（扣减）", desc: "固化在粗钢产品及外销生铁、粗苯、焦油中的碳予以扣减；不扣减外销冶金渣隐含的排放。", gas: "CO₂", basis: "指南 5.2.1 c)" },
      { name: "工序层级排放源", desc: "焦化、烧结、球团、炼铁、转炉炼钢、电炉炼钢工序的化石燃料净消耗排放（输入 − 输出）；掺烧自产二次能源的化石燃料发电设施排放；其他排放 = 企业层级排放量 − Σ工序排放 − Σ掺烧排放。", gas: "CO₂", basis: "指南 5.2.2、7.1、7.2、7.3" },
    ],
    steps: [
      { title: "确定企业层级与工序层级核算边界", points: ["企业层级：主要生产系统 + 辅助生产系统 + 附属生产系统；已按发电行业纳入全国碳市场的发电设施不纳入。", "工序层级：焦化、烧结、球团、炼铁、转炉炼钢、电炉炼钢六大工序 + 掺烧自产二次能源的化石燃料发电设施 + 其他。"] },
      { title: "识别排放源", points: ["企业层级：消耗化石燃料排放、过程排放（碳酸盐、电极、含碳原料）、含碳产品隐含排放（扣减）。", "工序层级：各工序化石燃料净消耗排放；发电设施消耗外购化石燃料和自产二次能源的排放。"] },
      { title: "收集活动数据", points: ["固体化石燃料、碳酸盐、电极、含碳原料消耗量：采用月度购（产）销存台账消耗量（收到基状态）；无法取得时采用购入量 − 外销量。", "液体、气体化石燃料：购入量 − 外销量（月度贸易结算计量数据）。", "含碳产品输出量：生铁、粗苯、焦油外销量；炼钢工序为粗钢产量（生产系统计量或规格尺寸理论计算）。"] },
      { title: "确定低位发热量与单位热值含碳量", points: ["焦炭低位发热量取附录 A 缺省值；其他固体燃料可采用每批次实测值（CMA/CNAS 报告）或附录 A 缺省值，取值方式当年确定后不得更改。", "液体、气体燃料低位发热量至少每月检测一次，无实测采用附录 A 缺省值。", "各燃料品种单位热值含碳量采用附录 A 附表 A.1 缺省值。"] },
      { title: "物料平衡法计算企业层级排放量", points: ["E企业 = Σ（FC化石燃料,i × NCVar,i × CCi × 44/12）+ Σ（P碳酸盐,p × EF碳酸盐,p）+ P电极 × EF电极 + Σ（M含碳原料,q × EF含碳原料,q）− Σ（AD含碳产品,k × EF含碳产品,k）。", "其他排放因子取附录 A 附表 A.2 缺省值；附表 A.2 未列明的碳酸盐、含碳原料、含碳产品不进行核算。"] },
      { title: "工序层级与掺烧发电设施核算", points: ["E工序,j = Σ（FC输入 × NCV × CC × 44/12）− Σ（FC输出 × NCV × CC × 44/12）。", "E掺烧,x = Σ（FCi,x × NCVar,i,x × CCi,x × OFi,x × 44/12）；碳氧化率取值与发电设施指南一致。", "E其他 = E企业 − Σ E工序,j − Σ E掺烧,x。"] },
      { title: "统计产品产量并汇总", points: ["企业层级产品产量为粗钢产量，单位粗钢碳排放量 = E企业 ÷ 粗钢产量。", "工序产品产量：焦炭、烧结铁矿、球团铁矿、生铁（直接还原铁、熔融还原铁、镍铁合金）、粗钢；发电设施为发电量和供热量。"] },
      { title: "数据质量控制与年度报告", points: ["关键参数和辅助参数开展月度信息化存证（每月结束后 40 个自然日内上传）。", "按附录 C 格式编制年度排放报告：附表 C.1—C.8，含烟气 CO₂ 自动监测日平均值月报表（如适用）。"] },
    ],
    checklist: [
      "外购化石燃料购（产）销存台账、结算凭证及进出厂计量记录",
      "碳酸盐、电极、含碳原料消耗量台账及采购合同",
      "含碳产品输出量（粗钢、生铁、粗苯、焦油）计量记录",
      "燃料收到基低位发热量检测报告（CMA 或 CNAS 标识）",
      "工序输入 / 输出计量数据及生产系统统计台账",
      "粗钢产量计量记录及连铸坯、模铸锭理论计算台账",
      "计量器具检定 / 校准证书（校准周期不超过 12 个月）",
      "数据质量控制方案及关键参数月度信息化存证记录",
    ],
    reportTables: ["附表 C.1 企业基本信息表", "附表 C.2 工序生产设施信息表", "附表 C.3 企业层级生产数据及排放量表", "附表 C.4 工序生产数据及排放量表", "附表 C.5 排放量汇总表", "附表 C.6 辅助报告项", "附表 C.7 其他信息", "附表 C.8 烟气二氧化碳排放自动监测日平均值月报表"],
    reportAppendix: "附录 C", qualityAppendix: "附录 B", disclosureAppendix: "附录 D",
    appendixIndex: [
      { code: "A", title: "相关参数缺省值（附表 A.1、A.2）" },
      { code: "B", title: "数据质量控制方案要求" },
      { code: "C", title: "报告内容及格式要求（附表 C.1—C.8）" },
      { code: "D", title: "温室气体排放报告信息公开格式" },
      { code: "E", title: "排放报告辅助参数报告项核算方法" },
      { code: "F", title: "计量器具配备要求指引" },
      { code: "G", title: "钢铁联合生产企业报告主体示例" },
    ],
    formula: "E企业 = Σ（FC × NCV × CC × 44/12）+ Σ（P碳酸盐 × EF）+ P电极 × EF电极 + Σ（M含碳原料 × EF）− Σ（AD含碳产品 × EF）",
  },
  cement: {
    id: "cement",
    label: "水泥行业",
    facility: "水泥行业",
    short: "水泥",
    code: "3011（硅酸盐水泥熟料）及非硅酸盐水泥熟料",
    gases: "二氧化碳（CO₂）",
    scope: "国民经济行业分类代码 3011 的硅酸盐水泥熟料生产企业，以及非硅酸盐水泥熟料生产企业。存在未纳入全国碳市场的发电设施的，一并核算；存在纳入全国碳市场的发电设施的，直接引用其经核算的排放量。",
    scopeOptions: [
      { value: "in", label: "硅酸盐水泥熟料生产企业 / 非硅酸盐水泥熟料生产企业", note: "纳入水泥行业重点排放单位名录管理范围" },
      { value: "out", label: "不生产水泥熟料（如仅粉磨站、水泥制品）", note: "不属于水泥行业重点排放单位名录范围" },
    ],
    guidelineTitle: "《企业温室气体排放核算与报告指南 水泥行业》",
    guidelineCode: "CETS-AG-02.01-V01-2024",
    guidelineDate: "2024-09-13 印发，自印发之日起施行（环办气候函〔2024〕321号）",
    guidelineUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202409/W020240914705756032366.pdf",
    noticeTitle: "关于印发《企业温室气体排放核算与报告指南 水泥行业（CETS—AG—02.01—V01—2024）》等 4 项全国碳排放权交易市场技术规范的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202409/t20240914_1086067.html",
    applyNote: "核算关键参数精简为 4 个：化石燃料消耗量、低位发热量、熟料产量、非碳酸盐替代原料消耗量。熟料生产核算边界为熟料烧成系统（预热器、分解炉、水泥窑等）。",
    boundary: "企业层级核算以水泥熟料生产为主营业务的法人或视同法人的独立核算单位为边界，包括主要生产系统、辅助生产系统和附属生产系统；熟料生产核算边界为熟料烧成系统（预热器、分解炉、水泥窑等）。企业存在未纳入全国碳市场的发电设施的一并核算；存在纳入全国碳市场的发电设施的，直接引用其经核算的排放量；其他非水泥熟料产品生产设施按适用行业指南核算。",
    sources: [
      { name: "熟料生产化石燃料燃烧排放", desc: "化石燃料在水泥窑中燃烧产生的 CO₂ 排放，不包括替代燃料燃烧产生的排放，也不包括水泥窑点火柴油燃烧产生的排放。", gas: "CO₂", basis: "指南 5.2.1 a)、6.1" },
      { name: "熟料生产过程排放", desc: "熟料对应的碳酸盐分解产生的 CO₂ 排放（熟料产量 × 熟料过程排放因子 − Σ 非碳酸盐替代原料消耗量 × 扣减系数），不包括窑头粉尘、旁路放风粉尘和非燃料碳煅烧排放。", gas: "CO₂", basis: "指南 5.2.1 b)、6.2" },
      { name: "企业层级其他排放", desc: "企业层级水泥熟料生产排放 = 化石燃料燃烧排放 + Σ 熟料生产线过程排放；另加发电设施排放量和其他非水泥熟料产品生产设施排放量。", gas: "CO₂", basis: "指南 5.2.2、7.3、7.4" },
    ],
    steps: [
      { title: "确定核算边界与排放源", points: ["熟料生产核算边界：熟料烧成系统（预热器、分解炉、水泥窑等）。", "企业层级：以水泥熟料生产为主营业务的法人或视同法人独立核算单位，含主要、辅助、附属生产系统。"] },
      { title: "收集化石燃料消耗量", points: ["消耗量 = 进厂量 + 期初库存 − 期末库存 − 外销量；进厂量和外销量采用电子汽车衡、轨道衡等计量数据，库存每月实际盘存。", "多条生产线共用煤粉仓或原煤堆场时，按熟料产量分摊。"] },
      { title: "确定低位发热量、单位热值含碳量与碳氧化率", points: ["收到基低位发热量：采用每批次贸易结算凭证及对应 CMA/CNAS 检测报告数据，或附录 A 缺省值；无法区分煤种时取烟煤缺省值。", "单位热值含碳量取附录 A 缺省值；无法区分煤种时取褐煤缺省值。", "碳氧化率：固体燃料按燃烧设备取值（水泥窑 99%、发电锅炉 95%、工业锅炉 85%）；液体 98%、气体 99%。"] },
      { title: "核算熟料过程排放", points: ["熟料产量 = 消耗量 + 外销量 + 期末库存 − 期初库存 − 购进量；熟料消耗量采用连续计量皮带秤数据（每月校验）。", "E过程,j = Qck,j × EFck,j − Σ（Qa,p,j × EFa,p）；熟料过程排放因子按熟料类别取附录 C 附表 C.1（硅酸盐 0.535、白色 0.550、硫（铁）铝酸盐 0.413、铝酸盐 0.292）。", "非碳酸盐替代原料按附录 C 附表 C.2 取扣减系数，未列入的种类不纳入核算；无法单独计量时消耗量计为 0。"] },
      { title: "计算熟料生产排放量", points: ["E燃烧,j = Σ（FCck,i,j × NCVar,i,j × CCi × OFi × 44/12）。", "Eck = Σj（E燃烧,j + E过程,j）。"] },
      { title: "计算企业层级排放量", points: ["Ec = E燃烧（企业层级全部化石燃料）+ Σ E过程,j。", "E总 = Ec + E发电设施 + E其他。"] },
      { title: "统计生产数据并汇总", points: ["熟料产量、各生产线熟料类别、非碳酸盐替代原料消耗量。", "企业层级产品产量采用生产系统计量数据或购销存台账数据。"] },
      { title: "数据质量控制与年度报告", points: ["熟料生产关键参数开展月度信息化存证（每月结束后 40 个自然日内上传）。", "按附录 E 格式编制年度排放报告：附表 E.1—E.9。"] },
    ],
    checklist: [
      "化石燃料进厂量、期初 / 期末库存、外销量盘存记录（进厂量 + 期初库存 − 期末库存 − 外销量）",
      "熟料产量计量记录及熟料盘库表（消耗量 + 外销量 + 期末库存 − 期初库存 − 购进量）",
      "生产许可证、熟料类别判定及熟料品种资料",
      "非碳酸盐替代原料采购合同、结算凭证、生料配料及消耗量记录",
      "燃料收到基低位发热量检测报告（CMA 或 CNAS 标识）",
      "计量器具检定 / 校准证书（电子汽车衡、轨道衡、皮带秤等）",
      "数据质量控制方案及熟料生产关键参数月度信息化存证记录",
    ],
    reportTables: ["附表 E.1 企业基本信息", "附表 E.2 生产线及排放设施信息", "附表 E.3 熟料生产化石燃料燃烧排放表", "附表 E.4 熟料生产过程排放表", "附表 E.5 熟料生产数据及排放量汇总表", "附表 E.6 熟料生产辅助参数报告表", "附表 E.7 企业层级生产数据、排放量汇总及辅助参数报告表", "附表 E.8 其他信息", "附表 E.9 烟气二氧化碳排放自动监测日平均值月报表"],
    reportAppendix: "附录 E", qualityAppendix: "附录 D", disclosureAppendix: "附录 F",
    appendixIndex: [
      { code: "A", title: "常用化石燃料相关参数缺省值（附表 A.1）" },
      { code: "B", title: "熟料盘库方法（附表 B.1）" },
      { code: "C", title: "熟料的过程排放因子及常用非碳酸盐替代原料的扣减系数（附表 C.1、C.2）" },
      { code: "D", title: "数据质量控制方案要求" },
      { code: "E", title: "报告内容及格式要求（附表 E.1—E.9）" },
      { code: "F", title: "企业温室气体排放报告信息公开格式" },
    ],
    formula: "E燃烧 = Σ（FC × NCV × CC × OF × 44/12）；E过程,j = Qck,j × EFck,j − Σ（Qa,p,j × EFa,p）；Ec = E燃烧 + Σ E过程,j",
  },
  aluminum: {
    id: "aluminum",
    label: "铝冶炼行业",
    facility: "铝冶炼行业",
    short: "铝冶炼",
    code: "3216（电解铝）",
    gases: "二氧化碳（CO₂）、四氟化碳（CF₄）、六氟化二碳（C₂F₆）",
    scope: "国民经济行业分类代码 3216 的电解铝生产企业。存在未纳入全国碳市场的发电设施的一并核算；存在纳入全国碳市场的发电设施的，直接引用其经核算的排放量。",
    scopeOptions: [
      { value: "in", label: "电解铝生产企业（3216）", note: "纳入铝冶炼行业重点排放单位名录管理范围" },
      { value: "out", label: "非电解铝生产企业（如仅铝加工、再生铝）", note: "不属于铝冶炼行业重点排放单位名录范围" },
    ],
    guidelineTitle: "《企业温室气体排放核算与报告指南 铝冶炼行业》",
    guidelineCode: "CETS-AG-04.01-V01-2024",
    guidelineDate: "2024-09-13 印发，自印发之日起施行（环办气候函〔2024〕321号）",
    guidelineUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202409/W020240914705758174865.pdf",
    noticeTitle: "关于印发《企业温室气体排放核算与报告指南 水泥行业（CETS—AG—02.01—V01—2024）》等 4 项全国碳排放权交易市场技术规范的通知",
    noticeUrl: "https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202409/t20240914_1086067.html",
    applyNote: "铝电解工序核算关键参数为阳极消耗量和铝液产量；阳极损失率 15.18%、阳极平均含硫量 2%、阳极平均灰分含量 0.4%、CF₄ 排放因子 0.02 kgCF₄/tAl、C₂F₆ 排放因子 0.0011 kgC₂F₆/tAl 等采用缺省值。",
    boundary: "企业层级核算以铝冶炼生产为主营业务的法人或视同法人的独立核算单位为边界，包括主要生产系统、辅助生产系统和附属生产系统；铝电解工序层级核算边界包括电解槽和整流器的集合。存在未纳入全国碳市场的发电设施的一并核算；存在纳入全国碳市场的发电设施的，直接引用其经核算的排放量。",
    sources: [
      { name: "铝电解工序：能源作为原材料用途的排放", desc: "铝电解工序阳极作为原材料消耗产生的 CO₂ 排放：E原材料,j = C阳极净耗,j ×（1 − S阳极 − A阳极）× 44/12，C阳极净耗 = C阳极 ×（1 − NC损失率）。", gas: "CO₂", basis: "指南 5.2.1 a)、6.1" },
      { name: "铝电解工序：阳极效应排放", desc: "阳极效应导致的 CF₄、C₂F₆ 排放：E阳极效应,j = EFCF4 × Pj × GWPCF4 × 10⁻³ + EFC2F6 × Pj × GWPC2F6 × 10⁻³（P 为铝液产量）。", gas: "CO₂e（CF₄、C₂F₆）", basis: "指南 5.2.1 b)、6.2" },
      { name: "企业层级：化石燃料燃烧排放", desc: "化石燃料在锅炉、窑炉、内燃机、运输车辆等设备中燃烧产生的 CO₂：E燃烧 = Σ（FCi × Car,i × OFi × 44/12）。", gas: "CO₂", basis: "指南 5.2.2 a)、7.1" },
      { name: "企业层级：碳酸盐分解排放", desc: "石灰石、纯碱等碳酸盐分解产生的 CO₂：E碳酸盐 = Σ（ADk × EFk）。", gas: "CO₂", basis: "指南 5.2.2 d)、7.4" },
    ],
    steps: [
      { title: "确定核算边界与排放源", points: ["铝电解工序层级：电解槽和整流器的集合，排放源为能源作为原材料用途排放、阳极效应排放。", "企业层级：铝冶炼设施（化石燃料燃烧、能源作为原材料用途、阳极效应、碳酸盐分解）+ 发电设施 + 其他非铝冶炼产品设施。"] },
      { title: "计量阳极消耗量与铝液产量", points: ["阳极消耗量：生产系统出库量；优先采用浇铸前电子汽车衡等直接计量的阳极炭块质量，或按消耗块数 × 阳极炭块单重计算。", "铝液产量：电解原铝液产量，采用电子汽车衡计量数据；不具备条件时采用电解车间外电子吊秤计量数据；不含正常生产槽、大修启动槽、二次启动槽和新建槽回灌的铝液产量。"] },
      { title: "计算能源作为原材料用途排放", points: ["阳极损失率 15.18%、阳极平均含硫量 2%、阳极平均灰分含量 0.4%（缺省值）。", "C阳极净耗 = C阳极 ×（1 − 15.18%）；E原材料 = C阳极净耗 ×（1 − 2% − 0.4%）× 44/12。"] },
      { title: "计算阳极效应排放", points: ["EFCF4 = 0.02 kgCF₄/tAl，EFC2F6 = 0.0011 kgC₂F₆/tAl；GWPCF4 = 6630，GWPC2F6 = 11100（IPCC AR5）。", "E阳极效应 = EFCF4 × P × GWPCF4 × 10⁻³ + EFC2F6 × P × GWPC2F6 × 10⁻³。"] },
      { title: "核算企业层级化石燃料燃烧与碳酸盐分解", points: ["化石燃料燃烧：未开展元素碳实测时 Car = NCV × CC；碳氧化率、单位热值含碳量取附录 A 缺省值（固体 / 液体 98%、气体 99%）。", "碳酸盐分解：石灰石 0.4400 tCO₂/t、纯碱 0.4149 tCO₂/t（缺省值），至少每年检测一次。"] },
      { title: "汇总铝冶炼设施与企业层级排放量", points: ["E工序 = Σ（E原材料 + E阳极效应）；E铝冶炼 = E燃烧 + E原材料 + E阳极效应 + E碳酸盐。", "E总 = E铝冶炼 + E发电设施 + E其他；吨铝碳排放量 = 全部铝电解工序排放量 ÷ 全部铝电解工序铝液产量。"] },
      { title: "统计生产数据并汇总", points: ["铝液产量（tAl）、吨铝碳排放量（tCO₂e/tAl）、铝电解工序交流电耗、企业层级净购入使用电量 / 热量。"] },
      { title: "数据质量控制与年度报告", points: ["铝电解工序关键参数（阳极消耗量、铝液产量）开展月度信息化存证（每月结束后 40 个自然日内上传）。", "按附录 C 格式编制年度排放报告：附表 C.1—C.14。"] },
    ],
    checklist: [
      "阳极消耗量出库量、转运单、生产报表及阳极炭块单重计量记录",
      "铝液产量电子汽车衡 / 电子吊秤计量记录",
      "阳极炭块含硫量、灰分含量检测报告或采用缺省值说明",
      "化石燃料消耗量、低位发热量、元素碳含量检测记录",
      "石灰石、纯碱等碳酸盐消耗量及排放因子检测报告",
      "计量器具检定 / 校准证书",
      "数据质量控制方案及铝电解工序关键参数月度信息化存证记录",
    ],
    reportTables: ["附表 C.1 企业基本信息表", "附表 C.2 铝电解工序生产设施信息表", "附表 C.3 铝电解工序能源作为原材料用途的排放表", "附表 C.4 铝电解工序阳极效应排放表", "附表 C.5 铝电解工序生产数据及排放量汇总表", "附表 C.6 企业层级生产设施信息表", "附表 C.7 企业层级化石燃料燃烧排放表", "附表 C.8 企业层级碳酸盐分解排放表", "附表 C.9 铝冶炼设施排放量汇总表", "附表 C.10 企业层级排放量汇总表", "附表 C.11 辅助参数报告项1：铝电解工序交流电耗", "附表 C.12 辅助参数报告项2：企业层级净购入使用电量", "附表 C.13 辅助参数报告项3：企业层级净购入使用热量", "附表 C.14 其他信息"],
    reportAppendix: "附录 C", qualityAppendix: "附录 B", disclosureAppendix: "附录 D",
    appendixIndex: [
      { code: "A", title: "相关参数缺省值（附表 A.1—A.3）" },
      { code: "B", title: "数据质量控制方案要求" },
      { code: "C", title: "排放报告格式要求（附表 C.1—C.14）" },
      { code: "D", title: "企业温室气体排放报告信息公开格式" },
      { code: "E", title: "排放报告辅助参数报告项核算方法" },
    ],
    formula: "E原材料 = C阳极净耗 ×（1 − S − A）× 44/12；E阳极效应 = EFCF4 × P × GWPCF4 × 10⁻³ + EFC2F6 × P × GWPC2F6 × 10⁻³；E总 = E燃烧 + E原材料 + E阳极效应 + E碳酸盐 + E发电设施 + E其他",
  },
};

export const CETS_INDUSTRY_OPTIONS: Array<{ id: CetsIndustry; label: string; note: string }> = [
  { id: "power", label: "发电行业", note: "火力发电、热电联产（含自备电厂）· 管控 CO₂" },
  { id: "steel", label: "钢铁行业", note: "高炉—转炉长流程 · 管控 CO₂" },
  { id: "cement", label: "水泥行业", note: "水泥熟料生产 · 管控 CO₂" },
  { id: "aluminum", label: "铝冶炼行业", note: "电解铝生产 · 管控 CO₂、CF₄、C₂F₆" },
  { id: "other", label: "其他行业（未纳入）", note: "石化、化工、平板玻璃、铜冶炼、造纸、民航等 · 暂不开放" },
];

export const CETS_NOTICE_LINK = CETS_NOTICE_URL;

export function cetsGuide(industry: CetsIndustry | ""): CetsIndustryGuide | null {
  return industry && industry !== "other" ? CETS_GUIDES[industry] : null;
}
