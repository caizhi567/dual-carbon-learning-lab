export type CaseStepNotes = {
  data: string;
  method: string;
  process: string;
  finding: string;
  evidence: string;
};

export type CaseDraft = {
  name: string;
  year: string;
  boundary: string;
  steps: Record<string, CaseStepNotes>;
};

export const emptyCaseDraft = (): CaseDraft => ({ name: "", year: "", boundary: "", steps: {} });

export const caseFields: Array<{ key: keyof CaseStepNotes; label: string; hint: string }> = [
  { key: "data", label: "案例资料与数据口径", hint: "写明取得的活动数据、统计口径、单位、期间及缺项；未取得的资料标“待核实”。" },
  { key: "method", label: "适用方法与参数", hint: "记录选用的指南章节、方法、因子来源和版本；未确认适用性时不要填入假定值。" },
  { key: "process", label: "分析或计算过程", hint: "写清筛选、换算、复核与计算步骤，保留可追溯的中间过程；本页不自动计算。" },
  { key: "finding", label: "本步结论与限制", hint: "概括已确认的结果，区分未计算、不适用、未发生与数值为零。" },
  { key: "evidence", label: "证据编号与待办", hint: "登记原始文件名称、页码或台账编号，并列出尚需补充核实的事项。" },
];
