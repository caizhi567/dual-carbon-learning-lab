"use client";

import { useState } from "react";
import { Plus, Trash2, Upload } from "lucide-react";
import { readPddScan } from "@/src/ccer/source-pdd-scans";
import { enterpriseContent, enterpriseFieldGroups, enterpriseProfileFields, equipmentColumns, evidenceItems, meterColumns } from "@/src/enterprise/template";
import type { CarbonProject, EnterpriseReport } from "@/src/types/project";
import { WritingAssistButtons } from "./writing-assist";

type Props = { project: CarbonProject; update: (fn: (project: CarbonProject) => CarbonProject) => void };

export function EnterpriseReportWorkspace({ project, update }: Props) {
  const [selected, setSelected] = useState("overview");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const content = enterpriseContent(project);
  const group = enterpriseFieldGroups.find((item) => item.id === selected);
  const change = (fn: (content: EnterpriseReport) => EnterpriseReport) => update((current) => ({ ...current, enterpriseReport: fn(enterpriseContent(current)) }));
  const setField = (key: string, value: string) => change((old) => ({ ...old, fields: { ...old.fields, [key]: value } }));
  const setRows = (key: "equipment" | "meters", rows: string[][]) => change((old) => ({ ...old, [key]: rows }));

  async function upload(itemId: string, files: FileList | null) {
    if (!files?.length) return;
    setBusy(itemId); setMessage("");
    try {
      for (const file of Array.from(files)) {
        const scan = await readPddScan(file, itemId);
        change((old) => ({ ...old, evidence: [...old.evidence, { id: scan.id, itemId, name: scan.name, pages: scan.pages }] }));
      }
      setMessage("资料已加入当前项目。请点击右上角“保存”；导出 Word 时扫描页会放在附件。");
    } catch (error) { setMessage(error instanceof Error ? error.message : "上传失败，请检查文件"); }
    finally { setBusy(""); }
  }

  return <div className="source-pdd-layout enterprise-layout">
    <nav className="source-pdd-sections" aria-label="企业报告章节">
      {enterpriseFieldGroups.map((item) => <button type="button" key={item.id} className={selected === item.id ? "active" : ""} onClick={() => setSelected(item.id)}><span>{item.fields.some(([key]) => content.fields[key]?.trim()) ? "●" : "○"}</span>{item.title}</button>)}
      <button type="button" className={selected === "evidence" ? "active" : ""} onClick={() => setSelected("evidence")}><span>{content.evidence.length ? "●" : "○"}</span>资料清单与附件</button>
    </nav>
    <div className="source-pdd-editor">
      {group && <section className="content-card"><header><div><span className="eyebrow">按报告章节逐节填写</span><h2>{group.title}</h2><p>第 3 步“数据录入”和第 4 步“参数与因子”的数据会自动带入本报告；只导出您填写的项目内容，样例企业数据与图片不带入新报告。</p></div></header>
        {selected === "overview" && <div className="form-grid enterprise-fields">
          <label className="field"><span>报告主体／企业名称</span><input value={project.info.client} onChange={(event) => update((current) => ({ ...current, info: { ...current.info, client: event.target.value }, report: { ...current.report, client: event.target.value } }))} placeholder="待填写" /></label>
          <label className="field"><span>核算年度</span><input type="number" value={project.info.year || ""} onChange={(event) => update((current) => ({ ...current, info: { ...current.info, year: Number(event.target.value) } }))} /></label>
          <label className="field wide"><span>核算边界</span><textarea rows={4} value={project.info.boundary} onChange={(event) => update((current) => ({ ...current, info: { ...current.info, boundary: event.target.value } }))} placeholder="待填写" /></label>
          {enterpriseProfileFields.map(([key, label]) => <label className={`field${key === "introduction" ? " wide" : ""}`} key={key}><span>{label}</span>{key === "introduction" ? <textarea rows={5} value={content.fields[key] || ""} onChange={(event) => setField(key, event.target.value)} placeholder="待填写" /> : <input value={content.fields[key] || ""} onChange={(event) => setField(key, event.target.value)} placeholder="待填写" />}</label>)}
        </div>}
        <div className="enterprise-narratives">{group.fields.map(([key, label, hint]) => <div key={key}><label className="field wide"><span>{label}</span><textarea rows={key === "commitment" ? 4 : 6} value={content.fields[key] || ""} onChange={(event) => setField(key, event.target.value)} placeholder="请根据当前企业项目资料填写；草稿中空白显示【待填写】。" /></label><p className="enterprise-hint">{hint}</p><WritingAssistButtons project={project} fieldId={`enterprise:${key}`} fieldTitle={label} value={content.fields[key] || ""} guidance={hint} /></div>)}</div>
        {selected === "execution" && <><EditableTable title="主要用能设备清单" columns={equipmentColumns} rows={content.equipment} onChange={(rows) => setRows("equipment", rows)} /><EditableTable title="能源计量点及测量设备" columns={meterColumns} rows={content.meters} onChange={(rows) => setRows("meters", rows)} /></>}
        {selected === "calculation" && <p className="source-pdd-notice">活动数据、排放因子和核算结果从前面的“数据录入”“参数与因子”步骤自动带入报告；请回到对应步骤修改数值和来源。</p>}
      </section>}
      {selected === "evidence" && <section className="content-card"><header><div><h2>资料收集清单与附件</h2><p>按原资料清单逐项上传 PDF 或图片。PDF 每页转换为图片，正文列证据索引，扫描页排在 Word 附件。</p></div></header>
        <div className="enterprise-evidence-list">{evidenceItems.map((item) => { const files = content.evidence.filter((file) => file.itemId === item.id); return <div key={item.id} className="enterprise-evidence-item"><div><strong>{item.id}. {item.title}</strong><span>{files.length ? `已上传 ${files.length} 份` : "待提供；不适用时可留空并在正文说明"}</span></div><label className="ghost-button small"><Upload size={15} />{busy === item.id ? "处理中…" : "上传 PDF／图片"}<input type="file" accept=".pdf,application/pdf,image/*" multiple hidden disabled={Boolean(busy)} onChange={(event) => { void upload(item.id, event.target.files); event.target.value = ""; }} /></label>{files.map((file) => <div className="source-pdd-scan" key={file.id}><span>{file.name} · {file.pages.length} 页</span><button type="button" className="icon-button danger" aria-label={`删除 ${file.name}`} onClick={() => change((old) => ({ ...old, evidence: old.evidence.filter((entry) => entry.id !== file.id) }))}><Trash2 size={14} /></button></div>)}</div>; })}</div>{message && <p className="source-pdd-notice" role="status">{message}</p>}
      </section>}
    </div>
  </div>;
}

function EditableTable({ title, columns, rows, onChange }: { title: string; columns: string[]; rows: string[][]; onChange: (rows: string[][]) => void }) {
  const shown = rows.length ? rows : [columns.map(() => "")];
  return <div className="source-pdd-table"><div className="source-pdd-table-head"><strong>{title}</strong><span>按样例表格列项填写，可增删行</span></div><div className="table-scroll"><table className="data-table"><thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}<th /></tr></thead><tbody>{shown.map((row, rowIndex) => <tr key={rowIndex}>{columns.map((column, columnIndex) => <td key={column}><input aria-label={`${title}第${rowIndex + 1}行${column}`} value={row[columnIndex] || ""} onChange={(event) => { const next = shown.map((item) => [...item]); next[rowIndex][columnIndex] = event.target.value; onChange(next); }} /></td>)}<td><button type="button" className="icon-button danger" aria-label={`删除${title}第${rowIndex + 1}行`} onClick={() => onChange(shown.filter((_, index) => index !== rowIndex))}><Trash2 size={14} /></button></td></tr>)}</tbody></table></div><button type="button" className="ghost-button small" onClick={() => onChange([...shown, columns.map(() => "")])}><Plus size={15} /> 添加一行</button></div>;
}
