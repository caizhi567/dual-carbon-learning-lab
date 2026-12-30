import type { ProductActivity, ProductModel, ProductStage } from "@/src/types/project";

// 产品碳足迹模块：按《碳资产管理》第 3 章 3.4 节（ISO 14067 流程）组织字段与教材示例。
export const LCA_MODELING_URL = "https://lca.qibebt.ac.cn/#/index";
export const PRODUCT_REPORT_STANDARD = "ISO 14067:2018、GB/T 24067-2024《温室气体 产品碳足迹 量化要求和指南》";
export const PRODUCT_LCA_REFERENCES = "ISO 14040/14044 生命周期评价原则与框架；《碳资产管理》第 3 章 3.4 节产品碳足迹核算";
export const DEFAULT_CUT_OFF = "单一过程贡献小于 1% 且累计贡献小于 5% 时，可在说明理由和影响后忽略；不得遗漏对总体结论有实质影响的排放源。";
export const DEFAULT_ALLOCATION = "优先通过过程拆分或扩展系统避免分配；无法避免时按产品产量分配，并说明理由。";
export const TEXTBOOK_EXAMPLE_BOUNDARY = "摇篮到大门：原材料生产（含上游原材料获取）→ 原材料运输 → 产品生产；不含分销与存储、使用、生命末期阶段。";
export const CRADLE_TO_GRAVE_BOUNDARY = "摇篮到坟墓：原材料生产 → 原材料运输 → 产品生产 → 分销与存储 → 使用阶段 → 生命末期（回收与废弃处置）。";

export type ProductBoundaryType = "cradle-to-gate" | "cradle-to-grave";

export const PRODUCT_BOUNDARY_LABELS: Record<ProductBoundaryType, string> = {
  "cradle-to-gate": "摇篮到大门（原材料获取 → 产品生产，B2B）",
  "cradle-to-grave": "摇篮到坟墓（含分销与运输、使用、生命末期）",
};

export const PRODUCT_STAGE_PRESETS = ["原材料生产", "原材料运输", "产品生产", "分销与运输", "使用阶段", "生命末期"];

export interface ProductProfile {
  boundaryType: ProductBoundaryType;
  reportStandard: string;
  timeBoundary: string;
  cutOffCriteria: string;
  allocationMethod: string;
  modelingTool: string;
  dataSources: string;
  exclusions: string;
  assumptions: string;
  dataQualityNote: string;
  uncertaintyNote: string;
}

export function productProfile(product: ProductModel): ProductProfile {
  return {
    boundaryType: product.boundaryType === "cradle-to-grave" ? "cradle-to-grave" : "cradle-to-gate",
    reportStandard: product.reportStandard?.trim() || PRODUCT_REPORT_STANDARD,
    timeBoundary: product.timeBoundary?.trim() || "",
    cutOffCriteria: product.cutOffCriteria?.trim() || DEFAULT_CUT_OFF,
    allocationMethod: product.allocationMethod?.trim() || DEFAULT_ALLOCATION,
    modelingTool: product.modelingTool?.trim() || "",
    dataSources: product.dataSources?.trim() || "",
    exclusions: product.exclusions?.trim() || "",
    assumptions: product.assumptions?.trim() || "",
    dataQualityNote: product.dataQualityNote?.trim() || "",
    uncertaintyNote: product.uncertaintyNote?.trim() || "",
  };
}

export function blankProductActivity(stageId: string): ProductActivity {
  return {
    id: crypto.randomUUID(), stageId, category: "待分类", name: "新活动", quantity: 0, unit: "t",
    factor: 0, factorMassUnit: "tCO2e", factorActivityUnit: "t", quality: "medium", evidenceNo: "",
    sourceMeta: { source: "待填写", verified: false, isDemo: false, owner: "user" },
  };
}

export function blankProductStage(name: string, order: number): ProductStage {
  return { id: crypto.randomUUID(), name, order, activities: [] };
}

export function createBlankProduct(): ProductModel {
  return {
    id: crypto.randomUUID(),
    name: "产品 1",
    output: 0,
    outputUnit: "件",
    functionalUnit: "1 件产品",
    stages: [],
    boundaryType: "cradle-to-gate",
    reportStandard: PRODUCT_REPORT_STANDARD,
    timeBoundary: "",
    cutOffCriteria: DEFAULT_CUT_OFF,
    allocationMethod: DEFAULT_ALLOCATION,
    modelingTool: "",
    dataSources: "",
    exclusions: "",
    assumptions: "",
    dataQualityNote: "",
    uncertaintyNote: "",
  };
}

const EXAMPLE_NOTE = "依据《碳资产管理》第 3 章 3.4.3 案例结构与表 3-40 口径；所填数值为教学示例，非教材原始数据";

function exampleActivity(
  id: string,
  stageId: string,
  category: string,
  name: string,
  materialName: string,
  quantity: number,
  unit: string,
  factor: number,
  factorMassUnit: "kgCO2e" | "tCO2e",
  factorActivityUnit: string,
): ProductActivity {
  return {
    id, stageId, category, name, materialName, quantity, unit, factor, factorMassUnit, factorActivityUnit,
    quality: "low", evidenceNo: "",
    sourceMeta: {
      source: "教学示例值（非正式因子，须核实替换）",
      verified: false, isDemo: true, owner: "example", reference: EXAMPLE_NOTE,
    },
    note: "示例数值仅用于演示核算流程，正式填报须替换为实测记录或数据库因子。",
  };
}

// 教材 3.4.3 案例：某企业生产的电容器用压嵌绝缘套管，功能单位为 1 件，边界为“摇篮到大门”。
// 教材表 3-40 未列具体数值，以下数值均为教学演示值，并统一标注为示例/待核实。
export function textbookExampleProduct(): ProductModel {
  return {
    id: "product-textbook-example",
    name: "电容器用压嵌绝缘套管",
    output: 10000,
    outputUnit: "件",
    functionalUnit: "1 件电容器用压嵌绝缘套管",
    boundaryType: "cradle-to-gate",
    reportStandard: PRODUCT_REPORT_STANDARD,
    timeBoundary: "示例：一个完整生产年度（须按实际核算期填写）",
    cutOffCriteria: DEFAULT_CUT_OFF,
    allocationMethod: "按合格产品产量分配（教学示例；如无共生产品应优先避免分配）",
    modelingTool: "教学示例采用人工清单计算；实际建模可使用在线 LCA 建模平台 https://lca.qibebt.ac.cn/#/index",
    dataSources: "教学示例数值：原材料、运输、燃料与电力因子均为演示值；正式核算须使用企业实测记录及 CLCD、Ecoinvent 等数据库正式因子。",
    exclusions: "分销与存储、使用阶段、生命末期不在摇篮到大门边界内。",
    assumptions: "示例假设年产量 10,000 件、全部数据为演示值，仅用于展示核算流程与报告结构。",
    dataQualityNote: "教学示例数据的质量均偏低且未核实；正式报告须用实测数据与可追溯因子替换。",
    uncertaintyNote: "教学示例未做定量不确定性分析；正式报告应说明活动数据、排放因子、场景与模型的不确定性来源，并给出定量估计或定性判断。",
    stages: [
      {
        id: "ex-stage-raw", name: "原材料生产", order: 1,
        activities: [exampleActivity("ex-raw-1", "ex-stage-raw", "材料", "上游原材料生产（金属件、绝缘材料等）", "压嵌绝缘套管原材料", 12, "t", 2.4, "tCO2e", "t")],
      },
      {
        id: "ex-stage-transport", name: "原材料运输", order: 2,
        activities: [exampleActivity("ex-trans-1", "ex-stage-transport", "运输", "原材料公路运输", "原材料运输", 8000, "tkm", 0.083, "kgCO2e", "tkm")],
      },
      {
        id: "ex-stage-prod", name: "产品生产", order: 3,
        activities: [
          exampleActivity("ex-prod-1", "ex-stage-prod", "能源", "天然气燃烧（化石燃料）", "天然气", 8000, "m3", 2.16, "kgCO2e", "m3"),
          exampleActivity("ex-prod-2", "ex-stage-prod", "能源", "外购电力（间接排放）", "外购电力", 45000, "kWh", 0.55, "kgCO2e", "kWh"),
          exampleActivity("ex-prod-3", "ex-stage-prod", "废弃物", "生产废弃物运输", "废弃物运输", 600, "tkm", 0.083, "kgCO2e", "tkm"),
        ],
      },
    ],
  };
}
