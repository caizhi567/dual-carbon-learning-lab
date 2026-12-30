import {
  AlignmentType, Document, Footer, HeadingLevel, ImageRun, PageNumber, Packer,
  Paragraph, Table, TableCell, TableOfContents, TableRow, TextRun, WidthType,
} from "docx";
import { validateProject } from "@/src/validation/project";
import type { CarbonProject } from "@/src/types/project";
import { enterpriseCalculationTables } from "./report-data";
import { enterpriseContent, enterpriseFieldGroup, enterpriseFormalProblems, enterpriseProfileFields, equipmentColumns, evidenceItems, meterColumns } from "./template";

type Block = Paragraph | Table | TableOfContents;
const pending = "【待填写】";
const show = (value?: string) => value?.trim() || pending;
const h1 = (text: string) => new Paragraph({ text, heading: HeadingLevel.HEADING_1, pageBreakBefore: true });
const h2 = (text: string) => new Paragraph({ text, heading: HeadingLevel.HEADING_2 });
const h3 = (text: string) => new Paragraph({ text, heading: HeadingLevel.HEADING_3 });
const body = (text: string) => new Paragraph({ text: show(text), spacing: { after: 160 } });

function table(columns: string[], rows: string[][]) {
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [columns, ...rows].map((row, rowIndex) => new TableRow({ children: row.map((value) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: show(value), bold: rowIndex === 0, size: columns.length > 6 ? 16 : 19 })] })] })) })) });
}

function enteredRows(rows: string[][], columns: string[]) {
  const filled = rows.filter((row) => row.some((cell) => cell.trim()));
  return filled.length ? filled : [columns.map(() => pending)];
}

function imageBytes(dataUrl: string) {
  const base64 = dataUrl.split(",", 2)[1];
  if (!base64) throw new Error("附件扫描页数据无效");
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}

export async function buildEnterpriseDocxBlob(project: CarbonProject, mode: "draft" | "formal" = "draft") {
  if (project.kind !== "emission") throw new Error("仅组织碳排放核算项目可使用此模板");
  if (mode === "formal") {
    const problems = [...validateProject(project).filter((issue) => issue.severity !== "info").map((issue) => issue.message), ...enterpriseFormalProblems(project)];
    if (problems.length) throw new Error(`正式版仍有 ${problems.length} 项待处理：${problems.slice(0, 3).join("；")}`);
  }
  const content = enterpriseContent(project);
  const calculation = enterpriseCalculationTables(project);
  const blocks: Block[] = [
    new Paragraph({ text: show(project.report.title), heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, spacing: { before: 2100, after: 500 } }),
    new Paragraph({ text: show(project.info.client || project.info.name), alignment: AlignmentType.CENTER, spacing: { after: 550 } }),
    body(`报告主体：${show(project.info.client)}`), body(`报告年度：${project.info.year || pending}`), body(`报告期间：${show(content.fields.period)}`),
    body(`编制单位／人：${show(project.report.compiler)}`), body(`编制日期：${show(project.report.date)}`), body(mode === "draft" ? "草稿 · 未完成内容标记为【待填写】或【待核实】" : "正式版"),
    new Paragraph({ text: "目录", pageBreakBefore: true, spacing: { after: 250 } }),
    new TableOfContents("目录", { hyperlink: true, headingStyleRange: "1-3" }),
    h1("一、企业核算概述"), h2("企业基本信息"),
  ];
  const profileRows = [["单位名称", show(project.info.client), "统一社会信用代码", show(content.fields.creditCode)], ...Array.from({ length: Math.ceil((enterpriseProfileFields.length - 1) / 2) }, (_, index) => {
    const left = enterpriseProfileFields[index * 2 + 1]; const right = enterpriseProfileFields[index * 2 + 2];
    return [left[1], show(content.fields[left[0]] || (left[0] === "address" ? project.info.location : "")), right?.[1] || "—", right ? show(content.fields[right[0]]) : "—"];
  })];
  blocks.push(table(["项目", "内容", "项目", "内容"], profileRows));
  for (const [key, title] of enterpriseFieldGroup("overview").fields) blocks.push(h2(title), body(key === "scope" ? content.fields[key] || project.info.boundary : content.fields[key]));

  blocks.push(h1(enterpriseFieldGroup("execution").title));
  for (const [key, title] of enterpriseFieldGroup("execution").fields) {
    blocks.push(h2(title), body(content.fields[key]));
    if (key === "sources") {
      blocks.push(h3("排放源识别表"), table(["排放源类别", "排放源", "排放范围", "证据编号"], project.activities.length ? project.activities.map((item) => [item.category, item.name, `Scope ${item.scope}`, item.evidenceNo || "【待提供】"]) : [[pending, pending, pending, pending]]));
    }
    if (key === "metering") blocks.push(h3("能源计量点及测量设备清单"), table(meterColumns, enteredRows(content.meters, meterColumns)));
  }
  blocks.push(h2("主要用能设备清单"), table(equipmentColumns, enteredRows(content.equipment, equipmentColumns)));

  blocks.push(h1(enterpriseFieldGroup("calculation").title));
  for (const [key, title] of enterpriseFieldGroup("calculation").fields) {
    blocks.push(h2(title), body(content.fields[key]));
    if (key === "activitySource") blocks.push(h3("活动数据、排放因子与分源排放量"), table(["排放源类别", "排放源", "范围", "活动数据", "排放因子", "因子来源", "证据编号", "排放量"], calculation.activityRows.length ? calculation.activityRows : [Array(8).fill(pending)]));
    if (key === "result") blocks.push(h3("温室气体排放量汇总表"), table(["类别", "排放量（tCO2e）"], calculation.summaryRows), body(`温室气体排放总量：${calculation.total}`));
  }
  if (project.report.customConclusion?.trim()) blocks.push(h2("编制结论"), body(project.report.customConclusion));

  // 课程资料新增的报告章节：基准年与历史数据、数据质量与不确定性、保证/核查声明、管理与减排行动。
  for (const groupId of ["baseline", "quality", "assurance", "measures"]) {
    const group = enterpriseFieldGroup(groupId);
    blocks.push(h1(group.title));
    for (const [key, title] of group.fields) blocks.push(h2(title), body(content.fields[key]));
  }
  blocks.push(h1(enterpriseFieldGroup("commitment").title));
  for (const [key, title] of enterpriseFieldGroup("commitment").fields) blocks.push(h2(title), body(content.fields[key]));
  blocks.push(body(`报告主体（盖章）：${show(project.info.client)}`));

  blocks.push(h1("资料清单与证据附件"), h2("证据索引"), table(["序号", "资料名称", "证据文件", "状态"], evidenceItems.map((item) => {
    const files = content.evidence.filter((file) => file.itemId === item.id);
    return [item.id, item.title, files.map((file) => file.name).join("；") || "【待提供】", files.length ? "已上传" : "待提供／不适用待说明"];
  })));
  for (const item of evidenceItems) {
    for (const file of content.evidence.filter((entry) => entry.itemId === item.id)) {
      blocks.push(h2(`附件 ${item.id}：${item.title}`), body(file.name));
      file.pages.forEach((page, index) => {
        const ratio = Math.min(480 / page.width, 680 / page.height, 1);
        blocks.push(h3(`第 ${index + 1} 页`), new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ data: imageBytes(page.dataUrl), type: "jpg", transformation: { width: Math.round(page.width * ratio), height: Math.round(page.height * ratio) } })] }));
      });
    }
  }
  const document = new Document({
    styles: { default: { document: { run: { font: "Microsoft YaHei", size: 21 }, paragraph: { spacing: { line: 360 } } } }, paragraphStyles: [
      { id: "Heading1", name: "heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: "Microsoft YaHei", bold: true, size: 32 }, paragraph: { spacing: { before: 280, after: 180 } } },
      { id: "Heading2", name: "heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: "Microsoft YaHei", bold: true, size: 26 }, paragraph: { spacing: { before: 220, after: 120 } } },
      { id: "Heading3", name: "heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: "Microsoft YaHei", bold: true, size: 23 }, paragraph: { spacing: { before: 160, after: 100 } } },
    ] },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 } } }, footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun("第 "), new TextRun({ children: [PageNumber.CURRENT] }), new TextRun(" 页")] })] }) }, children: blocks }],
  });
  return Packer.toBlob(document);
}
