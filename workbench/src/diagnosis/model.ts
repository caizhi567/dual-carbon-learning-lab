export const diagnosisDimensions = [
  { id: "governance", label: "治理职责", hint: "是否明确牵头部门、负责人和协同机制", keywords: ["碳管理", "管理架构", "董事会"] },
  { id: "boundary", label: "核算边界", hint: "是否明确组织边界、排放源和适用口径", keywords: ["核算边界", "温室气体", "范围一"] },
  { id: "data", label: "数据与证据", hint: "是否留存活动数据、排放因子与原始凭证", keywords: ["排放数据", "数据质量", "排放因子"] },
  { id: "targets", label: "目标与计划", hint: "是否设定可追踪的减排目标和实施计划", keywords: ["减排目标", "碳达峰", "碳中和"] },
  { id: "actions", label: "减排执行", hint: "是否实施措施并记录投入与效果", keywords: ["节能改造", "减排措施", "绿色电力"] },
  { id: "monitoring", label: "监测与复盘", hint: "是否定期监测、分析偏差并调整措施", keywords: ["监测", "考核", "复盘"] },
  { id: "disclosure", label: "合规与披露", hint: "是否识别适用要求并复核对外披露", keywords: ["信息披露", "碳市场", "履约"] },
  { id: "supply", label: "供应链协同", hint: "是否向上下游收集数据并推动协同减排", keywords: ["供应链", "范围三", "供应商"] },
] as const;

export type DiagnosisLevel = "unknown" | "absent" | "planned" | "implemented";
export interface DiagnosisFinding {
  level: DiagnosisLevel;
  evidence: string;
  source: string;
  action: string;
}
export interface Diagnosis {
  id: string;
  company: string;
  year: string;
  updatedAt: string;
  findings: Record<string, DiagnosisFinding>;
}

export function findingIsAssessed(item: DiagnosisFinding) {
  return item.level !== "unknown" && Boolean(item.evidence.trim()) && Boolean(item.source.trim());
}

export function createDiagnosis(company = ""): Diagnosis {
  return {
    id: crypto.randomUUID(), company, year: String(new Date().getFullYear()), updatedAt: new Date().toISOString(),
    findings: Object.fromEntries(diagnosisDimensions.map(({ id }) => [id, { level: "unknown", evidence: "", source: "", action: "" }])),
  };
}

export function diagnosisSummary(diagnosis: Diagnosis) {
  const findings = diagnosisDimensions.map(({ id }) => diagnosis.findings[id]);
  const assessed = findings.filter(findingIsAssessed);
  const scores: Record<Exclude<DiagnosisLevel, "unknown">, number> = { absent: 0, planned: 1, implemented: 2 };
  return {
    assessed: assessed.length,
    score: assessed.length === findings.length ? Math.round(assessed.reduce((sum, item) => sum + scores[item.level as Exclude<DiagnosisLevel, "unknown">], 0) / (findings.length * 2) * 100) : null,
    gaps: diagnosisDimensions.filter(({ id }) => findingIsAssessed(diagnosis.findings[id]) && (diagnosis.findings[id].level === "absent" || diagnosis.findings[id].level === "planned")),
  };
}
