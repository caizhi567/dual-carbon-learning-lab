import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from "docx";
import type { MethodologyGuide } from "./guide";

function clean(text: string) { return text.replace(/\*\*/g, "").trim(); }

function tableCells(line: string) { return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(clean); }

export async function buildMethodologyDocx(guide: MethodologyGuide): Promise<Blob> {
  const children: Array<Paragraph | Table> = [
    new Paragraph({ text: guide.title || "方法学分析指南", heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER }),
    new Paragraph({ text: `方法学文件：${guide.sourceFile}  ·  ${guide.sourcePages.length} 页` }),
    new Paragraph({ children: [new TextRun({ text: "编制提示：原文要求、示例文字和待核实事项应分别核对；扫描 OCR 页以 PDF 原页为准。", italics: true })] }),
  ];
  const lines = guide.draft.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (/^\|.+\|$/.test(line) && i + 1 < lines.length && /^\|?[\s:|-]+\|[\s:|-]+\|?$/.test(lines[i + 1].trim())) {
      const rows = [tableCells(line)];
      i += 2;
      while (i < lines.length && /^\|.+\|$/.test(lines[i].trim())) { rows.push(tableCells(lines[i])); i++; }
      i--;
      children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: rows.map((row) => new TableRow({ children: row.map((cell) => new TableCell({ children: [new Paragraph(clean(cell))] })) })) }));
      continue;
    }
    if (line.startsWith("# ")) { children.push(new Paragraph({ text: clean(line.slice(2)), heading: HeadingLevel.HEADING_1 })); continue; }
    if (line.startsWith("## ")) { children.push(new Paragraph({ text: clean(line.slice(3)), heading: HeadingLevel.HEADING_2 })); continue; }
    if (line.startsWith("### ")) { children.push(new Paragraph({ text: clean(line.slice(4)), heading: HeadingLevel.HEADING_3 })); continue; }
    if (/^[-*] /.test(line)) { children.push(new Paragraph({ text: clean(line.slice(2)), bullet: { level: 0 } })); continue; }
    children.push(new Paragraph({ text: clean(line) }));
  }
  return Packer.toBlob(new Document({ styles: { default: { document: { run: { font: "Microsoft YaHei", size: 21 } } } }, sections: [{ children }] }));
}
