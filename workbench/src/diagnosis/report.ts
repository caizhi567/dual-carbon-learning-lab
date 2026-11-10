import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { diagnosisDimensions, diagnosisSummary, findingIsAssessed, type Diagnosis } from "./model";

const levelLabel = { unknown: "待确认", absent: "未建立", planned: "已有计划或制度", implemented: "已实施且有证据" };

export async function buildDiagnosisDocx(diagnosis: Diagnosis) {
  const summary = diagnosisSummary(diagnosis);
  const p = (text: string) => new Paragraph({ text, spacing: { after: 160 } });
  const children = [
    new Paragraph({ text: "企业碳管理成熟度诊断初稿", heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER }),
    p(`企业：${diagnosis.company || "【待填写】"}    年度：${diagnosis.year || "【待填写】"}`),
    p("本报告采用 Carbon Report Studio 自定义八维工作表，不代表中创碳投 SMART-ABC 官方评分，也不是第三方核查或合规结论。"),
    new Paragraph({ text: "一、诊断摘要", heading: HeadingLevel.HEADING_1 }),
    p(`完成有证据评估：${summary.assessed}/8 项；综合分：${summary.score === null ? "待确认（全部八项完成后显示）" : `${summary.score}/100`}。分数只反映本工作表填写情况。`),
    p(`优先核查或改进：${summary.gaps.length ? summary.gaps.map((item) => item.label).join("、") : "暂无已确认的薄弱项；仍需核对待确认项。"}`),
    new Paragraph({ text: "二、逐项诊断", heading: HeadingLevel.HEADING_1 }),
    ...diagnosisDimensions.flatMap((dimension, index) => {
      const finding = diagnosis.findings[dimension.id];
      return [
        new Paragraph({ text: `${index + 1}. ${dimension.label}｜${findingIsAssessed(finding) ? levelLabel[finding.level] : "待确认（依据或来源不完整）"}`, heading: HeadingLevel.HEADING_2 }),
        p(`判断依据：${finding.evidence.trim() || "【待确认】"}`),
        p(`来源及定位：${finding.source.trim() || "【待确认】"}`),
        p(`下一步行动：${finding.action.trim() || "【待确认】"}`),
      ];
    }),
    new Paragraph({ children: [new TextRun({ text: "使用前请由企业核对原始资料、适用口径和现场执行情况。", italics: true })] }),
  ];
  return Packer.toBlob(new Document({ styles: { default: { document: { run: { font: "Microsoft YaHei", size: 21 } } } }, sections: [{ children }] }));
}
