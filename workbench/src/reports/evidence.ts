import type { CarbonProject } from "@/src/types/project";

function evidenceState(project: CarbonProject, evidence?: string, source?: string, verified?: boolean, isDemo?: boolean) {
  if (!evidence?.trim() || !source?.trim() || /^(待填写|待核实)$/.test(source.trim())) return "凭证或来源待补";
  if (project.isDemo || isDemo) return "演示待核实";
  return verified ? "因子已标记核实" : "因子待核实";
}

export function evidenceRows(project: CarbonProject) {
  if (project.kind === "product") return project.products.flatMap((product) => product.stages.flatMap((stage) => stage.activities.map((row) => ({
    id: row.id, label: `${product.name} / ${stage.name} / ${row.name}`, evidence: row.evidenceNo || "待填写", source: row.sourceMeta.source || "待填写", state: evidenceState(project, row.evidenceNo, row.sourceMeta.source, row.sourceMeta.verified, row.sourceMeta.isDemo),
  }))));
  if (project.kind === "emission") return project.activities.map((row) => ({
    id: row.id, label: row.name, evidence: row.evidenceNo || "待填写", source: row.sourceMeta.source || "待填写", state: evidenceState(project, row.evidenceNo, row.sourceMeta.source, row.sourceMeta.verified, row.sourceMeta.isDemo),
  }));
  return [];
}
