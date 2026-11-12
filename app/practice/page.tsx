"use client";

import { useEffect, useMemo, useRef, useState } from "react";
/* eslint-disable @next/next/no-html-link-for-pages */
import { ArrowLeft, ArrowRight, BookOpen, Calculator, Copy, Download, FileDown, FolderOpen, Plus, Save, Trash2, Upload } from "lucide-react";
import {
  calculateAlternative, calculateAssets, calculateCcer, calculateEnergy, calculatePark,
  calculateRows, moduleDescriptions, moduleNames, newProject, newRow, parseProjects,
  PROJECT_STORAGE_KEY, sumRows, supportedKinds,
  type ActivityRow, type PlotRow, type PracticeProject, type ProjectKind,
} from "../../lib/practice";
import { exportProjectExcel, exportProjectJson, importProjectExcel } from "../../lib/practice-export";
import "./practice.css";

const groupOptions: Partial<Record<ProjectKind, string[]>> = {
  enterprise: ["范围一", "范围二", "范围三"], energy: ["电力", "燃气", "燃料", "其他"],
  product: ["原材料", "生产", "运输", "包装", "废弃处理"],
  cbam: ["直接排放", "间接排放"], esg: ["范围一", "范围二", "范围三"],
  epd: ["原材料", "生产", "运输", "包装", "使用", "废弃处理"],
};
const dataKindNames = { user: "用户输入", official: "正式依据", example: "示例数据", estimate: "估算数据" };
const pddItems = ["地块边界矢量与面积来源", "造林前土地利用证明", "林木及减排量权属材料", "项目业主与所有权人协议", "作业设计与验收资料", "监测计划与样地资料", "方法学适用性核对", "利益相关方及公示资料"];
const toolPresets = [
  { id: "power", title: "电力排放", amount: "用电量", unit: "kWh", factor: "kgCO₂e/kWh", mode: "multiply" },
  { id: "gas", title: "天然气排放", amount: "天然气用量", unit: "m³", factor: "kgCO₂e/m³", mode: "multiply" },
  { id: "coal", title: "煤炭排放", amount: "煤炭用量", unit: "t", factor: "kgCO₂e/t", mode: "multiply" },
  { id: "tce", title: "综合能源消费", amount: "能源用量", unit: "原单位", factor: "tce/原单位", mode: "direct" },
  { id: "saving", title: "节能量", amount: "基线能耗", unit: "tce", factor: "改造后能耗(tce)", mode: "subtract" },
  { id: "reduction", title: "减排量", amount: "基线排放", unit: "tCO₂e", factor: "项目排放(tCO₂e)", mode: "subtract" },
  { id: "intensity", title: "排放强度", amount: "排放总量", unit: "tCO₂e", factor: "产值或产量", mode: "divide" },
  { id: "solar", title: "光伏减排情景", amount: "光伏自用电量", unit: "kWh", factor: "kgCO₂e/kWh", mode: "multiply" },
  { id: "asset", title: "碳资产价值情景", amount: "数量", unit: "tCO₂e", factor: "元/tCO₂e", mode: "direct" },
] as const;

function format(value: number | null | undefined, digits = 2) {
  return value === null || value === undefined || !Number.isFinite(value) ? "待计算" : value.toLocaleString("zh-CN", { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

function InputField({ label, value, onChange, hint, type = "text" }: { label: string; value: string; onChange: (value: string) => void; hint?: string; type?: string }) {
  return <label className="practice-field"><span>{label}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} />{hint ? <small>{hint}</small> : null}</label>;
}

export default function PracticePage() {
  const [projects, setProjects] = useState<PracticeProject[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [message, setMessage] = useState("");
  const [showToolbox, setShowToolbox] = useState(false);
  const [toolId, setToolId] = useState<(typeof toolPresets)[number]["id"]>("power");
  const [toolAmount, setToolAmount] = useState("");
  const [toolFactor, setToolFactor] = useState("");
  const [toolSource, setToolSource] = useState("");
  const [toolYear, setToolYear] = useState("");
  const jsonInput = useRef<HTMLInputElement>(null);
  const excelInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const stored = parseProjects(window.localStorage.getItem(PROJECT_STORAGE_KEY));
    const requested = new URLSearchParams(window.location.search).get("project");
    const requestedModule = new URLSearchParams(window.location.search).get("module") as ProjectKind | null;
    const createRequested = new URLSearchParams(window.location.search).get("new") === "1";
    const matchingModule = requestedModule && supportedKinds.includes(requestedModule)
      && !createRequested ? stored.find((item) => item.kind === requestedModule) : null;
    const created = requestedModule && supportedKinds.includes(requestedModule) && !matchingModule
      ? newProject(requestedModule) : null;
    if (created && createRequested) window.history.replaceState(null, "", `/practice?project=${encodeURIComponent(created.id)}`);
    const timer = window.setTimeout(() => {
      setProjects(created ? [created, ...stored] : stored);
      setSelectedId(requested && stored.some((item) => item.id === requested) ? requested : matchingModule?.id ?? created?.id ?? stored[0]?.id ?? "");
      setShowToolbox(window.location.hash === "#toolbox");
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { window.localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(projects)); }
    catch { const timer = window.setTimeout(() => setStorageError(true), 0); return () => window.clearTimeout(timer); }
  }, [projects, ready]);

  const active = projects.find((item) => item.id === selectedId);
  const rowResults = useMemo(() => active && active.kind !== "assets" && active.kind !== "ccer" && active.kind !== "park" ? calculateRows(active.rows) : [], [active]);
  const rowTotal = sumRows(rowResults);
  const ccer = active?.kind === "ccer" ? calculateCcer(active.fields) : { years: [], error: null };
  const park = active?.kind === "park" ? calculatePark(active.fields) : null;
  const assets = active?.kind === "assets" ? calculateAssets(active.fields) : null;
  const energy = active?.kind === "energy" ? calculateEnergy(active.rows, active.fields.output ?? "") : null;
  const alternative = active?.kind === "product" ? calculateAlternative(active.rows) : null;
  const tool = toolPresets.find((item) => item.id === toolId) ?? toolPresets[0];
  const a = Number(toolAmount), b = Number(toolFactor);
  const toolValid = toolAmount.trim() !== "" && toolFactor.trim() !== "" && Number.isFinite(a) && Number.isFinite(b) && a >= 0 && b >= 0 && (tool.mode !== "divide" || b > 0) && (tool.mode !== "subtract" || a >= b) && (tool.mode === "subtract" || Boolean(toolSource.trim() && toolYear.trim()));
  const toolResult = toolValid ? tool.mode === "multiply" ? a * b / 1000 : tool.mode === "subtract" ? a - b : tool.mode === "divide" ? a / b : a * b : null;

  function updateProject(change: Partial<PracticeProject>) {
    setProjects((current) => current.map((item) => item.id === selectedId ? { ...item, ...change, updatedAt: new Date().toISOString() } : item));
  }
  function setField(key: string, value: string) {
    if (!active) return;
    updateProject({ fields: { ...active.fields, [key]: value } });
  }
  function setRow(id: string, change: Partial<ActivityRow>) {
    if (!active) return;
    updateProject({ rows: active.rows.map((row) => row.id === id ? { ...row, ...change } : row) });
  }
  function setPlot(id: string, change: Partial<PlotRow>) {
    if (!active) return;
    updateProject({ plots: active.plots.map((plot) => plot.id === id ? { ...plot, ...change } : plot) });
  }
  function create(kind: ProjectKind) {
    const project = newProject(kind);
    setProjects((current) => [project, ...current]);
    setSelectedId(project.id);
    setShowToolbox(false);
    setMessage("项目已创建，输入内容会自动保存在当前浏览器");
  }
  function duplicate() {
    if (!active) return;
    const project = { ...structuredClone(active), id: crypto.randomUUID(), name: `${active.name}（副本）`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), history: [] };
    setProjects((current) => [project, ...current]);
    setSelectedId(project.id);
  }
  function remove() {
    if (!active || !window.confirm(`确定删除“${active.name}”？删除后只能从此前导出的备份恢复。`)) return;
    setProjects((current) => current.filter((item) => item.id !== active.id));
    setSelectedId(projects.find((item) => item.id !== active.id)?.id ?? "");
    setMessage("项目已删除");
  }
  function saveCheckpoint() {
    if (!active) return;
    const result = active.kind === "ccer" ? ccer.years.at(-1)?.cumulative : active.kind === "park" ? park?.reduction : active.kind === "assets" ? assets?.gap : rowTotal;
    updateProject({ history: [{ at: new Date().toISOString(), summary: `${moduleNames[active.kind]}：${active.rows.length} 条数据，${active.plots.length} 个地块；当前试算 ${format(result)} tCO₂e` }, ...active.history].slice(0, 20) });
    setMessage("已保存一个历史记录");
  }
  async function importJson(file?: File) {
    if (!file) return;
    const imported = parseProjects(await file.text());
    if (!imported.length) { setMessage("JSON 格式不符合本站项目格式"); return; }
    const fresh = imported.map((item) => ({ ...item, id: crypto.randomUUID(), name: `${item.name}（导入）`, updatedAt: new Date().toISOString() }));
    setProjects((current) => [...fresh, ...current]);
    setSelectedId(fresh[0].id);
    setMessage(`已导入 ${fresh.length} 个项目`);
  }
  async function importExcel(file?: File) {
    if (!file || !active) return;
    try {
      const imported = await importProjectExcel(file, active);
      updateProject({ name: imported.name, organization: imported.organization, year: imported.year, boundary: imported.boundary, standard: imported.standard, standardVersion: imported.standardVersion, fields: imported.fields, rows: imported.rows, plots: imported.plots });
      setMessage(`已导入项目参数、${imported.rows.length} 条活动数据及 ${imported.plots.length} 个地块`);
    } catch (error) { setMessage((error as Error).message); }
  }
  function loadExample() {
    if (!active || !window.confirm("载入示例会替换当前项目的输入。继续前可先导出 JSON 备份。")) return;
    if (active.kind === "ccer") updateProject({ fields: { ...active.fields, area: "100", uptake: "4", baseline: "0", emissions: "5", leakage: "0", growth: "0", period: "40", start: "2027" }, name: `${active.name}（教学示例）` });
    else if (active.kind === "park") updateProject({ fields: { ...active.fields, electricity: "1000000", factor: "0.5", factorSource: "教学假设，非正式因子", factorYear: active.year, retrofit: "100000", solar: "200000", green: "100000", price: "0.7", investment: "500000" }, name: `${active.name}（教学示例）` });
    else if (active.kind === "assets") updateProject({ fields: { ...active.fields, allowance: "900", emissions: "1000", credit: "50", creditLimit: "5", price: "80", priceSource: "教学假设，非实时价格" }, name: `${active.name}（教学示例）` });
    else {
      const row = { ...newRow(groupOptions[active.kind]?.[0] ?? "范围一"), name: "教学示例活动", amount: "1000", unit: "单位", factor: "0.5", factorUnit: "单位", factorSource: "教学假设，非正式因子", factorYear: active.year, factorRegion: "演示", factorVersion: "示例", dataKind: "example" as const, evidence: "演示数据", coalFactor: active.kind === "energy" ? "0.001" : "", alternativeAmount: active.kind === "product" ? "800" : "" };
      updateProject({ rows: [row], fields: active.kind === "energy" ? { ...active.fields, output: "100", outputUnit: "教学单位" } : active.kind === "cbam" ? { ...active.fields, carbonPrice: "80", priceDate: "教学假设" } : active.fields, name: `${active.name}（教学示例）` });
    }
    setMessage("已载入教学示例；所有示例数值均非正式依据");
  }

  const scalar = (key: string, label: string, hint?: string) => active ? <InputField label={label} value={active.fields[key] ?? ""} onChange={(value) => setField(key, value)} hint={hint} /> : null;

  return <main className="site-shell practice-shell">
    <header className="topbar"><a className="brand" href="/"><span>DC</span><strong>双碳学习与实践平台</strong></a><nav aria-label="主要功能"><a href="/">首页</a><a href="/learn">学习中心</a><a href="/workbench">专业工作台</a><a href="/jump-plan">跳跃计划</a></nav><div className="top-stats"><span>本机项目 {projects.length}</span></div></header>
    <div className="practice-container content-width">
      <div className="practice-heading"><div><p className="eyebrow">SPECIALTY PROJECTS</p><h1>专项项目</h1><p>创建项目，录入依据，计算并复核，导出内部工作报告。</p></div><div className="practice-mode"><button type="button" className={!showToolbox ? "active" : ""} onClick={() => setShowToolbox(false)}><FolderOpen size={17} /> 项目编辑</button><button type="button" className={showToolbox ? "active" : ""} onClick={() => { setShowToolbox(true); window.location.hash = "toolbox"; }}><Calculator size={17} /> 计算工具箱</button><a href="/workbench"><ArrowLeft size={17} /> 返回工作台</a></div></div>
      {storageError ? <p className="notice">浏览器未能保存项目，请立即导出 JSON 备份。</p> : null}
      {message ? <p className="practice-message" role="status">{message}</p> : null}

      {showToolbox ? <section id="toolbox" className="toolbox-workspace"><div className="section-heading"><h2>通用双碳计算工具</h2><p>因子须由你填写并记录来源。结果仅用于内部试算。</p></div><div className="toolbox-layout"><div className="toolbox-list">{toolPresets.map((preset) => <button type="button" key={preset.id} className={toolId === preset.id ? "active" : ""} onClick={() => { setToolId(preset.id); setToolAmount(""); setToolFactor(""); }}>{preset.title}<ArrowRight size={15} /></button>)}<a href="https://data.ncsc.org.cn/factories/index" target="_blank" rel="noreferrer">国家排放因子数据库 ↗</a></div><div className="toolbox-form"><h3>{tool.title}</h3><div className="practice-form-grid"><InputField label={`${tool.amount}（${tool.unit}）`} value={toolAmount} onChange={setToolAmount} /><InputField label={tool.mode === "subtract" || tool.mode === "divide" ? tool.factor : `系数（${tool.factor}）`} value={toolFactor} onChange={setToolFactor} />{tool.mode !== "subtract" ? <><InputField label="系数来源" value={toolSource} onChange={setToolSource} /><InputField label="适用年度" value={toolYear} onChange={setToolYear} /></> : null}</div><div className="toolbox-result"><span>试算结果</span><strong>{format(toolResult, 4)} {tool.mode === "multiply" ? "tCO₂e" : tool.id === "tce" || tool.id === "saving" ? "tce" : tool.id === "asset" ? "元" : tool.id === "reduction" ? "tCO₂e" : "tCO₂e/单位"}</strong><small>{tool.mode === "multiply" ? "活动数据 × 排放因子 ÷ 1000" : tool.mode === "subtract" ? "基线值 − 改造后值" : tool.mode === "divide" ? "排放量 ÷ 产值或产量" : "数量 × 系数"}。空值、负值和无来源因子不出结果。</small></div></div></div></section> : <>
        <section className="practice-module-picker"><div className="dashboard-section-heading"><h2>新建项目</h2><span>选择工作类型</span></div><div className="practice-module-grid">{supportedKinds.map((kind) => <button type="button" key={kind} onClick={() => create(kind)}><Plus size={17} /><strong>{moduleNames[kind]}</strong><small>{moduleDescriptions[kind]}</small></button>)}</div></section>
        <div className="practice-layout">
          <aside className="practice-sidebar"><div className="dashboard-section-heading"><h2>我的项目</h2><button type="button" title="导入 JSON 备份" onClick={() => jsonInput.current?.click()}><Upload size={17} /></button></div><input ref={jsonInput} type="file" accept=".json,application/json" hidden onChange={(event) => { void importJson(event.target.files?.[0]); event.target.value = ""; }} />{projects.length ? [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((project) => <button type="button" key={project.id} className={project.id === selectedId ? "active" : ""} onClick={() => setSelectedId(project.id)}><span>{moduleNames[project.kind]}</span><strong>{project.name}</strong><small>{project.year} · {new Date(project.updatedAt).toLocaleDateString("zh-CN")}</small></button>) : <p>还没有项目。选择上方工作类型即可创建。</p>}</aside>
          <div className="practice-main">{!ready ? <p>正在读取本机项目…</p> : active ? <>
            <div className="project-toolbar"><div><span>{moduleNames[active.kind]}</span><h2>{active.name}</h2><small>输入自动保存在当前浏览器 · 最近更新 {new Date(active.updatedAt).toLocaleString("zh-CN")}</small></div><div className="project-actions"><button type="button" title="载入教学示例" onClick={loadExample}><BookOpen size={17} /></button><button type="button" title="保存历史节点" onClick={saveCheckpoint}><Save size={17} /></button><button type="button" title="复制项目" onClick={duplicate}><Copy size={17} /></button><button type="button" title="删除项目" onClick={remove}><Trash2 size={17} /></button></div></div>
            <div className="project-meta practice-form-grid"><InputField label="项目名称" value={active.name} onChange={(value) => updateProject({ name: value })} /><InputField label="主体 / 项目业主" value={active.organization} onChange={(value) => updateProject({ organization: value })} /><InputField label="核算或起始年度" value={active.year} onChange={(value) => updateProject({ year: value })} /><InputField label="核算 / 项目边界" value={active.boundary} onChange={(value) => updateProject({ boundary: value })} /><InputField label="采用依据" value={active.standard} onChange={(value) => updateProject({ standard: value })} /><InputField label="依据版本或发布日期" value={active.standardVersion} onChange={(value) => updateProject({ standardVersion: value })} /></div>
            {active.kind === "ccer" ? <section className="project-section"><div className="dashboard-section-heading"><h3>小班与面积资料</h3><button type="button" onClick={() => updateProject({ plots: [...active.plots, { id: crypto.randomUUID(), code: "", design: "", actual: "", accepted: "", source: "", ownership: "" }] })}><Plus size={16} /> 添加小班</button></div><p className="section-note">设计、作业、验收面积分别记录；面积来源和林木权属需核验。</p>{active.plots.map((plot) => <div className="plot-row practice-form-grid" key={plot.id}><InputField label="小班编号" value={plot.code} onChange={(value) => setPlot(plot.id, { code: value })} /><InputField label="设计面积 ha" value={plot.design} onChange={(value) => setPlot(plot.id, { design: value })} /><InputField label="实际作业 ha" value={plot.actual} onChange={(value) => setPlot(plot.id, { actual: value })} /><InputField label="验收面积 ha" value={plot.accepted} onChange={(value) => setPlot(plot.id, { accepted: value })} /><InputField label="面积数据来源" value={plot.source} onChange={(value) => setPlot(plot.id, { source: value })} /><InputField label="权属材料" value={plot.ownership} onChange={(value) => setPlot(plot.id, { ownership: value })} /><button type="button" className="icon-danger" title="删除小班" onClick={() => updateProject({ plots: active.plots.filter((item) => item.id !== plot.id) })}><Trash2 size={16} /></button></div>)}{active.plots.length ? <p className="section-note">验收面积合计：{format(active.plots.reduce((sum, plot) => sum + (Number(plot.accepted) || 0), 0), 3)} ha；仅用于核对，不自动代入正式核算。</p> : null}</section> : null}
            {active.kind === "ccer" ? <section className="project-section"><h3>40 年碳汇情景工作台</h3><p className="section-note">此处是用户参数驱动的年度情景，不是 CCER V02 正式减排量核算。正式 PDD 必须逐条采用适用方法学、监测数据与审定结果。</p><div className="practice-form-grid">{scalar("area", "测算面积 ha")}{scalar("uptake", "第一年单位面积清除量 tCO₂e/ha")}{scalar("baseline", "年度基准线清除量 tCO₂e/ha")}{scalar("emissions", "年度项目排放 tCO₂e")}{scalar("leakage", "年度泄漏量 tCO₂e")}{scalar("growth", "年度清除量变化率 %", "情景假设，不代替正式生长模型")}{scalar("start", "起始年份")}{scalar("period", "测算年数（1–40）")}</div><a className="source-link" href="https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202610/t20261010_1175960.html" target="_blank" rel="noreferrer">查看生态环境部造林碳汇 V02 方法学 ↗</a></section> : null}
            {active.kind === "park" ? <section className="project-section"><h3>园区基线与建设方案</h3><p className="section-note">所有电量统一用 kWh；节电、光伏自用和绿电替代按互不重叠的电量填写。</p><div className="practice-form-grid">{scalar("electricity", "基线外购电量 kWh")}{scalar("factor", "电力因子 kgCO₂e/kWh")}{scalar("factorSource", "电力因子来源")}{scalar("factorYear", "因子适用年度")}{scalar("retrofit", "节能改造节电量 kWh")}{scalar("solar", "光伏自用电量 kWh")}{scalar("green", "绿电替代电量 kWh")}{scalar("price", "购电价格 元/kWh")}{scalar("investment", "方案投资额 元")}</div></section> : null}
            {active.kind === "assets" ? <section className="project-section"><h3>配额与 CCER 台账</h3><p className="section-note">录入当前持有量和履约需求；抵销比例由用户按适用规则填写。以下仅做情景估值，不连接交易所。</p><div className="practice-form-grid">{scalar("allowance", "持有配额 tCO₂e")}{scalar("emissions", "预计履约排放 tCO₂e")}{scalar("credit", "持有 CCER tCO₂e")}{scalar("creditLimit", "适用抵销上限 %")}{scalar("price", "情景碳价 元/tCO₂e")}{scalar("priceSource", "价格来源与日期")}</div></section> : null}
            {active.kind === "energy" ? <section className="project-section"><h3>能效口径</h3><div className="practice-form-grid">{scalar("output", "同期产值或产品产量")}{scalar("outputUnit", "产值或产量单位")}{scalar("benchmark", "能效对标值 tce/单位")}{scalar("budget", "年度能耗预算 tce")}</div><p className="section-note">逐项折标煤系数和排放因子由用户填写；请保持统计周期一致。</p></section> : null}
            {active.kind === "product" ? <section className="project-section"><h3>产品与系统边界</h3><div className="practice-form-grid">{scalar("functionalUnit", "功能单位，例如 1 吨产品")}{scalar("systemBoundary", "生命周期边界，例如原材料至出厂")}{scalar("scenarioName", "替代方案名称")}</div><p className="section-note">不同系统边界的结果不可直接比较；替代方案应使用相同的功能单位和边界。</p></section> : null}
            {active.kind === "cbam" ? <section className="project-section"><h3>CBAM 适用信息</h3><div className="practice-form-grid">{scalar("product", "出口产品 / 类别")}{scalar("ruleVersion", "适用欧盟规则版本")}{scalar("ruleDate", "适用日期")}{scalar("carbonPrice", "情景碳价 元/tCO₂e")}{scalar("priceDate", "价格日期")}</div><p className="section-note">直接与间接排放分开记录。此处为内部辅助测算，不构成欧盟官方申报。</p></section> : null}
            {active.kind === "esg" ? <section className="project-section"><h3>环境指标与披露草稿</h3><div className="practice-form-grid">{scalar("energy", "能源消费总量及单位")}{scalar("water", "用水量及单位")}{scalar("waste", "废弃物量及单位")}{scalar("target", "环境目标")}{scalar("measure", "已实施措施与证据")}</div></section> : null}
            {active.kind === "epd" ? <section className="project-section"><h3>EPD 资料准备</h3><div className="practice-form-grid">{scalar("product", "产品名称与型号")}{scalar("functionalUnit", "功能单位")}{scalar("pcr", "适用 PCR / 规则版本")}{scalar("lifecycle", "生命周期边界")}{scalar("materials", "材料清单与来源")}{scalar("verification", "第三方验证进度")}</div><p className="section-note">本页仅整理温室气体数据与材料，不覆盖完整环境影响类别，也不代表已取得 EPD 认证。</p></section> : null}
            {!["ccer", "park", "assets"].includes(active.kind) ? <section className="project-section"><div className="dashboard-section-heading"><h3>{active.kind === "energy" ? "能源活动数据" : active.kind === "product" || active.kind === "epd" ? "生命周期活动数据" : "活动数据与排放因子"}</h3><button type="button" onClick={() => updateProject({ rows: [...active.rows, newRow(groupOptions[active.kind]?.[0] ?? "范围一")] })}><Plus size={16} /> 添加数据行</button></div>{active.rows.map((row, index) => <article className="practice-data-row" key={row.id}><div className="data-row-title"><strong>数据行 {index + 1}</strong><button type="button" className="icon-danger" title="删除数据行" onClick={() => updateProject({ rows: active.rows.filter((item) => item.id !== row.id) })}><Trash2 size={16} /></button></div><div className="practice-form-grid"><InputField label="活动 / 排放源名称" value={row.name} onChange={(value) => setRow(row.id, { name: value })} /><label className="practice-field"><span>类别</span><select value={row.group} onChange={(event) => setRow(row.id, { group: event.target.value })}>{(groupOptions[active.kind] ?? [row.group]).map((group) => <option key={group}>{group}</option>)}</select></label><InputField label="活动数据" value={row.amount} onChange={(value) => setRow(row.id, { amount: value })} /><InputField label="活动单位" value={row.unit} onChange={(value) => setRow(row.id, { unit: value })} /><InputField label="排放因子 kgCO₂e/单位" value={row.factor} onChange={(value) => setRow(row.id, { factor: value })} /><InputField label="因子分母单位" value={row.factorUnit} onChange={(value) => setRow(row.id, { factorUnit: value })} /><InputField label="因子来源" value={row.factorSource} onChange={(value) => setRow(row.id, { factorSource: value })} /><InputField label="因子适用年度" value={row.factorYear} onChange={(value) => setRow(row.id, { factorYear: value })} /><InputField label="适用地区" value={row.factorRegion} onChange={(value) => setRow(row.id, { factorRegion: value })} /><InputField label="来源版本" value={row.factorVersion} onChange={(value) => setRow(row.id, { factorVersion: value })} /><label className="practice-field"><span>数据性质</span><select value={row.dataKind} onChange={(event) => setRow(row.id, { dataKind: event.target.value as ActivityRow["dataKind"] })}>{Object.entries(dataKindNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><InputField label="凭证编号或说明" value={row.evidence} onChange={(value) => setRow(row.id, { evidence: value })} />{active.kind === "energy" ? <InputField label="折标煤系数 tce/活动单位" value={row.coalFactor} onChange={(value) => setRow(row.id, { coalFactor: value })} /> : null}{active.kind === "product" ? <InputField label="替代方案活动数据" value={row.alternativeAmount} onChange={(value) => setRow(row.id, { alternativeAmount: value })} /> : null}</div>{rowResults[index]?.error ? <p className="field-error">{rowResults[index].error}</p> : rowResults[index]?.value !== null ? <p className="row-formula">{rowResults[index]?.formula}</p> : null}</article>)}</section> : null}
            {active.kind === "ccer" ? <section className="project-section"><h3>PDD 资料与章节进度</h3><div className="pdd-grid">{pddItems.map((item, index) => <label key={item}><input type="checkbox" checked={active.fields[`pdd${index}`] === "done"} onChange={(event) => setField(`pdd${index}`, event.target.checked ? "done" : "")} /><span>{item}</span></label>)}</div><p className="section-note">可将资料状态和情景表导出，用于编制辅助；正式 PDD 请依适用方法学和项目证据填写。</p></section> : null}
            <section className="project-section project-results"><div className="dashboard-section-heading"><h3>结果与质量检查</h3><span>内部工作结果</span></div>{active.kind === "ccer" ? <><div className="result-metrics"><div><span>测算年数</span><strong>{ccer.years.length || "待计算"}</strong></div><div><span>累计净值</span><strong>{format(ccer.years.at(-1)?.cumulative)} tCO₂e</strong></div><div><span>首年净值</span><strong>{format(ccer.years[0]?.net)} tCO₂e</strong></div></div>{ccer.error ? <p className="field-error">{ccer.error}</p> : <div className="table-scroll"><table><thead><tr><th>年度</th><th>项目清除</th><th>基准线</th><th>项目排放</th><th>泄漏</th><th>净值</th><th>累计</th></tr></thead><tbody>{ccer.years.map((item) => <tr key={item.year}><td>{item.year}</td><td>{format(item.project)}</td><td>{format(item.baseline)}</td><td>{format(item.emissions)}</td><td>{format(item.leakage)}</td><td>{format(item.net)}</td><td>{format(item.cumulative)}</td></tr>)}</tbody></table></div>}</> : null}
              {active.kind === "park" && park ? <><div className="result-metrics"><div><span>基线排放</span><strong>{format(park.baseline)} tCO₂e</strong></div><div><span>方案排放</span><strong>{format(park.scenario)} tCO₂e</strong></div><div><span>预计减排</span><strong>{format(park.reduction)} tCO₂e</strong></div><div><span>年度节省电费</span><strong>{format(park.annualSaving)} 元</strong></div></div>{park.error ? <p className="field-error">{park.error}</p> : null}{park.baseline !== null && park.scenario !== null ? <div className="comparison-bars"><div><span>基线</span><i style={{ width: "100%" }} /></div><div><span>方案</span><i style={{ width: `${park.baseline > 0 ? park.scenario / park.baseline * 100 : 0}%` }} /></div></div> : null}</> : null}
              {active.kind === "assets" && assets ? <><div className="result-metrics"><div><span>可用 CCER 情景量</span><strong>{format(assets.eligible)} tCO₂e</strong></div><div><span>履约缺口（负值为结余）</span><strong>{format(assets.gap)} tCO₂e</strong></div><div><span>缺口价值情景</span><strong>{format(assets.value)} 元</strong></div></div>{assets.error ? <p className="field-error">{assets.error}</p> : null}</> : null}
              {!["ccer", "park", "assets"].includes(active.kind) ? <><div className="result-metrics"><div><span>排放汇总</span><strong>{format(rowTotal)} tCO₂e</strong></div>{active.kind === "enterprise" ? <><div><span>范围一</span><strong>{format(sumRows(rowResults, "范围一"))} tCO₂e</strong></div><div><span>范围二</span><strong>{format(sumRows(rowResults, "范围二"))} tCO₂e</strong></div></> : null}{active.kind === "energy" ? <><div><span>综合能源消费</span><strong>{format(energy?.tce)} tce</strong></div><div><span>单位产出能耗</span><strong>{format(energy?.intensity, 4)} tce/单位</strong></div></> : null}{active.kind === "product" ? <div><span>替代方案</span><strong>{format(alternative)} tCO₂e</strong></div> : null}{active.kind === "cbam" ? <div><span>成本情景</span><strong>{format(rowTotal !== null && active.fields.carbonPrice ? rowTotal * Number(active.fields.carbonPrice) : null)} 元</strong></div> : null}</div>{energy?.error ? <p className="field-error">{energy.error}</p> : null}{rowResults.some((item) => item.error) ? <p className="field-error">{rowResults.filter((item) => item.error).length} 条数据尚未通过校验，汇总结果不会发布。</p> : null}{rowResults.filter((item) => item.value !== null).length ? <div className="result-breakdown">{rowResults.filter((item) => item.value !== null).map((item) => <div key={item.row.id}><span>{item.row.name} · {item.row.group}</span><strong>{format(item.value)} tCO₂e</strong><small>{item.formula}</small></div>)}</div> : null}</> : null}
            </section>
            <section className="project-section report-section"><div className="dashboard-section-heading"><h3>报告与数据</h3><span>未经审定 / 认证</span></div><p>{active.name || "未命名项目"}，主体：{active.organization || "待填写"}，年度：{active.year || "待填写"}。边界：{active.boundary || "待填写"}。采用依据：{active.standard || "待填写"}（{active.standardVersion || "版本待填写"}）。本报告用于学习、内部分析及资料准备，计算和结论应按适用规则复核。</p>{active.kind === "esg" ? <p>环境披露草稿：能源消费 {active.fields.energy || "待填写"}；用水 {active.fields.water || "待填写"}；废弃物 {active.fields.waste || "待填写"}；环境目标 {active.fields.target || "待填写"}；措施和证据 {active.fields.measure || "待填写"}。</p> : null}{active.kind === "epd" ? <p>EPD 准备草稿：产品 {active.fields.product || "待填写"}；功能单位 {active.fields.functionalUnit || "待填写"}；PCR {active.fields.pcr || "待填写"}；系统边界 {active.fields.lifecycle || "待填写"}；材料来源 {active.fields.materials || "待填写"}。</p> : null}<div className="report-actions"><button type="button" onClick={() => excelInput.current?.click()}><Upload size={16} /> 导入 Excel</button><input ref={excelInput} type="file" accept=".xlsx" hidden onChange={(event) => { void importExcel(event.target.files?.[0]); event.target.value = ""; }} /><button type="button" onClick={() => { void exportProjectExcel(active, rowResults, ccer.years).catch((error) => setMessage(`Excel 导出失败：${(error as Error).message}`)); }}><Download size={16} /> 导出 Excel</button><button type="button" onClick={() => exportProjectJson(active)}><Download size={16} /> 备份 JSON</button><button type="button" onClick={() => window.print()}><FileDown size={16} /> 打印 / 保存 PDF</button></div><p className="section-note">PDF 使用浏览器打印对话框保存。Excel 记录输入、来源、计算式和结果；JSON 可用于恢复项目。</p>{active.history.length ? <details><summary>历史保存记录（{active.history.length}）</summary>{active.history.map((item) => <p key={item.at}>{new Date(item.at).toLocaleString("zh-CN")} · {item.summary}</p>)}</details> : null}</section>
          </> : <div className="practice-empty"><Calculator size={30} /><h2>先创建一个项目</h2><p>从上方选择工作类型，项目数据会保存在当前浏览器。</p></div>}</div>
        </div>
      </>}
    </div>
    <footer className="site-footer"><div className="content-width"><strong>双碳学习与实践平台</strong><p>当前浏览器本机保存，不跨设备同步。正式申报、核查和认证需另行使用适用规则及第三方审核。</p><a href="/learn"><ArrowLeft size={15} /> 返回学习中心</a></div></footer>
  </main>;
}
