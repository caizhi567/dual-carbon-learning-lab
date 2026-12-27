import { calculateProduct } from "@/src/calculation/emission";
import { PRODUCT_BOUNDARY_LABELS, productProfile, type ProductBoundaryType, type ProductProfile } from "./model";
import type { CarbonProject, DataQuality, ProductActivity, ProductModel } from "@/src/types/project";

export const QUALITY_LABELS: Record<DataQuality, string> = { high: "高", medium: "中", low: "低" };

export interface ProductRowReport {
  id: string;
  stageId: string;
  stageName: string;
  name: string;
  category: string;
  materialName: string;
  quantity: number;
  unit: string;
  factor: number;
  factorMassUnit: "kgCO2e" | "tCO2e";
  factorActivityUnit: string;
  factorText: string;
  result: number;
  share: number;
  source: string;
  evidence: string;
  quality: DataQuality;
  qualityLabel: string;
  verified: boolean;
  isDemo: boolean;
  formula: string;
  warnings: string[];
}

export interface ProductStageReport {
  id: string;
  name: string;
  value: number;
  share: number;
  rows: ProductRowReport[];
}

export interface ProductQualityStats {
  count: number;
  high: number;
  medium: number;
  low: number;
  verified: number;
  unverified: number;
  demo: number;
}

export interface ProductReportData {
  product: ProductModel;
  profile: ProductProfile;
  boundaryType: ProductBoundaryType;
  boundaryLabel: string;
  total: number;
  perUnit: number | null;
  perUnitKg: number | null;
  output: number;
  outputUnit: string;
  stages: ProductStageReport[];
  rows: ProductRowReport[];
  hotspots: ProductRowReport[];
  quality: ProductQualityStats;
  narrative: string[];
}

export const productNumber = (value: number, digits = 2) => new Intl.NumberFormat("zh-CN", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
export const productPercent = (value: number, digits = 1) => `${productNumber(value * 100, digits)}%`;

export function buildProductReportData(project: CarbonProject): ProductReportData | null {
  const product = project.products[0];
  if (!product) return null;
  const profile = productProfile(product);
  const result = calculateProduct(product);
  const rows: ProductRowReport[] = [];
  const stages: ProductStageReport[] = result.stages.map((stage, stageIndex) => {
    const sourceStage = product.stages[stageIndex];
    const stageRows: ProductRowReport[] = stage.activities.map((audit, activityIndex) => {
      const activity = sourceStage.activities[activityIndex] as ProductActivity;
      const value = audit.result ?? 0;
      const row: ProductRowReport = {
        id: activity.id,
        stageId: stage.id,
        stageName: stage.name,
        name: activity.name || "未命名活动",
        category: activity.category || "未分类",
        materialName: activity.materialName || "",
        quantity: activity.quantity,
        unit: activity.unit,
        factor: activity.factor,
        factorMassUnit: activity.factorMassUnit,
        factorActivityUnit: activity.factorActivityUnit,
        factorText: `${productNumber(activity.factor, 4).replace(/0+$/, "").replace(/\.$/, "") || "0"} ${activity.factorMassUnit}/${activity.factorActivityUnit}`,
        result: value,
        share: result.total > 0 ? value / result.total : 0,
        source: activity.sourceMeta.source || "",
        evidence: activity.evidenceNo || "",
        quality: activity.quality,
        qualityLabel: QUALITY_LABELS[activity.quality],
        verified: activity.sourceMeta.verified,
        isDemo: activity.sourceMeta.isDemo || project.isDemo,
        formula: audit.formula,
        warnings: audit.warnings,
      };
      rows.push(row);
      return row;
    });
    return { id: stage.id, name: stage.name || `阶段 ${stageIndex + 1}`, value: stage.value, share: stage.share, rows: stageRows };
  });

  const quality: ProductQualityStats = {
    count: rows.length,
    high: rows.filter((row) => row.quality === "high").length,
    medium: rows.filter((row) => row.quality === "medium").length,
    low: rows.filter((row) => row.quality === "low").length,
    verified: rows.filter((row) => row.verified && !row.isDemo).length,
    unverified: rows.filter((row) => !row.verified || row.isDemo).length,
    demo: rows.filter((row) => row.isDemo).length,
  };
  const hotspots = [...rows].filter((row) => row.result > 0).sort((a, b) => b.result - a.result);
  const boundaryLabel = PRODUCT_BOUNDARY_LABELS[profile.boundaryType];
  const topStage = [...stages].sort((a, b) => b.value - a.value)[0];
  const topHotspot = hotspots[0];

  const narrative: string[] = [];
  narrative.push(`本次核算以“${product.functionalUnit || "【待填写】"}”为功能单位，采用“${boundaryLabel}”边界，核算期为${profile.timeBoundary || "【待填写】"}，对${product.name || "该产品"}生命周期内的温室气体排放进行量化。`);
  if (result.total > 0 && result.perUnitKg !== null) {
    narrative.push(`生命周期温室气体排放总量为 ${productNumber(result.total)} tCO2e；按产量 ${productNumber(product.output, 0)} ${product.outputUnit || "件"} 折算，单位产品碳足迹为 ${productNumber(result.perUnitKg, 3)} kgCO2e/${product.outputUnit || "件"}（${productNumber(result.perUnit ?? 0, 4)} tCO2e/${product.outputUnit || "件"}）。`);
  } else {
    narrative.push("当前尚无有效活动数据或产量，暂不能形成生命周期总排放和单位产品碳足迹结果。");
  }
  narrative.push(topStage && topStage.value > 0
    ? `从生命周期阶段看，${topStage.name}排放 ${productNumber(topStage.value)} tCO2e，占生命周期总排放的 ${productPercent(topStage.share)}，为最大贡献阶段。`
    : "尚未录入有效的分阶段活动数据，暂无法识别主要贡献阶段。");
  narrative.push(topHotspot
    ? `活动数据层面，“${topHotspot.stageName} / ${topHotspot.name}”排放 ${productNumber(topHotspot.result)} tCO2e，占 ${productPercent(topHotspot.share)}，是优先关注的热点活动。`
    : "尚无活动数据热点，建议先按生命周期阶段补齐主要物料、能源和运输数据。");
  narrative.push(quality.count
    ? `本次清单共录入 ${quality.count} 条活动数据，数据质量高/中/低分别为 ${quality.high}/${quality.medium}/${quality.low} 条；已标记核实 ${quality.verified} 条，待核实或教学示例 ${quality.unverified} 条（其中示例标记 ${quality.demo} 条）。`
    : "尚未录入生命周期活动数据。");
  narrative.push("本报告为核算主体自行编制或内部复核用的产品碳足迹报告，未开展第三方核查；结果受活动数据代表性、排放因子适用性、分配方法与取舍假设影响，正式对外声明前应完成数据与证据复核。");

  return {
    product, profile, boundaryType: profile.boundaryType, boundaryLabel,
    total: result.total, perUnit: result.perUnit, perUnitKg: result.perUnitKg,
    output: product.output, outputUnit: product.outputUnit || "件",
    stages, rows, hotspots, quality, narrative,
  };
}
