import type { CcerForestryProject, SourcedValue } from "@/src/types/ccer-project";
import type { ValidationIssue } from "@/src/types/project";

export function validateCcerProject(ccer: CcerForestryProject): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (severity: ValidationIssue["severity"], message: string, path: string) => {
    issues.push({ id: `${path}-${message}`, severity, message, path: `ccer.${path}` });
  };
  const required = (value: SourcedValue<unknown>, label: string, path: string) => {
    if (value.value === null || value.value === "") add("error", `缺少${label}`, path);
    else if (value.contentState === "example") add("warning", `${label}仍为示例内容，正式使用前需确认或改写`, path);
  };

  required(ccer.projectName, "项目名称", "projectName");
  required(ccer.projectOwner, "项目业主", "projectOwner");
  required(ccer.methodology.name, "方法学名称", "methodology.name");
  required(ccer.methodology.version, "方法学版本", "methodology.version");
  required(ccer.location.description, "项目位置", "location.description");
  required(ccer.location.vectorDataDescription.text, "边界与矢量说明", "location.vectorDataDescription.text");
  required(ccer.timeline.startDate, "项目开始日期", "timeline.startDate");
  required(ccer.timeline.creditingStartDate, "计入期开始日期", "timeline.creditingStartDate");
  required(ccer.timeline.creditingEndDate, "计入期结束日期", "timeline.creditingEndDate");

  const longitude = ccer.location.longitude.value;
  const latitude = ccer.location.latitude.value;
  if (longitude !== null && (longitude < -180 || longitude > 180)) add("error", "经度必须在 -180 至 180 之间", "location.longitude");
  if (latitude !== null && (latitude < -90 || latitude > 90)) add("error", "纬度必须在 -90 至 90 之间", "location.latitude");
  positive(ccer.timeline.lifeYears, "项目寿命期", "timeline.lifeYears", add);
  positive(ccer.timeline.creditingYears, "计入期年数", "timeline.creditingYears", add);

  const start = parseDate(ccer.timeline.startDate.value);
  const creditStart = parseDate(ccer.timeline.creditingStartDate.value);
  const creditEnd = parseDate(ccer.timeline.creditingEndDate.value);
  if (creditStart && creditEnd && creditEnd < creditStart) add("error", "计入期结束日期不能早于开始日期", "timeline.creditingEndDate");
  if (start && creditStart && creditStart < start) add("warning", "计入期开始日期早于项目开始日期", "timeline.creditingStartDate");

  if (!ccer.tenure.length) add("error", "至少需要一条土地权属记录", "tenure");
  ccer.tenure.forEach((row, index) => {
    required(row.type, "权属类型", `tenure.${index}.type`);
    required(row.holder, "权利人", `tenure.${index}.holder`);
    required(row.documentName, "权属文件", `tenure.${index}.documentName`);
  });

  if (!ccer.subcompartments.length) add("error", "尚未录入小班数据", "subcompartments");
  duplicateValues(ccer.subcompartments.map((row) => row.code.value), "小班编号", "subcompartments", add);
  ccer.subcompartments.forEach((row, index) => {
    const base = `subcompartments.${index}`;
    required(row.code, "小班编号", `${base}.code`);
    required(row.areaHa, "小班面积", `${base}.areaHa`);
    required(row.species, "树种", `${base}.species`);
    positive(row.areaHa, `小班 ${row.code.value || index + 1} 面积`, `${base}.areaHa`, add);
    if (row.plantingYear.value !== null && (row.plantingYear.value < 1900 || row.plantingYear.value > 2200)) add("warning", "造林年份超出合理范围", `${base}.plantingYear`);
  });

  ccer.annualActivities.forEach((row, index) => {
    ratio(row.clearingRate, "清理比例", `annualActivities.${index}.clearingRate`, add);
    ratio(row.harvestingRate, "采伐比例", `annualActivities.${index}.harvestingRate`, add);
  });
  duplicateValues(ccer.plots.map((row) => row.plotCode.value), "样地编号", "plots", add);
  ccer.plots.forEach((row, index) => {
    positive(row.areaM2, `样地 ${row.plotCode.value || index + 1} 面积`, `plots.${index}.areaM2`, add);
    coordinate(row.longitude, -180, 180, "样地经度", `plots.${index}.longitude`, add);
    coordinate(row.latitude, -90, 90, "样地纬度", `plots.${index}.latitude`, add);
  });

  const treeKeys = ccer.trees.map((row) => row.plotCode.value && row.treeCode.value ? `${row.plotCode.value}::${row.treeCode.value}` : null);
  duplicateValues(treeKeys, "同一样地内的林木编号", "trees", add);
  ccer.trees.forEach((row, index) => {
    required(row.plotCode, "样地编号", `trees.${index}.plotCode`);
    required(row.treeCode, "林木编号", `trees.${index}.treeCode`);
    [
      [row.dbhCm, "胸径", "dbhCm"], [row.groundDiameterCm, "地径", "groundDiameterCm"],
      [row.heightM, "树高", "heightM"], [row.crownWidthM, "冠幅", "crownWidthM"],
    ].forEach(([value, label, key]) => positive(value as SourcedValue<number>, label as string, `trees.${index}.${key}`, add, true));
  });

  ratio(ccer.risks.kRisk, "风险扣减率", "risks.kRisk", add);
  required(ccer.baseline.text, "基准线情景", "baseline.text");
  required(ccer.additionality.text, "额外性论证", "additionality.text");
  ccer.attachments.forEach((row, index) => {
    required(row.name, "附件名称", `attachments.${index}.name`);
    if (row.obtained.value === false) add("warning", `附件“${row.name.value || index + 1}”尚未取得`, `attachments.${index}.obtained`);
  });

  return issues;
}

function positive(
  field: SourcedValue<number>,
  label: string,
  path: string,
  add: (severity: ValidationIssue["severity"], message: string, path: string) => void,
  allowMissing = false,
) {
  if (field.value === null) return;
  if (field.value < 0 || (!allowMissing && field.value === 0)) add("error", `${label}必须大于 0`, path);
}

function ratio(field: SourcedValue<number>, label: string, path: string, add: (severity: ValidationIssue["severity"], message: string, path: string) => void) {
  if (field.value !== null && (field.value < 0 || field.value > 1)) add("error", `${label}必须在 0 至 1 之间`, path);
}

function coordinate(field: SourcedValue<number>, min: number, max: number, label: string, path: string, add: (severity: ValidationIssue["severity"], message: string, path: string) => void) {
  if (field.value !== null && (field.value < min || field.value > max)) add("error", `${label}必须在 ${min} 至 ${max} 之间`, path);
}

function duplicateValues(values: Array<string | null>, label: string, basePath: string, add: (severity: ValidationIssue["severity"], message: string, path: string) => void) {
  const seen = new Set<string>();
  values.forEach((value, index) => {
    const normalized = value?.trim();
    if (!normalized) return;
    if (seen.has(normalized)) add("error", `${label} ${normalized} 重复`, `${basePath}.${index}`);
    seen.add(normalized);
  });
}

function parseDate(value: string | null) {
  if (!value) return null;
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? null : timestamp;
}
