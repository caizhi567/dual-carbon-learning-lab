import JSZip from "jszip";
import * as XLSX from "xlsx";
import { download, safeName } from "@/src/reports/data-exchange";
import type { CarbonProject } from "@/src/types/project";
import {
  buildCetsAppendixIndexDocxBlob, buildCetsDisclosureDocxBlob, buildCetsDocxBlob, buildCetsQualityPlanDocxBlob,
} from "./docx";
import { buildCetsWorkbook } from "./excel";

/** 导出全套报告包：年度排放报告、数据质量控制方案、信息公开表、指南附录依据、核算工作簿和项目备份。 */
export async function exportCetsReportPackage(project: CarbonProject, mode: "draft" | "formal" = "draft") {
  if (project.kind !== "emission" || !project.cets) throw new Error("当前项目不是全国碳市场组织碳排放核算项目");
  const zip = new JSZip();
  const folder = zip.folder(safeName(project.info.name));
  if (!folder) throw new Error("无法创建报告包目录");
  folder.file("01-年度排放报告.docx", await buildCetsDocxBlob(project, mode));
  folder.file("02-数据质量控制方案.docx", await buildCetsQualityPlanDocxBlob(project));
  folder.file("03-信息公开表.docx", await buildCetsDisclosureDocxBlob(project));
  folder.file("04-指南附录与参数依据.docx", await buildCetsAppendixIndexDocxBlob(project));
  const workbook = buildCetsWorkbook(project);
  const workbookBytes = XLSX.write(workbook, { type: "array", bookType: "xlsx", compression: true });
  folder.file("05-核算工作簿.xlsx", workbookBytes);
  folder.file("06-项目备份.json", JSON.stringify([project], null, 2));
  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
  download(blob, `${safeName(project.info.name)}-全国碳市场报告包.zip`);
}
