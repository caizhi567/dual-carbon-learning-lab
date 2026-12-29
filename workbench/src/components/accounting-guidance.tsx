"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { regionalLearningSteps } from "@/src/accounting/learning-steps";
import { regionalChecklists } from "@/src/accounting/checklist-details";
import { caseFields, emptyCaseDraft, type CaseDraft, type CaseStepNotes } from "@/src/accounting/case-template";
import { OrgGhgGuide } from "./org-ghg-guide";

type Mode = "regional" | "organization";

function stepUrl(step?: string) {
  const query = new URLSearchParams({ learn: "regional" });
  if (step) query.set("step", step);
  return `index.html?${query.toString()}`;
}

export function AccountingGuidance({ mode, onBack, onHome }: { mode: Mode; onBack: () => void; onHome: () => void }) {
  if (mode === "organization") return <OrgGhgGuide onBack={onBack} onHome={onHome} />;
  return <RegionalGuidance onBack={onBack} onHome={onHome} />;
}

function RegionalGuidance({ onBack, onHome }: { onBack: () => void; onHome: () => void }) {
  const [selectedId, setSelectedId] = useState("boundary");
  const [copied, setCopied] = useState(false);
  const [caseDraft, setCaseDraft] = useState<CaseDraft>(emptyCaseDraft);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setSelectedId(regionalLearningSteps.find((step) => step.id === params.get("step"))?.id ?? regionalLearningSteps[0].id);
  }, []);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("carbon-case-template:regional") || "null");
      setCaseDraft(saved && typeof saved === "object" && saved.steps && typeof saved.steps === "object" ? saved as CaseDraft : emptyCaseDraft());
    } catch { setCaseDraft(emptyCaseDraft()); }
  }, []);

  const steps = regionalLearningSteps;
  const selected = steps.find((step) => step.id === selectedId) ?? steps[0];
  const selectedIndex = steps.indexOf(selected);
  const checklist = regionalChecklists[selected.id];
  const caseStep = caseDraft.steps[selected.id] || { data: "", method: "", process: "", finding: "", evidence: "" };

  function saveDraft(next: CaseDraft) {
    setCaseDraft(next);
    localStorage.setItem("carbon-case-template:regional", JSON.stringify(next));
  }

  function updateStep(key: keyof CaseStepNotes, value: string) {
    saveDraft({ ...caseDraft, steps: { ...caseDraft.steps, [selected.id]: { ...caseStep, [key]: value } } });
  }

  function navigate(stepId: string) {
    setSelectedId(stepId);
    setCopied(false);
    window.history.replaceState(null, "", stepUrl(stepId));
  }

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
  }

  return <main className="library-shell">
    <header className="dashboard-header"><strong>区域温室气体清单学习清单</strong><nav><button className="ghost-button" onClick={onBack}><ArrowLeft size={16} /> 返回上一级</button><button className="ghost-button" onClick={onHome}>返回项目中心</button></nav></header>
    <div className="library-content accounting-guide">
      <span className="eyebrow">STEP-BY-STEP · OFFICIAL SOURCES</span>
      <h1>区域温室气体清单：9 步</h1>
      <p>按顺序点开每一步，了解要做什么、得到什么。每个指标都可打开对应的官方依据；这里暂不自动计算。</p>
      <p className="accounting-route-note">以《省级温室气体清单编制指南（2025年版）》为学习框架；市县级清单还需核对当地适用要求。</p>
      <p className="accounting-source-note">原创案例分析模板参考<a href="https://www.icourse163.org/course/NWU-1485329164" target="_blank" rel="noopener noreferrer">西北大学《碳资产管理与核算》公开课程</a>的核算对象框架，并结合下方官方依据编排；不收录《碳资产管理》书中未核实的案例内容。</p>
      <div className="accounting-learning-layout">
        <nav className="accounting-step-list" aria-label="区域编制步骤">
          {steps.map((step, index) => <a key={step.id} href={stepUrl(step.id)} aria-current={selected.id === step.id ? "step" : undefined} className={selected.id === step.id ? "selected" : ""} onClick={(event) => { event.preventDefault(); navigate(step.id); }}><span>{String(index + 1).padStart(2, "0")}</span><span><strong>{step.title}</strong><small>{step.summary}</small></span></a>)}
        </nav>
        <section className="card accounting-step-detail" aria-live="polite">
          <span className="eyebrow">第 {selectedIndex + 1} / {steps.length} 步</span>
          <h2>{selected.title}</h2>
          <p>{selected.summary}</p>
          <h3>这一步要做什么</h3><p>{selected.action}</p>
          <h3>完成后得到什么</h3><p>{selected.output}</p>
          <details className="flow-detail flow-detail-card">
            <summary>查看准备资料及逐项核对清单（{checklist.prepare.length + checklist.check.length} 项）</summary>
            <h3>准备资料</h3>
            <ul className="accounting-worklist">{checklist.prepare.map((item) => <li key={item}>{item}</li>)}</ul>
            <h3>逐项核对</h3>
            <ul className="accounting-worklist">{checklist.check.map((item) => <li key={item}>{item}</li>)}</ul>
          </details>
          <details className="flow-detail flow-detail-card accounting-case-fold">
            <summary>展开案例分析填写模板（可选练习，自动保存在本机）</summary>
          <section className="accounting-case-form" aria-label="案例分析填写模板">
            <h3>案例分析填写模板</h3>
            <p>按当前步骤填写练习稿，内容自动保存在当前浏览器；正式报告仍在项目工作台中编写。</p>
            <div className="accounting-case-meta">
              <label>案例名称<input value={caseDraft.name} onChange={(event) => saveDraft({ ...caseDraft, name: event.target.value })} placeholder="例如：某地区某年度清单／某企业年度盘查" /></label>
              <label>核算年度<input value={caseDraft.year} onChange={(event) => saveDraft({ ...caseDraft, year: event.target.value })} placeholder="待填写" /></label>
              <label>核算对象与边界<input value={caseDraft.boundary} onChange={(event) => saveDraft({ ...caseDraft, boundary: event.target.value })} placeholder="行政区域或组织、设施边界" /></label>
            </div>
            {caseFields.map((field) => <label className="accounting-case-field" key={field.key}><span>{field.label}</span><small>{field.hint}</small><textarea rows={3} value={caseStep[field.key]} onChange={(event) => updateStep(field.key, event.target.value)} placeholder="待填写" /></label>)}
          </section>
          </details>
          <details className="flow-detail flow-detail-card">
            <summary>查看每一步的官方依据来源（{selected.indicators.length} 项）</summary>
            <ul className="accounting-indicators">{selected.indicators.map((item) => <li key={item.label}><a href={item.url} target="_blank" rel="noopener noreferrer"><span><strong>{item.label}</strong><small>{item.source}</small></span><ExternalLink size={16} aria-hidden="true" /></a></li>)}</ul>
          </details>
          <div className="accounting-detail-actions"><button type="button" className="ghost-button small" onClick={() => void copyLink()}>{copied ? "已复制当前步骤链接" : "复制当前步骤链接"}</button>{selectedIndex < steps.length - 1 && <button type="button" className="primary-button small" onClick={() => navigate(steps[selectedIndex + 1].id)}>下一步</button>}</div>
        </section>
      </div>
      <p className="accounting-source-note">指标链接定位至生态环境部指南 PDF 页码。来源、版本与适用范围以正式编制时现行要求为准。</p>
    </div>
  </main>;
}
