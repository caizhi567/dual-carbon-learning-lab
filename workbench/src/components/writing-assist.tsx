"use client";

import { useState } from "react";
import { Sparkles, X } from "lucide-react";
import { applyWritingField, isWritingRequestCurrent, polishSafetyIssues, useWritingAssist, writingPrompt, type WritingMode } from "@/src/assistant/writing-assist";
import { useProjectStore } from "@/src/store/project-store";
import type { CarbonProject } from "@/src/types/project";

export function WritingAssistButtons({ project, fieldId, fieldTitle, value, guidance = "" }: { project: CarbonProject; fieldId: string; fieldTitle: string; value: string; guidance?: string }) {
  const prepare = useWritingAssist((state) => state.prepare);
  const start = (mode: WritingMode) => prepare({ projectId: project.id, projectName: project.info.name, fieldId, fieldTitle, mode, original: value, guidance });
  return <div className="writing-assist-actions"><button type="button" className="ghost-button small" onClick={() => start("draft")}><Sparkles size={15} /> 请 Codex 帮写</button><button type="button" className="ghost-button small" disabled={!value.trim()} onClick={() => start("polish")}><Sparkles size={15} /> AI 润色</button></div>;
}

export function WritingAssistPanel() {
  const request = useWritingAssist((state) => state.request);
  const suggest = useWritingAssist((state) => state.suggest);
  const clear = useWritingAssist((state) => state.clear);
  const project = useProjectStore((state) => state.current);
  const updateCurrent = useProjectStore((state) => state.updateCurrent);
  const [message, setMessage] = useState<{ requestId: string; text: string } | null>(null);
  const [reviewed, setReviewed] = useState<{ requestId: string; suggestion: string; checked: boolean } | null>(null);
  if (!request || !project || request.projectId !== project.id) return null;
  const stale = !isWritingRequestCurrent(request, project);
  const prompt = writingPrompt(request);
  const safetyIssues = request.mode === "polish" && request.suggestion.trim() ? polishSafetyIssues(request.original, request.suggestion) : [];
  const checked = reviewed?.requestId === request.id && reviewed.suggestion === request.suggestion && reviewed.checked;
  async function copy() {
    try { await navigator.clipboard.writeText(prompt); setMessage({ requestId: request!.id, text: "请求已复制。请回到 Codex 对话粘贴并发送。" }); }
    catch { setMessage({ requestId: request!.id, text: "自动复制失败，请手动复制下方请求内容。" }); }
  }
  function apply() {
    if (!request?.suggestion.trim() || stale || safetyIssues.length || (request.mode === "polish" && !checked)) return;
    updateCurrent((current) => isWritingRequestCurrent(request, current) ? applyWritingField(current, request.fieldId, request.suggestion) : current);
    clear();
  }
  return <div className="writing-assist-backdrop" role="presentation"><section className="writing-assist-panel" role="dialog" aria-modal="true" aria-label="Codex 写作协作">
    <header><div><span className="eyebrow">CODEX 写作协作</span><h2>{request.mode === "polish" ? "AI 润色" : "请 Codex 帮写"} · {request.fieldTitle}</h2></div><button type="button" className="icon-button" aria-label="关闭写作协作" onClick={clear}><X size={18} /></button></header>
    <p>复制请求后回到当前 Codex 对话粘贴并发送。建议只在这里预览；点击“采用建议”后才写入正文。</p>
    <div className="writing-assist-columns"><label>当前原文<textarea readOnly rows={10} value={request.original || "【待填写】"} /></label><label>Codex 建议稿<textarea rows={10} value={request.suggestion} onChange={(event) => suggest(request.id, event.target.value, "manual")} placeholder="Codex 可通过浏览器协作工具送回建议；也可以把回复粘贴在这里。" /></label></div>
    <details className="writing-assist-prompt"><summary>查看或手动复制完整请求（含填写提示和批注）</summary><textarea readOnly rows={8} value={prompt} /></details>
    {request.mode === "polish" && <div className="writing-assist-review">{safetyIssues.length > 0 && <p role="alert">建议稿未保留：{safetyIssues.join("、")}。请先修正，暂不能采用。</p>}<label><input type="checkbox" disabled={!request.suggestion.trim() || safetyIssues.length > 0} checked={Boolean(checked)} onChange={(event) => setReviewed({ requestId: request.id, suggestion: request.suggestion, checked: event.target.checked })} /> 我已核对事实、单位、政策依据和引用，确认仅调整文字表达。</label></div>}
    <div className="writing-assist-footer"><span>{stale ? "原文已变化，请关闭后重新发起，避免覆盖新内容。" : message?.requestId === request.id ? message.text : "不会自动保存；采用后请点击工作台右上角“保存”。"}</span><div><button type="button" className="ghost-button" onClick={() => void copy()}>复制请求</button><button type="button" className="primary-button" disabled={!request.suggestion.trim() || stale || safetyIssues.length > 0 || (request.mode === "polish" && !checked)} onClick={apply}>采用建议</button></div></div>
  </section></div>;
}
