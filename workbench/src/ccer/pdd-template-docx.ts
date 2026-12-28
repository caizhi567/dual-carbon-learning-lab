import {
  AlignmentType, Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType,
} from "docx";
import type { PddTemplate } from "./pdd-templates";

const PENDING = "【待填写】";

function paragraphsOf(text: string, pendingText = PENDING): Paragraph[] {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return [new Paragraph({ children: [new TextRun({ text: pendingText, color: "999999", italics: true })] })];
  return lines.map((line) => new Paragraph({ children: [new TextRun({ text: line, size: 21 })], spacing: { after: 120 } }));
}

function coverTable(template: PddTemplate, values: Record<string, string>): Table {
  const fields = template.groups.find((group) => group.id === "cover")?.coverFields ?? [];
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: fields.map((field) => new TableRow({
      children: [
        new TableCell({ width: { size: 32, type: WidthType.PERCENTAGE }, children: [new Paragraph({ children: [new TextRun({ text: field.label, bold: true, size: 21 })] })] }),
        new TableCell({
          width: { size: 68, type: WidthType.PERCENTAGE },
          children: values[field.id]?.trim()
            ? paragraphsOf(values[field.id])
            : [new Paragraph({ children: [new TextRun({ text: PENDING, color: "999999", italics: true, size: 21 })] })],
        }),
      ],
    })),
  });
}

/**
 * 按生态环境部附 3 / 附 4 模板生成 PDD 草稿 Word：封面信息表 + 逐组逐节正文。
 * 未填写的章节以【待填写】标注，便于继续在 Word 中完善。
 */
export async function buildTemplatePddDocx(template: PddTemplate, projectName: string, values: Record<string, string>): Promise<Blob> {
  const children: Array<Paragraph | Table> = [
    new Paragraph({ text: "温室气体自愿减排项目设计文件", heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, spacing: { before: 600, after: 200 } }),
    new Paragraph({ text: projectName.trim() || "未命名项目", alignment: AlignmentType.CENTER, spacing: { after: 160 } }),
    new Paragraph({ children: [new TextRun({ text: `模板：${template.annex} ${template.templateTitle}`, size: 21 })], alignment: AlignmentType.CENTER, spacing: { after: 100 } }),
    new Paragraph({ children: [new TextRun({ text: `来源：${template.source}`, size: 19, color: "666666" })], alignment: AlignmentType.CENTER, spacing: { after: 160 } }),
    new Paragraph({ children: [new TextRun({ text: "草稿说明：标记为【待填写】的内容尚未填写；请以生态环境部最新模板、方法学原文及审定核查要求为准。", size: 19, color: "888888", italics: true })], alignment: AlignmentType.CENTER, spacing: { after: 400 } }),
    coverTable(template, values),
  ];

  for (const group of template.groups) {
    if (group.id === "cover") continue;
    children.push(new Paragraph({ text: group.title, heading: HeadingLevel.HEADING_1, pageBreakBefore: true, spacing: { before: 200, after: 200 } }));
    for (const section of group.sections) {
      children.push(new Paragraph({ text: `${section.code} ${section.title}`, heading: HeadingLevel.HEADING_2, spacing: { before: 220, after: 100 } }));
      children.push(new Paragraph({ children: [new TextRun({ text: `填写说明：${section.prompt}`, size: 18, color: "7A8B86", italics: true })], spacing: { after: 120 } }));
      children.push(...paragraphsOf(values[section.id] ?? ""));
    }
  }

  return Packer.toBlob(new Document({
    styles: { default: { document: { run: { font: "Microsoft YaHei", size: 21 } } } },
    sections: [{ children }],
  }));
}
