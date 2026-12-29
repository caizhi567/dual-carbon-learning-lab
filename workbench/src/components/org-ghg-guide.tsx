"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import {
  ghgBoundary,
  ghgDataNote,
  ghgDataTiers,
  ghgGuideSteps,
  ghgMethods,
  ghgMethodsNote,
  ghgProcedureSource,
  ghgScopeNote,
  ghgScopeNoteMain,
  ghgScopes,
  ghgTasks,
} from "@/src/accounting/ghg-guide";

function stepUrl(step?: string) {
  const query = new URLSearchParams({ learn: "organization" });
  if (step) query.set("step", step);
  return `index.html?${query.toString()}`;
}

export function OrgGhgGuide({ onBack, onHome }: { onBack: () => void; onHome: () => void }) {
  const [selectedId, setSelectedId] = useState(ghgGuideSteps[0].id);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("step");
    if (ghgGuideSteps.some((step) => step.id === requested)) setSelectedId(requested as string);
  }, []);

  const selectedIndex = Math.max(0, ghgGuideSteps.findIndex((step) => step.id === selectedId));
  const selected = ghgGuideSteps[selectedIndex];

  function go(stepId: string) {
    setSelectedId(stepId);
    window.history.replaceState(null, "", stepUrl(stepId));
  }

  return <main className="library-shell">
    <header className="dashboard-header">
      <strong>企业温室气体核算指南</strong>
      <nav>
        <button className="ghost-button" onClick={onBack}><ArrowLeft size={16} /> 返回上一级</button>
        <button className="ghost-button" onClick={onHome}>返回项目中心</button>
      </nav>
    </header>
    <div className="library-content ghg-guide">
      <span className="eyebrow">STEP-BY-STEP · 组织碳核算</span>
      <h1>企业温室气体核算指南</h1>
      <p className="ghg-route">按组织碳核算工作程序梳理：<strong>定边界 → 两层核算 → 算量 → 报告</strong>，数据质量管理从头贯到尾。</p>
      <div className="ghg-flow">
        <nav className="ghg-rail" aria-label="企业温室气体核算指南步骤">
          <span className="ghg-rail-label">核算指南 · {ghgGuideSteps.length} 步</span>
          {ghgGuideSteps.map((step, index) => <button key={step.id} type="button" aria-current={selected.id === step.id ? "step" : undefined} className={selected.id === step.id ? "active" : ""} onClick={() => go(step.id)}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <span><strong>{step.nav}</strong><small>{step.navHint}</small></span>
          </button>)}
          <p className="ghg-rail-note">内容整理自《碳配额管理一本通》第 107–112 页「09 · 组织碳核算」。</p>
        </nav>
        <section className="ghg-main" aria-live="polite">
          <div className="ghg-step-head">
            <span className="eyebrow">第 {selectedIndex + 1} / {ghgGuideSteps.length} 步</span>
            <h2>{selected.title}</h2>
            <p>{selected.lead}</p>
          </div>
          {selected.id === "procedure" && <ProcedureSection />}
          {selected.id === "tasks" && <TasksSection />}
          {selected.id === "boundary" && <BoundarySection />}
          {selected.id === "scope" && <ScopeSection />}
          {selected.id === "data" && <DataSection />}
          {selected.id === "methods" && <MethodsSection />}
          <div className="ghg-step-foot">
            <button type="button" className="ghost-button small" disabled={selectedIndex === 0} onClick={() => go(ghgGuideSteps[selectedIndex - 1].id)}>上一步</button>
            <span>{selectedIndex + 1} / {ghgGuideSteps.length}</span>
            <button type="button" className="primary-button small" disabled={selectedIndex === ghgGuideSteps.length - 1} onClick={() => go(ghgGuideSteps[selectedIndex + 1].id)}>下一步 <ChevronRight size={14} /></button>
          </div>
        </section>
      </div>
      <p className="accounting-source-note">依据《碳配额管理一本通》第 107–112 页「09 · 组织碳核算」整理；具体行业的核算边界、排放源和数据要求以现行行业核算指南及补充数据表为准。</p>
    </div>
  </main>;
}

function ProcedureSection() {
  return <>
    <div className="ghg-proc">
      <div className="ghg-proc-flow">
        <div className="ghg-proc-node start">核算边界和排放源确定</div>
        <span className="ghg-proc-arrow" aria-hidden="true">↓</span>
        <div className="ghg-proc-parallel">
          <div className="ghg-proc-node">企业层级排放核算</div>
          <div className="ghg-proc-node">工序层级排放核算</div>
          <div className="ghg-proc-node">生产数据信息获取</div>
        </div>
        <span className="ghg-proc-arrow" aria-hidden="true">↓</span>
        <div className="ghg-proc-node">排放量计算</div>
        <span className="ghg-proc-arrow" aria-hidden="true">↓</span>
        <div className="ghg-proc-node end">定期报告</div>
      </div>
      <div className="ghg-proc-side"><strong>数据质量管理</strong><span>贯穿全过程</span></div>
    </div>
    <details className="flow-detail">
      <summary>查看原课件原文</summary>
      <p>{ghgProcedureSource}</p>
    </details>
  </>;
}

function TasksSection() {
  return <div className="ghg-task-grid">
    {ghgTasks.map((task) => <article key={task.key} className="ghg-task">
      <span className="ghg-task-key">{task.key})</span>
      <div><strong>{task.title}</strong><p>{task.desc}</p></div>
    </article>)}
  </div>;
}

function BoundarySection() {
  return <div className="ghg-two">
    <article className="ghg-panel">
      <span className="ghg-panel-tag">企业层级</span>
      <h3>{ghgBoundary.enterprise.title}</h3>
      {ghgBoundary.enterprise.points.map((point) => <p key={point}>{point}</p>)}
      <details className="flow-detail">
        <summary>辅助生产系统、附属生产系统包括哪些（详细说明）</summary>
        <dl className="ghg-dl">{ghgBoundary.enterprise.aux.map((item) => <div key={item.label}><dt>{item.label}</dt><dd>{item.text}</dd></div>)}</dl>
      </details>
    </article>
    <article className="ghg-panel">
      <span className="ghg-panel-tag alt">工序层级</span>
      <h3>{ghgBoundary.process.title}</h3>
      {ghgBoundary.process.points.map((point) => <p key={point}>{point}</p>)}
    </article>
  </div>;
}

function ScopeSection() {
  return <>
    <div className="ghg-scope-grid">
      {ghgScopes.map((item) => <article key={item.scope} className="ghg-scope">
        <div className="ghg-scope-head"><span className="ghg-scope-badge">{item.scope}</span><span className="ghg-scope-kind">{item.name} · {item.kind}</span></div>
        <strong>{item.tagline}</strong>
        <p>{item.desc}</p>
      </article>)}
    </div>
    <p className="ghg-note">{ghgScopeNoteMain}</p>
    <details className="flow-detail">
      <summary>查看范围一、二、三的划分说明（详细说明）</summary>
      <p>{ghgScopeNote}</p>
    </details>
  </>;
}

function DataSection() {
  return <>
    <p className="ghg-ladder">计量值 <i>＞</i> 检测值 <i>＞</i> 缺省值</p>
    <div className="ghg-tier-grid">
      {ghgDataTiers.map((tier, index) => <article key={tier.name} className={`ghg-tier${index === 0 ? " top" : ""}`}>
        <span className="ghg-tier-rank">{tier.rank}</span>
        <span className="ghg-tier-tag">{tier.tagline}</span>
        <h3>{tier.name}</h3>
        <p>{tier.desc}</p>
      </article>)}
    </div>
    <p className="ghg-note">课件原话：{ghgDataNote}</p>
  </>;
}

function MethodsSection() {
  return <>
    <div className="table-scroll ghg-method-scroll">
      <table className="ghg-method-table">
        <thead><tr><th>方法</th><th>公式</th><th>适用条件</th></tr></thead>
        <tbody>
          {ghgMethods.map((method) => <tr key={method.name}>
            <th scope="row">{method.name}</th>
            <td><code>{method.formula}</code>{method.formulaNote && <small>{method.formulaNote}</small>}</td>
            <td><ul>{method.conditions.map((item) => <li key={item}>{item}</li>)}</ul></td>
          </tr>)}
        </tbody>
      </table>
    </div>
    <details className="flow-detail">
      <summary>查看三种算法的选用说明（详细说明）</summary>
      <p>{ghgMethodsNote}</p>
    </details>
  </>;
}
