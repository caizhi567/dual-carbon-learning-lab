"use client";

/* eslint-disable @next/next/no-html-link-for-pages */
import { useEffect, useState } from "react";
import { ArrowRight, Download, ShieldCheck } from "lucide-react";
import { jumpGates, jumpMonths, passedJumpGates, type JumpRecord, type JumpRecords } from "../../lib/jump-plan";
import "./jump-plan.css";

const STORAGE_KEY = "dual-carbon-jump-plan-v1";
function loadRecords(): JumpRecords {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Record<string, unknown>;
    const records: JumpRecords = {};
    for (const month of jumpMonths) {
      const entry = parsed?.[month.id] as Partial<JumpRecord> | undefined;
      const scores = Array.isArray(entry?.scores) ? entry.scores : [];
      records[month.id] = {
        scores: [0, 1, 2].map((index) => [0, 1, 2].includes(scores[index]) ? scores[index] : 0) as JumpRecord["scores"],
        evidence: typeof entry?.evidence === "string" ? entry.evidence : "",
      };
    }
    return records;
  } catch { return {}; }
}

function recordFor(records: JumpRecords, id: string): JumpRecord {
  return records[id] ?? { scores: [0, 0, 0], evidence: "" };
}

export default function JumpPlanPage() {
  const [records, setRecords] = useState<JumpRecords>({});
  const [selected, setSelected] = useState(0);
  const [ready, setReady] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    const now = new Date();
    const id = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const index = jumpMonths.findIndex((month) => month.id === id);
    const timer = window.setTimeout(() => {
      setRecords(loadRecords());
      setSelected(index < 0 ? (id > jumpMonths.at(-1)!.id ? jumpMonths.length - 1 : 0) : index);
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(records)); }
    catch { const timer = window.setTimeout(() => setSaveError(true), 0); return () => window.clearTimeout(timer); }
  }, [ready, records]);

  const month = jumpMonths[selected];
  const current = recordFor(records, month.id);
  const completedMonths = jumpMonths.filter((item) => {
    const record = recordFor(records, item.id);
    return record.scores.every((score) => score === 2) && record.evidence.trim();
  }).length;
  const passedGates = passedJumpGates(records);
  const reviewEligible = passedGates.length === jumpGates.length;

  function updateScore(index: number, score: number) {
    setRecords((previous) => {
      const old = recordFor(previous, month.id);
      const scores = [...old.scores] as JumpRecord["scores"];
      scores[index] = score;
      return { ...previous, [month.id]: { ...old, scores } };
    });
  }

  function updateEvidence(value: string) {
    setRecords((previous) => ({ ...previous, [month.id]: { ...recordFor(previous, month.id), evidence: value } }));
  }

  function exportReview() {
    const lines = ["# 跳跃计划月度评估", "", "自评记录，尚未经第三方或 Codex 核验。请删除客户、地块和合同等敏感信息后再分享。", "", `已完成月份：${completedMonths}/12；投递前门槛：${passedGates.length}/${jumpGates.length}`, ""];
    for (const item of jumpMonths) {
      const record = recordFor(records, item.id);
      lines.push(`## ${item.label} ${item.title}`, `目标成果：${item.deliverable}`);
      item.checks.forEach((check, index) => lines.push(`- ${record.scores[index]}/2 ${check}`));
      lines.push(`脱敏成果与复盘：${record.evidence.trim() || "未填写"}`, "");
    }
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "跳跃计划-月度评估.md";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <main className="site-shell jump-shell">
    <header className="topbar"><a className="brand" href="/"><span>DC</span><strong>双碳学习与实践平台</strong></a><nav aria-label="主要功能"><a href="/">首页</a><a href="/learn">学习中心</a><a href="/workbench">专业工作台</a><a href="/jump-plan" aria-current="page">跳跃计划</a></nav><div className="top-stats">本机保存</div></header>
    <div className="content-width jump-content">
      <section className="jump-heading"><div><p className="eyebrow">NOV 2026 — OCT 2027</p><h1>跳跃计划</h1><p>以造林碳汇 CCER 主导经验为主线，补齐县域核算和重点行业能力，在 2027 年 10 月后争取更好的岗位。</p></div><button className="secondary-button" type="button" disabled={!ready} onClick={exportReview}><Download size={17} /> 导出月度评估</button></section>
      <section className="jump-status" aria-label="计划进度"><div><span>月度交付</span><strong>{completedMonths}<small> / 12</small></strong></div><div><span>投递前门槛</span><strong>{passedGates.length}<small> / {jumpGates.length}</small></strong></div><div className={reviewEligible ? "jump-review-ready" : ""}><span>当前判断</span><strong>{reviewEligible ? "提交人工复核" : "继续积累证据"}</strong></div></section>
      {saveError && <p className="jump-notice" role="status">本机保存失败，请导出当前评估记录。</p>}
      <p className="jump-notice">这里的分数是自评，不等于项目审定结果或薪酬保证。只记脱敏成果；完成门槛后，把导出的评估交给我核验，再检索当时有效的招聘岗位。</p>
      <section className="jump-layout"><div className="jump-table-wrap"><div className="jump-section-title"><h2>12 个月评估表</h2><span>0 未开始 · 1 进行中 · 2 有可复核成果</span></div><table className="jump-table"><thead><tr><th>月份</th><th>主攻方向</th><th>自评分</th><th>成果</th><th><span className="sr-only">查看</span></th></tr></thead><tbody>{jumpMonths.map((item, index) => { const record = recordFor(records, item.id); const score = record.scores.reduce((sum, value) => sum + value, 0); return <tr key={item.id} className={index === selected ? "selected" : ""}><td>{item.label}</td><td><strong>{item.title}</strong><small>{item.focus}</small></td><td>{score} / 6</td><td>{record.evidence.trim() ? "已记录" : "待记录"}</td><td><button type="button" aria-label={`查看 ${item.label} 评估`} onClick={() => setSelected(index)}><ArrowRight size={16} /></button></td></tr>; })}</tbody></table></div>
      <section className="jump-month" aria-labelledby="jump-month-title"><div className="jump-month-head"><span>{month.label} · 第 {selected + 1} 月</span><h2 id="jump-month-title">{month.title}</h2><p>{month.focus} · 本月成果：{month.deliverable}</p></div><div className="jump-month-links"><a href={`/learn?course=${month.course}#mooc-course`}>学习第 {month.course} 章 <ArrowRight size={14} /></a><a href={month.workbench}>打开对应工作台 <ArrowRight size={14} /></a></div><div className="jump-checks">{month.checks.map((check, index) => <label key={check}><span>{index + 1}. {check}</span><select value={current.scores[index]} onChange={(event) => updateScore(index, Number(event.target.value))} aria-label={`${month.label} 第 ${index + 1} 项评分`}><option value={0}>0 未开始</option><option value={1}>1 进行中</option><option value={2}>2 有成果</option></select></label>)}</div><label className="jump-evidence">脱敏成果、复核意见与下月改进<textarea value={current.evidence} onChange={(event) => updateEvidence(event.target.value)} rows={5} placeholder="例如：完成方法学条款对照表；内部复核发现 2 项资料缺口，下一步补证。" /></label></section></section>
      <section className="jump-gates"><div className="jump-section-title"><h2>投递前门槛</h2><span>需有相应月度评分和脱敏成果记录</span></div><div>{jumpGates.map((gate) => { const passed = passedGates.includes(gate); return <p key={`${gate.month}-${gate.check}`} className={passed ? "passed" : ""}><ShieldCheck size={17} /><span>{gate.label}</span><small>{passed ? "自评已达到" : "待完成"}</small></p>; })}</div></section>
      <section className="jump-sources"><h2>工作依据</h2><a href="https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202610/t20261010_1175960.html" target="_blank" rel="noreferrer">造林碳汇 CCER V02 ↗</a><a href="https://www.mee.gov.cn/xxgk2018/xxgk/xxgk05/202601/W020260104720924663816.pdf" target="_blank" rel="noreferrer">省级温室气体清单编制指南（县域项目需核实适用口径）↗</a><a href="https://www.mee.gov.cn/xxgk2018/xxgk/xxgk03/202503/W020250326367625819894.pdf" target="_blank" rel="noreferrer">全国碳市场重点行业扩围方案 ↗</a></section>
    </div>
  </main>;
}
