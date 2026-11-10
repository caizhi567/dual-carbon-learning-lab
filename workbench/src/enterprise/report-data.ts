import { calculateEmissions } from "@/src/calculation/emission";
import type { CarbonProject } from "@/src/types/project";

const number = (value: number) => new Intl.NumberFormat("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

export function enterpriseCalculationTables(project: CarbonProject) {
  const result = calculateEmissions(project.activities);
  const valid = project.activities.length > 0 && result.audits.every((audit) => audit.result !== null && audit.warnings.length === 0) && project.activities.every((activity) => !activity.sourceMeta.isDemo);
  const activityRows = project.activities.map((activity, index) => [
    activity.category || "【待填写】", activity.name || "【待填写】", `Scope ${activity.scope}`,
    `${activity.quantity} ${activity.unit}`, `${activity.factor} ${activity.factorMassUnit}/${activity.factorActivityUnit}`,
    activity.sourceMeta.source || "【待核实】", activity.evidenceNo || "【待提供】",
    result.audits[index].result === null ? "【待核实】" : `${number(result.audits[index].result)} tCO2e${activity.sourceMeta.verified && !activity.sourceMeta.isDemo ? "" : "【待核实】"}`,
  ]);
  const summaryRows = ([1, 2, 3] as const).map((scope) => [`Scope ${scope}`, valid ? number(result.byScope[scope]) : "【待核实】"]);
  summaryRows.push(["合计", valid ? number(result.total) : "【待核实】"]);
  return { activityRows, summaryRows, total: valid ? `${number(result.total)} tCO2e` : "【待核实】" };
}
