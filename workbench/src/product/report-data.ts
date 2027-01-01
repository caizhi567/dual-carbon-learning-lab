import { calculateProduct } from "@/src/calculation/emission";
import {
  PRODUCT_ALLOCATION_LABELS, PRODUCT_BOUNDARY_LABELS, PRODUCT_DATA_TYPE_LABELS,
  PRODUCT_UNIT_TYPE_LABELS, productProfile, type ProductBoundaryType, type ProductProfile,
} from "./model";
import type { CarbonProject, DataQuality, ProductActivity, ProductDataType, ProductModel } from "@/src/types/project";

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
  dataType: ProductDataType | "";
  dataTypeLabel: string;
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
  primary: number;
  siteSpecific: number;
  secondary: number;
  unlabeled: number;
}

export interface ProductSensitivityRow {
  id: string;
  stageName: string;
  name: string;
  result: number;
  share: number;
  deltaTotal: number;
  deltaPerUnitKg: number | null;
}

export interface ProductReportData {
  product: ProductModel;
  profile: ProductProfile;
  boundaryType: ProductBoundaryType;
  boundaryLabel: string;
  unitLabel: string;
  purposeText: string;
  referenceFlow: string;
  geographicBoundary: string;
  allocationLabel: string;
  total: number;
  perUnit: number | null;
  perUnitKg: number | null;
  output: number;
  outputUnit: string;
  stages: ProductStageReport[];
  rows: ProductRowReport[];
  hotspots: ProductRowReport[];
  sensitivity: ProductSensitivityRow[];
  quality: ProductQualityStats;
  narrative: string[];
  autoDataQuality: string;
  autoUncertainty: string;
  autoSensitivity: string;
  autoLimitations: string;
  dataQualityText: string;
  uncertaintyText: string;
  sensitivityText: string;
  limitationsText: string;
  recommendations: string[];
  recommendationsText: string;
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
        dataType: activity.dataType || "",
        dataTypeLabel: activity.dataType ? PRODUCT_DATA_TYPE_LABELS[activity.dataType] : "未标注",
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
    primary: rows.filter((row) => row.dataType === "primary").length,
    siteSpecific: rows.filter((row) => row.dataType === "site-specific").length,
    secondary: rows.filter((row) => row.dataType === "secondary").length,
    unlabeled: rows.filter((row) => !row.dataType).length,
  };
  const hotspots = [...rows].filter((row) => row.result > 0).sort((a, b) => b.result - a.result);
  const boundaryLabel = PRODUCT_BOUNDARY_LABELS[profile.boundaryType];
  const unitLabel = PRODUCT_UNIT_TYPE_LABELS[profile.unitType];
  const topStage = [...stages].sort((a, b) => b.value - a.value)[0];
  const topHotspot = hotspots[0];
  const referenceFlow = profile.referenceFlow || `按“${product.functionalUnit || "声明单位"}”对应的产品数量计`;
  const geographicBoundary = profile.geographicBoundary || project.info.location || "【待填写】";
  const allocationLabel = PRODUCT_ALLOCATION_LABELS[profile.allocationMethodType];
  const purposeText = profile.purposeDetail ? `${profile.purpose}：${profile.purposeDetail}` : profile.purpose;

  const autoDataQuality = rows.length
    ? `本次清单共 ${quality.count} 条活动数据：初级数据 ${quality.primary} 条、现场数据 ${quality.siteSpecific} 条、次级数据 ${quality.secondary} 条、未标注 ${quality.unlabeled} 条；质量等级高/中/低分别为 ${quality.high}/${quality.medium}/${quality.low} 条，已标记核实 ${quality.verified} 条，待核实或示例 ${quality.unverified} 条。数据质量评价应重点关注技术代表性、地理代表性、时间代表性，以及数据来源的可靠性与完整性。`
    : "尚未录入生命周期活动数据，暂无法形成数据质量评价。";
  const autoUncertainty = rows.length
    ? `本报告未开展蒙特卡洛等定量不确定性模拟；根据当前数据质量与来源结构，主要不确定性来自次级数据 ${quality.secondary} 条、未核实或示例数据 ${quality.unverified} 条，以及分配方法、取舍准则和场景假设。若用于对外声明或认证，建议对主要热点活动开展敏感性测试，并补充定量不确定性分析。`
    : "尚未录入活动数据，暂无法识别不确定性来源。";
  const autoSensitivity = rows.length
    ? "按每条活动数据单独变动 ±10% 进行线性敏感性测算，用于识别对结果影响较大的关键数据；该测算不代表完整不确定性区间。"
    : "录入有效活动数据后，可生成 ±10% 敏感性测算。";
  const autoLimitations = `本核算基于当前录入的生命周期阶段、活动数据与排放因子。${profile.exclusions ? `排除项：${profile.exclusions}。` : "尚未填写排除项。"}${profile.assumptions ? `主要假设：${profile.assumptions}。` : ""}本报告未开展第三方核查，结果受数据可得性、排放因子时空技术代表性、分配方法与取舍假设的限制。`;
  const sensitivity: ProductSensitivityRow[] = hotspots.slice(0, 5).map((row) => ({
    id: row.id,
    stageName: row.stageName,
    name: row.name,
    result: row.result,
    share: row.share,
    deltaTotal: row.result * 0.1,
    deltaPerUnitKg: result.perUnitKg !== null && product.output > 0 ? (row.result * 0.1 * 1000) / product.output : null,
  }));

  const recommendations = [
    topStage && topStage.value > 0 ? `优先针对最大贡献阶段「${topStage.name}」（${productNumber(topStage.value)} tCO2e，占 ${productPercent(topStage.share)}）识别减排与替代材料机会。` : "先按生命周期阶段补齐主要原材料、能源、运输和废弃物数据。",
    quality.unverified > 0 ? `仍有 ${quality.unverified} 条活动数据/因子未核实或为教学示例，请用实测凭证或适用数据库因子替换，并在“参数与因子”中勾选已核实。` : "当前活动数据均已标记核实，仍建议保留凭证并复核因子适用年度、地域与技术代表性。",
    rows.length > 3 ? "工艺与供应链环节较多时，可先导出建模数据到在线 LCA 建模平台建立模型，再把各阶段活动数据与因子回填本工作台。" : "随工艺或供应商变化及时更新活动数据与因子，并按相同功能单位/声明单位与系统边界保留年度可比性。",
  ];
  if (profile.purpose.includes("CBAM")) recommendations.push("本报告用于 CBAM 政策应对时，应按 CBAM 法规的货物类别、系统边界、隐含排放和核查规则另行复核，不能直接替代 CBAM 申报或核查结论。");

  const narrative: string[] = [];
  narrative.push(`本次核算目的为“${purposeText}”，以“${product.functionalUnit || "【待填写】"}”为${unitLabel}，采用“${boundaryLabel}”边界，核算期为${profile.timeBoundary || "【待填写】"}，对${product.name || "该产品"}生命周期内的温室气体排放进行量化。`);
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
    product, profile, boundaryType: profile.boundaryType, boundaryLabel, unitLabel, purposeText,
    referenceFlow, geographicBoundary, allocationLabel,
    total: result.total, perUnit: result.perUnit, perUnitKg: result.perUnitKg,
    output: product.output, outputUnit: product.outputUnit || "件",
    stages, rows, hotspots, sensitivity, quality, narrative,
    autoDataQuality, autoUncertainty, autoSensitivity, autoLimitations,
    dataQualityText: profile.dataQualityNote || autoDataQuality,
    uncertaintyText: profile.uncertaintyNote || autoUncertainty,
    sensitivityText: profile.sensitivityNote || autoSensitivity,
    limitationsText: profile.limitations || autoLimitations,
    recommendations,
    recommendationsText: profile.recommendations || recommendations.join("\n"),
  };
}
