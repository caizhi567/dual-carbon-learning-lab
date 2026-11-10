"use client";

import * as XLSX from "xlsx";
import { download, safeName } from "@/src/reports/data-exchange";
import type { AnnualResult, CcerForestryProject, ExcelCalculationSnapshot, ExcelCheckResult, ExcelFormulaError, SourcedValue } from "@/src/types/ccer-project";
import type { CarbonProject } from "@/src/types/project";
import { ccerExcelCapacity, ccerExcelInputWhitelist, CCER_TEMPLATE_SHA256, CCER_TEMPLATE_URL } from "./excel-mapping";

const errorTokens = ["#REF!", "#DIV/0!", "#VALUE!", "#NAME?", "#N/A"];

export function assertCcerWorkbookCapacity(ccer: CcerForestryProject) {
  const counts = {
    subcompartments: ccer.subcompartments.length,
    annualActivities: ccer.annualActivities.length,
    plots: ccer.plots.length,
    trees: ccer.trees.length,
  };
  for (const key of Object.keys(counts) as Array<keyof typeof counts>) {
    if (counts[key] > ccerExcelCapacity[key]) throw new Error(`${capacityLabel(key)} ${counts[key]} 条，超过模板上限 ${ccerExcelCapacity[key]} 条`);
  }
}

export async function exportCcerCalculationWorkbook(project: CarbonProject) {
  if (!project.ccer) throw new Error("当前项目缺少 CCER 数据");
  const response = await fetch(CCER_TEMPLATE_URL);
  if (!response.ok) throw new Error("无法读取 CCER 计算模板");
  const template = await response.arrayBuffer();
  if (await sha256(template) !== CCER_TEMPLATE_SHA256) throw new Error("CCER 计算模板校验失败，已停止导出");
  const bytes = buildCcerCalculationWorkbook(template, project);
  download(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${safeName(project.info.name)}_CCER计算数据包.xlsx`);
}

export function buildCcerCalculationWorkbook(template: ArrayBuffer | Uint8Array, project: CarbonProject): Uint8Array {
  if (!project.ccer) throw new Error("当前项目缺少 CCER 数据");
  assertCcerWorkbookCapacity(project.ccer);
  const workbook = XLSX.read(template, { type: "array", cellFormula: true, cellStyles: true, cellNF: true });
  const ccer = project.ccer;
  writeProjectParameters(workbook, ccer);
  writeSubcompartments(workbook, ccer);
  writeAnnualActivities(workbook, ccer);
  writePlots(workbook, ccer);
  writeTrees(workbook, ccer);
  workbook.CalcPr = { ...(workbook.CalcPr ?? {}), fullCalcOnLoad: "1", forceFullCalc: "1", calcMode: "auto" };
  return new Uint8Array(XLSX.write(workbook, { type: "array", bookType: "xlsx", compression: true, cellStyles: true }));
}

export async function importCcerCalculationWorkbook(file: File, recalculationConfirmed: boolean): Promise<ExcelCalculationSnapshot> {
  const buffer = await file.arrayBuffer();
  return parseCcerCalculationWorkbook(buffer, file.name, recalculationConfirmed);
}

export async function parseCcerCalculationWorkbook(buffer: ArrayBuffer | Uint8Array, fileName: string, recalculationConfirmed: boolean): Promise<ExcelCalculationSnapshot> {
  const workbook = XLSX.read(buffer, { type: "array", cellFormula: true, cellStyles: true, cellNF: true });
  for (const sheet of ["07_不确定性", "11_抽样设计", "12_项目减排量", "13_年度汇总", "21_检查结果"]) {
    if (!workbook.Sheets[sheet]) throw new Error(`导入文件缺少工作表：${sheet}`);
  }
  const importedAt = new Date().toISOString();
  const formulaErrors = scanFormulaErrors(workbook);
  const annualResults = readAnnualResults(workbook, fileName, importedAt);
  const checkResults = [...readWorkbookChecks(workbook), ...readUncertaintyChecks(workbook), readSamplingCheck(workbook)].filter(Boolean) as ExcelCheckResult[];
  const criticalError = formulaErrors.some((item) => item.critical);
  const resultState = !recalculationConfirmed ? "needsRecalculation" : criticalError || annualResults.length === 0 ? "invalid" : "imported";
  return {
    sourceFileName: fileName,
    sourceSha256: await sha256(buffer),
    importedAt,
    recalculationConfirmed,
    workbookVersion: workbook.Props?.Version ? String(workbook.Props.Version) : undefined,
    resultState,
    annualResults,
    checkResults,
    formulaErrors,
  };
}

function writeProjectParameters(workbook: XLSX.WorkBook, ccer: CcerForestryProject) {
  const sheet = requiredSheet(workbook, "01_项目参数");
  const year = (value: string | null) => value ? Number(value.slice(0, 4)) : null;
  const included = new Set(ccer.carbonPools.filter((row) => row.included.value).map((row) => row.id));
  const values: Record<string, string | number | null> = {
    E5: ccer.projectName.value, E6: year(ccer.timeline.startDate.value), E7: year(ccer.timeline.creditingStartDate.value),
    E8: year(ccer.timeline.creditingEndDate.value), E10: ccer.timeline.lifeYears.value,
    E13: included.has("deadwood") ? "是" : "否", E14: included.has("litter") ? "是" : "否", E15: "否", E16: "否",
  };
  for (const address of ccerExcelInputWhitelist["01_项目参数"]) setInput(sheet, address, values[address]);
}

function writeSubcompartments(workbook: XLSX.WorkBook, ccer: CcerForestryProject) {
  const sheetName = "02_碳层数据";
  const sheet = requiredSheet(workbook, sheetName);
  clearRange(sheet, ccerExcelInputWhitelist[sheetName]);
  ccer.subcompartments.forEach((row, index) => {
    const line = index + 4;
    const values: Record<string, string | number | null> = {
      A: row.plantingYear.value, C: row.code.value, D: row.species.value, E: ccer.location.description.value,
      F: null, G: row.plantingYear.value, I: row.areaHa.value, K: row.preProjectLandUse.value, Y: row.note.value,
    };
    writeColumns(sheet, line, ccerExcelInputWhitelist[sheetName].columns, values);
  });
}

function writeAnnualActivities(workbook: XLSX.WorkBook, ccer: CcerForestryProject) {
  const sheetName = "03_年度活动数据";
  const sheet = requiredSheet(workbook, sheetName);
  clearRange(sheet, ccerExcelInputWhitelist[sheetName]);
  ccer.annualActivities.forEach((row, index) => writeColumns(sheet, index + 4, ccerExcelInputWhitelist[sheetName].columns, {
    A: row.year.value, C: row.layerCode.value, D: row.clearingRate.value, E: row.harvestingRate.value, I: row.sourceDescription.value,
  }));
}

function writePlots(workbook: XLSX.WorkBook, ccer: CcerForestryProject) {
  const sheetName = "04_样地信息";
  const sheet = requiredSheet(workbook, sheetName);
  clearRange(sheet, ccerExcelInputWhitelist[sheetName]);
  ccer.plots.forEach((row, index) => writeColumns(sheet, index + 4, ccerExcelInputWhitelist[sheetName].columns, {
    A: row.period.value, B: row.year.value, C: row.layerCode.value, D: row.plotCode.value,
    E: row.areaM2.value, F: row.longitude.value, G: row.latitude.value,
  }));
}

function writeTrees(workbook: XLSX.WorkBook, ccer: CcerForestryProject) {
  const sheetName = "05_每木检尺";
  const sheet = requiredSheet(workbook, sheetName);
  clearRange(sheet, ccerExcelInputWhitelist[sheetName]);
  ccer.trees.forEach((row, index) => writeColumns(sheet, index + 4, ccerExcelInputWhitelist[sheetName].columns, {
    A: ccer.plots.find((plot) => plot.plotCode.value === row.plotCode.value)?.period.value ?? null,
    B: ccer.plots.find((plot) => plot.plotCode.value === row.plotCode.value)?.year.value ?? null,
    C: ccer.plots.find((plot) => plot.plotCode.value === row.plotCode.value)?.layerCode.value ?? null,
    D: row.plotCode.value, E: row.treeCode.value, F: row.species.value, G: row.dbhCm.value,
    H: row.groundDiameterCm.value, I: row.heightM.value, J: row.crownWidthM.value,
  }));
}

function readAnnualResults(workbook: XLSX.WorkBook, fileName: string, importedAt: string): AnnualResult[] {
  const sheet = requiredSheet(workbook, "13_年度汇总");
  const rows: AnnualResult[] = [];
  for (let row = 4; row <= 49; row += 1) {
    const year = numberCell(sheet, `A${row}`);
    if (year === null) continue;
    const sourced = (column: string): SourcedValue<number> => excelValue(numberCell(sheet, `${column}${row}`), fileName, "13_年度汇总", `${column}${row}`, year, importedAt);
    rows.push({ id: `excel-${year}-${row}`, year: excelValue(year, fileName, "13_年度汇总", `A${row}`, year, importedAt), projectRemoval: sourced("G"), baselineRemoval: sourced("H"), leakage: sourced("I"), riskRate: sourced("K"), cdr: sourced("L"), cumulativeCdr: sourced("M") });
  }
  return rows;
}

function readWorkbookChecks(workbook: XLSX.WorkBook): ExcelCheckResult[] {
  const sheet = requiredSheet(workbook, "21_检查结果");
  const results: ExcelCheckResult[] = [];
  for (let row = 4; row <= 25; row += 1) {
    const item = textCell(sheet, `B${row}`);
    if (!item) continue;
    const statusText = textCell(sheet, `E${row}`) || "待核对";
    results.push({ index: row - 3, item, result: textCell(sheet, `D${row}`), status: statusText === "OK" ? "OK" : statusText.includes("异常") ? "error" : "needsReview", advice: textCell(sheet, `F${row}`) || undefined });
  }
  return results;
}

function readUncertaintyChecks(workbook: XLSX.WorkBook): ExcelCheckResult[] {
  const sheet = requiredSheet(workbook, "07_不确定性");
  const results: ExcelCheckResult[] = [];
  for (let row = 4; row <= 203; row += 1) {
    const year = numberCell(sheet, `N${row}`);
    if (year === null) continue;
    results.push({ index: 700 + row, item: `${year} 年不确定性与 DR`, result: `u=${textCell(sheet, `S${row}`) || ""}; DR=${textCell(sheet, `T${row}`) || ""}`, status: textCell(sheet, `U${row}`).includes("满足") ? "OK" : "needsReview" });
  }
  return results;
}

function readSamplingCheck(workbook: XLSX.WorkBook): ExcelCheckResult | null {
  const sheet = requiredSheet(workbook, "11_抽样设计");
  const value = textCell(sheet, "O7");
  return value ? { index: 1107, item: "所需总样地数", result: value, status: "needsReview", advice: "复核各碳层最少样地数和布设参数" } : null;
}

function scanFormulaErrors(workbook: XLSX.WorkBook): ExcelFormulaError[] {
  const errors: ExcelFormulaError[] = [];
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    for (const address of Object.keys(sheet)) {
      if (address.startsWith("!")) continue;
      const cell = sheet[address];
      const rendered = cell?.w ?? (typeof cell?.v === "string" ? cell.v : "");
      const token = errorTokens.find((item) => rendered.includes(item));
      if (!token) continue;
      const knownTemplate = (sheetName === "01_项目参数" && address === "G9") || (sheetName === "07_不确定性" && /^[KQ](?:[4-9]|[1-9][0-9]|1[01][0-9]|12[0-3])$/.test(address));
      const critical = ["12_项目减排量", "13_年度汇总"].includes(sheetName);
      errors.push({ sheet: sheetName, cell: address, error: token, critical, category: knownTemplate ? "knownTemplate" : critical ? "criticalResult" : "projectInput" });
    }
  }
  return errors;
}

function clearRange(sheet: XLSX.WorkSheet, config: { readonly rows: readonly [number, number]; readonly columns: readonly string[] }) {
  for (let row = config.rows[0]; row <= config.rows[1]; row += 1) for (const column of config.columns) setInput(sheet, `${column}${row}`, null);
}

function writeColumns(sheet: XLSX.WorkSheet, row: number, columns: readonly string[], values: Record<string, string | number | null | undefined>) {
  for (const column of columns) setInput(sheet, `${column}${row}`, values[column] ?? null);
}

function setInput(sheet: XLSX.WorkSheet, address: string, value: string | number | null | undefined) {
  const existing = sheet[address] ?? {};
  const next: XLSX.CellObject = { ...existing, t: typeof value === "number" ? "n" : "s", v: value ?? "" };
  delete next.f;
  delete next.w;
  sheet[address] = next;
}

function requiredSheet(workbook: XLSX.WorkBook, name: string) {
  const sheet = workbook.Sheets[name];
  if (!sheet) throw new Error(`模板缺少工作表：${name}`);
  return sheet;
}

function numberCell(sheet: XLSX.WorkSheet, address: string): number | null {
  const value = sheet[address]?.v;
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function textCell(sheet: XLSX.WorkSheet, address: string): string {
  const cell = sheet[address];
  return cell?.w ?? (cell?.v == null ? "" : String(cell.v));
}

function excelValue(value: number | null, document: string, sheet: string, cell: string, year: number, updatedAt: string): SourcedValue<number> {
  return { value, contentState: value === null ? "empty" : "calculated", origin: "excel", verification: "needsReview", source: { document, sheet, cell, year }, updatedAt };
}

async function sha256(data: ArrayBuffer | Uint8Array) {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function capacityLabel(key: keyof typeof ccerExcelCapacity) {
  return ({ subcompartments: "小班数据", annualActivities: "年度活动数据", plots: "样地数据", trees: "每木检尺数据" })[key];
}
