/** 全国碳排放权交易市场（CETS）四行业组织碳排放核算数据结构。 */

export type CetsIndustry = "power" | "steel" | "cement" | "aluminum" | "other";
export type CetsScopeConfirm = "" | "in" | "out";
export type CetsVerdictStatus = "in" | "out" | "pending";

/** 化石燃料燃烧活动数据行（发电 / 钢铁 / 水泥 / 铝冶炼共用，按行业显示不同列） */
export interface CetsFuelRow {
  id: string;
  /** 机组名称（发电）/ 生产线名称（水泥） */
  unitName?: string;
  /** 燃料品种 */
  fuel: string;
  /** 消耗量：固体/液体为 t，气体为 10^4Nm3 */
  amount: number;
  /** 收到基低位发热量：GJ/t 或 GJ/10^4Nm3 */
  ncv: number;
  /** 单位热值含碳量：tC/GJ */
  cc: number;
  /** 碳氧化率 %（钢铁企业层级物料平衡法不使用） */
  of?: number;
  /** 实测收到基元素碳含量（tC/t 或 tC/10^4Nm3），>0 时优先于 NCV×CC */
  car?: number;
  /** 燃烧设备（水泥：水泥窑 / 发电锅炉 / 工业锅炉） */
  equipment?: string;
  source?: string;
  verified?: boolean;
}

/** 碳酸盐 / 含碳原料 / 含碳产品等“消耗量 × 排放因子”行 */
export interface CetsFactorRow {
  id: string;
  type: string;
  amount: number;
  ef: number;
  source?: string;
  verified?: boolean;
}

/** 钢铁工序层级：化石燃料输入 / 输出行 */
export interface CetsProcessRow {
  id: string;
  process: string;
  direction: "in" | "out";
  fuel: string;
  amount: number;
  ncv: number;
  cc: number;
  source?: string;
  verified?: boolean;
}

/** 钢铁掺烧自产二次能源的化石燃料发电设施 */
export interface CetsBlendPowerRow {
  id: string;
  unitName: string;
  fuel: string;
  amount: number;
  ncv: number;
  cc: number;
  of: number;
  source?: string;
  verified?: boolean;
}

export interface CetsProcessProductRow {
  id: string;
  process: string;
  product: string;
  output: number;
}

/** 发电机组信息（附表 C.2） */
export interface CetsPowerUnitRow {
  id: string;
  unitName: string;
  fuelType: string;
  fuelName: string;
  unitClass: string;
  capacityMw: number;
  boiler: string;
  /** 锅炉类型（发电信息公开附表 D.2） */
  boilerType?: string;
  /** 汽轮机排汽冷却方式（发电信息公开附表 D.2） */
  coolingType?: string;
  source?: string;
}

/** 水泥熟料生产线 */
export interface CetsClinkerLine {
  id: string;
  name: string;
  clinkerType: string;
  clinkerOutput: number;
  source?: string;
}

/** 水泥非碳酸盐替代原料 */
export interface CetsAltRawRow {
  id: string;
  lineName: string;
  material: string;
  amount: number;
  source?: string;
}

/** 铝电解工序 */
export interface CetsElectrolysisCell {
  id: string;
  name: string;
  /** 阳极消耗量（毛耗） t */
  anodeConsumption: number;
  /** 铝液产量 tAl */
  liquidAluminum: number;
  /** 阳极损失率 % 缺省 15.18 */
  lossRate: number;
  /** 阳极平均含硫量 % 缺省 2 */
  sulfur: number;
  /** 阳极平均灰分含量 % 缺省 0.4 */
  ash: number;
  /** CF4 排放因子 kgCF4/tAl 缺省 0.02 */
  efCf4: number;
  /** C2F6 排放因子 kgC2F6/tAl 缺省 0.0011 */
  efC2f6: number;
  /** CF4 GWP 缺省 6630 */
  gwpCf4: number;
  /** C2F6 GWP 缺省 11100 */
  gwpC2f6: number;
  source?: string;
  verified?: boolean;
}

export interface CetsData {
  industry: CetsIndustry | "";
  /** 是否属于该行业纳入全国碳市场管理的范围 */
  scopeConfirmed: CetsScopeConfirm;
  /** 年度直接排放量（tCO2e）：上一年度经核查确认或新投产预计值，用于纳入判定 */
  annualDirectEmission: number;
  boundaryNote: string;
  profile: Record<string, string>;
  power: {
    units: CetsPowerUnitRow[];
    fuels: CetsFuelRow[];
    powerGenMwh: number;
    heatGj: number;
    operatingHours: number;
    boilerHeatGj: number;
    boilerEfficiency: number;
  };
  steel: {
    fuels: CetsFuelRow[];
    carbonates: CetsFactorRow[];
    electrode: { consumption: number; ef: number; source?: string; verified?: boolean };
    carbonRaw: CetsFactorRow[];
    carbonProduct: CetsFactorRow[];
    processRows: CetsProcessRow[];
    blendPowerRows: CetsBlendPowerRow[];
    crudeSteelOutput: number;
    processProducts: CetsProcessProductRow[];
  };
  cement: {
    lines: CetsClinkerLine[];
    altRaw: CetsAltRawRow[];
    fuels: CetsFuelRow[];
    powerFacilityEmission: number;
    otherFacilityEmission: number;
  };
  aluminum: {
    cells: CetsElectrolysisCell[];
    fuels: CetsFuelRow[];
    carbonates: CetsFactorRow[];
    powerFacilityEmission: number;
    otherFacilityEmission: number;
  };
  quality: {
    dqPlan: string;
    meterNote: string;
    evidenceNote: string;
    reviewer: string;
    reviewDate: string;
  };
}
