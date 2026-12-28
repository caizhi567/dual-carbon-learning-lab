"use client";

import { useMemo, useState } from "react";
import { Download, FileText, Plus, Trash2, Upload } from "lucide-react";
import { exportCcerCalculationWorkbook } from "@/src/ccer/excel";
import { numberInput, textInput } from "@/src/ccer/values";
import { buildSourcePddDocxBlob, sourcePddFormalProblems } from "@/src/ccer/source-pdd-docx";
import { readPddScan } from "@/src/ccer/source-pdd-scans";
import { defaultPddRows, pddEvidenceSections, pddSections, sourcePddWordComments, type PddGroup, type PddSection } from "@/src/ccer/source-pdd";
import type { CcerForestryProject } from "@/src/types/ccer-project";
import type { CarbonProject } from "@/src/types/project";
import { download, safeName } from "@/src/reports/data-exchange";
import { ForestryPddForm } from "./forestry-pdd-form";
import { WritingAssistButtons } from "./writing-assist";

type Props = { project: CarbonProject; group: PddGroup | "export"; update: (fn: (project: CarbonProject) => CarbonProject) => void };
type PddContent = NonNullable<CcerForestryProject["sourcePdd"]>;

export function SourcePddWorkspace({ project, group, update }: Props) {
  const sections = useMemo(() => pddSections.filter((section) => section.group === group), [group]);
  const [selected, setSelected] = useState(sections[0]?.id || "");
  if (!project.ccer) return <section className="content-card"><p>项目缺少造林 PDD 数据，请重新导入或创建项目。</p></section>;
  if (group === "export") return <SourcePddExport project={project} />;
  const section = sections.find((item) => item.id === selected) || sections[0];
  if (!section) return null;
  const content = project.ccer.sourcePdd;
  const change = (fn: (content: PddContent) => PddContent) => update((current) => ({ ...current, ccer: { ...current.ccer!, sourcePdd: fn(current.ccer?.sourcePdd || { sections: {}, tables: {}, scans: [] }) } }));
  const rows = content?.tables[section.id] || [];
  const setRows = (next: string[][]) => change((old) => ({ ...old, tables: { ...old.tables, [section.id]: next } }));
  const relatedDataStep: Record<string, number> = { cover: 1, "A.2": 2, "A.3": 3, "A.4": 4, "B.3": 6, "B.6.3": 6, "B.7.2": 5, "C.1": 3, "C.3": 3, "D.1": 8 };
  const setBody = (value: string) => update((current) => {
    const ccer = current.ccer!;
    const nextCcer: CcerForestryProject = { ...ccer, sourcePdd: { ...(ccer.sourcePdd || { sections: {}, tables: {}, scans: [] }), sections: { ...ccer.sourcePdd?.sections, [section.id]: value } } };
    if (section.id === "A.2") nextCcer.location = { ...ccer.location, vectorDataDescription: { text: textInput(value) } };
    return { ...current, ccer: nextCcer };
  });
  const setBaseline = (key: "baseline" | "additionality", value: string) => update((current) => {
    const ccer = current.ccer!;
    return { ...current, ccer: { ...ccer, [key]: { text: textInput(value) }, sourcePdd: { ...(ccer.sourcePdd || { sections: {}, tables: {}, scans: [] }), sections: { ...ccer.sourcePdd?.sections, [`B.5:${key}`]: value } } } };
  });
  const setTimeline = (key: "startDate" | "lifeYears" | "creditingStartDate" | "creditingEndDate" | "creditingYears", value: string) => update((current) => {
    const ccer = current.ccer!;
    return { ...current, ccer: { ...ccer, timeline: { ...ccer.timeline, [key]: key.endsWith("Years") ? numberInput(value) : textInput(value) } } };
  });

  return <div className="source-pdd-layout">
    <nav className="source-pdd-sections" aria-label="本部分章节">{sections.map((item) => {
      const hasText = Boolean(content?.sections[item.id]?.trim() || content?.scans.some((scan) => scan.annex === item.id && scan.pages.length));
      return <button key={item.id} className={item.id === section.id ? "active" : ""} onClick={() => setSelected(item.id)}><span>{hasText ? "●" : "○"}</span>{item.title}</button>;
    })}</nav>
    <div className="source-pdd-editor">
      <div className="content-card"><header><div><span className="eyebrow">按原 Word 顺序填写</span><h2>{section.title}</h2><p>这里填写的正式内容会进入报告。下方“填写大意”和批注只作提示，不导出。</p></div></header>
        {section.id !== "annex-2" && <><label className="field wide"><span>{section.id === "B.5" || section.id === "annex-3" || section.id === "annex-5" ? "文字说明（可选）" : "报告正文"}</span><textarea rows={section.id === "B.5" || section.id === "annex-3" || section.id === "annex-5" ? 4 : 12} value={content?.sections[section.id] || ""} onChange={(event) => setBody(event.target.value)} placeholder="请根据本项目实际情况、来源材料和核算结果填写；留空的草稿会显示【待填写】。" /></label><WritingAssistButtons project={project} fieldId={`pdd:${section.id}`} fieldTitle={section.title} value={content?.sections[section.id] || ""} guidance={[section.hint, ...(sourcePddWordComments[section.id] || []), ...(section.comments || [])].join("\n")} /></>}
        {section.id === "B.5" && <div className="source-pdd-split"><div><label className="field wide"><span>基线情景识别</span><textarea rows={7} value={content?.sections["B.5:baseline"] ?? project.ccer.baseline.text.value ?? ""} onChange={(event) => setBaseline("baseline", event.target.value)} /></label><WritingAssistButtons project={project} fieldId="pdd:B.5:baseline" fieldTitle="B.5 基线情景识别" value={content?.sections["B.5:baseline"] ?? project.ccer.baseline.text.value ?? ""} guidance={section.hint} /></div><div><label className="field wide"><span>额外性论证</span><textarea rows={7} value={content?.sections["B.5:additionality"] ?? project.ccer.additionality.text.value ?? ""} onChange={(event) => setBaseline("additionality", event.target.value)} /></label><WritingAssistButtons project={project} fieldId="pdd:B.5:additionality" fieldTitle="B.5 额外性论证" value={content?.sections["B.5:additionality"] ?? project.ccer.additionality.text.value ?? ""} guidance={section.hint} /></div></div>}
        {section.id === "C.1" && <label className="field"><span>项目开工日期</span><input type="date" value={project.ccer.timeline.startDate.value || ""} onChange={(event) => setTimeline("startDate", event.target.value)} /></label>}
        {section.id === "C.2" && <label className="field"><span>预计项目寿命（年）</span><input type="number" value={project.ccer.timeline.lifeYears.value ?? ""} onChange={(event) => setTimeline("lifeYears", event.target.value)} /></label>}
        {section.id === "C.3" && <div className="form-grid"><label className="field"><span>计入期开始</span><input type="date" value={project.ccer.timeline.creditingStartDate.value || ""} onChange={(event) => setTimeline("creditingStartDate", event.target.value)} /></label><label className="field"><span>计入期结束</span><input type="date" value={project.ccer.timeline.creditingEndDate.value || ""} onChange={(event) => setTimeline("creditingEndDate", event.target.value)} /></label><label className="field"><span>计入期年数</span><input type="number" value={project.ccer.timeline.creditingYears.value ?? ""} onChange={(event) => setTimeline("creditingYears", event.target.value)} /></label></div>}
        {section.columns && <PddEditableTable section={section} rows={rows} setRows={setRows} label={section.id === "annex-3" ? "材料清单（可选；已上传文件可不填）" : section.secondaryColumns ? "碳库选择表" : "表格填写"} />}
        {section.secondaryColumns && <PddEditableTable section={{ ...section, id: `${section.id}:emissions`, columns: section.secondaryColumns }} rows={content?.tables[`${section.id}:emissions`] || []} setRows={(next) => change((old) => ({ ...old, tables: { ...old.tables, [`${section.id}:emissions`]: next } }))} label="温室气体排放源表" />}
        {pddEvidenceSections.has(section.id) && <ScanUploader sectionId={section.id} content={content} change={change} />}
        {section.id === "B.6.4" && project.ccer.excel.annualResults.length > 0 && <p className="source-pdd-notice">已导入 {project.ccer.excel.annualResults.length} 条年度结果；若表格未手填，导出时自动采用这些年度结果。正式版仍检查 Excel 重算状态及 6% 风险率。</p>}
        {section.id === "annex-5" && <button className="ghost-button" onClick={() => void exportCcerCalculationWorkbook(project)}><Download size={16} /> 导出计算工作簿</button>}
      </div>
      <details className="source-pdd-guide"><summary>填写大意与核对提示（点击展开）</summary><h3>填写大意</h3><p>{section.hint}</p>{sourcePddWordComments[section.id]?.length ? <><h3>原 Word 批注原文</h3><ul>{sourcePddWordComments[section.id].map((comment, index) => <li key={index}>{comment}</li>)}</ul></> : null}{section.comments?.length ? <><h3>核对提示</h3><ul>{section.comments.map((comment, index) => <li key={index}>{comment}</li>)}</ul></> : null}</details>
      {relatedDataStep[section.id] && <details className="source-pdd-data"><summary>填写关联的结构化项目数据 / 计算接口</summary><ForestryPddForm project={project} step={relatedDataStep[section.id]} issues={[]} update={update} /></details>}
    </div>
  </div>;
}

function PddEditableTable({ section, rows, setRows, label }: { section: PddSection; rows: string[][]; setRows: (rows: string[][]) => void; label: string }) {
  const columns = section.columns!;
  const defaults = defaultPddRows(section.id);
  const shown = rows.length ? rows : defaults.length ? defaults : [columns.map(() => "")];
  return <div className="source-pdd-table"><div className="source-pdd-table-head"><strong>{label}</strong><span>列名沿用原 Word，可逐行增删</span></div><div className="table-scroll"><table className="data-table"><thead><tr>{columns.map((column, index) => <th key={index}>{column}</th>)}<th /></tr></thead><tbody>{shown.map((row, rowIndex) => <tr key={rowIndex}>{columns.map((_, columnIndex) => <td key={columnIndex}><input value={row[columnIndex] || ""} onChange={(event) => { const next = shown.map((item) => [...item]); next[rowIndex][columnIndex] = event.target.value; setRows(next); }} /></td>)}<td><button className="icon-button danger" aria-label="删除此行" onClick={() => setRows(shown.filter((_, index) => index !== rowIndex))}><Trash2 size={14} /></button></td></tr>)}</tbody></table></div><button className="ghost-button small" onClick={() => setRows([...shown, columns.map(() => "")])}><Plus size={15} /> 添加一行</button></div>;
}

function ScanUploader({ sectionId, content, change }: { sectionId: string; content?: PddContent; change: (fn: (content: PddContent) => PddContent) => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const scans = content?.scans.filter((scan) => scan.annex === sectionId) || [];
  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setMessage("");
    try {
      for (const file of Array.from(files)) {
        const scan = await readPddScan(file, sectionId);
        change((old) => ({ ...old, scans: [...old.scans, scan] }));
      }
      setMessage("扫描页已保存到本地项目，导出 Word 时将按以下顺序插入。请点击页面右上角“保存”。");
    } catch (error) { setMessage(error instanceof Error ? error.message : "上传失败"); }
    finally { setBusy(false); }
  }
  return <div className="source-pdd-scans"><label className="ghost-button"><Upload size={16} />{busy ? "正在处理…" : "上传图片或 PDF 证明材料"}<input hidden disabled={busy} type="file" accept="image/*,.pdf,application/pdf" multiple onChange={(event) => { void add(event.target.files); event.target.value = ""; }} /></label><p>文件仅保存在当前浏览器的项目中；PDF 每页转换为图片，导出时插入本节。A—D 章节仍需填写必要说明。</p>{message && <p>{message}</p>}{scans.map((scan) => <div className="source-pdd-scan" key={scan.id}><FileText size={16} /><span>{scan.name} · {scan.pages.length} 页</span><button className="icon-button danger" aria-label="移除此扫描件" onClick={() => change((old) => ({ ...old, scans: old.scans.filter((item) => item.id !== scan.id) }))}><Trash2 size={15} /></button></div>)}</div>;
}

function SourcePddExport({ project }: { project: CarbonProject }) {
  const [busy, setBusy] = useState<"draft" | "formal" | null>(null);
  const [message, setMessage] = useState("");
  const problems = sourcePddFormalProblems(project);
  const completed = pddSections.filter((section) => project.ccer?.sourcePdd?.sections[section.id]?.trim() || project.ccer?.sourcePdd?.scans.some((scan) => scan.annex === section.id && scan.pages.length)).length;
  async function exportFile(mode: "draft" | "formal") {
    setBusy(mode); setMessage("");
    try {
      const blob = await buildSourcePddDocxBlob(project, mode);
      download(blob, `${safeName(project.info.name)}-造林PDD-${mode === "draft" ? "草稿" : "正式版"}.docx`);
      setMessage("Word 报告已生成。请在下载目录查看。目录可在 Word 中更新域。 ");
    } catch (error) { setMessage(error instanceof Error ? error.message : "导出失败"); }
    finally { setBusy(null); }
  }
  return <div className="source-pdd-export"><section className="content-card"><header><div><h2>直接出报告</h2><p>按封面 → A → B → C → D → 附件 1—6 生成 Word，使用真正的标题一、二、三级样式。</p></div></header><p>已填写正文 {completed} / {pddSections.length} 节。草稿可随时一键导出，空白内容以【待填写】标记；填写大意和批注不会进入报告。</p><div className="source-pdd-export-actions"><button className="primary-button" disabled={busy !== null} onClick={() => void exportFile("draft")}><Download size={18} />{busy === "draft" ? "正在生成…" : "一键导出 Word 草稿"}</button><button className="ghost-button" disabled={problems.length > 0 || busy !== null} onClick={() => void exportFile("formal")}><Download size={18} />{busy === "formal" ? "正在生成…" : "导出正式版 Word"}</button></div>{message && <p className="source-pdd-notice">{message}</p>}</section><section className="content-card"><header><div><h2>正式版检查</h2><p>正式版仍需完整填写、扫描附件和可核查的计算结果。</p></div></header>{problems.length ? <><p>当前有 {problems.length} 项待处理：</p><ul className="source-pdd-problems">{problems.slice(0, 40).map((problem, index) => <li key={index}>{problem}</li>)}{problems.length > 40 && <li>另有 {problems.length - 40} 项，请继续补全基础数据。</li>}</ul></> : <p>正式版检查已通过。</p>}</section></div>;
}
