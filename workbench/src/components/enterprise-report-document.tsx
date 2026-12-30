"use client";

import { enterpriseCalculationTables } from "@/src/enterprise/report-data";
import { enterpriseContent, enterpriseFieldGroup, enterpriseProfileFields, equipmentColumns, evidenceItems, meterColumns } from "@/src/enterprise/template";
import type { CarbonProject } from "@/src/types/project";

const pending = "【待填写】";
const show = (value?: string) => value?.trim() || pending;

function ReportFields({ project, groupId }: { project: CarbonProject; groupId: string }) {
  const content = enterpriseContent(project);
  return <>{enterpriseFieldGroup(groupId).fields.map(([key, label]) => <div key={key}><h3>{label}</h3><p>{show(content.fields[key])}</p></div>)}</>;
}

export function EnterpriseReportDocument({ project }: { project: CarbonProject }) {
  const content = enterpriseContent(project);
  const calculation = enterpriseCalculationTables(project);
  const rows = (values: string[][], columns: string[]) => values.filter((row) => row.some((cell) => cell.trim())).length ? values.filter((row) => row.some((cell) => cell.trim())) : [columns.map(() => pending)];
  const table = (columns: string[], values: string[][]) => <table className="report-table"><thead><tr>{columns.map((column, index) => <th key={index}>{column}</th>)}</tr></thead><tbody>{values.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, index) => <td key={index}>{show(cell)}</td>)}</tr>)}</tbody></table>;
  return <article id="report-document" className="report-paper enterprise-report-paper">
    <section className="report-cover"><div className="report-brand">企业温室气体排放核算报告</div><div className="report-rule" /><h1>{show(project.report.title)}</h1><p className="report-subtitle">{show(project.info.client || project.info.name)}</p><dl className="report-meta"><div><dt>报告主体</dt><dd>{show(project.info.client)}</dd></div><div><dt>报告年度</dt><dd>{project.info.year || pending}</dd></div><div><dt>报告期间</dt><dd>{show(content.fields.period)}</dd></div><div><dt>编制单位／人</dt><dd>{show(project.report.compiler)}</dd></div><div><dt>编制日期</dt><dd>{show(project.report.date)}</dd></div></dl></section>
    <section className="report-section"><header><span>01</span><h2>{enterpriseFieldGroup("overview").title}</h2></header><h3>企业基本信息</h3>{table(["项目", "内容", "项目", "内容"], [["单位名称", show(project.info.client), "统一社会信用代码", show(content.fields.creditCode)], ...Array.from({ length: Math.ceil((enterpriseProfileFields.length - 1) / 2) }, (_, index) => { const left = enterpriseProfileFields[index * 2 + 1]; const right = enterpriseProfileFields[index * 2 + 2]; return [left[1], show(content.fields[left[0]] || (left[0] === "address" ? project.info.location : "")), right?.[1] || "—", right ? show(content.fields[right[0]]) : "—"]; })])}{enterpriseFieldGroup("overview").fields.map(([key, label]) => <div key={key}><h3>{label}</h3><p>{show(key === "scope" ? content.fields[key] || project.info.boundary : content.fields[key])}</p></div>)}</section>
    <section className="report-section"><header><span>02</span><h2>{enterpriseFieldGroup("execution").title}</h2></header>{enterpriseFieldGroup("execution").fields.map(([key, label]) => <div key={key}><h3>{label}</h3><p>{show(content.fields[key])}</p>{key === "sources" && table(["排放源类别", "排放源", "排放范围", "证据编号"], project.activities.length ? project.activities.map((item) => [item.category, item.name, `Scope ${item.scope}`, item.evidenceNo || "【待提供】"]) : [[pending, pending, pending, pending]])}{key === "metering" && table(meterColumns, rows(content.meters, meterColumns))}</div>)}<h3>主要用能设备清单</h3>{table(equipmentColumns, rows(content.equipment, equipmentColumns))}</section>
    <section className="report-section"><header><span>03</span><h2>{enterpriseFieldGroup("calculation").title}</h2></header>{enterpriseFieldGroup("calculation").fields.map(([key, label]) => <div key={key}><h3>{label}</h3><p>{show(content.fields[key])}</p>{key === "activitySource" && table(["排放源类别", "排放源", "范围", "活动数据", "排放因子", "因子来源", "证据编号", "排放量"], calculation.activityRows.length ? calculation.activityRows : [Array(8).fill(pending)])}{key === "result" && <><h4>排放量汇总表</h4>{table(["类别", "排放量（tCO2e）"], calculation.summaryRows)}<p>温室气体排放总量：{calculation.total}</p></>}</div>)}{project.report.customConclusion && <div><h3>编制结论</h3><p>{project.report.customConclusion}</p></div>}</section>
    <section className="report-section"><header><span>04</span><h2>{enterpriseFieldGroup("baseline").title}</h2></header><ReportFields project={project} groupId="baseline" /></section>
    <section className="report-section"><header><span>05</span><h2>{enterpriseFieldGroup("quality").title}</h2></header><ReportFields project={project} groupId="quality" /></section>
    <section className="report-section"><header><span>06</span><h2>{enterpriseFieldGroup("assurance").title}</h2></header><ReportFields project={project} groupId="assurance" /></section>
    <section className="report-section"><header><span>07</span><h2>{enterpriseFieldGroup("measures").title}</h2></header><ReportFields project={project} groupId="measures" /></section>
    <section className="report-section"><header><span>08</span><h2>{enterpriseFieldGroup("commitment").title}</h2></header>{enterpriseFieldGroup("commitment").fields.map(([key, label]) => <p key={key}><strong>{label}：</strong>{show(content.fields[key])}</p>)}<p>报告主体（盖章）：{show(project.info.client)}</p></section>
    <section className="report-section"><header><span>附件</span><h2>资料清单与证据附件</h2></header>{table(["序号", "资料名称", "证据文件", "状态"], evidenceItems.map((item) => { const files = content.evidence.filter((file) => file.itemId === item.id); return [item.id, item.title, files.map((file) => file.name).join("；") || "【待提供】", files.length ? "已上传" : "待提供／不适用待说明"]; }))}{evidenceItems.flatMap((item) => content.evidence.filter((file) => file.itemId === item.id).map((file) => <div key={file.id} className="enterprise-annex"><h3>附件 {item.id}：{item.title}</h3><p>{file.name}</p>{file.pages.map((page, index) => <div key={index}><small>第 {index + 1} 页</small><img src={page.dataUrl} alt={`${file.name} 第 ${index + 1} 页`} /></div>)}</div>))}</section>
  </article>;
}
