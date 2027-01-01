import * as XLSX from "xlsx";
import { download, safeName } from "@/src/reports/data-exchange";
import type { CarbonProject } from "@/src/types/project";
import { LCA_MODELING_URL } from "./model";
import { buildProductReportData } from "./report-data";

export const LCA_IMPORT_TEMPLATE_NOTE = "GIS-LCA 平台当前未提供免登录的跨站自动回填接口；工作台会按平台“过程导入模板”生成 Excel，并打开平台，请在平台内登录后通过“导入导出 → Excel 格式”选择下载的文件。";

/** 生成与 GIS-LCA 平台“过程导入模板.xlsx”同列结构的建模数据文件。 */
export function buildLcaProcessWorkbook(project: CarbonProject) {
  const data = buildProductReportData(project);
  if (!data) throw new Error("尚未建立产品，无法导出建模数据");
  const { product, profile } = data;
  if (!product.output || product.output <= 0) throw new Error("请先填写大于 0 的产品产量，再导出建模数据");
  const instructions = [
    "导入说明：",
    "1. 本文件由 Carbon Report Studio 产品碳足迹工作台生成，列结构对应 GIS-LCA 平台“过程导入模板”。",
    "2. 过程名称必填；位置和坐标可只填写一个；坐标格式：经度,纬度。",
    "3. 平台导入后仍需匹配背景数据库、确认流类型与单位，并按平台结果复核；本文件不代表已完成 LCA 建模或第三方核查。",
  ].join("\n");
  const header = ["过程名称", "位置", "坐标", "分组", "备注", "输入/输出", "流类型", "流名称", "数量", "单位", "分配系数"];
  const processName = product.name || project.info.name || "产品碳足迹过程";
  const location = data.geographicBoundary || project.info.location || "";
  const remark = `功能单位/声明单位：${product.functionalUnit || "待填写"}；边界：${data.boundaryLabel}；核算期：${profile.timeBoundary || "待填写"}；由 Carbon Report Studio 导出，平台匹配后请复核。`;
  const rows: Array<Array<string | number | null>> = [];
  for (const row of data.rows) {
    rows.push([null, null, null, null, null, "输入", "产品", row.name, row.quantity, row.unit, null]);
  }
  rows.push([null, null, null, null, null, "输出", "产品", product.name || "产品", product.output, product.outputUnit, 1]);
  const sheetRows = [
    [instructions, null, null, null, null, null, null, null, null, null, null],
    header,
    [processName, location, null, "产品碳足迹", remark, ...rows[0].slice(5)],
    ...rows.slice(1),
  ];
  const sheet = XLSX.utils.aoa_to_sheet(sheetRows);
  sheet["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 10 } },
    { s: { r: 2, c: 0 }, e: { r: sheetRows.length - 1, c: 0 } },
    { s: { r: 2, c: 1 }, e: { r: sheetRows.length - 1, c: 1 } },
    { s: { r: 2, c: 2 }, e: { r: sheetRows.length - 1, c: 2 } },
    { s: { r: 2, c: 3 }, e: { r: sheetRows.length - 1, c: 3 } },
    { s: { r: 2, c: 4 }, e: { r: sheetRows.length - 1, c: 4 } },
  ];
  sheet["!cols"] = [28, 24, 16, 14, 48, 10, 10, 28, 12, 10, 10].map((wch) => ({ wch }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "过程");
  return workbook;
}

export function downloadLcaProcessWorkbook(project: CarbonProject) {
  const workbook = buildLcaProcessWorkbook(project);
  const bytes = XLSX.write(workbook, { type: "array", bookType: "xlsx", compression: true });
  const filename = `${safeName(project.products[0]?.name || project.info.name)}-GIS-LCA过程导入.xlsx`;
  download(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), filename);
  return filename;
}

/** 导出当前产品清单并打开外部 LCA 平台；跨站自动回填不受平台支持，因此交付为平台可导入的过程文件。 */
export function handoffToLcaPlatform(project: CarbonProject) {
  try {
    downloadLcaProcessWorkbook(project);
  } catch (error) {
    alert(error instanceof Error ? error.message : "导出建模数据失败");
  }
  window.open(LCA_MODELING_URL, "_blank", "noopener,noreferrer");
}
