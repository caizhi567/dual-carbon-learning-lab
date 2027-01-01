"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft, ArrowRight, BookOpen, Building2, Calculator, Check, ChevronRight, CircleAlert, Database,
  Download, ExternalLink, FileBarChart, FileText, Leaf, ListChecks, Plus, Save, ShieldCheck, Trash2,
} from "lucide-react";
import { useProjectStore } from "@/src/store/project-store";
import type { CarbonProject } from "@/src/types/project";
import { calculateCets, fmt, fuelRowEmission, type CetsCalcResult } from "@/src/cets/calc";
import {
  buildCetsAppendixIndexDocxBlob, buildCetsDisclosureDocxBlob, buildCetsDocxBlob, buildCetsQualityPlanDocxBlob,
} from "@/src/cets/docx";
import { exportCetsWorkbook } from "@/src/cets/excel";
import {
  ALUMINUM_CARBONATES, ALUMINUM_DEFAULTS, CEMENT_ALT_RAW, CEMENT_CLINKER_EF, CEMENT_EQUIPMENTS,
  CETS_GUIDES, CETS_INDUSTRY_OPTIONS, CETS_THRESHOLD, STEEL_CARBONATES, STEEL_CARBON_PRODUCT, STEEL_CARBON_RAW,
  STEEL_PROCESSES, STEEL_PROCESS_PRODUCTS, cementOf, cetsGuide, findFuelDefault, fuelDefaults, fuelUnit,
  type CetsFuelIndustry,
} from "@/src/cets/factors";
import {
  createDefaultCetsData, newAltRawRow, newClinkerLine, newElectrolysisCell, newFactorRow, newFuelRow,
  newPowerUnit, newProcessProduct, newSteelBlendRow, newSteelProcessRow,
} from "@/src/cets/model";
import { exportCetsReportPackage } from "@/src/cets/package";
import { cetsProfileFieldDefs, cetsSources } from "@/src/cets/report";
import type {
  CetsAltRawRow, CetsBlendPowerRow, CetsClinkerLine, CetsData, CetsElectrolysisCell, CetsFactorRow, CetsFuelRow,
  CetsIndustry, CetsPowerUnitRow, CetsProcessProductRow, CetsProcessRow,
} from "@/src/cets/types";
import { download, exportProjectJson, safeName } from "@/src/reports/data-exchange";
import { exportPdf } from "@/src/reports/export";
import { CetsReportDocument } from "./cets-report-document";

type UpdateData = (fn: (data: CetsData) => CetsData) => void;
type CetsExportKind = "draft" | "formal" | "pdf" | "xlsx" | "json" | "quality" | "disclosure" | "appendix" | "package";

const appendixLabel = (value: string) => value.replace(/\s+/g, "");

const STEPS = [
  { id: 1, label: "纳入判定", icon: ShieldCheck, desc: "选择企业所属行业、确认是否属于纳入范围、填写年度直接排放量，判断是否达到 2.6 万吨二氧化碳当量门槛。" },
  { id: 2, label: "官方指南", icon: BookOpen, desc: "查看现行有效的官方核算与报告指南、核算边界、排放源和按官方文件逐步操作要点。" },
  { id: 3, label: "基本信息", icon: Building2, desc: "填写报告主体基本信息（附表 C.1 / E.1）和核算边界说明。" },
  { id: 4, label: "填表：活动数据", icon: Database, desc: "按官方报告附表逐项填入活动数据、缺省因子、数据来源与核实状态。" },
  { id: 5, label: "计算与汇总", icon: Calculator, desc: "按官方公式实时计算分项排放量、汇总排放量与公式链。" },
  { id: 6, label: "数据质量", icon: ListChecks, desc: "填写数据质量控制方案、计量检测与证据台账说明。" },
  { id: 7, label: "报告与导出", icon: FileBarChart, desc: "按所选行业指南附录生成年度排放报告、数据质量控制方案、信息公开表和附录依据，支持整套报告包。" },
] as const;

const numText = (value: number) => (value === 0 ? "" : value);

export function CetsWorkspace() {
  const project = useProjectStore((state) => state.current);
  const updateCurrent = useProjectStore((state) => state.updateCurrent);
  const persistCurrent = useProjectStore((state) => state.persistCurrent);
  const closeProject = useProjectStore((state) => state.closeProject);
  if (!project || !project.cets) return null;
  return <CetsWorkspaceInner project={project} updateCurrent={updateCurrent} persistCurrent={persistCurrent} closeProject={closeProject} />;
}

function CetsWorkspaceInner({ project, updateCurrent, persistCurrent, closeProject }: {
  project: CarbonProject;
  updateCurrent: (update: (project: CarbonProject) => CarbonProject) => void;
  persistCurrent: () => Promise<void>;
  closeProject: () => void;
}) {
  const data = project.cets as CetsData;
  const [step, setStep] = useState(1);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const calc = useMemo(() => calculateCets(data), [data]);
  const guide = cetsGuide(data.industry);

  const updateData: UpdateData = (fn) => updateCurrent((p) => (p.cets ? { ...p, cets: fn(p.cets) } : p));
  const updateInfo = (patch: Partial<CarbonProject["info"]>) => updateCurrent((p) => ({ ...p, info: { ...p.info, ...patch }, report: patch.client !== undefined ? { ...p.report, client: String(patch.client) } : p.report }));
  const updateReport = (patch: Partial<CarbonProject["report"]>) => updateCurrent((p) => ({ ...p, report: { ...p.report, ...patch } }));

  async function save() {
    setSaving(true);
    setError("");
    try {
      await persistCurrent();
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1400);
      return true;
    } catch {
      setError("保存失败，请重试");
      return false;
    } finally {
      setSaving(false);
    }
  }
  async function goStep(target: number) {
    if (target < 1 || target > STEPS.length) return;
    setStep(target);
    window.scrollTo({ top: 0 });
  }
  async function runExport(kind: CetsExportKind) {
    setBusy(kind);
    setError("");
    try {
      await persistCurrent();
      const exportGuide = cetsGuide(data.industry);
      const requireGuide = () => {
        if (!exportGuide) throw new Error("请先选择企业所属行业");
        return exportGuide;
      };
      const baseName = `${safeName(project.info.name)}-${exportGuide ? exportGuide.facility : "未选择行业"}`;
      if (kind === "draft" || kind === "formal") {
        const currentGuide = requireGuide();
        download(
          await buildCetsDocxBlob(project, kind),
          `${baseName}-企业温室气体排放报告-${appendixLabel(currentGuide.reportAppendix)}-${kind === "formal" ? "正式版" : "草稿"}.docx`,
        );
      }
      else if (kind === "quality") {
        const currentGuide = requireGuide();
        download(await buildCetsQualityPlanDocxBlob(project), `${baseName}-数据质量控制方案-${appendixLabel(currentGuide.qualityAppendix)}.docx`);
      }
      else if (kind === "disclosure") {
        const currentGuide = requireGuide();
        download(await buildCetsDisclosureDocxBlob(project), `${baseName}-信息公开表-${appendixLabel(currentGuide.disclosureAppendix)}.docx`);
      }
      else if (kind === "appendix") {
        requireGuide();
        download(await buildCetsAppendixIndexDocxBlob(project), `${baseName}-指南附录与参数依据.docx`);
      }
      else if (kind === "package") {
        requireGuide();
        await exportCetsReportPackage(project, calc.dataComplete ? "formal" : "draft");
      }
      else if (kind === "pdf") await exportPdf(project);
      else if (kind === "xlsx") exportCetsWorkbook(project);
      else exportProjectJson(project);
    } catch (err) {
      setError(err instanceof Error ? err.message : "导出失败");
    } finally {
      setBusy(null);
    }
  }

  const current = STEPS[step - 1];
  const HeaderIcon = current.icon;

  return (
    <main className="workspace-shell cets-shell">
      <header className="workspace-header">
        <button className="back-button" onClick={closeProject} title="返回项目中心"><ArrowLeft size={18} /></button>
        <div className="brand-lockup"><span className="brand-mark"><Leaf size={21} /></span><div><strong>Carbon Report Studio</strong></div></div>
        <div className="workspace-title"><strong>{project.info.name}</strong><span>组织碳排放核算 · 全国碳市场 · {guide ? guide.label : "未选择行业"}</span></div>
        <span className={`cets-verdict-pill ${calc.verdict.status}`}>{calc.verdict.label}</span>
        <div className="workspace-progress"><span>填表进度</span><strong>{calc.progress.percent}%</strong><i><b style={{ width: `${calc.progress.percent}%` }} /></i></div>
        <button className="ghost-button" disabled={saving} onClick={() => void save()}>{saved ? <Check size={17} /> : <Save size={17} />}{saving ? "保存中" : saved ? "已保存" : "保存"}</button>
        <button className="primary-button small" onClick={() => void goStep(7)}><Download size={16} /> 报告与导出</button>
      </header>

      <div className="cets-body">
        <aside className="step-rail cets-rail">
          <span className="rail-label">核算流程</span>
          {STEPS.map((item) => {
            const Icon = item.icon;
            const done = item.id < step;
            const disabled = item.id >= 4 && calc.verdict.status !== "in" && item.id !== 6 && item.id !== 7;
            return (
              <button key={item.id} className={step === item.id ? "active" : ""} disabled={disabled} title={disabled ? "未纳入：本行业核算先空着" : item.desc} onClick={() => void goStep(item.id)}>
                <span>{done ? <Check size={13} /> : item.id}</span><Icon size={17} /><b>{item.label}</b>
              </button>
            );
          })}
          <div className="cets-rail-note">
            <strong>纳入门槛</strong>
            <span>年度直接排放量达到 2.6 万吨 CO₂e（{fmt(CETS_THRESHOLD, 0)} t）</span>
            <strong>当前覆盖</strong>
            <span>发电、钢铁、水泥、铝冶炼 4 个行业</span>
            <strong>另一条流程</strong>
            <span>需要 Carbon Report Studio 11 步通用报告流程？返回工作台首页，点击“通用企业碳排放核算”。</span>
          </div>
        </aside>

        <section className="workspace-content cets-content">
          <div className="step-header">
            <div>
              <span className="eyebrow">STEP {String(step).padStart(2, "0")} · CETS ORGANIZATION</span>
              <h1>{current.label}</h1>
              <p>{current.desc}</p>
            </div>
            <span className={calc.verdict.status === "in" ? "ok-pill" : calc.verdict.status === "out" ? "cets-out-pill" : "issue-pill"}>
              {calc.verdict.status === "in" ? <Check size={15} /> : <CircleAlert size={15} />}{calc.verdict.label}
            </span>
          </div>

          {step === 1 && <StepVerdict project={project} data={data} calc={calc} updateData={updateData} updateInfo={updateInfo} onNext={() => void goStep(calc.verdict.status === "in" ? 2 : 1)} />}
          {step === 2 && <StepGuide data={data} onNext={() => void goStep(3)} />}
          {step === 3 && <StepProfile project={project} data={data} updateData={updateData} updateInfo={updateInfo} updateReport={updateReport} />}
          {step === 4 && <StepData data={data} calc={calc} updateData={updateData} />}
          {step === 5 && <StepCalc data={data} calc={calc} />}
          {step === 6 && <StepQuality data={data} updateData={updateData} />}
          {step === 7 && <StepReport project={project} data={data} calc={calc} busy={busy} error={error} updateReport={updateReport} onExport={(kind) => void runExport(kind)} />}

          <footer className="step-footer">
            <button className="ghost-button" disabled={step === 1 || saving} onClick={() => void goStep(step - 1)}><ArrowLeft size={16} /> 上一步</button>
            <span>{error || `第 ${step} / ${STEPS.length} 步 · ${HeaderIcon === current.icon ? current.label : ""}`}</span>
            <button className="primary-button" disabled={step === STEPS.length || saving} onClick={() => void goStep(step + 1)}>下一步 <ArrowRight size={16} /></button>
          </footer>
        </section>

        <aside className="cets-aside">
          <CetsSummary project={project} data={data} calc={calc} onGo={(target) => void goStep(target)} />
        </aside>
      </div>
    </main>
  );
}

// ───────────────────────────── 右侧摘要 ─────────────────────────────

function CetsSummary({ project, data, calc, onGo }: { project: CarbonProject; data: CetsData; calc: CetsCalcResult; onGo: (step: number) => void }) {
  const guide = cetsGuide(data.industry);
  return (
    <div className="cets-summary">
      <div className={`cets-verdict-card ${calc.verdict.status}`}>
        <span>纳入判定</span>
        <strong>{calc.verdict.label}</strong>
        <p>{calc.verdict.reason}</p>
        {calc.verdict.status === "pending" && <button className="ghost-button small" onClick={() => onGo(1)}>去填写判定信息 <ChevronRight size={14} /></button>}
      </div>

      {calc.verdict.status === "in" && guide && (
        <>
          <div className="cets-summary-total">
            <span>{calc.totalLabel}</span>
            <strong>{fmt(calc.total, 2)}</strong>
            <small>tCO₂e · 门槛 {fmt(CETS_THRESHOLD, 0)} t</small>
          </div>
          <div className="cets-summary-progress">
            <div><span>填表进度</span><b>{calc.progress.filled} / {calc.progress.total}</b></div>
            <i><b style={{ width: `${calc.progress.percent}%` }} /></i>
          </div>
          <dl className="cets-summary-metrics">
            {calc.metrics.slice(0, 5).map((metric) => <div key={metric.label}><dt>{metric.label}</dt><dd>{metric.value}</dd></div>)}
          </dl>
          {calc.warnings.length > 0 && (
            <div className="cets-summary-warnings">
              <strong><CircleAlert size={14} /> 待复核 {calc.warnings.length} 项</strong>
              <ul>{calc.warnings.slice(0, 4).map((warning) => <li key={warning}>{warning}</li>)}</ul>
            </div>
          )}
          <div className="cets-summary-links">
            <button onClick={() => onGo(2)}><BookOpen size={14} /> 官方指南与步骤</button>
            <button onClick={() => onGo(4)}><Database size={14} /> 填表：活动数据</button>
            <button onClick={() => onGo(5)}><Calculator size={14} /> 计算与汇总</button>
            <button onClick={() => onGo(7)}><Download size={14} /> 报告预览与导出</button>
          </div>
        </>
      )}

      {calc.verdict.status === "out" && (
        <div className="cets-summary-empty">
          <p>按全国碳市场现行规定，未纳入配额履约管理的单位<strong>先空着</strong>：不展开行业核算表单，也不出具排放报告。</p>
          <p>如企业行业、范围或年度排放量发生变化，可回到「纳入判定」修改后重新判定。</p>
          <button className="ghost-button small" onClick={() => onGo(1)}>修改判定信息 <ChevronRight size={14} /></button>
        </div>
      )}

      <div className="cets-summary-meta">
        <span>报告主体</span><b>{project.info.client || "未填写"}</b>
        <span>报告年度</span><b>{project.info.year || "—"} 年</b>
      </div>
    </div>
  );
}

// ───────────────────────────── 第 1 步：纳入判定 ─────────────────────────────

function StepVerdict({ project, data, calc, updateData, updateInfo, onNext }: {
  project: CarbonProject; data: CetsData; calc: CetsCalcResult; updateData: UpdateData;
  updateInfo: (patch: Partial<CarbonProject["info"]>) => void; onNext: () => void;
}) {
  const guide = cetsGuide(data.industry);
  const setIndustry = (industry: CetsIndustry) => updateData((d) => ({ ...d, industry }));
  return (
    <div className="stack">
      <Card title="① 选择企业所属行业" note="全国碳市场当前已纳入配额履约的行业为发电、钢铁、水泥、铝冶炼 4 个行业；其他行业暂不开放，先空着。">
        <div className="cets-industry-grid">
          {CETS_INDUSTRY_OPTIONS.map((option) => {
            const active = data.industry === option.id;
            const meta = option.id !== "other" ? CETS_GUIDES[option.id] : null;
            return (
              <button key={option.id} type="button" className={`cets-industry-card${active ? " selected" : ""}${option.id === "other" ? " other" : ""}`} aria-pressed={active} onClick={() => setIndustry(option.id)}>
                <header><strong>{option.label}</strong>{active && <Check size={16} />}</header>
                <p>{option.note}</p>
                {meta && <small>{meta.code} · 管控 {meta.gases}</small>}
                {option.id === "other" && <small>未纳入配额履约管理 · 先空着</small>}
              </button>
            );
          })}
        </div>
        <p className="cets-hint">依据：环办气候函〔2026〕32号《关于做好 2026 年全国碳排放权交易市场有关工作的通知》——年度直接排放量达到 2.6 万吨二氧化碳当量的单位纳入重点排放单位名录。</p>
      </Card>

      {guide && data.industry !== "other" && (
        <Card title="② 确认是否属于本行业纳入全国碳市场管理的范围" note={guide.scope}>
          <div className="cets-scope-options">
            {guide.scopeOptions.map((option) => {
              const active = data.scopeConfirmed === option.value;
              return (
                <button key={option.value} type="button" className={`cets-scope-option${active ? " selected" : ""}`} aria-pressed={active} onClick={() => updateData((d) => ({ ...d, scopeConfirmed: option.value }))}>
                  <span className="cets-radio" aria-hidden="true" />
                  <div><strong>{option.label}</strong><small>{option.note}</small></div>
                  {active && <Check size={16} />}
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {guide && data.scopeConfirmed === "in" && (
        <Card title="③ 填写年度直接排放量" note="填写上一年度经核查确认的直接排放量（tCO₂e）；新投产单位填写预计年度直接排放量。用于判断是否达到 2.6 万吨二氧化碳当量纳入门槛。">
          <div className="form-grid">
            <Field label="年度直接排放量（tCO₂e）">
              <input type="number" min={0} step="any" value={numText(data.annualDirectEmission)} onChange={(e) => updateData((d) => ({ ...d, annualDirectEmission: Number(e.target.value) || 0 }))} placeholder="例如：52000" />
            </Field>
            <Field label="报告年度">
              <input type="number" value={project.info.year || ""} onChange={(e) => updateInfo({ year: Number(e.target.value) || new Date().getFullYear() })} />
            </Field>
          </div>
          <div className="cets-threshold-bar">
            <span>门槛：{fmt(CETS_THRESHOLD, 0)} tCO₂e（2.6 万吨 CO₂e）</span>
            <div className="cets-threshold-track"><i style={{ width: `${Math.min(100, (data.annualDirectEmission / (CETS_THRESHOLD * 2)) * 100)}%` }} /><b style={{ left: "50%" }} /></div>
            <span>当前填写：{fmt(data.annualDirectEmission, 0)} tCO₂e</span>
          </div>
        </Card>
      )}

      {data.industry && (
        <section className={`cets-verdict-result ${calc.verdict.status}`}>
          <div>
            <span className="eyebrow">VERDICT · 纳入判定结果</span>
            <h2>{calc.verdict.label}{guide ? ` · ${guide.label}` : ""}</h2>
            <p>{calc.verdict.reason}</p>
          </div>
          {calc.verdict.status === "in" && (
            <button className="primary-button" onClick={onNext}>进入官方指南与填表 <ChevronRight size={16} /></button>
          )}
          {calc.verdict.status === "out" && (
            <div className="cets-verdict-out-note">
              <strong>先空着</strong>
              <span>未纳入全国碳市场配额履约管理，本行业核算流程与表单不展开；无需填报排放报告。</span>
            </div>
          )}
        </section>
      )}

      <details className="flow-detail flow-detail-card">
        <summary>查看四行业纳入范围速览（来源：环办气候函〔2026〕32号及四行业现行指南）</summary>
        <div className="table-scroll">
          <table className="data-table cets-compact-table">
            <thead><tr><th>行业</th><th>行业分类代码</th><th>纳入范围</th><th>管控温室气体</th><th>现行指南</th></tr></thead>
            <tbody>
              {(["power", "steel", "cement", "aluminum"] as CetsFuelIndustry[]).map((id) => {
                const item = CETS_GUIDES[id];
                return (
                  <tr key={id} className={data.industry === id ? "selected-row" : ""}>
                    <td><strong>{item.label}</strong></td>
                    <td>{item.code}</td>
                    <td>{item.scope}</td>
                    <td>{item.gases}</td>
                    <td>{item.guidelineCode}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

// ───────────────────────────── 第 2 步：官方指南 ─────────────────────────────

function StepGuide({ data, onNext }: { data: CetsData; onNext: () => void }) {
  const guide = cetsGuide(data.industry);
  if (!guide) {
    return <Card title="请先选择所属行业" note="在「纳入判定」中选择发电、钢铁、水泥或铝冶炼行业后，这里会展示现行有效的官方指南、核算边界与逐步操作要点。"><div className="empty-rows"><BookOpen size={22} /><span>尚未选择行业</span></div></Card>;
  }
  const sources = cetsSources(data);
  return (
    <div className="stack">
      <Card title={`现行官方文件 · ${guide.label}`} note={`${guide.guidelineTitle}（${guide.guidelineCode}）· ${guide.guidelineDate}`}>
        <div className="cets-doc-links">
          <a href={guide.guidelineUrl} target="_blank" rel="noopener noreferrer"><FileText size={16} /> 核算与报告指南 PDF <ExternalLink size={14} /></a>
          <a href={guide.noticeUrl} target="_blank" rel="noopener noreferrer"><FileText size={16} /> 生态环境部印发通知 <ExternalLink size={14} /></a>
        </div>
        <div className="cets-callout"><strong>适用要点：</strong>{guide.applyNote}</div>
        <div className="cets-callout"><strong>主要公式：</strong><code>{guide.formula}</code></div>
      </Card>

      <Card title="核算边界" note="边界以外的设施与排放源不纳入本次核算。">
        <p className="cets-paragraph">{guide.boundary}</p>
        <details className="flow-detail">
          <summary>查看排放源识别表（{guide.sources.length} 项）</summary>
          <div className="table-scroll">
            <table className="data-table cets-compact-table">
              <thead><tr><th>排放源</th><th>核算内容</th><th>温室气体</th><th>指南依据</th></tr></thead>
              <tbody>{guide.sources.map((source) => <tr key={source.name}><td><strong>{source.name}</strong></td><td>{source.desc}</td><td>{source.gas}</td><td>{source.basis}</td></tr>)}</tbody>
            </table>
          </div>
        </details>
      </Card>

      <Card title={`按官方文件逐步操作（${guide.steps.length} 步）`} note="每一步都对应指南章节与「填表：活动数据」中的表格。">
        <details className="flow-detail">
          <summary>展开查看逐步操作要点（{guide.steps.length} 步）</summary>
          <ol className="cets-guide-steps">
            {guide.steps.map((item, index) => (
              <li key={item.title}>
                <span>{index + 1}</span>
                <div><strong>{item.title}</strong><ul>{item.points.map((point) => <li key={point}>{point}</li>)}</ul></div>
              </li>
            ))}
          </ol>
        </details>
        <div className="cets-guide-actions"><button className="primary-button" onClick={onNext}>下一步：填写基本信息 <ArrowRight size={16} /></button></div>
      </Card>

      <details className="flow-detail flow-detail-card">
        <summary>查看建议留存的支撑材料、年度报告附表与官方来源</summary>
        <div className="two-column cets-two-column">
          <Card title="建议留存的支撑材料" note="按指南数据质量控制要求逐项核对。">
            <div className="check-list">{guide.checklist.map((item) => <div key={item}><span><Check size={15} /></span>{item}</div>)}</div>
          </Card>
          <Card title="年度报告附表" note="导出 Word 报告时按以下附表顺序自动生成。">
            <div className="check-list">{guide.reportTables.map((item) => <div key={item}><span><FileText size={14} /></span>{item}</div>)}</div>
          </Card>
        </div>
        <Card title="官方来源" note="正式填报与核查时以生态环境部官网原文为准。">
          <ul className="cets-source-links">
            {sources.map((source) => <li key={source.url + source.name}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.name}{source.code ? `（${source.code}）` : ""} <ExternalLink size={13} /></a>{source.date && <small>{source.date}</small>}</li>)}
          </ul>
        </Card>
      </details>
    </div>
  );
}

// ───────────────────────────── 第 3 步：基本信息 ─────────────────────────────

function StepProfile({ project, data, updateData, updateInfo, updateReport }: {
  project: CarbonProject; data: CetsData; updateData: UpdateData;
  updateInfo: (patch: Partial<CarbonProject["info"]>) => void; updateReport: (patch: Partial<CarbonProject["report"]>) => void;
}) {
  const guide = cetsGuide(data.industry);
  const setProfile = (key: string, value: string) => updateData((d) => ({ ...d, profile: { ...d.profile, [key]: value } }));
  return (
    <div className="stack">
      <Card title={`报告主体基本信息（附表 ${data.industry === "cement" ? "E.1" : "C.1"}）`} note={guide ? `${guide.label} · 信息将进入报告封面与附表基本信息表。` : "这些信息会自动进入报告封面和基本信息表。"}>
        <div className="form-grid">
          <Field label="单位名称（报告主体）"><input value={project.info.client} onChange={(e) => updateInfo({ client: e.target.value })} placeholder="营业执照登记的单位全称" /></Field>
          <Field label="核算年度"><input type="number" value={project.info.year || ""} onChange={(e) => updateInfo({ year: Number(e.target.value) || new Date().getFullYear() })} /></Field>
          {cetsProfileFieldDefs().map((field) => (
            <Field key={field.key} label={field.label} wide={field.wide || field.key === "remark"}>
              <input value={data.profile[field.key] || ""} onChange={(e) => setProfile(field.key, e.target.value)} placeholder={field.key === "industryCode" && guide ? `例如：${guide.code}` : undefined} />
            </Field>
          ))}
          <Field label="编制单位 / 人"><input value={project.report.compiler} onChange={(e) => updateReport({ compiler: e.target.value })} placeholder="待填写" /></Field>
          <Field label="报告日期"><input type="date" value={project.report.date} onChange={(e) => updateReport({ date: e.target.value })} /></Field>
          <Field label="核算边界说明（可补充）" wide><textarea rows={4} value={data.boundaryNote} onChange={(e) => updateData((d) => ({ ...d, boundaryNote: e.target.value }))} placeholder={guide ? guide.boundary : "说明纳入核算的设施、生产系统与排除项"} /></Field>
        </div>
      </Card>
      {guide && <Card title="本行业核算边界（官方表述）" note="可复制要点补充到上方“核算边界说明”。"><p className="cets-paragraph">{guide.boundary}</p></Card>}
    </div>
  );
}

// ───────────────────────────── 第 4 步：填表（活动数据） ─────────────────────────────

function StepData({ data, calc, updateData }: { data: CetsData; calc: CetsCalcResult; updateData: UpdateData }) {
  if (calc.verdict.status !== "in") {
    return (
      <Card title="未纳入：先空着" note="当前企业未纳入全国碳市场配额履约管理范围，不展开本行业核算表单。">
        <div className="cets-empty-state"><ShieldCheck size={26} /><strong>{calc.verdict.label}</strong><p>{calc.verdict.reason}</p></div>
      </Card>
    );
  }
  if (data.industry === "power") return <PowerForm data={data} updateData={updateData} />;
  if (data.industry === "steel") return <SteelForm data={data} updateData={updateData} />;
  if (data.industry === "cement") return <CementForm data={data} updateData={updateData} />;
  if (data.industry === "aluminum") return <AluminumForm data={data} updateData={updateData} />;
  return null;
}

function FuelTable({ industry, rows, onChange, showUnit, unitLabel, useOf, carColumn }: {
  industry: CetsFuelIndustry; rows: CetsFuelRow[]; onChange: (rows: CetsFuelRow[]) => void;
  showUnit?: boolean; unitLabel?: string; useOf: boolean; carColumn?: boolean;
}) {
  const defaults = fuelDefaults(industry);
  const setRow = (id: string, patch: Partial<CetsFuelRow>) => onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  const changeFuel = (row: CetsFuelRow, fuel: string) => {
    const def = findFuelDefault(industry, fuel);
    setRow(row.id, {
      fuel, ncv: def?.ncv ?? row.ncv, cc: def?.cc ?? row.cc,
      of: industry === "cement" ? cementOf(row.equipment, fuel, def?.of ?? 99) : def?.of ?? row.of,
    });
  };
  const changeEquipment = (row: CetsFuelRow, equipment: string) => setRow(row.id, { equipment, of: cementOf(equipment, row.fuel, findFuelDefault(industry, row.fuel)?.of ?? 99) });
  return (
    <div className="table-scroll">
      <table className="data-table cets-fuel-table">
        <thead>
          <tr>
            {showUnit && <th>{unitLabel || "机组 / 生产线"}</th>}
            <th>燃料品种</th>
            <th>消耗量</th>
            <th>单位</th>
            <th>低位发热量</th>
            <th>单位热值含碳量</th>
            {carColumn && <th title="实测收到基元素碳含量，填写后优先于 NCV×CC">实测元素碳（可空）</th>}
            {useOf && <th>碳氧化率 %</th>}
            {industry === "cement" && <th>燃烧设备</th>}
            <th>排放量 tCO₂（自动）</th>
            <th>数据来源</th>
            <th>已核实</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const options = defaults.some((item) => item.fuel === row.fuel) || !row.fuel ? defaults : [...defaults, { fuel: row.fuel, state: "solid" as const, ncv: 0, cc: 0, of: 0 }];
            const unit = fuelUnit(row.fuel, industry);
            return (
              <tr key={row.id}>
                {showUnit && <td><input value={row.unitName || ""} onChange={(e) => setRow(row.id, { unitName: e.target.value })} placeholder={unitLabel || "名称"} /></td>}
                <td>
                  <select value={row.fuel} onChange={(e) => changeFuel(row, e.target.value)}>
                    {options.map((item) => <option key={item.fuel} value={item.fuel}>{item.fuel}</option>)}
                  </select>
                </td>
                <td><input type="number" min={0} step="any" value={numText(row.amount)} onChange={(e) => setRow(row.id, { amount: Number(e.target.value) || 0 })} placeholder="0" /></td>
                <td className="cets-unit-cell">{unit}</td>
                <td><input type="number" min={0} step="any" value={numText(row.ncv)} onChange={(e) => setRow(row.id, { ncv: Number(e.target.value) || 0 })} /></td>
                <td><input type="number" min={0} step="any" value={numText(row.cc)} onChange={(e) => setRow(row.id, { cc: Number(e.target.value) || 0 })} /></td>
                {carColumn && <td><input type="number" min={0} step="any" value={numText(row.car || 0)} onChange={(e) => setRow(row.id, { car: Number(e.target.value) || 0 })} placeholder="未实测留空" /></td>}
                {useOf && <td><input type="number" min={0} max={100} step="any" value={numText(row.of || 0)} onChange={(e) => setRow(row.id, { of: Number(e.target.value) || 0 })} /></td>}
                {industry === "cement" && (
                  <td>
                    <select value={row.equipment || CEMENT_EQUIPMENTS[0]} onChange={(e) => changeEquipment(row, e.target.value)}>
                      {CEMENT_EQUIPMENTS.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </td>
                )}
                <td className="cets-emission-cell">{fmt(fuelRowEmission(industry, row, useOf), 2)}</td>
                <td><input value={row.source || ""} onChange={(e) => setRow(row.id, { source: e.target.value })} placeholder="台账 / 检测报告" /></td>
                <td className="cets-check-cell"><input type="checkbox" checked={!!row.verified} onChange={(e) => setRow(row.id, { verified: e.target.checked })} aria-label="已核实" /></td>
                <td><button className="icon-button danger" onClick={() => onChange(rows.filter((item) => item.id !== row.id))} title="删除该行"><Trash2 size={15} /></button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length === 0 && <div className="empty-rows"><Database size={20} /><span>尚无燃料行，点击右上角「添加燃料行」开始填写。</span></div>}
    </div>
  );
}

function FactorTable({ rows, list, onChange, typeLabel = "种类", amountLabel = "消耗量 (t)", efLabel = "排放因子 (tCO₂/t)" }: {
  rows: CetsFactorRow[]; list: Array<[string, number]>; onChange: (rows: CetsFactorRow[]) => void;
  typeLabel?: string; amountLabel?: string; efLabel?: string;
}) {
  const setRow = (id: string, patch: Partial<CetsFactorRow>) => onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  const changeType = (row: CetsFactorRow, type: string) => setRow(row.id, { type, ef: list.find(([name]) => name === type)?.[1] ?? row.ef });
  return (
    <div className="table-scroll">
      <table className="data-table cets-factor-table">
        <thead><tr><th>{typeLabel}</th><th>{amountLabel}</th><th>{efLabel}</th><th>排放量 tCO₂（自动）</th><th>数据来源</th><th>已核实</th><th /></tr></thead>
        <tbody>
          {rows.map((row) => {
            const options = list.some(([name]) => name === row.type) ? list : [[row.type || "其他", row.ef] as [string, number], ...list];
            return (
              <tr key={row.id}>
                <td><select value={row.type} onChange={(e) => changeType(row, e.target.value)}>{options.map(([name]) => <option key={name} value={name}>{name}</option>)}</select></td>
                <td><input type="number" min={0} step="any" value={numText(row.amount)} onChange={(e) => setRow(row.id, { amount: Number(e.target.value) || 0 })} placeholder="0" /></td>
                <td><input type="number" min={0} step="any" value={numText(row.ef)} onChange={(e) => setRow(row.id, { ef: Number(e.target.value) || 0 })} /></td>
                <td className="cets-emission-cell">{fmt(row.amount * row.ef, 2)}</td>
                <td><input value={row.source || ""} onChange={(e) => setRow(row.id, { source: e.target.value })} placeholder="台账 / 检测报告" /></td>
                <td className="cets-check-cell"><input type="checkbox" checked={!!row.verified} onChange={(e) => setRow(row.id, { verified: e.target.checked })} aria-label="已核实" /></td>
                <td><button className="icon-button danger" onClick={() => onChange(rows.filter((item) => item.id !== row.id))} title="删除该行"><Trash2 size={15} /></button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length === 0 && <div className="empty-rows"><Database size={20} /><span>尚无数据行。</span></div>}
    </div>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <button className="primary-button small" onClick={onClick}><Plus size={15} /> {label}</button>;
}

function PowerForm({ data, updateData }: { data: CetsData; updateData: UpdateData }) {
  const power = data.power;
  const setPower = (patch: Partial<CetsData["power"]>) => updateData((d) => ({ ...d, power: { ...d.power, ...patch } }));
  const setUnits = (units: CetsPowerUnitRow[]) => setPower({ units });
  const setUnit = (id: string, patch: Partial<CetsPowerUnitRow>) => setUnits(power.units.map((unit) => (unit.id === id ? { ...unit, ...patch } : unit)));
  return (
    <div className="stack">
      <Card title="附表 C.2 机组及生产设施信息" note="按机组逐台填写；自备电厂一并填列。" action={<AddButton label="添加机组" onClick={() => setUnits([...power.units, newPowerUnit(power.units.length)])} />}>
        <div className="table-scroll">
          <table className="data-table cets-unit-table">
            <thead><tr><th>机组名称</th><th>燃料类型</th><th>燃料名称</th><th>机组类别</th><th>装机容量 MW</th><th>锅炉 / 燃气轮机</th><th>锅炉类型</th><th>汽轮机排汽冷却方式</th><th>数据来源</th><th /></tr></thead>
            <tbody>
              {power.units.map((unit) => (
                <tr key={unit.id}>
                  <td><input value={unit.unitName} onChange={(e) => setUnit(unit.id, { unitName: e.target.value })} /></td>
                  <td><select value={unit.fuelType} onChange={(e) => setUnit(unit.id, { fuelType: e.target.value })}>{["燃煤", "燃气", "燃油", "煤矸石", "生物质掺烧", "其他"].map((item) => <option key={item} value={item}>{item}</option>)}</select></td>
                  <td><input value={unit.fuelName} onChange={(e) => setUnit(unit.id, { fuelName: e.target.value })} /></td>
                  <td><select value={unit.unitClass} onChange={(e) => setUnit(unit.id, { unitClass: e.target.value })}>{["常规燃煤机组", "非常规燃煤机组", "燃气机组", "燃油机组", "热电联产机组", "其他"].map((item) => <option key={item} value={item}>{item}</option>)}</select></td>
                  <td><input type="number" min={0} step="any" value={numText(unit.capacityMw)} onChange={(e) => setUnit(unit.id, { capacityMw: Number(e.target.value) || 0 })} /></td>
                  <td><input value={unit.boiler} onChange={(e) => setUnit(unit.id, { boiler: e.target.value })} placeholder="锅炉 / 燃气轮机型号" /></td>
                  <td><input value={unit.boilerType || ""} onChange={(e) => setUnit(unit.id, { boilerType: e.target.value })} placeholder="煤粉炉 / 循环流化床等" /></td>
                  <td><input value={unit.coolingType || ""} onChange={(e) => setUnit(unit.id, { coolingType: e.target.value })} placeholder="水冷开式 / 空冷等" /></td>
                  <td><input value={unit.source || ""} onChange={(e) => setUnit(unit.id, { source: e.target.value })} placeholder="生产台账 / 铭牌" /></td>
                  <td><button className="icon-button danger" onClick={() => setUnits(power.units.filter((item) => item.id !== unit.id))}><Trash2 size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {power.units.length === 0 && <div className="empty-rows"><Database size={20} /><span>尚无机组信息。</span></div>}
        </div>
      </Card>

      <Card title="附表 C.3 化石燃料燃烧排放表" note="E燃烧 = Σ（FCi × Car,i × OFi × 44/12）；实测元素碳时直接使用 Car，未实测时 Car = NCVar × CC。燃煤低位发热量无实测取 26.7 GJ/t；单位热值含碳量常规 0.03085、非常规 0.02858 tC/GJ；碳氧化率按国家温室气体排放因子数据库取值（此处给出缺省值，可修改）。" action={<AddButton label="添加燃料行" onClick={() => setPower({ fuels: [...power.fuels, newFuelRow("power")] })} />}>
        <FuelTable industry="power" rows={power.fuels} onChange={(fuels) => setPower({ fuels })} showUnit unitLabel="机组名称" useOf carColumn />
      </Card>

      <Card title="附表 C.4 生产数据及排放量汇总表" note="发电量、供热量、运行小时数来自生产报表或结算凭证；负荷系数 X = 发电量 ÷ Σ（机组容量 Pe × 运行小时数 t）× 100%。">
        <div className="form-grid">
          <Field label="发电量（MW·h，发电机端输出总电量）"><input type="number" min={0} step="any" value={numText(power.powerGenMwh)} onChange={(e) => setPower({ powerGenMwh: Number(e.target.value) || 0 })} /></Field>
          <Field label="供热量（GJ）"><input type="number" min={0} step="any" value={numText(power.heatGj)} onChange={(e) => setPower({ heatGj: Number(e.target.value) || 0 })} /></Field>
          <Field label="运行小时数（h）"><input type="number" min={0} step="any" value={numText(power.operatingHours)} onChange={(e) => setPower({ operatingHours: Number(e.target.value) || 0 })} /></Field>
          <Field label="购入使用电量（MW·h，辅助参数）"><input type="number" min={0} step="any" value={data.profile.purchasedPower || ""} onChange={(e) => updateData((d) => ({ ...d, profile: { ...d.profile, purchasedPower: e.target.value } }))} placeholder="2026 年度起仅作辅助参数报告" /></Field>
        </div>
      </Card>

      <Card title="附表 C.6 辅助参数：掺烧生物质（含垃圾、污泥）" note="仅统计燃料中化石燃料的二氧化碳排放；掺烧生物质热量占比 P =（Qcr ÷ η − ΣFC×NCV）÷（Qcr ÷ η）× 100%。未掺烧生物质可留空。">
        <div className="form-grid">
          <Field label="锅炉产热量 Qcr（GJ）"><input type="number" min={0} step="any" value={numText(power.boilerHeatGj)} onChange={(e) => setPower({ boilerHeatGj: Number(e.target.value) || 0 })} /></Field>
          <Field label="锅炉效率 η（%）"><input type="number" min={0} max={100} step="any" value={numText(power.boilerEfficiency)} onChange={(e) => setPower({ boilerEfficiency: Number(e.target.value) || 0 })} /></Field>
        </div>
      </Card>
    </div>
  );
}

function SteelForm({ data, updateData }: { data: CetsData; updateData: UpdateData }) {
  const steel = data.steel;
  const setSteel = (patch: Partial<CetsData["steel"]>) => updateData((d) => ({ ...d, steel: { ...d.steel, ...patch } }));
  const setProcessRow = (id: string, patch: Partial<CetsProcessRow>) => setSteel({ processRows: steel.processRows.map((row) => (row.id === id ? { ...row, ...patch } : row)) });
  const changeProcessFuel = (row: CetsProcessRow, fuel: string) => {
    const def = findFuelDefault("steel", fuel);
    setProcessRow(row.id, { fuel, ncv: def?.ncv ?? row.ncv, cc: def?.cc ?? row.cc });
  };
  const setBlendRow = (id: string, patch: Partial<CetsBlendPowerRow>) => setSteel({ blendPowerRows: steel.blendPowerRows.map((row) => (row.id === id ? { ...row, ...patch } : row)) });
  const changeBlendFuel = (row: CetsBlendPowerRow, fuel: string) => {
    const def = findFuelDefault("steel", fuel);
    setBlendRow(row.id, { fuel, ncv: def?.ncv ?? row.ncv, cc: def?.cc ?? row.cc, of: def?.of ?? row.of });
  };
  const setProduct = (id: string, patch: Partial<CetsProcessProductRow>) => setSteel({ processProducts: steel.processProducts.map((row) => (row.id === id ? { ...row, ...patch } : row)) });
  const productRow = (row: CetsProcessProductRow) => {
    const net = steel.processRows.filter((item) => item.process === row.process).reduce((sum, item) => sum + (item.direction === "in" ? 1 : -1) * item.amount * item.ncv * item.cc * 44 / 12, 0);
    return row.output > 0 ? fmt(net / row.output, 4) : "—";
  };
  return (
    <div className="stack">
      <Card title="企业层级：化石燃料燃烧（物料平衡法）" note="E燃烧 = Σ（FC × NCV × CC × 44/12）；固体、液体、气体燃料均按物料平衡法不乘碳氧化率。焦炭低位发热量取附录 A 缺省值；其他固体燃料可用每批次实测值或附录 A 缺省值，取值方式当年确定后不得更改。" action={<AddButton label="添加燃料行" onClick={() => setSteel({ fuels: [...steel.fuels, newFuelRow("steel")] })} />}>
        <FuelTable industry="steel" rows={steel.fuels} onChange={(fuels) => setSteel({ fuels })} useOf={false} />
      </Card>

      <div className="two-column cets-two-column">
        <Card title="过程排放：碳酸盐分解" note="石灰石、白云石消耗量 × 附表 A.2 缺省排放因子。" action={<AddButton label="添加" onClick={() => setSteel({ carbonates: [...steel.carbonates, newFactorRow(STEEL_CARBONATES)] })} />}>
          <FactorTable rows={steel.carbonates} list={STEEL_CARBONATES} onChange={(carbonates) => setSteel({ carbonates })} />
        </Card>
        <Card title="过程排放：电极消耗" note="P电极 × EF电极（缺省 3.663 tCO₂/t）。">
          <div className="form-grid">
            <Field label="电极消耗量（t）"><input type="number" min={0} step="any" value={numText(steel.electrode.consumption)} onChange={(e) => setSteel({ electrode: { ...steel.electrode, consumption: Number(e.target.value) || 0 } })} /></Field>
            <Field label="电极排放因子（tCO₂/t）"><input type="number" min={0} step="any" value={numText(steel.electrode.ef)} onChange={(e) => setSteel({ electrode: { ...steel.electrode, ef: Number(e.target.value) || 0 } })} /></Field>
            <Field label="数据来源"><input value={steel.electrode.source || ""} onChange={(e) => setSteel({ electrode: { ...steel.electrode, source: e.target.value } })} placeholder="台账 / 检测报告" /></Field>
            <Field label="核实状态"><label className="cets-inline-check"><input type="checkbox" checked={!!steel.electrode.verified} onChange={(e) => setSteel({ electrode: { ...steel.electrode, verified: e.target.checked } })} /> 已核实</label></Field>
          </div>
        </Card>
      </div>

      <div className="two-column cets-two-column">
        <Card title="过程排放：外购含碳原料" note="生铁、直接还原铁、废钢、铁合金等 × 附表 A.2 排放因子。" action={<AddButton label="添加" onClick={() => setSteel({ carbonRaw: [...steel.carbonRaw, newFactorRow(STEEL_CARBON_RAW)] })} />}>
          <FactorTable rows={steel.carbonRaw} list={STEEL_CARBON_RAW} onChange={(carbonRaw) => setSteel({ carbonRaw })} />
        </Card>
        <Card title="扣减：含碳产品隐含排放" note="粗钢、外销生铁、焦油、粗苯 × 附表 A.2 因子予以扣减（不扣减外销冶金渣）。" action={<AddButton label="添加" onClick={() => setSteel({ carbonProduct: [...steel.carbonProduct, newFactorRow(STEEL_CARBON_PRODUCT)] })} />}>
          <FactorTable rows={steel.carbonProduct} list={STEEL_CARBON_PRODUCT} onChange={(carbonProduct) => setSteel({ carbonProduct })} />
        </Card>
      </div>

      <Card title="附表 C.4 工序层级：化石燃料净消耗排放" note="E工序,j = Σ（输入 FC × NCV × CC × 44/12）− Σ（输出 FC × NCV × CC × 44/12）；覆盖焦化、烧结、球团、炼铁、转炉炼钢、电炉炼钢六大工序。" action={<AddButton label="添加工序行" onClick={() => setSteel({ processRows: [...steel.processRows, newSteelProcessRow()] })} />}>
        <div className="table-scroll">
          <table className="data-table cets-process-table">
            <thead><tr><th>工序</th><th>方向</th><th>燃料品种</th><th>数量</th><th>单位</th><th>低位发热量</th><th>单位热值含碳量</th><th>排放量 tCO₂（自动）</th><th>数据来源</th><th>已核实</th><th /></tr></thead>
            <tbody>
              {steel.processRows.map((row) => {
                const options = fuelDefaults("steel").some((item) => item.fuel === row.fuel) ? fuelDefaults("steel") : [...fuelDefaults("steel"), { fuel: row.fuel, state: "solid" as const, ncv: 0, cc: 0, of: 0 }];
                const value = row.amount * row.ncv * row.cc * 44 / 12;
                return (
                  <tr key={row.id}>
                    <td><select value={row.process} onChange={(e) => setProcessRow(row.id, { process: e.target.value })}>{STEEL_PROCESSES.map((item) => <option key={item} value={item}>{item}</option>)}</select></td>
                    <td><select value={row.direction} onChange={(e) => setProcessRow(row.id, { direction: e.target.value as "in" | "out" })}><option value="in">输入</option><option value="out">输出</option></select></td>
                    <td><select value={row.fuel} onChange={(e) => changeProcessFuel(row, e.target.value)}>{options.map((item) => <option key={item.fuel} value={item.fuel}>{item.fuel}</option>)}</select></td>
                    <td><input type="number" min={0} step="any" value={numText(row.amount)} onChange={(e) => setProcessRow(row.id, { amount: Number(e.target.value) || 0 })} /></td>
                    <td className="cets-unit-cell">{fuelUnit(row.fuel, "steel")}</td>
                    <td><input type="number" min={0} step="any" value={numText(row.ncv)} onChange={(e) => setProcessRow(row.id, { ncv: Number(e.target.value) || 0 })} /></td>
                    <td><input type="number" min={0} step="any" value={numText(row.cc)} onChange={(e) => setProcessRow(row.id, { cc: Number(e.target.value) || 0 })} /></td>
                    <td className="cets-emission-cell">{row.direction === "in" ? "" : "−"}{fmt(value, 2)}</td>
                    <td><input value={row.source || ""} onChange={(e) => setProcessRow(row.id, { source: e.target.value })} placeholder="计量 / 生产台账" /></td>
                    <td className="cets-check-cell"><input type="checkbox" checked={!!row.verified} onChange={(e) => setProcessRow(row.id, { verified: e.target.checked })} aria-label="已核实" /></td>
                    <td><button className="icon-button danger" onClick={() => setSteel({ processRows: steel.processRows.filter((item) => item.id !== row.id) })}><Trash2 size={15} /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {steel.processRows.length === 0 && <div className="empty-rows"><Database size={20} /><span>尚无工序输入 / 输出行。</span></div>}
        </div>
      </Card>

      <Card title="掺烧自产二次能源的化石燃料发电设施" note="E掺烧,x = Σ（FCi,x × NCVar,i,x × CCi,x × OFi,x × 44/12）；碳氧化率取值与发电设施指南一致（固体 / 气体 99%、液体 98%）。" action={<AddButton label="添加掺烧发电设施" onClick={() => setSteel({ blendPowerRows: [...steel.blendPowerRows, newSteelBlendRow()] })} />}>
        <div className="table-scroll">
          <table className="data-table cets-blend-table">
            <thead><tr><th>机组名称</th><th>燃料品种</th><th>消耗量</th><th>单位</th><th>低位发热量</th><th>单位热值含碳量</th><th>碳氧化率 %</th><th>排放量 tCO₂（自动）</th><th>数据来源</th><th>已核实</th><th /></tr></thead>
            <tbody>
              {steel.blendPowerRows.map((row) => {
                const options = fuelDefaults("steel").some((item) => item.fuel === row.fuel) ? fuelDefaults("steel") : [...fuelDefaults("steel"), { fuel: row.fuel, state: "solid" as const, ncv: 0, cc: 0, of: 0 }];
                const value = row.amount * row.ncv * row.cc * (row.of / 100) * 44 / 12;
                return (
                  <tr key={row.id}>
                    <td><input value={row.unitName} onChange={(e) => setBlendRow(row.id, { unitName: e.target.value })} /></td>
                    <td><select value={row.fuel} onChange={(e) => changeBlendFuel(row, e.target.value)}>{options.map((item) => <option key={item.fuel} value={item.fuel}>{item.fuel}</option>)}</select></td>
                    <td><input type="number" min={0} step="any" value={numText(row.amount)} onChange={(e) => setBlendRow(row.id, { amount: Number(e.target.value) || 0 })} /></td>
                    <td className="cets-unit-cell">{fuelUnit(row.fuel, "steel")}</td>
                    <td><input type="number" min={0} step="any" value={numText(row.ncv)} onChange={(e) => setBlendRow(row.id, { ncv: Number(e.target.value) || 0 })} /></td>
                    <td><input type="number" min={0} step="any" value={numText(row.cc)} onChange={(e) => setBlendRow(row.id, { cc: Number(e.target.value) || 0 })} /></td>
                    <td><input type="number" min={0} max={100} step="any" value={numText(row.of)} onChange={(e) => setBlendRow(row.id, { of: Number(e.target.value) || 0 })} /></td>
                    <td className="cets-emission-cell">{fmt(value, 2)}</td>
                    <td><input value={row.source || ""} onChange={(e) => setBlendRow(row.id, { source: e.target.value })} /></td>
                    <td className="cets-check-cell"><input type="checkbox" checked={!!row.verified} onChange={(e) => setBlendRow(row.id, { verified: e.target.checked })} aria-label="已核实" /></td>
                    <td><button className="icon-button danger" onClick={() => setSteel({ blendPowerRows: steel.blendPowerRows.filter((item) => item.id !== row.id) })}><Trash2 size={15} /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {steel.blendPowerRows.length === 0 && <div className="empty-rows"><Database size={20} /><span>无掺烧自产二次能源的化石燃料发电设施可留空。</span></div>}
        </div>
      </Card>

      <Card title="产品产量（附表 C.3 / C.4）" note="企业层级产品产量为粗钢产量，单位粗钢碳排放量 = E企业 ÷ 粗钢产量；工序产品产量用于计算工序单位产品排放。">
        <div className="form-grid">
          <Field label="粗钢产量（t）"><input type="number" min={0} step="any" value={numText(steel.crudeSteelOutput)} onChange={(e) => setSteel({ crudeSteelOutput: Number(e.target.value) || 0 })} /></Field>
        </div>
        <div className="table-scroll cets-mt">
          <table className="data-table cets-product-table">
            <thead><tr><th>工序</th><th>产品</th><th>产品产量（t）</th><th>工序单位产品排放（tCO₂/t，自动）</th><th /></tr></thead>
            <tbody>
              {steel.processProducts.map((row) => (
                <tr key={row.id}>
                  <td><select value={row.process} onChange={(e) => setProduct(row.id, { process: e.target.value, product: STEEL_PROCESS_PRODUCTS[e.target.value] || row.product })}>{STEEL_PROCESSES.map((item) => <option key={item} value={item}>{item}</option>)}</select></td>
                  <td><input value={row.product} onChange={(e) => setProduct(row.id, { product: e.target.value })} /></td>
                  <td><input type="number" min={0} step="any" value={numText(row.output)} onChange={(e) => setProduct(row.id, { output: Number(e.target.value) || 0 })} /></td>
                  <td className="cets-emission-cell">{productRow(row)}</td>
                  <td><button className="icon-button danger" onClick={() => setSteel({ processProducts: steel.processProducts.filter((item) => item.id !== row.id) })}><Trash2 size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {steel.processProducts.length === 0 && <div className="empty-rows"><Database size={20} /><span>尚未添加工序产品产量。</span></div>}
        </div>
        <div className="cets-inline-add"><button className="ghost-button small" onClick={() => setSteel({ processProducts: [...steel.processProducts, newProcessProduct()] })}><Plus size={14} /> 添加工序产品产量</button></div>
      </Card>
    </div>
  );
}

function CementForm({ data, updateData }: { data: CetsData; updateData: UpdateData }) {
  const cement = data.cement;
  const setCement = (patch: Partial<CetsData["cement"]>) => updateData((d) => ({ ...d, cement: { ...d.cement, ...patch } }));
  const setLine = (id: string, patch: Partial<CetsClinkerLine>) => setCement({ lines: cement.lines.map((line) => (line.id === id ? { ...line, ...patch } : line)) });
  const setAlt = (id: string, patch: Partial<CetsAltRawRow>) => setCement({ altRaw: cement.altRaw.map((row) => (row.id === id ? { ...row, ...patch } : row)) });
  return (
    <div className="stack">
      <Card title="附表 E.2 熟料生产线及熟料产量" note="熟料产量 = 消耗量 + 外销量 + 期末库存 − 期初库存 − 购进量；熟料类别决定过程排放因子（硅酸盐 0.535、白色 0.550、硫（铁）铝酸盐 0.413、铝酸盐 0.292 tCO₂/t）。" action={<AddButton label="添加生产线" onClick={() => setCement({ lines: [...cement.lines, newClinkerLine(cement.lines.length)] })} />}>
        <div className="table-scroll">
          <table className="data-table cets-line-table">
            <thead><tr><th>生产线名称</th><th>熟料类别</th><th>熟料产量（t）</th><th>过程排放因子（tCO₂/t）</th><th>数据来源</th><th /></tr></thead>
            <tbody>
              {cement.lines.map((line) => (
                <tr key={line.id}>
                  <td><input value={line.name} onChange={(e) => setLine(line.id, { name: e.target.value })} /></td>
                  <td><select value={line.clinkerType} onChange={(e) => setLine(line.id, { clinkerType: e.target.value })}>{CEMENT_CLINKER_EF.map(([name]) => <option key={name} value={name}>{name}</option>)}</select></td>
                  <td><input type="number" min={0} step="any" value={numText(line.clinkerOutput)} onChange={(e) => setLine(line.id, { clinkerOutput: Number(e.target.value) || 0 })} /></td>
                  <td className="cets-unit-cell">{fmt(CEMENT_CLINKER_EF.find(([name]) => name === line.clinkerType)?.[1] ?? 0, 3)}</td>
                  <td><input value={line.source || ""} onChange={(e) => setLine(line.id, { source: e.target.value })} placeholder="皮带秤 / 盘库表" /></td>
                  <td><button className="icon-button danger" onClick={() => setCement({ lines: cement.lines.filter((item) => item.id !== line.id) })}><Trash2 size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {cement.lines.length === 0 && <div className="empty-rows"><Database size={20} /><span>尚无熟料生产线。</span></div>}
        </div>
      </Card>

      <Card title="附表 E.4 非碳酸盐替代原料（过程排放扣减）" note="E过程,j = Qck,j × EFck,j − Σ（Qa,p,j × EFa,p）；按附表 C.2 扣减系数计算；未列入的种类不纳入核算，无法单独计量时消耗量计为 0。" action={<AddButton label="添加替代原料" onClick={() => setCement({ altRaw: [...cement.altRaw, newAltRawRow(cement.lines[0]?.name || "")] })} />}>
        <div className="table-scroll">
          <table className="data-table cets-alt-table">
            <thead><tr><th>所属生产线</th><th>替代原料种类</th><th>消耗量（t）</th><th>扣减系数（tCO₂/t）</th><th>扣减量 tCO₂（自动）</th><th>数据来源</th><th /></tr></thead>
            <tbody>
              {cement.altRaw.map((row) => (
                <tr key={row.id}>
                  <td><select value={row.lineName} onChange={(e) => setAlt(row.id, { lineName: e.target.value })}><option value="">企业层级统一扣减</option>{cement.lines.map((line) => <option key={line.id} value={line.name}>{line.name}</option>)}</select></td>
                  <td><select value={row.material} onChange={(e) => setAlt(row.id, { material: e.target.value })}>{CEMENT_ALT_RAW.map(([name]) => <option key={name} value={name}>{name}</option>)}</select></td>
                  <td><input type="number" min={0} step="any" value={numText(row.amount)} onChange={(e) => setAlt(row.id, { amount: Number(e.target.value) || 0 })} /></td>
                  <td className="cets-unit-cell">{fmt(CEMENT_ALT_RAW.find(([name]) => name === row.material)?.[1] ?? 0, 3)}</td>
                  <td className="cets-emission-cell">{fmt(row.amount * (CEMENT_ALT_RAW.find(([name]) => name === row.material)?.[1] ?? 0), 2)}</td>
                  <td><input value={row.source || ""} onChange={(e) => setAlt(row.id, { source: e.target.value })} placeholder="采购 / 配料记录" /></td>
                  <td><button className="icon-button danger" onClick={() => setCement({ altRaw: cement.altRaw.filter((item) => item.id !== row.id) })}><Trash2 size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {cement.altRaw.length === 0 && <div className="empty-rows"><Database size={20} /><span>无替代原料可留空。</span></div>}
        </div>
      </Card>

      <Card title="附表 E.3 熟料生产化石燃料燃烧排放表" note="E燃烧,j = Σ（FCck × NCV × CC × OF × 44/12）；消耗量 = 进厂量 + 期初库存 − 期末库存 − 外销量。固体燃料碳氧化率按燃烧设备取值：水泥窑 99%、发电锅炉 95%、工业锅炉 85%；液体 98%、气体 99%。无法区分煤种时低位发热量取烟煤、单位热值含碳量取褐煤缺省值。" action={<AddButton label="添加燃料行" onClick={() => setCement({ fuels: [...cement.fuels, newFuelRow("cement", { equipment: CEMENT_EQUIPMENTS[0] })] })} />}>
        <FuelTable industry="cement" rows={cement.fuels} onChange={(fuels) => setCement({ fuels })} showUnit unitLabel="生产线" useOf />
      </Card>

      <Card title="附表 E.7 发电设施及其他设施排放量" note="存在未纳入全国碳市场的发电设施的一并核算；存在纳入全国碳市场的发电设施的直接引用其经核算的排放量；其他非水泥熟料产品生产设施按适用行业指南核算。">
        <div className="form-grid">
          <Field label="发电设施排放量（tCO₂）"><input type="number" min={0} step="any" value={numText(cement.powerFacilityEmission)} onChange={(e) => setCement({ powerFacilityEmission: Number(e.target.value) || 0 })} /></Field>
          <Field label="其他设施排放量（tCO₂）"><input type="number" min={0} step="any" value={numText(cement.otherFacilityEmission)} onChange={(e) => setCement({ otherFacilityEmission: Number(e.target.value) || 0 })} /></Field>
        </div>
      </Card>
    </div>
  );
}

function AluminumForm({ data, updateData }: { data: CetsData; updateData: UpdateData }) {
  const aluminum = data.aluminum;
  const setAluminum = (patch: Partial<CetsData["aluminum"]>) => updateData((d) => ({ ...d, aluminum: { ...d.aluminum, ...patch } }));
  const setCell = (id: string, patch: Partial<CetsElectrolysisCell>) => setAluminum({ cells: aluminum.cells.map((cell) => (cell.id === id ? { ...cell, ...patch } : cell)) });
  return (
    <div className="stack">
      <Card title="附表 C.2 铝电解工序及关键参数" note="阳极消耗量：生产系统出库量（优先电子汽车衡直接计量，或按消耗块数 × 阳极炭块单重）；铝液产量：电解原铝液产量（不含正常生产槽、大修启动槽、二次启动槽和新建槽回灌的铝液产量）。阳极损失率 15.18%、含硫量 2%、灰分 0.4%、EFCF4 0.02 kgCF₄/tAl、EFC2F6 0.0011 kgC₂F₆/tAl、GWPCF4 6630、GWPC2F6 11100 为缺省值。" action={<AddButton label="添加铝电解工序" onClick={() => setAluminum({ cells: [...aluminum.cells, newElectrolysisCell(aluminum.cells.length)] })} />}>
        <div className="table-scroll">
          <table className="data-table cets-cell-table">
            <thead><tr><th>铝电解工序</th><th>阳极消耗量（t）</th><th>铝液产量（tAl）</th><th>阳极损失率 %</th><th>含硫量 %</th><th>灰分 %</th><th>EF CF₄</th><th>EF C₂F₆</th><th>GWP CF₄</th><th>GWP C₂F₆</th><th>数据来源</th><th>已核实</th><th /></tr></thead>
            <tbody>
              {aluminum.cells.map((cell) => (
                <tr key={cell.id}>
                  <td><input value={cell.name} onChange={(e) => setCell(cell.id, { name: e.target.value })} /></td>
                  <td><input type="number" min={0} step="any" value={numText(cell.anodeConsumption)} onChange={(e) => setCell(cell.id, { anodeConsumption: Number(e.target.value) || 0 })} /></td>
                  <td><input type="number" min={0} step="any" value={numText(cell.liquidAluminum)} onChange={(e) => setCell(cell.id, { liquidAluminum: Number(e.target.value) || 0 })} /></td>
                  <td><input type="number" min={0} max={100} step="any" value={numText(cell.lossRate)} onChange={(e) => setCell(cell.id, { lossRate: Number(e.target.value) || 0 })} /></td>
                  <td><input type="number" min={0} max={100} step="any" value={numText(cell.sulfur)} onChange={(e) => setCell(cell.id, { sulfur: Number(e.target.value) || 0 })} /></td>
                  <td><input type="number" min={0} max={100} step="any" value={numText(cell.ash)} onChange={(e) => setCell(cell.id, { ash: Number(e.target.value) || 0 })} /></td>
                  <td><input type="number" min={0} step="any" value={numText(cell.efCf4)} onChange={(e) => setCell(cell.id, { efCf4: Number(e.target.value) || 0 })} /></td>
                  <td><input type="number" min={0} step="any" value={numText(cell.efC2f6)} onChange={(e) => setCell(cell.id, { efC2f6: Number(e.target.value) || 0 })} /></td>
                  <td><input type="number" min={0} step="any" value={numText(cell.gwpCf4)} onChange={(e) => setCell(cell.id, { gwpCf4: Number(e.target.value) || 0 })} /></td>
                  <td><input type="number" min={0} step="any" value={numText(cell.gwpC2f6)} onChange={(e) => setCell(cell.id, { gwpC2f6: Number(e.target.value) || 0 })} /></td>
                  <td><input value={cell.source || ""} onChange={(e) => setCell(cell.id, { source: e.target.value })} placeholder="出库单 / 计量记录" /></td>
                  <td className="cets-check-cell"><input type="checkbox" checked={!!cell.verified} onChange={(e) => setCell(cell.id, { verified: e.target.checked })} aria-label="已核实" /></td>
                  <td><button className="icon-button danger" onClick={() => setAluminum({ cells: aluminum.cells.filter((item) => item.id !== cell.id) })}><Trash2 size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {aluminum.cells.length === 0 && <div className="empty-rows"><Database size={20} /><span>尚无铝电解工序。</span></div>}
        </div>
        <div className="cets-formula-strip">
          <code>E原材料 = C阳极 ×（1 − {ALUMINUM_DEFAULTS.lossRate}%）×（1 − S − A）× 44/12</code>
          <code>E阳极效应 = EFCF4 × P × GWPCF4 × 10⁻³ + EFC2F6 × P × GWPC2F6 × 10⁻³</code>
        </div>
      </Card>

      <Card title="附表 C.7 企业层级化石燃料燃烧排放表" note="E燃烧 = Σ（FC × Car × OF × 44/12）；未实测元素碳时 Car = NCV × CC；碳氧化率固体 / 液体 98%、气体 99%。" action={<AddButton label="添加燃料行" onClick={() => setAluminum({ fuels: [...aluminum.fuels, newFuelRow("aluminum")] })} />}>
        <FuelTable industry="aluminum" rows={aluminum.fuels} onChange={(fuels) => setAluminum({ fuels })} useOf carColumn />
      </Card>

      <div className="two-column cets-two-column">
        <Card title="附表 C.8 企业层级碳酸盐分解排放表" note="E碳酸盐 = Σ（ADk × EFk）；石灰石 0.44、纯碱 0.4149 tCO₂/t，至少每年检测一次。" action={<AddButton label="添加" onClick={() => setAluminum({ carbonates: [...aluminum.carbonates, newFactorRow(ALUMINUM_CARBONATES)] })} />}>
          <FactorTable rows={aluminum.carbonates} list={ALUMINUM_CARBONATES} onChange={(carbonates) => setAluminum({ carbonates })} />
        </Card>
        <Card title="附表 C.10 发电设施及其他设施排放量" note="存在未纳入全国碳市场的发电设施的一并核算；已纳入的发电设施直接引用其经核算的排放量。">
          <div className="form-grid">
            <Field label="发电设施排放量（tCO₂e）"><input type="number" min={0} step="any" value={numText(aluminum.powerFacilityEmission)} onChange={(e) => setAluminum({ powerFacilityEmission: Number(e.target.value) || 0 })} /></Field>
            <Field label="其他设施排放量（tCO₂e）"><input type="number" min={0} step="any" value={numText(aluminum.otherFacilityEmission)} onChange={(e) => setAluminum({ otherFacilityEmission: Number(e.target.value) || 0 })} /></Field>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ───────────────────────────── 第 5 步：计算与汇总 ─────────────────────────────

function StepCalc({ data, calc }: { data: CetsData; calc: CetsCalcResult }) {
  const guide = cetsGuide(data.industry);
  if (calc.verdict.status !== "in") {
    return <Card title="未纳入：先空着" note="未纳入全国碳市场配额履约管理范围的企业暂不开展本行业核算。"><div className="cets-empty-state"><ShieldCheck size={26} /><strong>{calc.verdict.label}</strong><p>{calc.verdict.reason}</p></div></Card>;
  }
  return (
    <div className="stack">
      <div className="cets-total-banner">
        <div><span>{calc.totalLabel}</span><strong>{fmt(calc.total, 2)} <small>tCO₂e</small></strong><p>纳入门槛 {fmt(CETS_THRESHOLD, 0)} tCO₂e（2.6 万吨）· {calc.total >= CETS_THRESHOLD ? "达到门槛" : "低于门槛"} · 判定依据为年度直接排放量 {fmt(data.annualDirectEmission, 0)} tCO₂e</p></div>
        <div className="cets-total-meta">
          <span>填表进度</span><b>{calc.progress.filled} / {calc.progress.total}</b>
          <span>数据状态</span><b>{calc.dataComplete ? "已有有效活动数据" : "尚未填写活动数据"}</b>
        </div>
      </div>

      {!calc.dataComplete && <Card title="尚未填写活动数据" note="请回到「填表：活动数据」填写燃料消耗量、熟料产量或阳极消耗量等，本页会自动计算。"><div className="empty-rows"><Calculator size={22} /><span>当前计算结果为 0，尚无有效活动数据。</span></div></Card>}

      <div className="metric-grid cets-metric-grid">
        {calc.metrics.map((metric) => <div className="metric-card" key={metric.label}><span>{metric.label}</span><strong>{metric.value}</strong></div>)}
      </div>

      {calc.sections.filter((section) => section.lines.length > 0 || section.total !== 0).map((section) => (
        <Card key={section.key} title={section.title} note={section.note}>
          <div className="table-scroll">
            <table className="data-table cets-calc-table">
              <thead><tr><th>项目</th><th>计算公式</th><th>结果</th><th>单位</th></tr></thead>
              <tbody>
                {section.lines.map((line, index) => <tr key={`${section.key}-${index}`}><td><strong>{line.label}</strong></td><td className="cets-formula-cell">{line.formula}</td><td className="cets-emission-cell">{fmt(line.result, 4)}</td><td>{line.unit}</td></tr>)}
                <tr className="cets-total-row"><td colSpan={2}>小计</td><td>{fmt(section.total, 4)}</td><td>{section.unit}</td></tr>
              </tbody>
            </table>
          </div>
        </Card>
      ))}

      {calc.warnings.length > 0 && (
        <Card title={`待复核事项（${calc.warnings.length}）`} note="以下为工具根据填写情况自动提示，不构成核查结论。">
          <ul className="cets-warning-list">{calc.warnings.map((warning) => <li key={warning}><CircleAlert size={15} /><span>{warning}</span></li>)}</ul>
        </Card>
      )}

      {guide && (
        <Card title="官方公式依据" note={`${guide.guidelineTitle}（${guide.guidelineCode}）`}>
          <div className="cets-callout"><code>{guide.formula}</code></div>
          <p className="cets-hint">核算结果由上方填写的活动数据与参数实时计算；正式报送前请与原始台账、检测报告及全国碳市场管理平台口径逐项核对。</p>
        </Card>
      )}
    </div>
  );
}

// ───────────────────────────── 第 6 步：数据质量 ─────────────────────────────

function StepQuality({ data, updateData }: { data: CetsData; updateData: UpdateData }) {
  const guide = cetsGuide(data.industry);
  const setQuality = (patch: Partial<CetsData["quality"]>) => updateData((d) => ({ ...d, quality: { ...d.quality, ...patch } }));
  return (
    <div className="stack">
      <Card title={`数据质量控制方案${guide ? `（${guide.qualityAppendix}）` : ""}`} note="说明计量器具配备与检定、检测频次、缺失数据处理、月度信息化存证（每月结束后 40 个自然日内上传全国碳市场管理平台）等安排。留空时，报告与导出会按所选行业指南自动生成通用条款，正式报送前请结合企业实际复核。">
        <div className="form-grid">
          <Field label="数据质量控制方案" wide><textarea rows={6} value={data.quality.dqPlan} onChange={(e) => setQuality({ dqPlan: e.target.value })} placeholder="例如：燃料消耗量采用校验合格的皮带秤计量，每月校验一次；燃煤元素碳含量每日入炉煤检测加权平均……" /></Field>
          <Field label="计量器具与检测说明" wide><textarea rows={4} value={data.quality.meterNote} onChange={(e) => setQuality({ meterNote: e.target.value })} placeholder="计量器具名称、编号、检定 / 校准周期，检测报告编号（CMA / CNAS）等" /></Field>
          <Field label="证据与台账说明" wide><textarea rows={4} value={data.quality.evidenceNote} onChange={(e) => setQuality({ evidenceNote: e.target.value })} placeholder="原始记录、购销存台账、结算凭证、检测报告的编号与存放位置" /></Field>
          <Field label="内部复核人"><input value={data.quality.reviewer} onChange={(e) => setQuality({ reviewer: e.target.value })} placeholder="姓名 / 部门" /></Field>
          <Field label="复核日期"><input type="date" value={data.quality.reviewDate} onChange={(e) => setQuality({ reviewDate: e.target.value })} /></Field>
        </div>
      </Card>
      {guide && (
        <div className="two-column cets-two-column">
          <Card title="资料清单（按指南）" note="逐项确认是否留存。"><div className="check-list">{guide.checklist.map((item) => <div key={item}><span><Check size={15} /></span>{item}</div>)}</div></Card>
          <Card title="月度信息化存证提示" note="关键参数与辅助参数按月存证。">
            <ul className="cets-bullet-list">
              <li>每月结束后 40 个自然日内，将关键参数及辅助参数月度数据上传全国碳市场管理平台。</li>
              <li>关键参数：{guide.label}指南规定的活动数据、低位发热量、元素碳含量 / 熟料产量 / 阳极消耗量等。</li>
              <li>数据缺失时应说明原因、补测或按指南规定的缺省值 / 保守取值处理。</li>
              <li>原始记录与凭证保存期限不少于 5 年。</li>
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}

// ───────────────────────────── 第 7 步：报告与导出 ─────────────────────────────

function StepReport({ project, data, calc, busy, error, updateReport, onExport }: {
  project: CarbonProject; data: CetsData; calc: CetsCalcResult; busy: string | null; error: string;
  updateReport: (patch: Partial<CarbonProject["report"]>) => void; onExport: (kind: CetsExportKind) => void;
}) {
  const guide = cetsGuide(data.industry);
  const inScope = calc.verdict.status === "in" && !!guide;
  const formalReady = inScope && calc.dataComplete;
  return (
    <div className="export-layout cets-export-layout">
      <div className="export-preview"><CetsReportDocument project={project} /></div>
      <aside className="export-panel">
        <h2>年度排放报告</h2>
        <p className="export-note">{inScope && guide ? `当前行业：${guide.label}。年度排放报告按${guide.reportAppendix}编制（${guide.reportTables.length}张附表）；数据质量控制方案按${guide.qualityAppendix}；信息公开表按${guide.disclosureAppendix}；附录依据覆盖${guide.appendixIndex.map((item) => `附录${item.code}`).join("、")}。` : "未纳入全国碳市场配额履约管理范围，暂不出具排放报告；可导出项目 JSON 备份。"}</p>
        <div className="cets-export-progress">
          <div><span>填表进度</span><b>{calc.progress.percent}%</b></div>
          <i><b style={{ width: `${calc.progress.percent}%` }} /></i>
          <div><span>{calc.totalLabel}</span><b>{fmt(calc.total, 2)} tCO₂e</b></div>
        </div>
        {calc.warnings.length > 0 && inScope && (
          <div className="export-warning"><CircleAlert /><div><strong>待复核 {calc.warnings.length} 项</strong><p>{calc.warnings.slice(0, 3).join("；")}</p></div></div>
        )}
        {error && <div className="export-warning"><CircleAlert /><div><strong>操作未完成</strong><p>{error}</p></div></div>}
        {inScope && !calc.dataComplete && <div className="export-warning"><CircleAlert /><div><strong>尚未填写有效活动数据</strong><p>请先完成「填表：活动数据」，否则报告附表为空、排放量为 0。</p></div></div>}
        <div className="export-buttons">
          <span className="export-group-title">年度排放报告 · {guide ? guide.reportAppendix : "指南附录"}</span>
          <button disabled={busy !== null || !formalReady} onClick={() => onExport("formal")} className="primary-export"><Download />{busy === "formal" ? "正在生成…" : "导出正式版 Word 报告"}</button>
          <button disabled={busy !== null || !inScope} onClick={() => onExport("draft")}><Download />{busy === "draft" ? "正在生成…" : "导出 Word 草稿（未填项自动标记）"}</button>
          <span className="export-group-title">指南要求文件与附录依据</span>
          <button disabled={busy !== null || !inScope} onClick={() => onExport("quality")}><ListChecks />{busy === "quality" ? "正在生成…" : `数据质量控制方案（${guide ? guide.qualityAppendix : "附录 B / D"}）`}</button>
          <button disabled={busy !== null || !formalReady} onClick={() => onExport("disclosure")}><ShieldCheck />{busy === "disclosure" ? "正在生成…" : `信息公开表（${guide ? guide.disclosureAppendix : "附录 D / F"}）`}</button>
          <button disabled={busy !== null || !inScope} onClick={() => onExport("appendix")}><BookOpen />{busy === "appendix" ? "正在生成…" : `指南附录与参数依据（${guide && guide.appendixIndex.length ? `附录 ${guide.appendixIndex[0].code}–${guide.appendixIndex[guide.appendixIndex.length - 1].code}` : "指南附录"}）`}</button>
          <span className="export-group-title">整套报告包与数据文件</span>
          <button disabled={busy !== null || !inScope} onClick={() => onExport("package")}><Download />{busy === "package" ? "正在打包…" : "全套报告包 ZIP（报告＋质控＋公开表＋附录依据＋工作簿＋备份）"}</button>
          <button disabled={busy !== null || !inScope} onClick={() => onExport("xlsx")}><Database />{busy === "xlsx" ? "正在生成…" : "导出核算工作簿 Excel（附表 + 计算过程）"}</button>
          <button disabled={busy !== null || !inScope} onClick={() => onExport("pdf")}><FileBarChart />{busy === "pdf" ? "正在生成…" : "导出报告 PDF（当前网页预览）"}</button>
          <button disabled={busy !== null} onClick={() => onExport("json")}><FileText />项目备份 JSON</button>
        </div>
        <label className="cets-report-conclusion">
          <span>编制结论（可选，进入报告）</span>
          <textarea rows={4} value={project.report.customConclusion || ""} onChange={(e) => updateReport({ customConclusion: e.target.value })} placeholder="可补充企业排放总体判断、主要排放源、数据质量说明与后续管理建议。" />
        </label>
        <p className="export-note">报告由工具根据录入数据与官方缺省因子自动生成，不构成第三方核查结论；正式报送前须完成数据核实与内部复核。导出 PDF 前请保持本页预览打开。</p>
      </aside>
    </div>
  );
}

// ───────────────────────────── 公共小组件 ─────────────────────────────

function Card({ title, note, action, children }: { title: string; note?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return <section className="content-card cets-card"><header><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{action}</header>{children}</section>;
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return <label className={wide ? "field wide" : "field"}><span>{label}</span>{children}</label>;
}

export { createDefaultCetsData };
