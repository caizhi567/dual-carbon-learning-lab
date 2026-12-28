import {
  AlignmentType, Document, Footer, HeadingLevel, PageNumber, Packer, Paragraph, Table, TableCell, TableOfContents, TableRow, TextRun, WidthType,
} from "docx";
import type { CarbonProject } from "@/src/types/project";
import { calculateCets, fmt, type CetsCalcResult } from "./calc";
import { CETS_GUIDES, cetsGuide } from "./factors";
import { cetsProfileRows, cetsReportTables, cetsSources, type CetsReportTable } from "./report";
import type { CetsData } from "./types";

type Block = Paragraph | Table | TableOfContents;
const pending = "【待填写】";
const show = (value?: string) => (value && value.trim() ? value.trim() : pending);
const h1 = (text: string) => new Paragraph({ text, heading: HeadingLevel.HEADING_1, pageBreakBefore: true });
const h2 = (text: string) => new Paragraph({ text, heading: HeadingLevel.HEADING_2 });
const body = (text: string, indent = false) => new Paragraph({ text: show(text), spacing: { after: 140 }, indent: indent ? { firstLine: 420 } : undefined });

function table(columns: string[], rows: string[][], compact = false) {
  const data = rows.length ? rows : [columns.map(() => pending)];
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [columns, ...data].map((row, rowIndex) => new TableRow({
      children: row.map((value) => new TableCell({
        children: [new Paragraph({ children: [new TextRun({ text: show(value), bold: rowIndex === 0, size: compact || columns.length > 6 ? 16 : 19 })] })],
      })),
    })),
  });
}

/** 报告题名：企业温室气体排放报告（发电设施 / 钢铁行业 / 水泥行业 / 铝冶炼行业） */
export function cetsReportTitle(data: CetsData) {
  const guide = cetsGuide(data.industry);
  return guide ? `企业温室气体排放报告（${guide.facility}）` : "企业温室气体排放报告";
}

export async function buildCetsDocxBlob(project: CarbonProject, mode: "draft" | "formal" = "draft") {
  const data = project.cets;
  if (project.kind !== "emission" || !data) throw new Error("当前项目不是全国碳市场组织碳排放核算项目");
  const calc = calculateCets(data);
  if (calc.verdict.status !== "in") throw new Error("当前企业未纳入全国碳市场配额履约管理范围，暂不出具本行业排放报告。");
  if (mode === "formal" && !calc.dataComplete) throw new Error("正式版仍有待填写项：请先填写活动数据并完成计算。");
  const guide = cetsGuide(data.industry);
  if (!guide) throw new Error("请先选择企业所属行业");

  const blocks: Block[] = [
    new Paragraph({ text: "企业温室气体排放报告", heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, spacing: { before: 1900, after: 200 } }),
    new Paragraph({ text: `（${guide.facility}）`, alignment: AlignmentType.CENTER, spacing: { after: 700 } }),
    new Paragraph({ text: show(project.info.client || project.info.name), alignment: AlignmentType.CENTER, spacing: { after: 260 } }),
    new Paragraph({ text: `报告年度：${project.info.year || pending} 年`, alignment: AlignmentType.CENTER, spacing: { after: 140 } }),
    new Paragraph({ text: `编制单位／人：${show(project.report.compiler)}`, alignment: AlignmentType.CENTER, spacing: { after: 140 } }),
    new Paragraph({ text: `编制日期：${show(project.report.date)}`, alignment: AlignmentType.CENTER, spacing: { after: 500 } }),
    new Paragraph({ text: `核算依据：${guide.guidelineTitle}（${guide.guidelineCode}）`, alignment: AlignmentType.CENTER, spacing: { after: 100 } }),
    new Paragraph({ text: mode === "draft" ? "草稿 · 未完成内容标记为【待填写】" : "正式版", alignment: AlignmentType.CENTER, spacing: { after: 100 } }),
    new Paragraph({ text: "目录", pageBreakBefore: true, spacing: { after: 250 } }),
    new TableOfContents("目录", { hyperlink: true, headingStyleRange: "1-3" }),

    h1("一、报告主体基本信息"),
    table(["项目", "内容"], cetsProfileRows(project, data)),
    h2("纳入全国碳市场管理范围判定"),
    body(calc.verdict.reason),
    body(`年度直接排放量（纳入判定）：${fmt(data.annualDirectEmission, 2)} tCO₂e；纳入门槛：2.6 万吨二氧化碳当量（26,000 tCO₂e）。`),

    h1("二、核算边界与排放源"),
    body(guide.boundary),
    h2("排放源识别"),
    table(["排放源", "核算内容", "温室气体", "指南依据"], guide.sources.map((source) => [source.name, source.desc, source.gas, source.basis])),
    body(guide.applyNote),

    h1("三、核算方法"),
    body(`主要公式：${guide.formula}`),
    ...guide.steps.flatMap((step, index) => [h2(`${index + 1}. ${step.title}`), ...step.points.map((point) => body(`• ${point}`, true))]),

    h1("四、排放量计算过程"),
    table(["项目", "计算公式", "结果", "单位"], calc.audits.map((line) => [line.label, line.formula, fmt(line.result, 4), line.unit]), true),
    h2("核算结果汇总"),
    table(["指标", "数值"], calc.metrics.map((metric) => [metric.label, metric.value])),
    new Paragraph({ spacing: { before: 160 }, children: [new TextRun({ text: `${calc.totalLabel}：${fmt(calc.total, 2)} tCO₂e`, bold: true, size: 24 })] }),
    ...(calc.warnings.length ? [h2("待复核事项"), ...calc.warnings.map((warning) => body(`• ${warning}`, true))] : []),

    h1("五、数据质量控制"),
    h2("数据质量控制方案"),
    body(data.quality.dqPlan || "【待填写】数据质量控制方案（计量器具管理、检测频次、缺失数据处理、月度信息化存证安排等）。"),
    h2("计量与检测说明"),
    body(data.quality.meterNote || "【待填写】计量器具配备、检定 / 校准及检测报告情况。"),
    h2("证据与台账说明"),
    body(data.quality.evidenceNote || "【待填写】原始记录、台账、检测报告及凭证编号。"),
    body(`内部复核人：${show(data.quality.reviewer)}；复核日期：${show(data.quality.reviewDate)}`),

    h1("六、报告附表"),
  ];

  const tables = cetsReportTables(project, data, calc);
  for (const item of tables) {
    blocks.push(h2(`${item.title}`));
    blocks.push(table(item.columns, item.rows, true));
    if (item.note) blocks.push(body(`注：${item.note}`));
  }

  if (project.report.customConclusion?.trim()) {
    blocks.push(h1("七、编制结论"), body(project.report.customConclusion));
  }

  blocks.push(h1("八、编制依据与官方来源"));
  for (const source of cetsSources(data)) {
    blocks.push(body(`${source.name}${source.code ? `（${source.code}）` : ""}${source.date ? `，${source.date}` : ""}：${source.url}`));
  }
  blocks.push(body("本报告由 Carbon Report Studio 根据企业录入的活动数据、缺省因子与官方指南自动生成，不构成第三方核查结论；正式报送前应完成数据核实、内部复核与必要的第三方核查。"));

  blocks.push(h1("附录：资料清单"));
  for (const item of guide.checklist) blocks.push(body(`□ ${item}`, true));
  blocks.push(body(`报告主体（盖章）：${show(project.info.client)}`));

  const document = new Document({
    styles: {
      default: { document: { run: { font: "Microsoft YaHei", size: 21 }, paragraph: { spacing: { line: 360 } } } },
      paragraphStyles: [
        { id: "Heading1", name: "heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: "Microsoft YaHei", bold: true, size: 32 }, paragraph: { spacing: { before: 280, after: 180 } } },
        { id: "Heading2", name: "heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: "Microsoft YaHei", bold: true, size: 26 }, paragraph: { spacing: { before: 220, after: 120 } } },
      ],
    },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun("第 "), new TextRun({ children: [PageNumber.CURRENT] }), new TextRun(" 页")] })] }) },
      children: blocks,
    }],
  });
  return Packer.toBlob(document);
}

export { CETS_GUIDES };
