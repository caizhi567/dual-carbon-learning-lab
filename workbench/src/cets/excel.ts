"use client";

import * as XLSX from "xlsx";
import { download, safeName } from "@/src/reports/data-exchange";
import type { CarbonProject } from "@/src/types/project";
import { calculateCets } from "./calc";
import { cetsGuide } from "./factors";
import { cetsProfileRows, cetsQualityNarrative, cetsReportTables } from "./report";

/** 导出全国碳市场组织碳排放核算工作簿：纳入判定 + 基本信息 + 官方附表 + 计算过程 */
export function exportCetsWorkbook(project: CarbonProject) {
  const workbook = buildCetsWorkbook(project);
  const guide = project.cets ? cetsGuide(project.cets.industry) : null;
  const bytes = XLSX.write(workbook, { type: "array", bookType: "xlsx", compression: true });
  download(
    new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    `${safeName(project.info.name)}-${guide ? guide.facility : "全国碳市场"}-核算工作簿.xlsx`,
  );
  return bytes;
}

export function buildCetsWorkbook(project: CarbonProject) {
  if (project.kind !== "emission" || !project.cets) throw new Error("当前项目不是全国碳市场组织碳排放核算项目");
  const data = project.cets;
  const calc = calculateCets(data);
  const guide = cetsGuide(data.industry);
  const workbook = XLSX.utils.book_new();

  const overview = XLSX.utils.aoa_to_sheet([
    ["全国碳排放权交易市场 · 组织碳排放核算工作簿"],
    ["项目名称", project.info.name],
    ["报告主体", project.info.client],
    ["报告年度", project.info.year],
    ["所属行业", guide ? guide.label : "未选择"],
    ["行业分类代码", guide ? guide.code : "—"],
    ["核算依据", guide ? `${guide.guidelineTitle}（${guide.guidelineCode}）` : "—"],
    ["是否属于纳入范围", data.scopeConfirmed === "in" ? "是" : data.scopeConfirmed === "out" ? "否" : "未确认"],
    ["年度直接排放量（tCO₂e）", data.annualDirectEmission],
    ["纳入门槛（tCO₂e）", 26000],
    ["纳入判定", calc.verdict.label],
    ["判定说明", calc.verdict.reason],
    ["核算排放总量（tCO₂e）", calc.total],
    ["核算结论", calc.totalLabel],
    ["完整度", `${calc.progress.percent}%（${calc.progress.filled}/${calc.progress.total}）`],
  ]);
  overview["!cols"] = [{ wch: 26 }, { wch: 90 }];
  XLSX.utils.book_append_sheet(workbook, overview, "纳入判定");

  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([["项目", "内容"], ...cetsProfileRows(project, data)]), "基本信息");

  if (guide && calc.verdict.status === "in") {
    const tables = cetsReportTables(project, data, calc);
    tables.forEach((item, index) => {
      const rows: unknown[][] = [[item.title], item.columns, ...item.rows];
      if (item.note) rows.push([`注：${item.note}`]);
      const sheet = XLSX.utils.aoa_to_sheet(rows);
      sheet["!cols"] = item.columns.map((col, colIndex) => ({ wch: colIndex === 1 && item.columns.length > 4 ? 22 : 18 }));
      const name = `${item.id.replace(".", "_")}_${item.title.replace(/^附表\s*[A-Z]\.\d+\s*/, "").replace(/[\\/?*[\]:]/g, " ").replace(/\s+/g, " ").slice(0, 12).trim() || `表${index + 1}`}`.slice(0, 31);
      XLSX.utils.book_append_sheet(workbook, sheet, name);
    });

    const auditRows = [["计算过程（公式链）"], ["项目", "计算公式", "结果", "单位"], ...calc.audits.map((line) => [line.label, line.formula, Number(line.result.toFixed(4)), line.unit])];
    auditRows.push([], ["核算指标", "数值"], ...calc.metrics.map((metric) => [metric.label, metric.value]));
    if (calc.warnings.length) auditRows.push([], ["待复核事项"], ...calc.warnings.map((warning) => [warning]));
    const auditSheet = XLSX.utils.aoa_to_sheet(auditRows);
    auditSheet["!cols"] = [{ wch: 26 }, { wch: 80 }, { wch: 16 }, { wch: 10 }];
    XLSX.utils.book_append_sheet(workbook, auditSheet, "计算过程");

    const qualityText = cetsQualityNarrative(data);
    const quality = XLSX.utils.aoa_to_sheet([
      ["数据质量控制"], ["项目", "内容"],
      ["数据质量控制方案", qualityText.dqPlan], ["计量与检测说明", qualityText.meterNote], ["证据与台账说明", qualityText.evidenceNote],
      ["内部复核人", data.quality.reviewer], ["复核日期", data.quality.reviewDate],
    ]);
    quality["!cols"] = [{ wch: 22 }, { wch: 90 }];
    XLSX.utils.book_append_sheet(workbook, quality, "数据质量");
  }

  return workbook;
}
