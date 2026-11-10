import { calculateEmissions } from "@/src/calculation/emission";
import type { CarbonProject } from "@/src/types/project";
import { validateProject } from "@/src/validation/project";

export const disclosureSections = [
  { id: "boundary", title: "披露主体与边界", prompt: "说明组织范围、报告期、覆盖业务和排除项。" },
  { id: "governance", title: "治理与职责", prompt: "说明碳管理职责、决策机制和数据复核安排。" },
  { id: "emissions", title: "排放与能源", prompt: "解释排放数据、能源使用、口径变化及未覆盖数据。" },
  { id: "targets", title: "目标与措施", prompt: "填写已批准的目标、基准年、措施、进展及依据。" },
  { id: "risks", title: "气候相关风险与机会", prompt: "描述已识别的实体风险、转型风险、机会及管理措施。" },
] as const;

export function linkedEmissionSummary(project?: CarbonProject) {
  if (!project || project.kind !== "emission") return null;
  const result = calculateEmissions(project.activities);
  const valid = project.activities.length > 0 && !validateProject(project).some((issue) => issue.severity === "error") && result.audits.every((audit) => audit.result !== null && Number.isFinite(audit.result));
  const verified = valid && !project.isDemo && project.activities.every((row) => row.sourceMeta.verified && !row.sourceMeta.isDemo && !!row.evidenceNo?.trim() && !!row.sourceMeta.source.trim() && !/^(待填写|待核实)$/.test(row.sourceMeta.source.trim()));
  return { name: project.info.name, year: project.info.year, total: valid ? result.total : null, byScope: valid ? result.byScope : null, verified, valid };
}
