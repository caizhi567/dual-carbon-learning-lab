"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft, BookOpen, Check, ChevronLeft, ChevronRight, CircleAlert, Download, ExternalLink, Leaf,
  ListChecks, RotateCcw, Trees, X,
} from "lucide-react";
import {
  CCER_FIELDS, CCER_METHODOLOGIES, FLOW_PHASES, FLOW_STEPS, OFFICIAL_METHODOLOGY_COLUMN, PROJECT_CONDITIONS,
  REDUCTION_CONDITIONS, methodologiesForField, type CcerFlowStep, type CcerMethodology, type ConditionDef,
} from "@/src/ccer/eligibility";
import type { ToolkitTab } from "./forestry-toolkit-board";

const STORAGE_KEY = "ccer-flow-progress-v1";
const START_DATE_MIN = "2012-11-08";
const REDUCTION_DATE_MIN = "2020-09-22";
const FORESTRY_METHODOLOGY_ID = "ccer-14-001-v02";

type Answer = "yes" | "no" | "unsure";
type Status = "pass" | "fail" | "pending";

type FlowState = {
  projectName: string;
  fieldId: number | null;
  startDate: string;
  reductionStart: string;
  applyDate: string;
  selectedMethodologyId: string | null;
  answers: Record<string, Answer>;
  stepNo: number;
  checks: Record<string, boolean>;
  records: Record<string, string>;
};

function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function createInitialState(): FlowState {
  return {
    projectName: "", fieldId: null, startDate: "", reductionStart: "", applyDate: todayIso(),
    selectedMethodologyId: null, answers: {}, stepNo: 1, checks: {}, records: {},
  };
}

function loadState(): FlowState {
  const base = createInitialState();
  if (typeof window === "undefined") return base;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<FlowState>;
    return {
      ...base, ...parsed,
      answers: { ...(parsed.answers ?? {}) },
      checks: { ...(parsed.checks ?? {}) },
      records: { ...(parsed.records ?? {}) },
      stepNo: Math.min(FLOW_STEPS.length, Math.max(1, Number(parsed.stepNo) || 1)),
    };
  } catch {
    return base;
  }
}

function shiftYears(iso: string, years: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return "";
  const date = new Date(y - years, m - 1, d);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

type Evaluation = { def: ConditionDef; status: Status; note: string };

function evaluateManual(def: ConditionDef, answers: Record<string, Answer>): Evaluation {
  const answer = answers[def.id];
  if (answer === "yes") return { def, status: "pass", note: "已确认满足该条件。" };
  if (answer === "no") return { def, status: "fail", note: "项目不满足该条件，现阶段不能申请登记。" };
  if (answer === "unsure") return { def, status: "pending", note: "尚未确定，请向主管部门、方法学或专业机构核实后再判断。" };
  return { def, status: "pending", note: "待确认：请选择“是 / 否 / 不确定”。" };
}

function evaluateConditions(state: FlowState): { project: Evaluation[]; reduction: Evaluation[]; all: Evaluation[] } {
  const fieldMethods = methodologiesForField(state.fieldId);
  const hasMethodologies = fieldMethods.length > 0;
  const methodChosen = Boolean(state.selectedMethodologyId && fieldMethods.some((item) => item.id === state.selectedMethodologyId));

  const auto = (def: ConditionDef): Evaluation => {
    switch (def.auto) {
      case "field": {
        if (state.fieldId === null) return { def, status: "pending", note: "请先在“所属领域”中选择项目所属专业领域。" };
        if (hasMethodologies) return { def, status: "pass", note: `属于已发布方法学支持领域，当前可选 ${fieldMethods.length} 项方法学。` };
        return { def, status: "fail", note: "该领域目前没有生态环境部发布的方法学，暂不能申请登记；可关注官网方法学专栏等待新方法学发布。" };
      }
      case "start-date": {
        if (!state.startDate) return { def, status: "pending", note: "请填写项目开工建设日期。" };
        if (state.startDate >= START_DATE_MIN) return { def, status: "pass", note: `开工日期 ${state.startDate} 晚于 2012-11-08，符合要求。` };
        return { def, status: "fail", note: `开工日期 ${state.startDate} 早于 2012-11-08，不具备 CCER 项目所需的额外性。` };
      }
      case "method": {
        if (!state.fieldId) return { def, status: "pending", note: "请先完成所属领域判断。" };
        if (methodChosen) {
          const method = CCER_METHODOLOGIES.find((item) => item.id === state.selectedMethodologyId);
          return { def, status: "pass", note: `拟采用 ${method?.code} ${method?.name}，属于生态环境部发布的新方法学。` };
        }
        return { def, status: "pending", note: "请在下方方法学列表中选择拟采用的方法学（须为生态环境部发布的新方法学）。" };
      }
      case "reduction-date": {
        if (!state.reductionStart) return { def, status: "pending", note: "请填写减排量开始产生日期（核算期起始日）。" };
        if (state.reductionStart >= REDUCTION_DATE_MIN) return { def, status: "pass", note: `减排量产生日期 ${state.reductionStart} 晚于 2020-09-22，符合要求。` };
        return { def, status: "fail", note: `减排量产生日期 ${state.reductionStart} 早于 2020-09-22，该部分减排量不能申请登记。` };
      }
      case "window": {
        if (!state.reductionStart) return { def, status: "pending", note: "请填写减排量开始产生日期与计划申请登记日期。" };
        const applyDate = state.applyDate || todayIso();
        const cutoff = shiftYears(applyDate, 5);
        if (state.reductionStart > applyDate) return { def, status: "fail", note: "减排量开始产生日期晚于计划申请登记日期，请检查日期是否填写正确。" };
        if (state.reductionStart >= cutoff) return { def, status: "pass", note: `减排量产生于 ${cutoff} 至 ${applyDate} 之间，在申请登记日前五年内。` };
        return { def, status: "fail", note: `申请登记日 ${applyDate} 前五年为 ${cutoff}；开始产生日期 ${state.reductionStart} 早于该日期，此前产生的减排量不在可登记期限内，请调整核算期或申请登记时间。` };
      }
      default:
        return { def, status: "pending", note: "待判断。" };
    }
  };

  const project = PROJECT_CONDITIONS.map((def) => (def.source === "auto" ? auto(def) : evaluateManual(def, state.answers)));
  const reduction = REDUCTION_CONDITIONS.map((def) => (def.source === "auto" ? auto(def) : evaluateManual(def, state.answers)));
  return { project, reduction, all: [...project, ...reduction] };
}

function MethodBadge({ status }: { status: Status }) {
  if (status === "pass") return <span className="ccer-pill pass"><Check size={13} /> 通过</span>;
  if (status === "fail") return <span className="ccer-pill fail"><X size={13} /> 不满足</span>;
  return <span className="ccer-pill pending"><CircleAlert size={13} /> 待确认</span>;
}

function ConditionList({ items, answers, onAnswer }: {
  items: Evaluation[];
  answers: Record<string, Answer>;
  onAnswer: (id: string, answer: Answer) => void;
}) {
  return <ul className="ccer-cond-list">
    {items.map(({ def, status, note }) => <li key={def.id} className={`ccer-cond ${status}`}>
      <span className="ccer-cond-icon">{status === "pass" ? <Check size={15} /> : status === "fail" ? <X size={15} /> : <CircleAlert size={15} />}</span>
      <div className="ccer-cond-body">
        <div className="ccer-cond-head"><strong>{def.title}</strong><MethodBadge status={status} /></div>
        <p>{def.detail}</p>
        <small>{def.source === "auto" ? "自动判断" : "自行判断"} · {note}</small>
      </div>
      {def.source === "manual" && <div className="ccer-answer" role="group" aria-label={def.title}>
        {(["yes", "no", "unsure"] as const).map((value) => <button
          key={value}
          type="button"
          className={answers[def.id] === value ? `selected ${value}` : ""}
          onClick={() => onAnswer(def.id, value)}
        >{value === "yes" ? "是" : value === "no" ? "否" : "不确定"}</button>)}
      </div>}
    </li>)}
  </ul>;
}

function GuideSections({ method }: { method: CcerMethodology }) {
  const guide = method.guide;
  if (!guide) {
    return <div className="ccer-guide">
      <p><strong>指南要点：</strong>{method.scope}</p>
      <p className="ccer-guide-note">该方法的适用条件、计入期、基准线与监测要求以生态环境部发布的原文为准。点击“生态环境部原文 / 下载”阅读原文；如需逐条拆解为本平台的编制指南，可点击“上传 PDF 生成我的指南”，在方法学分析指南板块上传原文 PDF 后生成、保存并导出 Word。</p>
      <p className="ccer-guide-note">发布通知：{method.noticeTitle}（{method.noticeDate}）</p>
    </div>;
  }
  return <div className="ccer-guide">
    {guide.applicability?.length ? <div className="ccer-guide-block">
      <h4>适用条件</h4>
      <ul>{guide.applicability.map((item) => <li key={item}>{item}</li>)}</ul>
    </div> : null}
    <div className="ccer-guide-grid">
      {guide.period ? <div className="ccer-guide-block"><h4>计入期与项目期限</h4><p>{guide.period}</p></div> : null}
      {guide.baseline ? <div className="ccer-guide-block"><h4>基准线情景</h4><p>{guide.baseline}</p></div> : null}
      {guide.additionality ? <div className="ccer-guide-block"><h4>额外性</h4><p>{guide.additionality}</p></div> : null}
      {guide.accounting ? <div className="ccer-guide-block"><h4>减排量核算</h4><p>{guide.accounting}</p></div> : null}
      {guide.monitoring ? <div className="ccer-guide-block"><h4>监测要求</h4><p>{guide.monitoring}</p></div> : null}
    </div>
    {guide.caveats?.length ? <div className="ccer-guide-block">
      <h4>特别提示</h4>
      <ul>{guide.caveats.map((item) => <li key={item}>{item}</li>)}</ul>
    </div> : null}
    <p className="ccer-guide-note">以上为要点整理，条款编号、公式、参数默认值与表格以生态环境部发布的原文为准；发布通知：{method.noticeTitle}（{method.noticeDate}）。</p>
  </div>;
}

export function CcerFlowBoard({ onBack, onOpenMethodology, onOpenForestryToolkit }: {
  onBack: () => void;
  onOpenMethodology: () => void;
  onOpenForestryToolkit: (tab: ToolkitTab) => void;
}) {
  const [state, setState] = useState<FlowState>(loadState);
  const [guideOpenId, setGuideOpenId] = useState<string | null>(null);
  const [showReset, setShowReset] = useState(false);

  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* 浏览器禁用本地存储时仍可在当前会话使用 */ }
  }, [state]);

  const selectedField = useMemo(() => CCER_FIELDS.find((field) => field.id === state.fieldId) ?? null, [state.fieldId]);
  const fieldMethods = useMemo(() => methodologiesForField(state.fieldId), [state.fieldId]);
  const selectedMethod = fieldMethods.find((item) => item.id === state.selectedMethodologyId) ?? null;
  const evaluations = useMemo(() => evaluateConditions(state), [state]);
  const fails = evaluations.all.filter((item) => item.status === "fail");
  const pendings = evaluations.all.filter((item) => item.status === "pending");
  const verdict: Status = fails.length ? "fail" : pendings.length ? "pending" : "pass";
  const verdictText = verdict === "pass"
    ? "初步判断：可以开展 CCER 项目开发"
    : verdict === "fail"
      ? `当前不满足开展条件（${fails.length} 项不满足）`
      : `还需补充信息（${pendings.length} 项待确认）`;

  const stepIndex = Math.min(FLOW_STEPS.length, Math.max(1, state.stepNo)) - 1;
  const step = FLOW_STEPS[stepIndex];
  const isDone = (item: CcerFlowStep) => item.checklist.length > 0 && item.checklist.every((_, index) => state.checks[`${item.id}:${index}`]);
  const doneInStep = step.checklist.filter((_, index) => state.checks[`${step.id}:${index}`]).length;
  const totalChecks = FLOW_STEPS.reduce((sum, item) => sum + item.checklist.length, 0);
  const doneChecks = FLOW_STEPS.reduce((sum, item) => sum + item.checklist.filter((_, index) => state.checks[`${item.id}:${index}`]).length, 0);
  const percent = totalChecks ? Math.round((doneChecks / totalChecks) * 100) : 0;
  const completedSteps = FLOW_STEPS.filter(isDone).length;

  const update = (patch: Partial<FlowState>) => setState((prev) => ({ ...prev, ...patch }));
  const answer = (id: string, value: Answer) => setState((prev) => {
    const next = { ...prev.answers };
    if (next[id] === value) delete next[id]; else next[id] = value;
    return { ...prev, answers: next };
  });
  const toggleCheck = (stepId: string, index: number) => setState((prev) => {
    const key = `${stepId}:${index}`;
    return { ...prev, checks: { ...prev.checks, [key]: !prev.checks[key] } };
  });
  const setRecord = (stepId: string, key: string, value: string) => setState((prev) => ({ ...prev, records: { ...prev.records, [`${stepId}:${key}`]: value } }));

  function chooseField(id: number) {
    setState((prev) => {
      if (prev.fieldId === id) return { ...prev, fieldId: null, selectedMethodologyId: null };
      const stillValid = prev.selectedMethodologyId && methodologiesForField(id).some((item) => item.id === prev.selectedMethodologyId);
      return { ...prev, fieldId: id, selectedMethodologyId: stillValid ? prev.selectedMethodologyId : null };
    });
  }

  function selectMethodology(method: CcerMethodology) {
    setState((prev) => ({ ...prev, selectedMethodologyId: prev.selectedMethodologyId === method.id ? null : method.id }));
  }

  function reset() {
    const next = createInitialState();
    setState(next);
    setGuideOpenId(null);
    setShowReset(false);
  }

  const forestryReady = state.fieldId === 14 || state.selectedMethodologyId === FORESTRY_METHODOLOGY_ID;

  return <main className="dashboard-shell ccer-flow">
    <header className="dashboard-header ccer-topbar">
      <div className="brand-lockup">
        <span className="ccer-brand-icon"><Leaf size={18} /></span>
        <div><strong>CCER 项目开发</strong><small>领域准入判断 · 方法学选择 · 开发与交易流程导航</small></div>
      </div>
      <nav>
        <button className="ghost-button" type="button" onClick={onOpenMethodology}><BookOpen size={16} /> 方法学分析指南</button>
        <button className="ghost-button" type="button" onClick={onBack}><ArrowLeft size={16} /> 返回工作台</button>
      </nav>
    </header>

    <div className="workspace-body">
      <aside className="step-rail ccer-rail">
        <div className="ccer-rail-head">
          <span className="eyebrow">PROJECT PROGRESS</span>
          <strong>{state.projectName.trim() || "未命名 CCER 项目"}</strong>
          <small>{selectedField ? `${selectedField.short}${selectedMethod ? ` · ${selectedMethod.code}` : ""}` : "尚未选择所属领域"}</small>
          <div className="ccer-progress" aria-label={`总体进度 ${percent}%`}><span style={{ width: `${percent}%` }} /></div>
          <div className="ccer-progress-meta"><span>已完成 {completedSteps}/{FLOW_STEPS.length} 步</span><b>{percent}%</b></div>
          <div className={`ccer-verdict-chip ${verdict}`}>
            {verdict === "pass" ? "准入：可开展" : verdict === "fail" ? "准入：不满足" : "准入：待确认"}
          </div>
        </div>

        {FLOW_PHASES.map((phase) => <div className="step-group" key={phase.no}>
          <div className="step-group-title"><span>{phase.no}</span><b>{phase.title}</b></div>
          {FLOW_STEPS.filter((item) => phase.steps.includes(item.no)).map((item) => {
            const done = isDone(item);
            const active = item.no === step.no;
            const current = state.stepNo;
            return <button
              key={item.id}
              type="button"
              className={`ccer-step ${active ? "active" : ""} ${done ? "done" : ""}`}
              onClick={() => update({ stepNo: item.no })}
              aria-current={active ? "step" : undefined}
            >
              <span>{done ? <Check size={12} /> : item.no}</span>
              <b>{item.railTitle}</b>
              {done ? <em className="ccer-step-count">完成</em> : <em className="ccer-step-count">{item.checklist.filter((_, index) => state.checks[`${item.id}:${index}`]).length}/{item.checklist.length}</em>}
              {item.no === 1 && !done && current !== 1 && <i className={`ccer-step-dot ${verdict}`} />}
            </button>;
          })}
        </div>)}

        <div className="ccer-rail-foot">
          {!showReset
            ? <button type="button" className="ccer-rail-reset" onClick={() => setShowReset(true)}><RotateCcw size={13} /> 重置流程记录</button>
            : <div className="ccer-rail-confirm"><span>将清空本机保存的准入判断与十步记录。</span><div><button type="button" onClick={reset}>确认重置</button><button type="button" onClick={() => setShowReset(false)}>取消</button></div></div>}
        </div>
      </aside>

      <section className="workspace-content ccer-content">
        <div className="step-header ccer-step-header">
          <div>
            <span className="eyebrow">STEP {String(step.no).padStart(2, "0")} / {String(FLOW_STEPS.length).padStart(2, "0")} · 阶段{step.phaseNo} {step.phaseTitle}</span>
            <h1>{step.title}</h1>
            <p>{step.basis}</p>
          </div>
          <div className="ccer-step-status">
            {step.timeframe && <span className="ok-pill">{step.timeframe}</span>}
            <span className={doneInStep === step.checklist.length && step.checklist.length ? "ok-pill" : "issue-pill"}>本步清单 {doneInStep}/{step.checklist.length}</span>
          </div>
        </div>

        <article className="content-card ccer-overview">
          <div className="ccer-overview-head">
            <div>
              <h2>本步说明</h2>
              <p>{step.summary}</p>
            </div>
          </div>
          {step.deliverables?.length ? <div className="ccer-deliverables">
            <span>交付物</span>
            <div>{step.deliverables.map((item) => <b key={item}>{item}</b>)}</div>
          </div> : null}
          <ul className="ccer-points">
            {step.keyPoints.map((point) => <li key={point}><span /><p>{point}</p></li>)}
          </ul>
        </article>

        {step.no === 1 && <>
          <article className="content-card ccer-wizard">
            <header>
              <div>
                <span className="eyebrow">ELIGIBILITY CHECK</span>
                <h2>准入判断：所属领域与申请登记条件</h2>
                <p>按教材表 4-2 的 16 个专业领域、《管理办法》4.3.2.1 的项目条件（6 条）与 4.3.2.2 的减排量条件（5 条）逐项判断。带“自动判断”的项由已填日期、领域和方法学直接计算，其余由你判断。</p>
              </div>
            </header>

            <div className="ccer-basic-grid">
              <label><span>项目名称</span><input value={state.projectName} onChange={(event) => update({ projectName: event.target.value })} placeholder="例如：×× 县 10 万亩造林碳汇项目" /></label>
              <label><span>项目开工建设日期</span><input type="date" value={state.startDate} onChange={(event) => update({ startDate: event.target.value })} /></label>
              <label><span>减排量开始产生日期</span><input type="date" value={state.reductionStart} onChange={(event) => update({ reductionStart: event.target.value, ...(state.applyDate ? {} : { applyDate: todayIso() }) })} /></label>
              <label><span>计划申请登记日期</span><input type="date" value={state.applyDate} onChange={(event) => update({ applyDate: event.target.value })} /></label>
            </div>

            <div className="ccer-field-block">
              <div className="ccer-block-head"><h3>① 所属领域（16 个专业领域）</h3><small>{selectedField ? `已选：${selectedField.name}` : "点击选择项目所属领域"}</small></div>
              <div className="ccer-field-grid">
                {CCER_FIELDS.map((field) => {
                  const count = methodologiesForField(field.id).length;
                  return <button
                    key={field.id}
                    type="button"
                    className={`ccer-field-card ${state.fieldId === field.id ? "selected" : ""} ${count ? "has-method" : "no-method"}`}
                    onClick={() => chooseField(field.id)}
                  >
                    <span className="ccer-field-no">{field.id}</span>
                    <strong>{field.short}</strong>
                    <small>{count ? `已有 ${count} 项方法学` : "暂无已发布方法学"}</small>
                  </button>;
                })}
              </div>
              {selectedField && <p className="ccer-field-desc"><strong>{selectedField.name}</strong>：{selectedField.description}{fieldMethods.length === 0 && " 该领域目前尚无生态环境部发布的方法学，暂不能申请登记，可关注生态环境部方法学专栏。"}</p>}
            </div>

            <div className="ccer-field-block">
              <div className="ccer-block-head"><h3>② 申请登记的 CCER 项目应当具备的条件（6 条）</h3><small>{evaluations.project.filter((item) => item.status === "pass").length}/6 通过</small></div>
              <ConditionList items={evaluations.project} answers={state.answers} onAnswer={answer} />
            </div>

            <div className="ccer-field-block">
              <div className="ccer-block-head"><h3>③ 申请登记的 CCER 项目减排量应当具备的条件（5 条）</h3><small>{evaluations.reduction.filter((item) => item.status === "pass").length}/5 通过</small></div>
              <ConditionList items={evaluations.reduction} answers={state.answers} onAnswer={answer} />
            </div>

            <div className={`ccer-result ${verdict}`}>
              <div className="ccer-result-main">
                <span className="ccer-result-icon">{verdict === "pass" ? <Check size={20} /> : verdict === "fail" ? <X size={20} /> : <CircleAlert size={20} />}</span>
                <div>
                  <strong>{verdictText}</strong>
                  <p>判断依据为当前填写的信息，最终以审定与核查机构审定、注册登记机构审核结果为准。</p>
                </div>
              </div>
              {fails.length > 0 && <div className="ccer-result-list">
                <h4>不满足的条件</h4>
                <ul>{fails.map((item) => <li key={item.def.id}><b>{item.def.title}</b><span>{item.note}</span></li>)}</ul>
              </div>}
              {pendings.length > 0 && <details className="ccer-result-details" open={verdict === "pending"}>
                <summary>待确认 / 待补充的条件（{pendings.length} 项）</summary>
                <ul>{pendings.map((item) => <li key={item.def.id}><b>{item.def.title}</b><span>{item.note}</span></li>)}</ul>
              </details>}
            </div>
          </article>

          <article className="content-card ccer-methods" id="ccer-methodologies">
            <header>
              <div>
                <span className="eyebrow">METHODOLOGY & PROJECT DEVELOPMENT</span>
                <h2>④ 选择对应的 CCER 项目开发</h2>
                <p>{selectedField ? `“${selectedField.short}”领域已发布的方法学（${fieldMethods.length} 项）。选择拟采用的方法学后，可查看分析指南或到官网下载原文，再按开发流程继续。` : "请先在上方选择所属领域，这里会列出该领域可采用的 CCER 方法学。"}</p>
              </div>
              <a className="ghost-button small" href={OFFICIAL_METHODOLOGY_COLUMN} target="_blank" rel="noreferrer"><ExternalLink size={14} /> 生态环境部方法学专栏</a>
            </header>

            {!selectedField && <p className="ccer-empty">尚未选择所属领域。上方 16 个领域中，标有“已有 N 项方法学”的领域可直接开展 CCER 项目开发；标有“暂无已发布方法学”的领域需等待方法学发布。</p>}

            {selectedField && fieldMethods.length === 0 && <div className="ccer-empty warn">
              <CircleAlert size={18} />
              <div><strong>“{selectedField.name}”暂无生态环境部发布的方法学</strong><p>《管理办法》要求申请登记的项目必须属于生态环境部发布的项目方法学支持领域。建议关注 <a href={OFFICIAL_METHODOLOGY_COLUMN} target="_blank" rel="noreferrer">生态环境部方法学专栏</a>，待新方法学发布后再开发；同时可先准备好可研、项目初设、环评及额外性材料。</p></div>
            </div>}

            {fieldMethods.length > 0 && <div className="ccer-method-list">
              {fieldMethods.map((method) => {
                const selected = state.selectedMethodologyId === method.id;
                const guideOpen = guideOpenId === method.id;
                const isForestry = method.id === FORESTRY_METHODOLOGY_ID;
                return <article key={method.id} className={`ccer-method ${selected ? "selected" : ""}`}>
                  <header>
                    <div className="ccer-method-title">
                      <code>{method.code}</code>
                      <strong>{method.name}</strong>
                      {selected && <span className="ccer-selected-tag"><Check size={12} /> 拟采用</span>}
                    </div>
                    <small>发布 {method.noticeDate}</small>
                  </header>
                  <p>{method.scope}</p>
                  <div className="ccer-method-actions">
                    <a className="ghost-button small" href={method.noticeUrl} target="_blank" rel="noreferrer"><Download size={14} /> 生态环境部原文 / 下载</a>
                    <button type="button" className={selected ? "primary-button small" : "ghost-button small"} onClick={() => selectMethodology(method)}>{selected ? "已选为拟采用方法学" : "选为拟采用方法学"}</button>
                    <button type="button" className="ghost-button small" onClick={() => setGuideOpenId(guideOpen ? null : method.id)}><BookOpen size={14} /> {guideOpen ? "收起分析指南" : "分析指南"}</button>
                    <button type="button" className="ghost-button small" onClick={onOpenMethodology}>上传 PDF 生成我的指南 <ChevronRight size={14} /></button>
                  </div>
                  <p className="ccer-method-source">发布通知：<a href={method.noticeUrl} target="_blank" rel="noreferrer">{method.noticeTitle}</a></p>
                  {guideOpen && <GuideSections method={method} />}
                  {isForestry && <div className="ccer-method-forestry">
                    <div><Trees size={18} /><div><strong>配套工具：造林碳汇项目开发（保留原功能）</strong><small>碳层划分、40 年减排量计算模板、填表说明与 PDD 逐节填写，可直接进入原有工具。</small></div></div>
                    <div>
                      <button type="button" className="ghost-button small" onClick={() => onOpenForestryToolkit("layers")}>碳层划分 / 40 年计算模板</button>
                      <button type="button" className="ghost-button small" onClick={() => onOpenForestryToolkit("pdd")}>PDD 逐节填写</button>
                      <button type="button" className="ghost-button small" onClick={() => onOpenForestryToolkit("guide")}>填表说明</button>
                    </div>
                  </div>}
                </article>;
              })}
            </div>}

            {selectedMethod && <div className="ccer-next-hint">
              <div>
                <strong>已选择：{selectedMethod.code} {selectedMethod.name}</strong>
                <p>建议先下载官网原文并核对适用条件；确认项目符合方法学后，进入下一步编制项目设计文件（PDD）。</p>
              </div>
              <button type="button" className="primary-button" onClick={() => update({ stepNo: 2 })}>进入第 2 步：项目设计文件编制 <ChevronRight size={16} /></button>
            </div>}
          </article>
        </>}

        {step.no === 2 && forestryReady && <article className="content-card ccer-tools-card">
          <header>
            <div>
              <span className="eyebrow">FORESTRY TOOLKIT</span>
              <h2>造林碳汇配套工具（原有功能已保留）</h2>
              <p>若采用 CCER-14-001 造林碳汇方法学，可直接使用本平台原有工具完成碳层划分、40 年减排量计算模板和 PDD 逐节填写，再回到本流程登记进度。</p>
            </div>
          </header>
          <div className="ccer-tool-buttons">
            <button type="button" className="ghost-button" onClick={() => onOpenForestryToolkit("layers")}><Trees size={15} /> 碳层划分 / 40 年计算模板</button>
            <button type="button" className="ghost-button" onClick={() => onOpenForestryToolkit("calc")}>40 年减排量自动计算</button>
            <button type="button" className="ghost-button" onClick={() => onOpenForestryToolkit("guide")}>填表说明与方法学核对</button>
            <button type="button" className="ghost-button" onClick={() => onOpenForestryToolkit("pdd")}>PDD 逐节填写与范文</button>
            <button type="button" className="ghost-button" onClick={onOpenMethodology}><BookOpen size={15} /> 方法学分析指南</button>
          </div>
        </article>}

        <article className="content-card ccer-checklist-card">
          <header>
            <div>
              <h2>本步检查清单</h2>
              <p>逐项勾选后本步自动记为完成，左侧流程导航同步显示进度；记录保存在当前浏览器。</p>
            </div>
            <span className="ccer-counter"><ListChecks size={15} /> {doneInStep}/{step.checklist.length}</span>
          </header>
          <ul className="ccer-checklist">
            {step.checklist.map((item, index) => {
              const key = `${step.id}:${index}`;
              const checked = Boolean(state.checks[key]);
              return <li key={item}>
                <label className={checked ? "checked" : ""}>
                  <input type="checkbox" checked={checked} onChange={() => toggleCheck(step.id, index)} />
                  <span className="ccer-check-mark">{checked && <Check size={13} />}</span>
                  <p>{item}</p>
                </label>
              </li>;
            })}
          </ul>
        </article>

        {step.recordFields?.length ? <article className="content-card ccer-record-card">
          <header>
            <div>
              <h2>本步记录</h2>
              <p>记录日期、编号、机构与数量等关键信息，便于后续审定、核查和登记时引用。</p>
            </div>
          </header>
          <div className="ccer-record-grid">
            {step.recordFields.map((field) => {
              const key = `${step.id}:${field.key}`;
              const value = state.records[key] ?? "";
              const set = (next: string) => setRecord(step.id, field.key, next);
              return <label key={field.key} className={field.type === "textarea" ? "wide" : ""}>
                <span>{field.label}</span>
                {field.type === "textarea"
                  ? <textarea value={value} onChange={(event) => set(event.target.value)} placeholder={field.placeholder} rows={3} />
                  : <input type={field.type === "date" ? "date" : "text"} value={value} onChange={(event) => set(event.target.value)} placeholder={field.placeholder} />}
              </label>;
            })}
          </div>
        </article> : null}

        <div className="step-footer ccer-footer">
          <button type="button" className="ghost-button" disabled={stepIndex === 0} onClick={() => update({ stepNo: Math.max(1, step.no - 1) })}><ChevronLeft size={16} /> 上一步{stepIndex > 0 ? `：${FLOW_STEPS[stepIndex - 1].railTitle}` : ""}</button>
          <span>本流程依据《温室气体自愿减排交易管理办法（试行）》与教材“减排碳资产开发及交易流程”整理，具体以主管部门最新规定为准。</span>
          {stepIndex < FLOW_STEPS.length - 1
            ? <button type="button" className="primary-button" onClick={() => update({ stepNo: step.no + 1 })}>下一步：{FLOW_STEPS[stepIndex + 1].railTitle} <ChevronRight size={16} /></button>
            : <button type="button" className="primary-button" onClick={onBack}>完成流程，返回工作台</button>}
        </div>
      </section>
    </div>
  </main>;
}
