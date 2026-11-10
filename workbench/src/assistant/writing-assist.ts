import { create } from "zustand";
import { textInput } from "@/src/ccer/values";
import type { CcerForestryProject } from "@/src/types/ccer-project";
import type { CarbonProject } from "@/src/types/project";

export type WritingMode = "draft" | "polish";

export type WritingRequest = {
  id: string;
  projectId: string;
  projectName: string;
  fieldId: string;
  fieldTitle: string;
  mode: WritingMode;
  original: string;
  guidance: string;
  suggestion: string;
};

type WritingState = {
  request: WritingRequest | null;
  prepare: (input: Omit<WritingRequest, "id" | "suggestion">) => void;
  suggest: (id: string, suggestion: string, source?: "manual" | "codex") => boolean;
  clear: () => void;
};

export const useWritingAssist = create<WritingState>((set, get) => ({
  request: null,
  prepare: (input) => set({ request: { ...input, id: crypto.randomUUID(), suggestion: "" } }),
  suggest: (id, suggestion, source = "manual") => {
    const request = get().request;
    if (!request || request.id !== id || (source === "codex" && request.suggestion.trim())) return false;
    set({ request: { ...request, suggestion } });
    return true;
  },
  clear: () => set({ request: null }),
}));

export function writingPrompt(request: WritingRequest): string {
  const action = request.mode === "polish"
    ? "请将下面的原文润色为正式、严谨、接近政府报告的中文表述。只改语言，不改变任何事实、数字、单位、政策与方法学依据、引用或【待填写】【待核实】标记。"
    : "请帮我起草这个字段的正式中文报告文字。只能使用我提供的项目事实；缺少依据的部分标记【待填写】或【待核实】，不要编造数字、政策、来源或结论。";
  return [action, `项目：${request.projectName}`, `字段：${request.fieldTitle}`, request.guidance ? `填写要求与原 Word 提示（仅作参考，不写入报告）：\n${request.guidance}` : "", `现有正文：\n${request.original || "【待填写】"}`, "请只返回可放入该字段的建议正文。若当前工作台的浏览器协作工具可用，请先读取当前写作请求，并把建议提交到工作台预览；否则直接在对话中给出文字，供我粘贴。"].filter(Boolean).join("\n\n");
}

export function readWritingField(project: CarbonProject, fieldId: string): string | null {
  if (fieldId.startsWith("pdd:")) {
    if (!project.ccer) return null;
    const key = fieldId.slice(4);
    if (key === "B.5:baseline") return project.ccer.sourcePdd?.sections[key] ?? project.ccer.baseline.text.value ?? "";
    if (key === "B.5:additionality") return project.ccer.sourcePdd?.sections[key] ?? project.ccer.additionality.text.value ?? "";
    return project.ccer.sourcePdd?.sections[key] ?? "";
  }
  if (fieldId.startsWith("disclosure:")) return project.disclosure?.sections[fieldId.slice(11)] ?? "";
  if (fieldId.startsWith("enterprise:")) return project.enterpriseReport?.fields[fieldId.slice(11)] ?? "";
  if (fieldId === "info:boundary") return project.info.boundary;
  if (fieldId === "report:customConclusion") return project.report.customConclusion ?? "";
  return null;
}

export function isWritingRequestCurrent(request: WritingRequest, project: CarbonProject | null): boolean {
  return Boolean(project && request.projectId === project.id && readWritingField(project, request.fieldId) === request.original);
}

export function polishSafetyIssues(original: string, suggestion: string): string[] {
  const issues: string[] = [];
  const tokens = (value: string, pattern: RegExp) => (value.match(pattern) || []).sort().join("|");
  if (tokens(original, /\d+(?:[.,]\d+)*(?:[%％])?/g) !== tokens(suggestion, /\d+(?:[.,]\d+)*(?:[%％])?/g)) issues.push("数字或百分比发生变化");
  if (tokens(original, /【待(?:填写|核实)[^】]*】/g) !== tokens(suggestion, /【待(?:填写|核实)[^】]*】/g)) issues.push("待填写/待核实标记发生变化");
  return issues;
}

export function applyWritingField(project: CarbonProject, fieldId: string, value: string): CarbonProject {
  if (readWritingField(project, fieldId) === null) return project;
  if (fieldId.startsWith("pdd:")) {
    const ccer = project.ccer!;
    const key = fieldId.slice(4);
    const nextCcer: CcerForestryProject = { ...ccer, sourcePdd: { ...(ccer.sourcePdd || { sections: {}, tables: {}, scans: [] }), sections: { ...ccer.sourcePdd?.sections, [key]: value } } };
    if (key === "A.2") nextCcer.location = { ...ccer.location, vectorDataDescription: { text: textInput(value) } };
    if (key === "B.5:baseline") nextCcer.baseline = { text: textInput(value) };
    if (key === "B.5:additionality") nextCcer.additionality = { text: textInput(value) };
    return { ...project, ccer: nextCcer };
  }
  if (fieldId.startsWith("disclosure:")) return { ...project, disclosure: { sections: { ...project.disclosure?.sections, [fieldId.slice(11)]: value }, evidence: project.disclosure?.evidence || "", linkedEmissionProjectId: project.disclosure?.linkedEmissionProjectId } };
  if (fieldId.startsWith("enterprise:")) return { ...project, enterpriseReport: { ...(project.enterpriseReport || { fields: {}, equipment: [], meters: [], evidence: [] }), fields: { ...project.enterpriseReport?.fields, [fieldId.slice(11)]: value } } };
  if (fieldId === "info:boundary") return { ...project, info: { ...project.info, boundary: value } };
  return { ...project, report: { ...project.report, customConclusion: value } };
}
