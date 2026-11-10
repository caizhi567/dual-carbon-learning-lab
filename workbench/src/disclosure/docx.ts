import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { disclosureSections, linkedEmissionSummary } from "./draft";
import type { CarbonProject } from "@/src/types/project";

export async function buildDisclosureDocxBlob(project: CarbonProject, linkedProject?: CarbonProject) {
  const summary = linkedEmissionSummary(linkedProject);
  const paragraph = (text: string) => new Paragraph({ text, spacing: { after: 160 } });
  const children = [
    new Paragraph({ text: project.report.title || "碳信息披露与 ESG 草稿", heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER }),
    paragraph(`披露主体：${project.info.client || "【待填写】"}`),
    paragraph(`报告年度：${project.info.year > 0 ? project.info.year : "【待填写】"}`),
    paragraph(`编制日期：${project.report.date || "【待填写】"}`),
    paragraph("本文件为通用披露草稿，未按特定披露准则或监管规则作符合性判断。"),
    ...disclosureSections.flatMap((section, index) => [
      new Paragraph({ text: `${index + 1} ${section.title}`, heading: HeadingLevel.HEADING_1 }),
      paragraph(project.disclosure?.sections[section.id]?.trim() || "【待填写】"),
      ...(section.id === "emissions" && summary ? [
        new Paragraph({ text: `${index + 1}.1 关联核算结果`, heading: HeadingLevel.HEADING_2 }),
        paragraph(`来源项目：${summary.name}（${summary.year} 年）`),
        paragraph(summary.total !== null && summary.byScope ? `排放总量：${summary.total.toFixed(2)} tCO2e；Scope 1：${summary.byScope[1].toFixed(2)}；Scope 2：${summary.byScope[2].toFixed(2)}；Scope 3：${summary.byScope[3].toFixed(2)} tCO2e。` : "【待核实】关联项目计算未通过，暂不呈现排放数值。"),
        paragraph(summary.verified ? "关联项目活动数据因子已标记核实；仍需人工核对披露边界和原始凭证。" : "【待核实】关联项目存在缺失或未核实数据，不可作为正式披露结果。"),
      ] : []),
    ]),
    new Paragraph({ text: "6 证据来源与待补项", heading: HeadingLevel.HEADING_1 }),
    paragraph(project.disclosure?.evidence?.trim() || "【待填写】"),
    new Paragraph({ children: [new TextRun({ text: "编制说明：草稿仅包含工作台填写内容与明确关联的本地核算项目；未核实内容须在正式披露前复核。", italics: true })] }),
  ];
  const document = new Document({ styles: { default: { document: { run: { font: "Microsoft YaHei", size: 21 } } } }, sections: [{ children }] });
  return Packer.toBlob(document);
}
