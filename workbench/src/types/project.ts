import type { CcerForestryProject } from "@/src/types/ccer-project";
import type { CetsData } from "@/src/cets/types";

export type ProjectKind = "emission" | "product" | "forestry" | "disclosure";
export type ProjectStatus = "draft" | "calculating" | "review" | "complete";
export type DataQuality = "high" | "medium" | "low";
export type ProductUnitType = "functional" | "declared";
export type ProductDataType = "primary" | "site-specific" | "secondary";
export type ProductAllocationType =
  | "not-specified"
  | "none"
  | "subdivision"
  | "system-expansion"
  | "physical"
  | "economic"
  | "closed-loop"
  | "open-loop";

export interface SourceMeta {
  source: string;
  sourceYear?: number;
  reference?: string;
  verified: boolean;
  isDemo: boolean;
  owner: "system" | "user" | "official" | "third-party" | "project" | "example";
}

export interface ActivityRecord {
  id: string;
  scope: 1 | 2 | 3;
  category: string;
  name: string;
  quantity: number;
  unit: string;
  factor: number;
  factorMassUnit: "kgCO2e" | "tCO2e";
  factorActivityUnit: string;
  evidenceNo?: string;
  quality: DataQuality;
  sourceMeta: SourceMeta;
  note?: string;
}

export interface ProductActivity extends Omit<ActivityRecord, "scope"> {
  stageId: string;
  materialName?: string;
  /** 数据类型：初级数据 / 现场数据 / 次级数据（旧项目缺省时按未标注处理） */
  dataType?: ProductDataType;
}

export interface ProductStage {
  id: string;
  name: string;
  order: number;
  activities: ProductActivity[];
}

export interface ProductModel {
  id: string;
  name: string;
  output: number;
  outputUnit: string;
  functionalUnit: string;
  stages: ProductStage[];
  /** 产品碳足迹补充信息（对应 ISO 14067 / 教材 3.4 节；旧项目缺省时按默认值处理） */
  boundaryType?: "cradle-to-gate" | "cradle-to-grave" | "cradle-to-cradle";
  /** 核算目的、用途与功能/声明单位设置 */
  purpose?: string;
  purposeDetail?: string;
  unitType?: ProductUnitType;
  referenceFlow?: string;
  geographicBoundary?: string;
  specialConsiderations?: string;
  allocationMethodType?: ProductAllocationType;
  reportStandard?: string;
  timeBoundary?: string;
  cutOffCriteria?: string;
  allocationMethod?: string;
  modelingTool?: string;
  dataSources?: string;
  exclusions?: string;
  assumptions?: string;
  dataQualityNote?: string;
  /** 产品碳足迹不确定性说明（参数、场景与模型不确定性） */
  uncertaintyNote?: string;
  sensitivityNote?: string;
  limitations?: string;
  recommendations?: string;
}

export interface ForestrySubcompartment {
  id: string;
  forestUnit: string;
  code: string;
  areaHa: number;
  species: string;
  plantingYear: number;
  initialAge: number;
  densityPerHa: number;
  survivalRate: number;
  preservationRate: number;
  averageDbhCm: number;
  averageHeightM: number;
  stockM3Ha: number;
  bef: number;
  rootShootRatio: number;
  woodDensityTPerM3: number;
  carbonFraction: number;
  baselineTco2e: number;
  projectEmissionsTco2e: number;
  leakageTco2e: number;
  bufferRate: number;
  sourceMeta: SourceMeta;
  note?: string;
}

export interface ForestrySettings {
  methodologyName: string;
  methodologyVersion: string;
  creditingYears: number;
  enabledPools: Array<"aboveground" | "belowground" | "deadwood" | "litter" | "soil">;
}

export interface ReductionScenario {
  id: string;
  name: string;
  reductions: Record<string, number>;
}

export interface ReportSettings {
  title: string;
  client: string;
  compiler: string;
  date: string;
  hiddenSections: string[];
  customConclusion?: string;
}

export interface ProjectInfo {
  name: string;
  client: string;
  owner?: string;
  year: number;
  location: string;
  boundary: string;
  productionSystems?: string[];
  areaHa?: number;
  startDate?: string;
  longitude?: number;
  latitude?: number;
}

export interface DisclosureDraft {
  linkedEmissionProjectId?: string;
  boundaryMethod?: string;
  sections: Record<string, string>;
  evidence: string;
}

export interface EnterpriseReport {
  fields: Record<string, string>;
  equipment: string[][];
  meters: string[][];
  evidence: Array<{ id: string; itemId: string; name: string; pages: Array<{ dataUrl: string; width: number; height: number }> }>;
}

export interface CarbonProject {
  id: string;
  schemaVersion: 2;
  kind: ProjectKind;
  isDemo: boolean;
  status: ProjectStatus;
  info: ProjectInfo;
  activities: ActivityRecord[];
  products: ProductModel[];
  forestry: ForestrySubcompartment[];
  forestrySettings: ForestrySettings;
  ccer?: CcerForestryProject;
  /** 全国碳排放权交易市场四行业组织碳排放核算数据（新版组织核算项目） */
  cets?: CetsData;
  disclosure?: DisclosureDraft;
  enterpriseReport?: EnterpriseReport;
  scenarios: ReductionScenario[];
  report: ReportSettings;
  createdAt: string;
  updatedAt: string;
}

export interface CalculationAudit {
  id: string;
  label: string;
  formula: string;
  result: number | null;
  unit: string;
  warnings: string[];
}

export interface EmissionSummary {
  total: number;
  byScope: Record<1 | 2 | 3, number>;
  bySource: Array<{ name: string; value: number }>;
  audits: CalculationAudit[];
}

export interface ForestrySummary {
  totalAreaHa: number;
  grossTco2e: number;
  netTco2e: number;
  annualTco2e: number;
  perHaTco2e: number;
  bySpecies: Array<{ name: string; value: number }>;
  byForestUnit: Array<{ name: string; value: number }>;
  audits: CalculationAudit[];
}

export interface ValidationIssue {
  id: string;
  severity: "error" | "warning" | "info";
  message: string;
  path: string;
}
