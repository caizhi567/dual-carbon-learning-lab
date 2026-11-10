"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Download, Plus, Save, Upload } from "lucide-react";
import { loadDiagnoses, saveDiagnosis } from "@/src/database/db";
import { createDiagnosis, diagnosisDimensions, diagnosisSummary, type Diagnosis, type DiagnosisFinding, type DiagnosisLevel } from "@/src/diagnosis/model";
import { buildDiagnosisDocx } from "@/src/diagnosis/report";
import { download, safeName } from "@/src/reports/data-exchange";
import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.mjs?url";

type Candidate = { text: string; source: string };
const levels: Array<{ value: DiagnosisLevel; label: string }> = [
  { value: "unknown", label: "待确认" }, { value: "absent", label: "明确未建立" },
  { value: "planned", label: "有计划或制度" }, { value: "implemented", label: "已实施并有证据" },
];

async function readPdfCandidates(file: File): Promise<Record<string, Candidate>> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const found: Record<string, Candidate> = {};
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const text = content.items.map((item) => "str" in item ? item.str : "").join(" ").replace(/\s+/g, " ");
    for (const dimension of diagnosisDimensions) {
      if (found[dimension.id]) continue;
      const at = dimension.keywords.map((keyword) => text.indexOf(keyword)).find((index) => index >= 0);
      if (at !== undefined) found[dimension.id] = { text: text.slice(Math.max(0, at - 60), Math.min(text.length, at + 180)), source: `${file.name}，PDF 第 ${pageNumber} 页` };
    }
    page.cleanup();
  }
  return found;
}

export function DiagnosisBoard({ onBack }: { onBack: () => void }) {
  const [list, setList] = useState<Diagnosis[]>([]);
  const [current, setCurrent] = useState<Diagnosis | null>(null);
  const [candidates, setCandidates] = useState<Record<string, Candidate>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { void loadDiagnoses().then(setList); }, []);

  async function save() {
    if (!current) return;
    await saveDiagnosis(current);
    setList((items) => [current, ...items.filter((item) => item.id !== current.id)]);
    setMessage("已保存到当前浏览器");
  }
  function change(patch: Partial<Diagnosis>) {
    setCurrent((item) => item && { ...item, ...patch, updatedAt: new Date().toISOString() });
    setMessage("有未保存的修改");
  }
  function changeFinding(id: string, patch: Partial<DiagnosisFinding>) {
    if (!current) return;
    change({ findings: { ...current.findings, [id]: { ...current.findings[id], ...patch } } });
  }
  async function open(item: Diagnosis) {
    if (current) await saveDiagnosis(current);
    setCurrent(structuredClone(item));
    setCandidates({});
    setMessage("");
  }
  async function add() {
    if (current) await saveDiagnosis(current);
    const item = createDiagnosis();
    await saveDiagnosis(item);
    setList((items) => [item, ...items.filter((existing) => existing.id !== item.id)]);
    setCurrent(item);
    setCandidates({});
    setMessage("");
  }
  async function upload(file?: File) {
    if (!file) return;
    try {
      setBusy(true);
      const matches = await readPdfCandidates(file);
      setCandidates(matches);
      setMessage(Object.keys(matches).length ? `从 ${file.name} 提取了 ${Object.keys(matches).length} 条候选片段；请逐条核对，系统不会自动评分。` : "未提取到可匹配文字；扫描版 PDF 需先做 OCR，或手工填写依据。");
    } catch (error) { setMessage(`PDF 读取失败：${error instanceof Error ? error.message : "未知错误"}`); }
    finally { setBusy(false); }
  }
  async function exportReport() {
    if (!current) return;
    try {
      setBusy(true);
      await save();
      download(await buildDiagnosisDocx(current), `${safeName(current.company || "企业")}_碳管理诊断初稿.docx`);
    } catch { setMessage("Word 导出失败，请重试。"); }
    finally { setBusy(false); }
  }
  const summary = current && diagnosisSummary(current);
  return <main className="dashboard-shell diagnosis-shell">
    <header className="dashboard-header"><div className="brand-lockup"><strong>企业碳管理诊断</strong><small>工作台自定义八维评估</small></div><button className="ghost-button" onClick={async () => { if (current) await saveDiagnosis(current); onBack(); }}><ArrowLeft size={16} /> 返回项目中心</button></header>
    {!current ? <section className="diagnosis-home"><span className="eyebrow">ENTERPRISE DIAGNOSIS</span><h1>先看管理能力，再排改进次序</h1><p>记录八个维度的现状、证据和行动建议。未知与未建立分开；全部有依据后才显示综合分。本诊断不替代专业尽调。</p><button className="primary-button" onClick={() => void add()}><Plus size={17} /> 新建诊断</button><div className="diagnosis-list">{list.map((item) => <button key={item.id} onClick={() => void open(item)}><strong>{item.company || "未命名企业"}</strong><span>{item.year || "年度待填"} · {diagnosisSummary(item).assessed}/8 项已评估</span></button>)}</div></section> : <div className="diagnosis-content">
      <div className="diagnosis-top"><div><span className="eyebrow">DIAGNOSIS DRAFT</span><h1>{current.company || "未命名企业"}</h1><p>采用工作台自定义维度；不是中创碳投 SMART-ABC 官方评分。</p></div><button className="ghost-button" onClick={() => { void saveDiagnosis(current).then(() => { setList((items) => [current, ...items.filter((item) => item.id !== current.id)]); setCurrent(null); }); }}><ArrowLeft size={15} /> 诊断列表</button></div>
      <section className="content-card diagnosis-overview"><header><div><h2>基本信息与材料</h2><p>PDF 仅在当前浏览器解析；候选片段需人工核对后才可采用。</p></div></header><div className="diagnosis-fields"><label>企业名称<input value={current.company} onChange={(e) => change({ company: e.target.value })} placeholder="填写企业全称" /></label><label>诊断年度<input value={current.year} onChange={(e) => change({ year: e.target.value })} placeholder="例如 2026" /></label><label className="diagnosis-upload"><Upload size={16} /> {busy ? "读取中…" : "读取年度报告 PDF"}<input type="file" accept=".pdf,application/pdf" disabled={busy} onChange={(e) => void upload(e.target.files?.[0])} /></label></div><div className="diagnosis-summary"><strong>{summary?.assessed}/8</strong><span>有依据评估</span><strong>{summary?.score === null ? "待确认" : `${summary?.score} 分`}</strong><span>综合分</span><strong>{summary?.gaps.length}</strong><span>已识别改进项</span></div><p className="diagnosis-note">评分口径：明确未建立 0、有计划或制度 1、已实施并有证据 2；缺少依据或来源的项目仍属待确认，八项齐备后才计算百分制分数。</p></section>
      <div className="diagnosis-items">{diagnosisDimensions.map((dimension, index) => {
        const finding = current.findings[dimension.id];
        const candidate = candidates[dimension.id];
        return <section className="content-card diagnosis-item" key={dimension.id}><header><div><h2>{index + 1}. {dimension.label}</h2><p>{dimension.hint}</p></div><select value={finding.level} onChange={(e) => changeFinding(dimension.id, { level: e.target.value as DiagnosisLevel })}>{levels.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}</select></header>{candidate && <div className="diagnosis-candidate"><strong>报告候选片段 · {candidate.source}</strong><p>{candidate.text}</p><button className="ghost-button small" onClick={() => changeFinding(dimension.id, { evidence: candidate.text, source: candidate.source })}>采纳为待核对依据</button></div>}<div className="diagnosis-fields"><label>判断依据<textarea value={finding.evidence} onChange={(e) => changeFinding(dimension.id, { evidence: e.target.value })} placeholder="写明已核实的事实；无资料请留空" /></label><label>来源与定位<input value={finding.source} onChange={(e) => changeFinding(dimension.id, { source: e.target.value })} placeholder="文件名、页码、台账编号或访谈记录" /></label><label>下一步行动<input value={finding.action} onChange={(e) => changeFinding(dimension.id, { action: e.target.value })} placeholder="责任人、补证或改进动作" /></label></div></section>;
      })}</div><footer className="diagnosis-footer"><span>{message || "修改后请保存；报告为内部讨论初稿。"}</span><button className="ghost-button" onClick={() => void save()}><Save size={16} /> 保存</button><button className="primary-button" disabled={busy} onClick={() => void exportReport()}><Download size={16} /> 导出 Word 初稿</button></footer>
    </div>}
  </main>;
}
