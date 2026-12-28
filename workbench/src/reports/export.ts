"use client";

import {
  AlignmentType,
  Document,
  Footer,
  HeadingLevel,
  Header,
  PageNumber,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableOfContents,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { calculateEmissions, calculateProduct } from "@/src/calculation/emission";
import { calculateForestry } from "@/src/calculation/forestry";
import { buildSourcePddDocxBlob } from "@/src/ccer/source-pdd-docx";
import { buildDisclosureDocxBlob } from "@/src/disclosure/docx";
import { buildEnterpriseDocxBlob } from "@/src/enterprise/docx";
import { buildCetsDocxBlob } from "@/src/cets/docx";
import { buildProductDocxBlob } from "@/src/product/docx";
import { buildNarrative } from "@/src/reports/narrative";
import { evidenceRows } from "@/src/reports/evidence";
import { validateProject } from "@/src/validation/project";
import type { CarbonProject } from "@/src/types/project";
import { download, safeName } from "./data-exchange";

const fmt = (value: number, digits = 2) => new Intl.NumberFormat("zh-CN", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);

export async function exportDocx(project: CarbonProject, mode: "draft" | "formal" = "draft", linkedProject?: CarbonProject) {
  if (project.kind === "disclosure") {
    download(await buildDisclosureDocxBlob(project, linkedProject), `${safeName(project.info.name)}-碳信息披露草稿.docx`);
    return;
  }
  if (project.kind === "forestry" && project.ccer) {
    const blob = await buildSourcePddDocxBlob(project, mode);
    download(blob, `${safeName(project.info.name)}-造林PDD-${mode === "draft" ? "草稿" : "正式版"}.docx`);
    return;
  }
  if (project.kind === "emission" && project.cets) {
    download(await buildCetsDocxBlob(project, mode), `${safeName(project.info.name)}-${mode === "draft" ? "草稿" : "正式版"}.docx`);
    return;
  }
  if (project.kind === "emission") {
    download(await buildEnterpriseDocxBlob(project, mode), `${safeName(project.info.name)}-企业碳核算报告-${mode === "draft" ? "草稿" : "正式版"}.docx`);
    return;
  }
  if (project.kind === "product") {
    download(await buildProductDocxBlob(project, mode), `${safeName(project.info.name)}-产品碳足迹核算报告-${mode === "draft" ? "草稿" : "正式版"}.docx`);
    return;
  }
  const blob = await buildDocxBlob(project);
  download(blob, `${safeName(project.info.name)}-报告.docx`);
}

export async function buildDocxBlob(project: CarbonProject) {
  const children: Array<Paragraph | Table | TableOfContents> = [
    new Paragraph({ text: project.report.title, heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, spacing: { before: 2600, after: 480 } }),
    new Paragraph({ text: project.info.name, alignment: AlignmentType.CENTER, spacing: { after: 1800 } }),
    infoTable(project),
    new Paragraph({ text: "目录", heading: HeadingLevel.HEADING_1, pageBreakBefore: true }),
    new TableOfContents("目录", { hyperlink: true, headingStyleRange: "1-3" }),
    heading("1 项目概况"),
    body(`项目名称：${project.info.name}`),
    body(`委托单位：${project.info.client || "待填写"}`),
    body(`核算年度：${project.info.year}`),
    body(`项目地点：${project.info.location || "待填写"}`),
    body(`核算或项目边界：${project.info.boundary || "待填写"}`),
    heading("2 核算结果"),
    ...resultBlocks(project),
    heading("3 结果分析"),
    ...buildNarrative(project).map(body),
  ];
  if (project.report.customConclusion) children.push(body(`编制结论：${project.report.customConclusion}`));
  children.push(
    heading("4 数据与方法说明"),
    body("本报告由 Carbon Report Studio 根据项目录入数据自动生成。所有结果均应结合原始凭证、适用标准和参数来源进行复核。"),
    ...(evidenceRows(project).length ? [new Paragraph({ text: "4.1 数据与证据索引", heading: HeadingLevel.HEADING_2 }), simpleTable([["数据项", "凭证编号", "因子来源", "状态"], ...evidenceRows(project).map((row) => [row.label, row.evidence, row.source, row.state])])] : []),
    heading("5 风险与待办清单"),
    ...riskBlocks(project),
  );

  const document = new Document({
    styles: { default: { document: { run: { font: "Microsoft YaHei", size: 21 }, paragraph: { spacing: { line: 360 } } } } },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 } } },
      headers: { default: new Header({ children: [new Paragraph({ children: [new TextRun({ text: "CARBON REPORT STUDIO", color: "1F6A5A", bold: true, size: 18 })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun("第 "), new TextRun({ children: [PageNumber.CURRENT] }), new TextRun(" 页")] })] }) },
      children,
    }],
  });
  return Packer.toBlob(document);
}

export async function exportPdf(project: CarbonProject) {
  const element = document.getElementById("report-document");
  if (!element) throw new Error("请先进入“报告编辑”或“预览导出”页面生成报告预览。");
  const canvas = await html2canvas(element, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const width = 210;
  const pageHeight = 297;
  const imageHeight = canvas.height * width / canvas.width;
  const image = canvas.toDataURL("image/jpeg", 0.96);
  let position = 0;
  let remaining = imageHeight;
  pdf.addImage(image, "JPEG", 0, position, width, imageHeight);
  remaining -= pageHeight;
  while (remaining > 0) {
    position = remaining - imageHeight;
    pdf.addPage();
    pdf.addImage(image, "JPEG", 0, position, width, imageHeight);
    remaining -= pageHeight;
  }
  pdf.save(`${safeName(project.info.name)}-报告.pdf`);
}

function heading(text: string) { return new Paragraph({ text, heading: HeadingLevel.HEADING_1, pageBreakBefore: text.startsWith("2 ") }); }
function body(text: string) { return new Paragraph({ text, spacing: { after: 160 } }); }
function cell(text: string, bold = false) { return new TableCell({ children: [new Paragraph({ children: [new TextRun({ text, bold })] })] }); }
function simpleTable(rows: string[][]) { return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: rows.map((row, index) => new TableRow({ children: row.map((value) => cell(value, index === 0)) })) }); }
function infoTable(project: CarbonProject) {
  return simpleTable([["项目", "内容"], ["委托单位", project.report.client || project.info.client || "待填写"], ["编制单位 / 人", project.report.compiler || "待填写"], ["报告日期", project.report.date]]);
}
function resultBlocks(project: CarbonProject): Array<Paragraph | Table> {
  if (project.kind === "forestry") {
    const value = calculateForestry(project.forestry, project.forestrySettings);
    return [body(`项目面积 ${fmt(value.totalAreaHa)} ha，累计净碳汇量 ${fmt(value.netTco2e)} tCO2e，年均净碳汇量 ${fmt(value.annualTco2e)} tCO2e/a。`), simpleTable([["树种", "净碳汇量（tCO2e）"], ...value.bySpecies.map((row) => [row.name, fmt(row.value)])])];
  }
  if (project.kind === "product") {
    const product = project.products[0];
    if (!product) return [body("尚未建立产品。")];
    const value = calculateProduct(product);
    const unit = product.outputUnit || "件";
    return [body(`生命周期总排放 ${fmt(value.total)} tCO2e；单位产品碳足迹 ${value.perUnitKg === null ? "待补充产量" : `${fmt(value.perUnitKg, 3)} kgCO2e/${unit}`}。`), simpleTable([["生命周期阶段", "排放量（tCO2e）", "占比"], ...value.stages.map((row) => [row.name, fmt(row.value), `${fmt(row.share * 100, 1)}%`])])];
  }
  const value = calculateEmissions(project.activities);
  return [body(`温室气体排放总量 ${fmt(value.total)} tCO2e。`), simpleTable([["范围", "排放量（tCO2e）"], ["Scope 1", fmt(value.byScope[1])], ["Scope 2", fmt(value.byScope[2])], ["Scope 3", fmt(value.byScope[3])]])];
}
function riskBlocks(project: CarbonProject) {
  const issues = validateProject(project);
  if (!issues.length) return [body("未发现阻断性问题。正式出具前仍应复核原始凭证、边界和参数来源。")];
  return issues.map((issue) => body(`${issue.severity === "error" ? "[必须处理]" : "[建议复核]"} ${issue.message}`));
}
