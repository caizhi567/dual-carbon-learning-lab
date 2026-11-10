import type { CarbonProject, ValidationIssue } from "@/src/types/project";
import { validateProject } from "@/src/validation/project";

export type PddCheckLevel = "block" | "warning" | "info";

export interface PddGenerationCheck {
  id: string;
  level: PddCheckLevel;
  message: string;
  path?: string;
}

export function hasVerifiedExcelResults(project: CarbonProject): boolean {
  const excel = project.ccer?.excel;
  return Boolean(
    excel
    && excel.recalculationConfirmed
    && excel.resultState === "imported"
    && excel.annualResults.length > 0
    && !excel.formulaErrors.some((error) => error.critical)
    && !excel.checkResults.some((result) => result.status === "error"),
  );
}

export function buildPddGenerationChecks(project: CarbonProject): PddGenerationCheck[] {
  if (project.kind !== "forestry" || !project.ccer) return [{ id: "not-ccer", level: "block", message: "当前项目不是造林碳汇 CCER 项目。" }];
  const checks = validateProject(project).map(issueToCheck);
  if (!hasVerifiedExcelResults(project)) {
    checks.push({
      id: "excel-not-verified",
      level: "block",
      message: "尚无已重算并通过关键检查的 Excel 计算结果。",
      path: "ccer.excel",
    });
  } else {
    checks.push({ id: "excel-verified", level: "info", message: "Excel 计算结果已重算导入并通过关键检查。", path: "ccer.excel" });
  }
  return checks;
}

export function isFormalPddBlocked(checks: PddGenerationCheck[]): boolean {
  return checks.some((check) => check.level === "block");
}

function issueToCheck(issue: ValidationIssue): PddGenerationCheck {
  return {
    id: issue.id,
    level: issue.severity === "error" ? "block" : issue.severity === "warning" ? "warning" : "info",
    message: issue.message,
    path: issue.path,
  };
}

