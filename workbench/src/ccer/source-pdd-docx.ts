import {
  AlignmentType, Document, Footer, HeadingLevel, ImageRun, PageNumber, Packer,
  Paragraph, Table, TableCell, TableOfContents, TableRow, TextRun, WidthType,
} from "docx";
import { buildPddGenerationChecks } from "./formal-export";
import { defaultPddRows, pddGroups, pddSections, type PddSection } from "./source-pdd";
import type { CarbonProject } from "@/src/types/project";

const pending = "【待填写】";
type Block = Paragraph | Table | TableOfContents;

export function sourcePddFormalProblems(project: CarbonProject): string[] {
  const ccer = project.ccer;
  if (!ccer) return ["缺少造林项目数据"];
  const content = ccer.sourcePdd;
  const problems = buildPddGenerationChecks(project).filter((check) => check.level === "block").map((check) => check.message);
  for (const section of pddSections) {
    if (!sectionBody(section, project) && !section.columns && section.id !== "B.5" && section.id !== "annex-2" && section.id !== "annex-3" && !(section.id === "annex-5" && hasScan(content, section.id))) problems.push(`${section.title} 尚未填写正文`);
    if (section.columns && section.id !== "B.6.4") {
      const rows = content?.tables[section.id] || [];
      const optionalContactRows = new Set([4, 6, 11]); // Fax and website are blank in the source example.
      if (!(section.id === "annex-3" && !rows.length && hasScan(content, section.id)) && (!rows.length || rows.some((row, index) => section.id === "annex-1" && optionalContactRows.has(index) ? false : row.length < section.columns!.length || row.some((cell) => !cell.trim())))) {
        problems.push(`${section.title} 表格仍有未填写单元格`);
      }
    }
    if (section.secondaryColumns) {
      const rows = content?.tables[`${section.id}:emissions`] || [];
      if (!rows.length || rows.some((row) => row.length < section.secondaryColumns!.length || row.some((cell) => !cell.trim()))) problems.push(`${section.title} 排放源表仍有未填写单元格`);
    }
  }
  if (!(content?.sections["B.5:baseline"] || ccer.baseline.text.value)?.trim()) problems.push("B.5 基线情景尚未填写");
  if (!(content?.sections["B.5:additionality"] || ccer.additionality.text.value)?.trim()) problems.push("B.5 额外性论证尚未填写");
  for (const annex of ["annex-2", "annex-3"] as const) {
    if (!content?.scans.some((scan) => scan.annex === annex && scan.pages.length > 0)) problems.push(`${annex === "annex-2" ? "附件 2" : "附件 3"} 尚未上传扫描页`);
  }
  if (ccer.excel.annualResults.some((row) => row.riskRate.value !== null && Math.abs(row.riskRate.value - 0.06) > 1e-8)) {
    problems.push("计算结果的非持久性风险扣减率不是 V02 所用的 6%，请修正工作簿并重算导入");
  }
  return problems;
}

export async function buildSourcePddDocxBlob(project: CarbonProject, mode: "draft" | "formal" = "draft"): Promise<Blob> {
  const ccer = project.ccer;
  if (!ccer) throw new Error("缺少造林 PDD 项目数据");
  if (mode === "formal") {
    const problems = sourcePddFormalProblems(project);
    if (problems.length) throw new Error(`正式版仍有 ${problems.length} 项待处理：${problems.slice(0, 3).join("；")}`);
  }
  const children: Block[] = [
    new Paragraph({ text: "造林碳汇项目设计文件", heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, spacing: { before: 2000, after: 500 } }),
    new Paragraph({ text: ccer.projectName.value || project.info.name || pending, alignment: AlignmentType.CENTER, spacing: { after: 300 } }),
    new Paragraph({ text: mode === "draft" ? "草稿 · 未填内容标记为【待填写】" : "正式版", alignment: AlignmentType.CENTER, spacing: { after: 900 } }),
  ];

  const cover = pddSections[0];
  children.push(...sectionBlocks(cover, project, true));
  children.push(new Paragraph({ children: [new TextRun({ text: "目录", bold: true, size: 30 })], pageBreakBefore: true, spacing: { after: 300 } }));
  children.push(new TableOfContents("目录", { hyperlink: true, headingStyleRange: "1-3" }));

  for (const group of pddGroups.filter((item) => item.id !== "cover" && item.id !== "export")) {
    children.push(new Paragraph({ text: group.title, heading: HeadingLevel.HEADING_1, pageBreakBefore: true }));
    let parent = "";
    for (const section of pddSections.filter((item) => item.group === group.id)) {
      if (section.id.startsWith("B.6.") && parent !== "B.6") {
        children.push(new Paragraph({ text: "B.6 减排量计算", heading: HeadingLevel.HEADING_2 }));
        parent = "B.6";
      } else if (section.id.startsWith("B.7.") && parent !== "B.7") {
        children.push(new Paragraph({ text: "B.7 监测计划", heading: HeadingLevel.HEADING_2 }));
        parent = "B.7";
      }
      children.push(...sectionBlocks(section, project));
    }
  }
  const document = new Document({
    styles: {
      default: { document: { run: { font: "Microsoft YaHei", size: 21 }, paragraph: { spacing: { line: 360 } } } },
      paragraphStyles: [
        { id: "Heading1", name: "heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: "Microsoft YaHei", bold: true, size: 32 }, paragraph: { spacing: { before: 280, after: 200 } } },
        { id: "Heading2", name: "heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: "Microsoft YaHei", bold: true, size: 27 }, paragraph: { spacing: { before: 220, after: 140 } } },
        { id: "Heading3", name: "heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: "Microsoft YaHei", bold: true, size: 24 }, paragraph: { spacing: { before: 180, after: 100 } } },
      ],
    },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun("第 "), new TextRun({ children: [PageNumber.CURRENT] }), new TextRun(" 页")] })] }) },
      children,
    }],
  });
  return Packer.toBlob(document);
}

function sectionBlocks(section: PddSection, project: CarbonProject, cover = false): Block[] {
  const ccer = project.ccer!;
  const content = ccer.sourcePdd;
  const blocks: Block[] = [];
  if (!cover) {
    const level = section.group === "annex" ? HeadingLevel.HEADING_2 : section.id.split(".").length === 3 ? HeadingLevel.HEADING_3 : HeadingLevel.HEADING_2;
    blocks.push(new Paragraph({ text: section.title, heading: level }));
  }
  const body = sectionBody(section, project);
  if (body) for (const line of body.split(/\n+/)) blocks.push(new Paragraph({ text: line, spacing: { after: 130 } }));
  else if (!section.columns && section.id !== "B.5" && section.id !== "annex-2" && section.id !== "annex-3" && !(section.id === "annex-5" && hasScan(content, section.id))) blocks.push(new Paragraph({ text: pending }));
  if (section.id === "B.5") {
    for (const [key, title] of [["baseline", "基线情景识别"], ["additionality", "额外性论证"]] as const) {
      blocks.push(new Paragraph({ text: title, heading: HeadingLevel.HEADING_3 }));
      blocks.push(new Paragraph({ text: content?.sections[`B.5:${key}`]?.trim() || ccer[key].text.value || pending }));
    }
  }

  const rows = usableRows(content?.tables[section.id]);
  if (section.id === "B.6.4" && !rows.length && ccer.excel.annualResults.length) {
    const resultRows = ccer.excel.annualResults.map((row) => [row.year, row.baselineRemoval, row.projectRemoval, row.leakage,
      { value: row.projectRemoval.value !== null && row.baselineRemoval.value !== null && row.leakage.value !== null && row.cdr.value !== null ? row.projectRemoval.value - row.baselineRemoval.value - row.leakage.value - row.cdr.value : null }, row.cdr]
      .map((value) => value.value === null ? pending : String(value.value)));
    blocks.push(makeTable([section.columns!, ...resultRows]));
  } else if (section.columns && !(section.id === "annex-3" && !rows.length && hasScan(content, section.id))) {
    const displayRows = rows.length ? rows : defaultPddRows(section.id).length ? defaultPddRows(section.id) : [section.columns.map(() => "")];
    if (section.id === "annex-4") {
      displayRows.forEach((row, index) => {
        blocks.push(new Paragraph({ text: `小班 ${index + 1}${row[2] ? `：${row[2]}` : ""}`, heading: HeadingLevel.HEADING_3 }));
        blocks.push(makeTable(section.columns!.map((column, columnIndex) => [column, row[columnIndex] || pending])));
      });
    } else blocks.push(makeTable([section.columns, ...displayRows]));
  }
  if (section.secondaryColumns) {
    const emissions = usableRows(content?.tables[`${section.id}:emissions`]);
    blocks.push(new Paragraph({ text: "温室气体排放源选择", spacing: { before: 170, after: 90 } }));
    blocks.push(makeTable([section.secondaryColumns, ...(emissions.length ? emissions : [section.secondaryColumns.map(() => "")])]));
  }
  if (hasScan(content, section.id)) {
    const scans = content!.scans.filter((scan) => scan.annex === section.id && scan.pages.length > 0);
    for (const scan of scans) {
      blocks.push(new Paragraph({ text: scan.name, spacing: { before: 160, after: 100 } }));
      scan.pages.forEach((page, index) => {
        const ratio = Math.min(480 / page.width, 680 / page.height, 1);
        blocks.push(new Paragraph({ text: `第 ${index + 1} 页`, spacing: { after: 80 } }));
        blocks.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ data: dataUrlBytes(page.dataUrl), type: "jpg", transformation: { width: Math.round(page.width * ratio), height: Math.round(page.height * ratio) } })] }));
      });
    }
  } else if (section.id === "annex-2" || section.id === "annex-3") {
    blocks.push(new Paragraph({ text: pending }));
  }
  return blocks;
}

function usableRows(rows?: string[][]) { return (rows || []).filter((row) => row.some((cell) => cell.trim())); }
function hasScan(content: NonNullable<NonNullable<CarbonProject["ccer"]>["sourcePdd"]> | undefined, sectionId: string) {
  return Boolean(content?.scans.some((scan) => scan.annex === sectionId && scan.pages.length > 0));
}
function sectionBody(section: PddSection, project: CarbonProject): string {
  const ccer = project.ccer!;
  const entered = ccer.sourcePdd?.sections[section.id]?.trim();
  if (entered) return entered;
  if (section.id === "C.1" && ccer.timeline.startDate.value) return `项目开工日期：${ccer.timeline.startDate.value}。`;
  if (section.id === "C.2" && ccer.timeline.lifeYears.value) return `预计的项目寿命期限：${ccer.timeline.lifeYears.value} 年。`;
  if (section.id === "C.3" && ccer.timeline.creditingStartDate.value && ccer.timeline.creditingEndDate.value && ccer.timeline.creditingYears.value) {
    return `项目计入期：${ccer.timeline.creditingStartDate.value} 至 ${ccer.timeline.creditingEndDate.value}，共 ${ccer.timeline.creditingYears.value} 年。`;
  }
  return "";
}
function makeTable(rows: string[][]) {
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: rows.map((row, index) => new TableRow({ children: row.map((value) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: value?.trim() || pending, bold: index === 0 })] })] })) })) });
}
function dataUrlBytes(dataUrl: string) {
  const base64 = dataUrl.split(",", 2)[1];
  if (!base64) throw new Error("扫描页图片数据无效");
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}
