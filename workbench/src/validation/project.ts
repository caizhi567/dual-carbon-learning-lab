import type { CarbonProject, ValidationIssue } from "@/src/types/project";
import { isConvertible } from "@/src/calculation/units";
import { validateCcerProject } from "@/src/ccer/validation";

export function validateProject(project: CarbonProject): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (severity: ValidationIssue["severity"], message: string, path: string) => issues.push({ id: `${path}-${message}`, severity, message, path });
  if (project.kind !== "disclosure" && (project.kind !== "forestry" || !project.ccer)) {
    if (!project.info.name.trim()) add("error", "缺少项目名称", "info.name");
    if (!project.info.client.trim()) add("warning", "缺少委托单位", "info.client");
    if (!project.info.boundary.trim()) add("error", "缺少核算或项目边界", "info.boundary");
  }

  if (project.kind === "disclosure") {
    if (!project.info.name.trim()) add("error", "缺少披露项目名称", "info.name");
    if (!project.info.client.trim()) add("warning", "缺少披露主体", "info.client");
    if (project.info.year <= 0) add("warning", "缺少报告年度", "info.year");
    for (const key of ["boundary", "governance", "emissions", "targets", "risks"]) {
      if (!project.disclosure?.sections[key]?.trim()) add("warning", `${key} 内容待填写`, `disclosure.sections.${key}`);
    }
  }

  if (project.kind === "emission") {
    if (!project.activities.length) add("error", "尚未录入活动数据", "activities");
    project.activities.forEach((record, index) => {
      const path = `activities.${index}`;
      if (!record.name.trim()) add("error", "排放源名称为空", path);
      if (record.quantity < 0) add("error", `${record.name || "记录"}的活动数据为负值`, path);
      if (record.factor <= 0) add("error", `${record.name || "记录"}缺少有效排放因子`, path);
      if (!isConvertible(record.unit, record.factorActivityUnit)) add("error", `${record.name || "记录"}的活动单位与因子单位不一致`, path);
      if (!record.sourceMeta.verified) add("warning", `${record.name || "记录"}使用未核实因子`, path);
    });
  }

  if (project.kind === "product") {
    if (!project.products.length) add("error", "至少需要一个产品", "products");
    project.products.forEach((product, index) => {
      if (!product.name.trim()) add("error", "缺少产品名称", `products.${index}.name`);
      if (!product.functionalUnit.trim()) add("error", `${product.name || "产品"}缺少功能单位`, `products.${index}.functionalUnit`);
      if (product.output <= 0) add("error", `${product.name}的产量必须大于 0`, `products.${index}.output`);
      if (!product.stages.length) add("error", `${product.name}尚未建立生命周期阶段`, `products.${index}.stages`);
      if (!product.stages.some((stage) => stage.activities.length)) add("error", `${product.name}尚未录入生命周期活动数据`, `products.${index}.stages`);
      if (!product.timeBoundary?.trim()) add("warning", `${product.name}未填写时间边界或核算期`, `products.${index}.timeBoundary`);
      product.stages.forEach((stage, stageIndex) => {
        if (!stage.activities.length) add("warning", `${product.name}的「${stage.name || `阶段 ${stageIndex + 1}`}」尚未录入活动数据`, `products.${index}.stages.${stageIndex}.activities`);
        stage.activities.forEach((record, recordIndex) => {
          const path = `products.${index}.stages.${stageIndex}.activities.${recordIndex}`;
          if (record.quantity < 0) add("error", `${record.name || "记录"}的活动数据为负值`, path);
          if (record.factor <= 0) add("error", `${record.name || "记录"}缺少有效排放因子`, path);
          if (!isConvertible(record.unit, record.factorActivityUnit)) add("error", `${record.name || "记录"}的活动单位与因子单位不一致`, path);
          if (!record.sourceMeta.verified) add("warning", `${record.name || "记录"}使用未核实因子`, path);
        });
      });
    });
  }

  if (project.kind === "forestry") {
    if (project.ccer) issues.push(...validateCcerProject(project.ccer));
    else {
      if (!project.forestry.length) add("error", "尚未录入小班数据", "forestry");
      const codes = new Set<string>();
      project.forestry.forEach((row, index) => {
        const path = `forestry.${index}`;
        if (codes.has(row.code)) add("error", `小班编号 ${row.code} 重复`, path);
        codes.add(row.code);
        if (row.areaHa <= 0) add("error", `小班 ${row.code} 面积必须大于 0`, path);
        if (row.initialAge < 0 || row.initialAge > 200) add("warning", `小班 ${row.code} 初始年龄异常`, path);
        if (!row.sourceMeta.verified) add("warning", `小班 ${row.code} 使用未核实树种参数`, path);
      });
    }
  }
  return issues;
}

export function completeness(project: CarbonProject) {
  const issues = validateProject(project);
  const deduction = issues.reduce((sum, issue) => sum + (issue.severity === "error" ? 12 : issue.severity === "warning" ? 4 : 1), 0);
  return Math.max(0, Math.min(100, 100 - deduction));
}
