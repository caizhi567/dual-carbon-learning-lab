"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Download, Save, Sparkles, Upload } from "lucide-react";
import { loadMethodologyGuides, saveMethodologyGuide } from "@/src/database/db";
import { download, safeName } from "@/src/reports/data-exchange";
import { buildMethodologyDocx } from "@/src/methodology/docx";
import { analysisSummary, createMethodologyGuide, isMethodologyRequestCurrent, methodologyPrompt, useMethodologyAnalysis, type MethodologyGuide } from "@/src/methodology/guide";
import { readMethodologyPdf } from "@/src/methodology/pdf";

export function MethodologyBoard({ onBack, embedded = false }: { onBack?: () => void; embedded?: boolean }) {
  const [list, setList] = useState<MethodologyGuide[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const guide = useMethodologyAnalysis((state) => state.guide);
  const request = useMethodologyAnalysis((state) => state.request);
  const setGuide = useMethodologyAnalysis((state) => state.setGuide);
  const prepare = useMethodologyAnalysis((state) => state.prepare);
  const suggest = useMethodologyAnalysis((state) => state.suggest);
  const clearRequest = useMethodologyAnalysis((state) => state.clearRequest);

  useEffect(() => { void loadMethodologyGuides().then(setList); }, []);

  function change(patch: Partial<MethodologyGuide>) {
    if (!guide) return;
    setGuide({ ...guide, ...patch, updatedAt: new Date().toISOString() });
    setMessage("有未保存的修改");
  }

  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setMessage("正在读取方法学…");
    try {
      const pages = await readMethodologyPdf(file, setMessage);
      const next = createMethodologyGuide(file.name, pages, file);
      await saveMethodologyGuide(next);
      setGuide(next);
      setList((items) => [next, ...items.filter((item) => item.id !== next.id)]);
      const summary = analysisSummary(next);
      setMessage(`已读取 ${summary.pages} 页，其中 ${summary.ocr} 页经 OCR 识别。请核对原文后让 Codex 生成指南。`);
    } catch (error) { setMessage(`读取失败：${error instanceof Error ? error.message : "未知错误"}`); }
    finally { setBusy(false); }
  }

  async function save() {
    if (!guide) return;
    try {
      await saveMethodologyGuide(guide);
      setList((items) => [guide, ...items.filter((item) => item.id !== guide.id)]);
      setMessage("已保存到当前浏览器");
    } catch { setMessage("保存失败，请重试"); }
  }

  async function exportWord() {
    if (!guide?.draft.trim()) return;
    try {
      setBusy(true);
      download(await buildMethodologyDocx(guide), `${safeName(guide.title || "方法学")}_分析指南.docx`);
      setMessage("Word 已导出；当前修改如需保留，请另点“保存”。");
    } catch { setMessage("Word 导出失败，请重试"); }
    finally { setBusy(false); }
  }

  async function copyPrompt() {
    if (!guide) return;
    try { await navigator.clipboard.writeText(methodologyPrompt(guide, true)); setMessage("完整请求和逐页文字已复制，可粘贴给 Codex。扫描页请同时提供原 PDF 核对。"); }
    catch { setMessage("复制失败，请使用下方文本框手动复制。"); }
  }

  const current = request && isMethodologyRequestCurrent(request, guide);
  const summary = guide && analysisSummary(guide);
  const body = <div className="methodology-content">
    <section className="content-card methodology-intro"><span className="eyebrow">METHODOLOGY GUIDE</span><h1>上传方法学，形成可核对的编制指南</h1><p>沿用你提供的造林 PDD 填写示例的“填写内容／填写大意”方式。新方法学的条件、公式、参数和监测要求均以本次文件为准；OCR 和 Codex 建议需要回看原页后采用。</p><p>操作顺序：上传 PDF → 准备分析请求 → 在当前对话告诉 Codex“分析当前方法学” → 预览、采用、保存并导出 Word。</p><label className="primary-button methodology-upload"><Upload size={16} /> {busy ? "读取中…" : "上传方法学 PDF"}<input type="file" accept=".pdf,application/pdf" disabled={busy} onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ""; }} /></label><span className="methodology-message" role="status">{message}</span></section>
      {!guide ? <section className="content-card"><h2>已保存的分析指南</h2><div className="methodology-list">{list.map((item) => <button key={item.id} type="button" onClick={() => { setGuide(structuredClone(item)); setMessage(""); }}><strong>{item.title}</strong><span>{item.sourcePages.length} 页 · {item.draft.trim() ? "已有指南" : "待分析"}</span></button>)}{!list.length && <p>上传第一份方法学后，原文和指南会保存在当前浏览器。</p>}</div></section> : <>
        <section className="content-card methodology-overview"><div className="methodology-row"><div><h2>当前方法学</h2><p>{guide.sourceFile} · {summary?.pages} 页 · {summary?.ocr} 页 OCR · {summary?.usable} 页有可读文字</p></div><div className="methodology-actions">{guide.sourcePdf && <button type="button" className="ghost-button" onClick={() => download(guide.sourcePdf!, guide.sourceFile)}>下载原 PDF</button>}<button type="button" className="ghost-button" onClick={() => { setGuide(null); setMessage(""); }}>查看已保存指南</button></div></div><label>指南名称<input value={guide.title} onChange={(event) => change({ title: event.target.value })} /></label><p>OCR 文字仅是候选依据。公式、表格、上标、下标和扫描模糊处，应与原 PDF 页面逐项核对。</p><details><summary>查看及修正逐页提取文字</summary><div className="methodology-pages">{guide.sourcePages.map((page, index) => <label key={page.number}>PDF 第 {page.number} 页 · {page.extraction === "ocr" ? "OCR" : page.extraction === "text" ? "文本层" : "未提取"}<textarea value={page.text} onChange={(event) => change({ sourcePages: guide.sourcePages.map((item, itemIndex) => itemIndex === index ? { ...item, text: event.target.value } : item) })} /></label>)}</div></details></section>
        <section className="content-card methodology-editor"><div className="methodology-row"><div><h2>分析指南正文</h2><p>可直接修改；采用 Codex 建议后仍需单独保存。</p></div><div className="methodology-actions"><button className="ghost-button" type="button" onClick={() => { prepare(guide); setMessage("分析请求已准备。在当前对话告诉 Codex“分析当前方法学”，它可逐页读取并提交预览稿；也可复制请求使用。"); }}><Sparkles size={16} /> 准备 Codex 分析</button><button className="ghost-button" type="button" onClick={() => void save()}><Save size={16} /> 保存</button><button className="primary-button" type="button" disabled={!guide.draft.trim() || busy} onClick={() => void exportWord()}><Download size={16} /> 导出 Word</button></div></div><textarea aria-label="方法学分析指南正文" value={guide.draft} onChange={(event) => change({ draft: event.target.value })} placeholder="准备请求后，在当前对话告诉 Codex“分析当前方法学”；也可直接编写指南。所有项目专属信息请保留【待填写】。" /></section>
        {request && <section className="content-card methodology-suggestion"><div className="methodology-row"><div><h2>Codex 建议稿预览</h2><p>{current ? "建议稿不会自动覆盖正文。" : "原文或指南已变化，请重新发起分析请求。"}</p></div><button className="ghost-button" type="button" onClick={clearRequest}>关闭</button></div><div className="methodology-actions"><button className="ghost-button" type="button" onClick={() => void copyPrompt()}>复制完整请求</button><button className="primary-button" type="button" disabled={!current || !request.suggestion.trim()} onClick={() => { if (!current) return; change({ draft: request.suggestion }); clearRequest(); setMessage("已采用建议，尚未保存；请核对原页后点击保存。"); }}>采用建议</button></div><details><summary>查看请求内容</summary><textarea readOnly value={methodologyPrompt(guide, true)} /></details><label>建议稿<textarea value={request.suggestion} onChange={(event) => suggest(request.id, event.target.value)} placeholder="Codex 可通过浏览器协作提交；也可以把回复粘贴在这里。" /></label></section>}
      </>}
  </div>;
  if (embedded) return <div className="methodology-shell methodology-embedded">{body}</div>;
  return <main className="dashboard-shell methodology-shell">
    <header className="dashboard-header"><div className="brand-lockup"><strong>方法学分析指南</strong><small>原文依据 · 编制提示 · 可编辑 Word</small></div><button className="ghost-button" onClick={onBack}><ArrowLeft size={16} /> 返回工作台</button></header>
    {body}
  </main>;
}
