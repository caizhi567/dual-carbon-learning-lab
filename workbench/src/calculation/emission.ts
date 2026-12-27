import type {
  ActivityRecord,
  CalculationAudit,
  EmissionSummary,
  ProductModel,
  ReductionScenario,
} from "@/src/types/project";
import { convertUnit } from "./units";

export function calculateActivity(record: ActivityRecord): CalculationAudit {
  const warnings: string[] = [];
  if (!record.sourceMeta.verified) warnings.push("排放因子未核实");
  if (record.quantity < 0) warnings.push("活动数据为负值");
  if (record.factor <= 0) warnings.push("排放因子缺失或不大于 0");
  const converted = convertUnit(record.quantity, record.unit, record.factorActivityUnit);
  if (converted === null) warnings.push(`单位 ${record.unit} 无法换算为 ${record.factorActivityUnit}`);
  const factorScale = record.factorMassUnit === "kgCO2e" ? 0.001 : 1;
  const result = converted === null || record.factor <= 0 ? null : converted * record.factor * factorScale;
  return {
    id: record.id,
    label: record.name,
    formula:
      converted === null
        ? "单位不匹配，无法计算"
        : `${format(record.quantity)} ${record.unit} = ${format(converted)} ${record.factorActivityUnit}; ${format(converted)} × ${format(record.factor)} ${record.factorMassUnit}/${record.factorActivityUnit} × ${factorScale}`,
    result,
    unit: "tCO2e",
    warnings,
  };
}

export function calculateEmissions(records: ActivityRecord[]): EmissionSummary {
  const audits = records.map(calculateActivity);
  const byScope: Record<1 | 2 | 3, number> = { 1: 0, 2: 0, 3: 0 };
  const sourceMap = new Map<string, number>();
  records.forEach((record, index) => {
    const value = audits[index].result ?? 0;
    byScope[record.scope] += value;
    sourceMap.set(record.name, (sourceMap.get(record.name) ?? 0) + value);
  });
  const bySource = [...sourceMap.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
  return { total: byScope[1] + byScope[2] + byScope[3], byScope, bySource, audits };
}

export function calculateScenario(records: ActivityRecord[], scenario: ReductionScenario) {
  const baseline = calculateEmissions(records).total;
  const adjusted = records.map((record) => ({
    ...record,
    quantity: record.quantity * (1 - Math.max(0, Math.min(100, scenario.reductions[record.id] ?? 0)) / 100),
  }));
  const scenarioTotal = calculateEmissions(adjusted).total;
  return {
    baseline,
    scenarioTotal,
    reduction: baseline - scenarioTotal,
    rate: baseline > 0 ? (baseline - scenarioTotal) / baseline : null,
  };
}

export function calculateProduct(product: ProductModel) {
  const stageResults = product.stages.map((stage) => {
    const records: ActivityRecord[] = stage.activities.map((activity) => ({ ...activity, scope: 3 as const }));
    const audits = calculateEmissions(records).audits;
    return {
      id: stage.id,
      name: stage.name,
      order: stage.order,
      value: audits.reduce((sum, audit) => sum + (audit.result ?? 0), 0),
      activities: audits,
    };
  });
  const total = stageResults.reduce((sum, item) => sum + item.value, 0);
  const perUnit = product.output > 0 ? total / product.output : null;
  return {
    total,
    perUnit,
    // 教材表 3-40 口径：单位产品碳排放量（kgCO2e/单位）= 总排放（tCO2e）× 1000 ÷ 产量
    perUnitKg: product.output > 0 ? total * 1000 / product.output : null,
    stages: stageResults.map((stage) => ({ ...stage, share: total > 0 ? stage.value / total : 0 })),
  };
}

function format(value: number) {
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 6 }).format(value);
}
