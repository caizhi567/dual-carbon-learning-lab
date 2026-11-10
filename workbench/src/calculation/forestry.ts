import type {
  CalculationAudit,
  ForestrySettings,
  ForestrySubcompartment,
  ForestrySummary,
} from "@/src/types/project";

export function calculateSubcompartment(row: ForestrySubcompartment): CalculationAudit {
  const warnings: string[] = [];
  if (!row.sourceMeta.verified) warnings.push("树种参数未核实");
  if (row.areaHa <= 0) warnings.push("面积必须大于 0");
  if (row.stockM3Ha < 0) warnings.push("蓄积量不能为负值");
  if (row.carbonFraction <= 0 || row.carbonFraction > 1) warnings.push("含碳率应在 0 到 1 之间");
  if (row.bufferRate < 0 || row.bufferRate >= 1) warnings.push("缓冲比例应在 0 到 1 之间");
  const valid = row.areaHa > 0 && row.stockM3Ha >= 0 && row.carbonFraction > 0 && row.carbonFraction <= 1;
  const abovegroundCarbon = row.areaHa * row.stockM3Ha * row.woodDensityTPerM3 * row.bef * row.carbonFraction;
  const belowgroundCarbon = abovegroundCarbon * row.rootShootRatio;
  const gross = (abovegroundCarbon + belowgroundCarbon) * (44 / 12);
  const beforeBuffer = gross - row.baselineTco2e - row.projectEmissionsTco2e - row.leakageTco2e;
  const result = valid ? Math.max(0, beforeBuffer * (1 - row.bufferRate)) : null;
  return {
    id: row.id,
    label: `${row.forestUnit}-${row.code} ${row.species}`,
    formula: `(${format(row.areaHa)} ha × ${format(row.stockM3Ha)} m³/ha × ${format(row.woodDensityTPerM3)} t/m³ × BEF ${format(row.bef)} × CF ${format(row.carbonFraction)}) × (1 + R ${format(row.rootShootRatio)}) × 44/12 - 基准线 ${format(row.baselineTco2e)} - 项目排放 ${format(row.projectEmissionsTco2e)} - 泄漏 ${format(row.leakageTco2e)}，再扣缓冲 ${format(row.bufferRate * 100)}%`,
    result,
    unit: "tCO2e",
    warnings,
  };
}

export function calculateForestry(rows: ForestrySubcompartment[], settings: ForestrySettings): ForestrySummary {
  const audits = rows.map(calculateSubcompartment);
  const grossTco2e = rows.reduce((sum, row) => {
    const carbon = row.areaHa * row.stockM3Ha * row.woodDensityTPerM3 * row.bef * row.carbonFraction * (1 + row.rootShootRatio);
    return sum + carbon * (44 / 12);
  }, 0);
  const netTco2e = audits.reduce((sum, audit) => sum + (audit.result ?? 0), 0);
  const totalAreaHa = rows.reduce((sum, row) => sum + Math.max(0, row.areaHa), 0);
  return {
    totalAreaHa,
    grossTco2e,
    netTco2e,
    annualTco2e: settings.creditingYears > 0 ? netTco2e / settings.creditingYears : 0,
    perHaTco2e: totalAreaHa > 0 ? netTco2e / totalAreaHa : 0,
    bySpecies: group(rows, audits, (row) => row.species),
    byForestUnit: group(rows, audits, (row) => row.forestUnit),
    audits,
  };
}

function group(
  rows: ForestrySubcompartment[],
  audits: CalculationAudit[],
  key: (row: ForestrySubcompartment) => string,
) {
  const map = new Map<string, number>();
  rows.forEach((row, index) => map.set(key(row), (map.get(key(row)) ?? 0) + (audits[index].result ?? 0)));
  return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

function format(value: number) {
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 6 }).format(value);
}
