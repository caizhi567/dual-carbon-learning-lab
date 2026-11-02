import type { PracticeProject, RowResult, CcerYear } from "./practice.ts";
import { moduleNames } from "./practice.ts";

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportProjectJson(project: PracticeProject) {
  download(new Blob([JSON.stringify([project], null, 2)], { type: "application/json" }), `${project.name || "双碳项目"}.json`);
}

export async function buildProjectExcel(project: PracticeProject, results: RowResult[], years: CcerYear[]) {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "双碳学习与实践平台";
  const overview = workbook.addWorksheet("项目概况");
  overview.addRows([
    ["项目名称", project.name], ["类型", moduleNames[project.kind]], ["主体", project.organization],
    ["年度", project.year], ["边界", project.boundary], ["依据", project.standard],
    ["依据版本", project.standardVersion], ["结果性质", "内部学习与情景测算，未经审定或认证"],
  ]);
  for (const [key, value] of Object.entries(project.fields)) overview.addRow([key, value]);
  overview.getColumn(1).width = 28;
  overview.getColumn(2).width = 60;

  const sheet = workbook.addWorksheet("数据行");
  sheet.addRow(["名称", "类别", "活动数据", "活动单位", "排放因子", "因子分母单位", "因子来源", "适用年度", "适用地区", "版本", "数据性质", "凭证", "折标煤系数", "替代方案活动数据", "结果(tCO2e)", "公式或错误"]);
  for (const result of results) {
    const row = result.row;
    sheet.addRow([row.name, row.group, row.amount, row.unit, row.factor, row.factorUnit, row.factorSource, row.factorYear, row.factorRegion, row.factorVersion, row.dataKind, row.evidence, row.coalFactor, row.alternativeAmount, result.value, result.error ?? result.formula]);
  }
  sheet.getRow(1).font = { bold: true };
  sheet.columns.forEach((column) => { column.width = 20; });
  sheet.getColumn(7).width = 36;
  sheet.getColumn(16).width = 52;

  if (project.plots.length) {
    const plots = workbook.addWorksheet("地块");
    plots.addRow(["小班编号", "设计面积(ha)", "实际作业面积(ha)", "验收面积(ha)", "面积来源", "权属证明"]);
    for (const plot of project.plots) plots.addRow([plot.code, plot.design, plot.actual, plot.accepted, plot.source, plot.ownership]);
  }
  if (years.length) {
    const forecast = workbook.addWorksheet("40年情景");
    forecast.addRow(["年度", "项目清除量(tCO2e)", "基准线(tCO2e)", "项目排放(tCO2e)", "泄漏(tCO2e)", "净值(tCO2e)", "累计(tCO2e)"]);
    for (const year of years) forecast.addRow([year.year, year.project, year.baseline, year.emissions, year.leakage, year.net, year.cumulative]);
    forecast.addRow(["说明", "参数化情景推演，不能作为正式CCER减排量或PDD核算表"]);
  }
  return workbook.xlsx.writeBuffer();
}

export async function exportProjectExcel(project: PracticeProject, results: RowResult[], years: CcerYear[]) {
  const buffer = await buildProjectExcel(project, results, years);
  download(new Blob([buffer as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${project.name || "双碳项目"}.xlsx`);
}

export async function importProjectExcel(file: File, project: PracticeProject): Promise<PracticeProject> {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const overview = workbook.getWorksheet("项目概况");
  if (!overview) throw new Error("工作簿缺少“项目概况”工作表，请使用本站导出的 Excel 文件");
  const overviewCell = (row: number, column: number) => String(overview.getRow(row).getCell(column).value ?? "").trim();
  if (overviewCell(2, 2) !== moduleNames[project.kind]) throw new Error("Excel 项目类型与当前项目不一致，请先新建对应类型的项目");
  const fields: Record<string, string> = {};
  for (let index = 9; index <= overview.rowCount; index++) {
    const key = overviewCell(index, 1);
    if (key) fields[key] = overviewCell(index, 2);
  }
  const sheet = workbook.getWorksheet("数据行");
  if (!sheet) throw new Error("工作簿缺少“数据行”工作表，请使用本站导出的 Excel 文件");
  const rows = [];
  for (let index = 2; index <= sheet.rowCount; index++) {
    const row = sheet.getRow(index);
    const cell = (column: number) => String(row.getCell(column).value ?? "").trim();
    if (!cell(1) && !cell(3)) continue;
    rows.push({
      id: crypto.randomUUID(), name: cell(1), group: cell(2), amount: cell(3), unit: cell(4),
      factor: cell(5), factorUnit: cell(6), factorSource: cell(7), factorYear: cell(8),
      factorRegion: cell(9), factorVersion: cell(10),
      dataKind: (["user", "official", "example", "estimate"].includes(cell(11)) ? cell(11) : "user") as "user" | "official" | "example" | "estimate",
      evidence: cell(12), coalFactor: cell(13), alternativeAmount: cell(14),
    });
  }
  if (!rows.length && !["ccer", "park", "assets"].includes(project.kind)) throw new Error("工作簿没有可导入的数据行");
  const plots = workbook.getWorksheet("地块");
  const importedPlots = [];
  if (plots) for (let index = 2; index <= plots.rowCount; index++) {
    const row = plots.getRow(index);
    const cell = (column: number) => String(row.getCell(column).value ?? "").trim();
    if (cell(1)) importedPlots.push({ id: crypto.randomUUID(), code: cell(1), design: cell(2), actual: cell(3), accepted: cell(4), source: cell(5), ownership: cell(6) });
  }
  return {
    ...project, name: overviewCell(1, 2), organization: overviewCell(3, 2), year: overviewCell(4, 2),
    boundary: overviewCell(5, 2), standard: overviewCell(6, 2), standardVersion: overviewCell(7, 2),
    fields, rows, plots: importedPlots, updatedAt: new Date().toISOString(),
  };
}
