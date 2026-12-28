"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft, BookOpen, Check, ChevronRight, CircleAlert, Download, FileSpreadsheet, FileText,
  Layers, Plus, RotateCcw, Table2, Trash2, Trees,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  A3_PARAMS, C1_PARAMS, blankProject, buildLayerGroups,
  calcAreaRow, calculateForestry, layerLabel, normalizeProject, round2, syncLayers,
  type AreaRow, type LayerParam, type ToolkitProject, type ToolkitResult,
} from "@/src/forestry/calculate";
import { B_PARAMS } from "@/src/forestry/params";
import { exportAreaWorkbook, exportForestryWorkbook } from "@/src/forestry/excel";
import { GUIDE_CHECKLIST, GUIDE_SECTIONS, PDD_OUTLINE, PDD_SAMPLE_FACTS, type GuideBlock } from "@/src/forestry/guide";
import { SAMPLE_PROJECT } from "@/src/forestry/sample";

export type ToolkitTab = "layers" | "calc" | "guide" | "pdd";

const STORAGE_KEY = "ccer-forestry-toolkit:v1";
const CHECK_KEY = "ccer-forestry-toolkit-checklist:v1";

const fmt = (value: number, digits = 2) => new Intl.NumberFormat("zh-CN", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(Number.isFinite(value) ? value : 0);
const fmtInt = (value: number) => new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 0 }).format(Number.isFinite(value) ? value : 0);

function loadInitialProject(): ToolkitProject {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = normalizeProject(JSON.parse(raw));
      if (parsed) return parsed;
    }
  } catch { /* 忽略损坏的本地缓存 */ }
  return structuredClone(SAMPLE_PROJECT);
}

export function ForestryToolkitBoard({ initialTab = "layers", onBack, onHome, embedded = false }: { initialTab?: ToolkitTab; onBack?: () => void; onHome?: () => void; embedded?: boolean }) {
  const [tab, setTab] = useState<ToolkitTab>(initialTab);
  const [project, setProject] = useState<ToolkitProject>(() => loadInitialProject());
  const [message, setMessage] = useState("");

  useEffect(() => { setTab(initialTab); }, [initialTab]);

  useEffect(() => {
    try{ window.localStorage.setItem(STORAGE_KEY, JSON.stringify(project)); } catch { /* 本地存储不可用时仍可操作 */ }
  }, [project]);

  const result = useMemo(() => calculateForestry(project), [project]);

  function mutate(updater: (current: ToolkitProject) => ToolkitProject) {
    setProject((current) => {
      const next = updater(structuredClone(current));
      const groups = buildLayerGroups(next.areaRows.map(calcAreaRow));
      next.layers = syncLayers(next, groups);
      next.updatedAt = new Date().toISOString();
      return next;
    });
  }

  function patchMeta(patch: Partial<ToolkitProject>) { mutate((current) => ({ ...current, ...patch })); }
  function updateRow(id: string, patch: Partial<AreaRow>) { mutate((current) => ({ ...current, areaRows: current.areaRows.map((row) => row.id === id ? { ...row, ...patch } : row) })); }
  function addRow() { mutate((current) => ({ ...current, areaRows: [...current.areaRows, { ...createRow(current.areaRows.length), }] })); }
  function removeRow(id: string) { mutate((current) => ({ ...current, areaRows: current.areaRows.filter((row) => row.id !== id) })); }
  function updateLayer(key: string, patch: Partial<LayerParam>) { mutate((current) => ({ ...current, layers: { ...current.layers, [key]: { ...current.layers[key], ...patch } } })); }

  function resetSample() {
    setProject(structuredClone(SAMPLE_PROJECT));
    setMessage("已载入岚县造林碳汇示例（33 个作业项目、8 个碳层、40 年）。");
    window.setTimeout(() => setMessage(""), 3200);
  }

  function clearAll() {
    if (!window.confirm("确定清空当前模板数据吗？清空后可从岚县示例重新开始。")) return;
    setProject(blankProject());
    setMessage("已清空，可新建自己的作业项目与碳层。");
    window.setTimeout(() => setMessage(""), 3200);
  }

  function switchTab(next: ToolkitTab) {
    setTab(next);
    if (!embedded) window.history.replaceState(null, "", `index.html?toolkit=${next}`);
  }

  const hero = <div className="ft-hero">
    <div className="section-heading">
      <div>
        <span className="eyebrow">CCER—14—001—V02 · 造林碳汇</span>
        <h2>照着模板做：先拆面积，再分碳层，40 年减排量自动出数</h2>
        <p>模板内容来自《03CCER造林碳汇40年减排量自动计算表.xlsx》《碳层划分方案》《填表说明与方法学核对.html》与《岚县造林碳汇项目 PDD》，把 10 张工作表的能力搬进网页，改一个面积或参数，全链路实时重算。</p>
      </div>
      <div className="ft-hero-actions">
        <button className="ghost-button" onClick={resetSample}><RotateCcw size={15} /> 载入岚县示例</button>
        <button className="ghost-button" onClick={clearAll}><Trash2 size={15} /> 清空重填</button>
        <button className="primary-button" onClick={() => exportForestryWorkbook(project, result)}><FileSpreadsheet size={16} /> 导出 40 年计算 Excel</button>
      </div>
    </div>
    {message && <p className="ft-message"><Check size={14} /> {message}</p>}
  </div>;

  const tabs = <div className="ft-tabs" role="tablist" aria-label="造林碳汇模板四个部分">
    <button role="tab" aria-selected={tab === "layers"} className={tab === "layers" ? "active" : ""} onClick={() => switchTab("layers")}><Layers size={17} /><span>① 碳层划分</span><small>面积拆分 · 33 个项目 · 8 个碳层</small></button>
    <button role="tab" aria-selected={tab === "calc"} className={tab === "calc" ? "active" : ""} onClick={() => switchTab("calc")}><Table2 size={17} /><span>② 40 年减排量计算</span><small>附录 A/B/C · 5 张表联动 · 导出 Excel</small></button>
    <button role="tab" aria-selected={tab === "guide"} className={tab === "guide" ? "active" : ""} onClick={() => switchTab("guide")}><BookOpen size={17} /><span>③ 填表说明与方法学核对</span><small>11 节说明 · 公式核对 · 报审自检</small></button>
    <button role="tab" aria-selected={tab === "pdd"} className={tab === "pdd" ? "active" : ""} onClick={() => switchTab("pdd")}><FileText size={17} /><span>④ PDD 模板范文</span><small>岚县 PDD · 章节结构 · 写作要点</small></button>
  </div>;

  const content = <div className="ft-content">
    {tab === "layers" && <LayersTab project={project} result={result} updateRow={updateRow} addRow={addRow} removeRow={removeRow} onExport={() => exportAreaWorkbook(project, result)} onNext={() => switchTab("calc")} />}
    {tab === "calc" && <CalcTab project={project} result={result} patchMeta={patchMeta} updateLayer={updateLayer} onExport={() => exportForestryWorkbook(project, result)} onPrev={() => switchTab("layers")} />}
    {tab === "guide" && <GuideTab result={result} />}
    {tab === "pdd" && <PddTab />}
  </div>;

  if (embedded) return <div className="ft-shell ft-embedded">{hero}{tabs}{content}</div>;

  return <main className="library-shell ft-shell">
    <header className="dashboard-header ft-header">
      <div className="ft-brand">
        <span className="brand-mark"><Trees size={21} /></span>
        <div><strong>CCER 造林碳汇项目开发 · 标准模板</strong><small>碳层划分 · 40 年减排量自动计算 · 填表说明 · PDD 范文</small></div>
      </div>
      <nav>
        <button className="ghost-button" onClick={onBack}><ArrowLeft size={16} /> 返回碳资产管理</button>
        <button className="ghost-button" onClick={onHome}>返回项目中心</button>
      </nav>
    </header>
    {hero}
    {tabs}
    {content}
  </main>;
}

function createRow(index: number): AreaRow {
  const baseGroup = "油松";
  return {
    id: `row-${Date.now()}-${index}`,
    year: new Date().getFullYear(),
    projectName: "",
    township: "",
    forestCategory: "防护林",
    designSpecies: "油松",
    mixRatio: "7:3",
    operationMu: 0,
    qualifiedMu: 0,
    coniferRatio: 0.7,
    broadleafRatio: 0.3,
    shrubRatio: 0,
    group: baseGroup,
    note: "",
  };
}

/* ------------------------------ ① 碳层划分 ------------------------------ */

function LayersTab({ project, result, updateRow, addRow, removeRow, onExport, onNext }: {
  project: ToolkitProject; result: ToolkitResult;
  updateRow: (id: string, patch: Partial<AreaRow>) => void;
  addRow: () => void; removeRow: (id: string) => void;
  onExport: () => void; onNext: () => void;
}) {
  const groupOptions = useMemo(() => {
    const regionGroups = Object.keys(A3_PARAMS[project.region] || {});
    const set = new Set<string>([...regionGroups, "油松", "针阔混", ...project.areaRows.map((row) => row.group)]);
    return [...set].filter(Boolean);
  }, [project.region, project.areaRows]);
  const [openBasis, setOpenBasis] = useState(true);
  const startYear = Number(project.creditingStartDate.slice(0, 4)) || new Date().getFullYear();

  return <div className="ft-tab-body">
    <div className="ft-kpis">
      <div><span>作业项目</span><strong>{result.areaRows.length} <small>个</small></strong><p>33 个造林工程逐条列示</p></div>
      <div><span>合格面积（计算基数）</span><strong>{fmt(result.areaTotals.qualifiedMu)} <small>亩</small></strong><p>作业面积仅作参考，不参与计算</p></div>
      <div><span>计入碳层面积</span><strong>{fmt(result.areaTotals.includedHa)} <small>hm²</small></strong><p>{fmt(result.areaTotals.includedMu)} 亩 ÷ 15</p></div>
      <div><span>灌木剔除</span><strong>{fmt(result.areaTotals.shrubHa)} <small>hm²</small></strong><p>{fmt(result.areaTotals.shrubMu)} 亩，不计入任何碳库</p></div>
      <div><span>划分碳层</span><strong>{result.layerGroups.length} <small>层</small></strong><p>造林年度 × 树种组</p></div>
    </div>

    {result.warnings.length > 0 && <div className="ft-warning"><CircleAlert size={17} /><div><strong>有 {result.warnings.length} 项需要核对</strong>{result.warnings.slice(0, 3).map((item, index) => <p key={index}>{item}</p>)}</div></div>}

    <section className="ft-card">
      <div className="ft-card-head">
        <div><span className="eyebrow">SHEET 01 · 唯一面积入口</span><h3>1_面积拆分：合格面积 → 针 / 阔 / 灌 → 归层</h3><p>所有面积先在亩口径下对齐（针叶 + 阔叶 + 灌木 = 合格面积），再按 ÷15 换算公顷。只改黄色输入列，其余列自动联动。</p></div>
        <div className="ft-tools"><button className="ghost-button small" onClick={addRow}><Plus size={15} /> 新增作业项目</button><button className="ghost-button small" onClick={onExport}><Download size={15} /> 导出碳层划分 Excel</button></div>
      </div>
      <div className="table-scroll ft-area-scroll">
        <table className="ft-table ft-area-table">
          <thead>
            <tr>
              <th>序号</th><th>造林年度</th><th>作业项目名称</th><th>乡镇</th><th>林种</th><th>设计树种</th><th>混交比例</th>
              <th>作业面积(亩)</th><th className="ft-input-col">合格面积(亩)</th><th className="ft-input-col">针叶占比</th><th className="ft-input-col">阔叶占比</th><th className="ft-input-col">灌木占比</th>
              <th>针叶(亩)</th><th>阔叶(亩)</th><th>灌木(亩)剔除</th><th>计入碳层(亩)</th><th>校核</th>
              <th className="ft-input-col">归入碳层</th><th>表A.3树种组</th><th>计入(hm²)</th><th>灌木(hm²)</th><th>拆分依据 / 备注</th><th />
            </tr>
          </thead>
          <tbody>
            {result.areaRows.map((row, index) => {
              const ratioSum = row.coniferRatio + row.broadleafRatio + row.shrubRatio;
              return <tr key={row.id} className={row.checkMu !== 0 || Math.abs(ratioSum - 1) > 0.001 ? "ft-row-warn" : ""}>
                <td>{index + 1}</td>
                <td><input className="ft-num" type="number" value={row.year} onChange={(event) => updateRow(row.id, { year: Number(event.target.value) || 0 })} /></td>
                <td><input className="ft-wide" value={row.projectName} onChange={(event) => updateRow(row.id, { projectName: event.target.value })} /></td>
                <td><input value={row.township} onChange={(event) => updateRow(row.id, { township: event.target.value })} /></td>
                <td><input value={row.forestCategory} onChange={(event) => updateRow(row.id, { forestCategory: event.target.value })} /></td>
                <td><input className="ft-wide" value={row.designSpecies} onChange={(event) => updateRow(row.id, { designSpecies: event.target.value })} /></td>
                <td><input className="ft-short" value={row.mixRatio} onChange={(event) => updateRow(row.id, { mixRatio: event.target.value })} /></td>
                <td><input className="ft-num" type="number" value={row.operationMu} onChange={(event) => updateRow(row.id, { operationMu: Number(event.target.value) || 0 })} /></td>
                <td><input className="ft-num ft-input-cell" type="number" step="0.01" value={row.qualifiedMu} onChange={(event) => updateRow(row.id, { qualifiedMu: Number(event.target.value) || 0 })} /></td>
                <td><input className="ft-ratio ft-input-cell" type="number" step="0.05" min="0" max="1" value={row.coniferRatio} onChange={(event) => updateRow(row.id, { coniferRatio: Number(event.target.value) || 0 })} /></td>
                <td><input className="ft-ratio ft-input-cell" type="number" step="0.05" min="0" max="1" value={row.broadleafRatio} onChange={(event) => updateRow(row.id, { broadleafRatio: Number(event.target.value) || 0 })} /></td>
                <td><input className="ft-ratio ft-input-cell" type="number" step="0.05" min="0" max="1" value={row.shrubRatio} onChange={(event) => updateRow(row.id, { shrubRatio: Number(event.target.value) || 0 })} /></td>
                <td>{fmt(row.coniferMu)}</td>
                <td>{fmt(row.broadleafMu)}</td>
                <td>{fmt(row.shrubMu)}</td>
                <td><strong>{fmt(row.includedMu)}</strong></td>
                <td className={row.checkMu !== 0 ? "ft-bad" : "ft-ok"}>{fmt(row.checkMu)}</td>
                <td><select className="ft-input-cell" value={row.group} onChange={(event) => updateRow(row.id, { group: event.target.value })}>{groupOptions.map((group) => <option key={group} value={group}>{group === "针阔混" ? "针阔混交林" : layerLabel(group)}</option>)}</select></td>
                <td><span className="ft-tag">{row.group}</span></td>
                <td>{row.includedHa.toFixed(4)}</td>
                <td>{row.shrubHa.toFixed(4)}</td>
                <td><input className="ft-wide ft-note" value={row.note} onChange={(event) => updateRow(row.id, { note: event.target.value })} title={row.note} /></td>
                <td><button className="ft-icon-btn" title="删除该行" onClick={() => removeRow(row.id)}><Trash2 size={14} /></button></td>
              </tr>;
            })}
            {!result.areaRows.length && <tr><td colSpan={23} className="ft-empty">还没有作业项目。点「新增作业项目」开始填，或先「载入岚县示例」看模板。</td></tr>}
          </tbody>
          {result.areaRows.length > 0 && <tfoot>
            <tr>
              <td colSpan={7}>合计（{result.areaRows.length} 个作业项目）</td>
              <td>{fmt(result.areaTotals.operationMu)}</td><td>{fmt(result.areaTotals.qualifiedMu)}</td><td colSpan={3} />
              <td>{fmt(result.areaTotals.coniferMu)}</td><td>{fmt(result.areaTotals.broadleafMu)}</td><td>{fmt(result.areaTotals.shrubMu)}</td><td>{fmt(result.areaTotals.includedMu)}</td>
              <td className={result.areaTotals.checkMu !== 0 ? "ft-bad" : "ft-ok"}>{fmt(result.areaTotals.checkMu)}</td>
              <td colSpan={2}>{result.layerGroups.length} 个碳层</td><td>{result.areaTotals.includedHa.toFixed(4)}</td><td>{result.areaTotals.shrubHa.toFixed(4)}</td><td colSpan={2} />
            </tr>
          </tfoot>}
        </table>
      </div>
      <p className="ft-hint">校验：针叶面积 = 合格 − 阔叶 − 灌木；阔叶 = 合格 × 阔叶占比；灌木 = 合格 × 灌木占比；计入碳层 = 合格 − 灌木；校核 = 合格 − 针叶 − 阔叶 − 灌木，应为 0。占比之和应为 1。</p>
    </section>

    <section className="ft-card">
      <div className="ft-card-head">
        <div><span className="eyebrow">SHEET 02 · 自动汇总</span><h3>2_碳层划分：按「造林年度 × 树种组」归并为 {result.layerGroups.length} 个碳层</h3><p>改上面的面积、占比或归层，这张表和后面的 40 年计算表会立即跟着变。面积单位：亩 / hm²。</p></div>
        <div className="ft-tools"><button className="primary-button small" onClick={onNext}>下一步：填写碳层参数并计算 <ChevronRight size={15} /></button></div>
      </div>
      <div className="table-scroll">
        <table className="ft-table ft-table-plain">
          <thead><tr><th>层</th><th>造林年度</th><th>归入碳层</th><th>表A.3 树种组</th><th>项目数</th><th>合格面积(亩)</th><th>针叶(亩)</th><th>阔叶(亩)</th><th>灌木剔除(亩)</th><th>计入碳层(亩)</th><th>计入碳层(hm²)</th><th>灌木林(hm²)</th><th>{startYear} 林龄</th></tr></thead>
          <tbody>
            {result.layerGroups.map((group, index) => <tr key={group.key}>
              <td><span className="ft-layer-no">{index + 1}</span></td>
              <td>{group.year}</td>
              <td><strong>{group.label}</strong></td>
              <td><span className="ft-tag">{group.group}</span></td>
              <td>{group.count}</td>
              <td>{fmt(group.qualifiedMu)}</td><td>{fmt(group.coniferMu)}</td><td>{fmt(group.broadleafMu)}</td><td>{fmt(group.shrubMu)}</td>
              <td><strong>{fmt(group.includedMu)}</strong></td><td>{group.includedHa.toFixed(4)}</td><td>{group.shrubHa.toFixed(4)}</td><td>{startYear - group.year + 1}</td>
            </tr>)}
            {!result.layerGroups.length && <tr><td colSpan={13} className="ft-empty">面积拆分表里有了作业项目后，这里会自动生成碳层。</td></tr>}
          </tbody>
          {result.layerGroups.length > 0 && <tfoot><tr><td colSpan={4}>合计 · {result.layerGroups.length} 个碳层</td><td>{result.areaRows.length}</td><td>{fmt(result.areaTotals.qualifiedMu)}</td><td>{fmt(result.areaTotals.coniferMu)}</td><td>{fmt(result.areaTotals.broadleafMu)}</td><td>{fmt(result.areaTotals.shrubMu)}</td><td>{fmt(result.areaTotals.includedMu)}</td><td>{result.areaTotals.includedHa.toFixed(4)}</td><td>{result.areaTotals.shrubHa.toFixed(4)}</td><td /></tr></tfoot>}
        </table>
      </div>
    </section>

    <section className="ft-card">
      <div className="ft-card-head">
        <div><span className="eyebrow">SHEET 03 · 划分依据</span><h3>3_划分依据：为什么这样分层、为什么剔除灌木</h3><p>按方法学 6.3.2 / 7.3.4 与表 A.1 口径整理，可直接作为 PDD B.4 与计算底稿说明。</p></div>
        <button className="ghost-button small" onClick={() => setOpenBasis((value) => !value)}>{openBasis ? "收起依据" : "展开依据"}</button>
      </div>
      {openBasis && <div className="ft-basis-grid">
        <div><span>01 面积基数</span><h4>统一用「合格面积」</h4><p>作业面积与验收合格面积差 −20,201.21 亩（−7.4%）。2017 年退耕还林作业 40,000 亩、合格仅 21,933.63 亩，是最大差异项；个别项目合格＞作业（如 2017 三北 30,000→31,884.66 亩），按合格面积原样采用。</p></div>
        <div><span>02 分层依据</span><h4>只分「会改变公式取值」的因子</h4><p>方法学 6.3.2 允许综合立地、造林时间、树种、密度分层；实施阶段可按实际调整（7.3.4）。判断标准：是否影响表 A.3 速率、表 B.1/B.2 比例、表 C.1 ΔSOC、表 A.1 盖度。</p></div>
        <div><span>03 为什么按年度 × 树种</span><h4>跨档年份各不相同</h4><p>2022 年各层林龄 9—3 年，都在 0–10 档；但跨入 11–20 档的年份是 2025—2031 年，各不相同。不分年度会同时跨档：油松 0.63→1.20、针阔混 1.03→2.08。</p></div>
        <div><span>04 树种两列填</span><h4>C 列填树种，D 列选林分</h4><p>京津晋冀鲁只有 10 个表 A.3 树种；白桦、辽东栎、白榆等不在名单，纯林写错会查不到速率。C 列填具体树种，D 列选「纯林 / 针阔混交」，E 列自动折成表 A.3 树种组。</p></div>
        <div><span>05 灌木剔除</span><h4>不计入任何碳库</h4><p>方法学 4.2 的森林只含乔木林、竹林和国家特别规定的灌木林；岚县年降水约 500 mm，不满足「400 mm 以下」认定。灌木按比例拆出单列（14,129.62 亩 = 941.97 hm²），也不并回乔木层，避免高估。</p></div>
        <div><span>06 已确认口径</span><h4>2026-12-15 项目方确认</h4><p>① 计入碳层 237,729.17 亩 = 15,848.61 hm²；② 2017 退耕还林含核桃经济林已剔除；③ 2019 退化林修复按「油松、沙棘 8:2」，柠条不采用；④ 林龄按造林年度起算（2014 造林、2022 起算即 9 年）。</p></div>
      </div>}
    </section>
  </div>;
}

/* ------------------------------ ② 40 年减排量计算 ------------------------------ */

function CalcTab({ project, result, patchMeta, updateLayer, onExport, onPrev }: {
  project: ToolkitProject; result: ToolkitResult;
  patchMeta: (patch: Partial<ToolkitProject>) => void;
  updateLayer: (key: string, patch: Partial<LayerParam>) => void;
  onExport: () => void; onPrev: () => void;
}) {
  const [detailKey, setDetailKey] = useState(result.layers[0]?.key || "");
  useEffect(() => {
    if (result.layers.length && !result.layers.some((item) => item.key === detailKey)) setDetailKey(result.layers[0].key);
  }, [result.layers, detailKey]);
  const detailLayer = result.layers.find((item) => item.key === detailKey) || result.layers[0];
  const regions = Object.keys(A3_PARAMS);
  const forestTypes = Object.keys(B_PARAMS);
  const soilTypes = Object.keys(C1_PARAMS);
  const regionSpecies = Object.keys(A3_PARAMS[project.region] || {});
  const chartData = result.annual.map((row) => ({ year: String(row.year), removal: Math.round(row.removal), net: Math.round(row.net) }));

  return <div className="ft-tab-body">
    <section className="ft-card">
      <div className="ft-card-head">
        <div><span className="eyebrow">PROJECT · 02 表顶部参数</span><h3>项目级参数</h3><p>对应「前置基础信息和碳层划分」B3—B15：开工日期是 t 起点，计入期开始日期是首次拟申请登记减排量的产生起点，两者可不同；计入期 20—40 年。</p></div>
        <div className="ft-tools"><button className="ghost-button small" onClick={onPrev}><ArrowLeft size={15} /> 回到碳层划分</button><button className="primary-button small" onClick={onExport}><FileSpreadsheet size={15} /> 导出 10 表 Excel</button></div>
      </div>
      <div className="ft-meta-grid">
        <label className="ft-field ft-wide"><span>项目名称</span><input value={project.name} onChange={(event) => patchMeta({ name: event.target.value })} placeholder="例如：XX 县防护林及生态公益林人工植苗造林碳汇项目" /></label>
        <label className="ft-field"><span>项目所在地</span><input value={project.location} onChange={(event) => patchMeta({ location: event.target.value })} placeholder="省 / 市 / 县（乡镇）" /></label>
        <label className="ft-field"><span>A.3 适用地区</span><select value={project.region} onChange={(event) => patchMeta({ region: event.target.value })}>{regions.map((region) => <option key={region} value={region}>{region}</option>)}</select></label>
        <label className="ft-field"><span>项目开工日期（t 起点）</span><input type="date" value={project.startDate} onChange={(event) => patchMeta({ startDate: event.target.value })} /></label>
        <label className="ft-field"><span>计入期开始日期</span><input type="date" value={project.creditingStartDate} onChange={(event) => patchMeta({ creditingStartDate: event.target.value })} /></label>
        <label className="ft-field"><span>计入期长度（年，20—40）</span><input type="number" min={20} max={40} value={project.creditingYears} onChange={(event) => patchMeta({ creditingYears: Math.max(20, Math.min(40, Number(event.target.value) || 20)) })} /></label>
        <label className="ft-field"><span>计入期结束日期（含当日）</span><input value={result.endDate} readOnly /></label>
        <label className="ft-field"><span>非持久性风险扣减率（%）</span><input type="number" step="0.5" min={0} max={50} value={round2(project.riskRate * 100)} onChange={(event) => patchMeta({ riskRate: Math.max(0, (Number(event.target.value) || 0) / 100) })} /></label>
        <label className="ft-field"><span>方法学版本</span><input value={project.methodology} onChange={(event) => patchMeta({ methodology: event.target.value })} /></label>
      </div>
      <div className="ft-formula-line"><strong>项目减排量</strong> =（项目清除量 − 基准线清除量 − 泄漏）×（1 − 风险扣减率）　·　项目清除量 = 生物质 BIOM + 死有机质 DOM + 土壤有机碳 SOC（木竹产品取 0）</div>
    </section>

    {result.warnings.length > 0 && <div className="ft-warning"><CircleAlert size={17} /><div><strong>有 {result.warnings.length} 项需要核对</strong>{result.warnings.slice(0, 4).map((item, index) => <p key={index}>{item}</p>)}</div></div>}

    <div className="ft-kpis ft-kpis-6">
      <div><span>计入碳层面积</span><strong>{fmt(result.totalAreaHa)} <small>hm²</small></strong><p>{fmt(result.areaTotals.includedMu)} 亩</p></div>
      <div><span>{result.annual.length} 年累计清除量</span><strong>{fmt(result.totals.removal)} <small>tCO₂e</small></strong><p>BIOM {fmt(result.totals.biom, 0)} · DOM {fmt(result.totals.dom, 0)} · SOC {fmt(result.totals.soc, 0)}</p></div>
      <div><span>风险扣减（{round2(project.riskRate * 100)}%）</span><strong>{fmt(result.totals.riskDeduction)} <small>tCO₂e</small></strong><p>（清除量 − 基准线 − 泄漏）× 风险率</p></div>
      <div><span>累计净减排量</span><strong>{fmt(result.totals.net)} <small>tCO₂e</small></strong><p>PDD B.6.4 合计</p></div>
      <div><span>年均减排量</span><strong>{fmt(result.totals.average)} <small>tCO₂e/年</small></strong><p>{result.annual.length} 年计入期</p></div>
      <div><span>单位强度</span><strong>{fmt(result.totals.intensity)} <small>tCO₂e/(hm²·a)</small></strong><p>造林碳汇常见区间 3–8</p></div>
    </div>

    <section className="ft-card">
      <div className="ft-card-head">
        <div><span className="eyebrow">SHEET 04 · 02 表碳层参数</span><h3>碳层参数：{result.layers.length} 个碳层</h3><p>面积、树种组、首年平均林龄、碳密度由面积表与树种自动算；其余参数可改。纯林树种须写表 A.3 原名（当前地区可选：{regionSpecies.slice(0, 8).join("、")}…）；混交层把林分选「针阔混交」，树种写组合即可。</p></div>
      </div>
      <div className="table-scroll">
        <table className="ft-table ft-layer-table">
          <thead>
            <tr>
              <th>层</th><th>树种（C 列）</th><th>林分（D 列）</th><th>树种组（E 列）</th><th>造林年</th><th>面积(hm²)</th>
              <th>盖度</th><th>TBE(t/hm²)</th><th>CF</th><th>碳密度</th><th>清除年</th><th>清除比例</th><th>采伐年</th><th>采伐比例</th>
              <th>期初碳储量</th><th>森林类型</th><th>土壤类型</th><th>首年平均林龄</th><th>校验</th><th>苗木年龄</th>
            </tr>
          </thead>
          <tbody>
            {result.layers.map((item) => {
              const layer = item.layer;
              const isMixed = layer.stand === "针阔混交";
              return <tr key={item.key} className={item.validation !== "ok" ? "ft-row-warn" : ""}>
                <td><span className="ft-layer-no">{item.layerNo}</span></td>
                <td><input className="ft-species" value={layer.species} list="ft-species-list" placeholder={isMixed ? "如：油松＋辽东栎" : "表A.3原名，如 油松"} onChange={(event) => updateLayer(item.key, { species: event.target.value })} /></td>
                <td><select value={layer.stand} onChange={(event) => updateLayer(item.key, { stand: event.target.value === "针阔混交" ? "针阔混交" : "纯林" })}><option value="纯林">纯林</option><option value="针阔混交">针阔混交</option></select></td>
                <td><span className="ft-tag">{item.effectiveGroup}</span></td>
                <td>{item.year}</td>
                <td><strong>{item.areaHa.toFixed(2)}</strong></td>
                <td><input className="ft-num" type="number" step="0.01" min="0" max="1" value={layer.cover} onChange={(event) => updateLayer(item.key, { cover: Number(event.target.value) || 0 })} /></td>
                <td><input className="ft-num" type="number" step="0.01" value={layer.tbe} onChange={(event) => updateLayer(item.key, { tbe: Number(event.target.value) || 0 })} /></td>
                <td><input className="ft-num" type="number" step="0.0001" value={layer.cf} onChange={(event) => updateLayer(item.key, { cf: Number(event.target.value) || 0 })} /></td>
                <td>{round2(layer.tbe * layer.cf).toFixed(4)}</td>
                <td><input className="ft-num" type="number" value={layer.clearYear} onChange={(event) => updateLayer(item.key, { clearYear: Number(event.target.value) || 0 })} /></td>
                <td><input className="ft-num" type="number" step="0.05" min="0" max="1" value={layer.clearRatio} onChange={(event) => updateLayer(item.key, { clearRatio: Number(event.target.value) || 0 })} /></td>
                <td><input className="ft-num" type="number" value={layer.harvestYear} onChange={(event) => updateLayer(item.key, { harvestYear: Number(event.target.value) || 0 })} /></td>
                <td><input className="ft-num" type="number" step="0.05" min="0" max="1" value={layer.harvestRatio} onChange={(event) => updateLayer(item.key, { harvestRatio: Number(event.target.value) || 0 })} /></td>
                <td><input className="ft-num" type="number" step="0.01" value={layer.initialC} onChange={(event) => updateLayer(item.key, { initialC: Number(event.target.value) || 0 })} /></td>
                <td><select value={layer.forestType} onChange={(event) => updateLayer(item.key, { forestType: event.target.value })}>{forestTypes.map((type) => <option key={type} value={type}>{type}</option>)}</select></td>
                <td><select value={layer.soilType} onChange={(event) => updateLayer(item.key, { soilType: event.target.value })}>{soilTypes.map((type) => <option key={type} value={type}>{type}</option>)}</select></td>
                <td>{item.age0} 年</td>
                <td>{item.validation === "ok" ? <span className="ft-check-ok">✔ 在表A.3</span> : <span className="ft-check-bad">✘ 查不到速率</span>}</td>
                <td><input className="ft-num" type="number" min="0" max="10" value={layer.seedlingAge} onChange={(event) => updateLayer(item.key, { seedlingAge: Number(event.target.value) || 0 })} /></td>
              </tr>;
            })}
            {!result.layers.length && <tr><td colSpan={20} className="ft-empty">还没有碳层。请先到「① 碳层划分」填面积拆分表。</td></tr>}
          </tbody>
        </table>
      </div>
      <datalist id="ft-species-list">{regionSpecies.map((species) => <option key={species} value={species} />)}<option value="针阔混" /></datalist>
      <p className="ft-hint">首年平均林龄 = 计入期开始年份 − 造林年 + 1；苗木年龄只作档案、不参与计算（2–3 年生苗不要加进林龄，否则会跨档导致速率近乎翻倍）。原植被 TBE / CF 取 0 时，原有植被清除损失 LOSS,E 为 0；清除年份早于计入期即不触发。</p>
    </section>

    <section className="ft-card">
      <div className="ft-card-head">
        <div><span className="eyebrow">SHEET 05 · 计入期逐年汇总</span><h3>40 年减排量汇总（PDD B.6.4 口径）</h3><p>年度清除量按「碳层清除量汇总」同一年份横向相加；基准线、泄漏取 0；风险扣减按 6% 乘法扣减。</p></div>
        <div className="ft-tools"><button className="ghost-button small" onClick={onExport}><Download size={15} /> 导出 Excel 计算表</button></div>
      </div>
      <div className="ft-chart">
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={chartData} margin={{ top: 10, right: 18, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="ftNetFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2f7c6b" stopOpacity={0.32} />
                <stop offset="95%" stopColor="#2f7c6b" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e4ece8" vertical={false} />
            <XAxis dataKey="year" tick={{ fontSize: 10, fill: "#74847f" }} tickLine={false} axisLine={{ stroke: "#dbe5e1" }} interval={4} />
            <YAxis tick={{ fontSize: 10, fill: "#74847f" }} tickLine={false} axisLine={false} tickFormatter={(value) => `${Math.round(Number(value) / 1000)}k`} width={42} />
            <Tooltip formatter={(value, name) => [`${Number(value).toLocaleString("zh-CN")} tCO₂e`, name === "net" ? "项目减排量" : "项目清除量"]} labelFormatter={(label) => `${label} 年`} contentStyle={{ fontSize: 11, borderRadius: 8, borderColor: "#d7e2de" }} />
            <Area type="monotone" dataKey="net" stroke="#2f7c6b" strokeWidth={2} fill="url(#ftNetFill)" name="net" />
          </AreaChart>
        </ResponsiveContainer>
        <div className="ft-chart-legend"><span><i /> 项目减排量（tCO₂e/年）</span><span>峰值 {fmt(Math.max(...result.annual.map((row) => row.net), 0), 0)} tCO₂e · 首年 {fmt(result.annual[0]?.net || 0, 0)} · 末年 {fmt(result.annual[result.annual.length - 1]?.net || 0, 0)}</span></div>
      </div>
      <div className="table-scroll ft-annual-scroll">
        <table className="ft-table ft-table-plain ft-annual-table">
          <thead><tr><th>序号</th><th>年份</th><th>计算期</th><th>生物质 BIOM</th><th>死有机质 DOM</th><th>土壤 SOC</th><th>项目清除量</th><th>基准线</th><th>泄漏</th><th>风险扣减</th><th>项目减排量</th><th>强度</th></tr></thead>
          <tbody>
            {result.annual.map((row) => <tr key={row.seq}>
              <td>{row.seq}</td><td><strong>{row.year}</strong></td><td className="ft-period">{row.startDate} 至 {row.endDate}</td>
              <td>{fmt(row.biom)}</td><td>{fmt(row.dom)}</td><td className={row.soc < 0 ? "ft-negative" : ""}>{fmt(row.soc)}</td>
              <td><strong>{fmt(row.removal)}</strong></td><td>0.00</td><td>0.00</td><td>{fmt(row.riskDeduction)}</td><td className="ft-net-cell">{fmt(row.net)}</td><td>{fmt(row.intensity)}</td>
            </tr>)}
            {!result.annual.length && <tr><td colSpan={12} className="ft-empty">填好项目日期与碳层后自动生成逐年结果。</td></tr>}
          </tbody>
          {result.annual.length > 0 && <tfoot>
            <tr><td colSpan={3}>40 年合计 / 年均</td><td>{fmt(result.totals.biom)}</td><td>{fmt(result.totals.dom)}</td><td>{fmt(result.totals.soc)}</td><td>{fmt(result.totals.removal)}</td><td>0.00</td><td>0.00</td><td>{fmt(result.totals.riskDeduction)}</td><td className="ft-net-cell">{fmt(result.totals.net)}</td><td>{fmt(result.totals.intensity)}</td></tr>
          </tfoot>}
        </table>
      </div>
      <p className="ft-hint">单位强度 = 当年项目减排量 ÷ 计入面积（hm²），单位 tCO₂e/(hm²·a)。2022 年首年偏低通常是因为 2018—2020 年造林层处于表 C.1 的 ≤5 年档（δSOC = −0.40）。</p>
    </section>

    <section className="ft-card">
      <div className="ft-card-head">
        <div><span className="eyebrow">SHEET 06 · 附录 A / B / C 明细</span><h3>分碳层逐年明细</h3><p>对应附录 A（生物质）、附录 B（死有机质）、附录 C（土壤有机质）。可切换碳层查看每一年的 GAIN / LOSS / BIOM / DOM / SOC；完整的逐层逐年结果在导出的 Excel 中。</p></div>
        <div className="ft-tools"><label className="ft-inline-select">选择碳层 <select value={detailLayer?.key || ""} onChange={(event) => setDetailKey(event.target.value)}>{result.layers.map((item) => <option key={item.key} value={item.key}>{item.layerNo}. {item.title}（{item.areaHa.toFixed(2)} hm²）</option>)}</select></label></div>
      </div>
      {detailLayer ? <div className="table-scroll">
        <table className="ft-table ft-table-plain">
          <thead><tr><th>年度序号</th><th>年份</th><th>林龄</th><th>面积(hm²)</th><th>固碳速率(tC/hm²·a)</th><th>GAIN</th><th>LOSS_E + LOSS_P</th><th>BIOM</th><th>DOM</th><th>SOC</th><th>项目清除量</th></tr></thead>
          <tbody>
            {detailLayer.annual.slice(0, 12).map((row) => <tr key={row.seq}>
              <td>{row.seq}</td><td>{row.year}</td><td>{row.age}</td><td>{row.areaHa.toFixed(2)}</td><td>{row.rate === null ? "—" : row.rate.toFixed(2)}</td>
              <td>{fmt(row.gain)}</td><td>{fmt(row.lossE + row.lossP)}</td><td>{fmt(row.biom)}</td><td>{fmt(row.dom)}</td><td>{fmt(row.soc)}</td><td><strong>{fmt(row.removal)}</strong></td>
            </tr>)}
          </tbody>
        </table>
        <p className="ft-hint">上表显示前 12 年示例，导出 Excel 的「04_附录A_生物质」「05_附录B_死有机质」「06_附录C_土壤有机质」「08_分碳层逐年明细」包含全部 {detailLayer.annual.length} 年 × {result.layers.length} 层。碳层 {detailLayer.layerNo} 的 {result.layers[0]?.annual.length || 40} 年合计：BIOM {fmt(detailLayer.totals.biom)}、DOM {fmt(detailLayer.totals.dom)}、SOC {fmt(detailLayer.totals.soc)}、清除量 {fmt(detailLayer.totals.removal)} tCO₂e。</p>
      </div> : <p className="ft-empty">暂无碳层明细。</p>}
      <div className="ft-note-grid">
        <div><span>附录 A · 生物质</span><p><b>BIOM</b> = GAIN − LOSS；GAIN = 面积 ×（1 − 盖度）× 固碳速率 × 44/12；LOSS = 原有植被清除（面积 × TBE × CF × SCRE × 44/12）+ 新增林木采伐（面积 × CBIOM × SCRP × 44/12）。</p></div>
        <div><span>附录 B · 死有机质</span><p><b>DOM</b> = ΔC_BIOM ×（枯落物占比 + 枯死木占比）× 44/12；比例按森林类型（南/北方、针/阔/混）与林龄档（1–10 … &gt;40）查表 B.1 / B.2。</p></div>
        <div><span>附录 C · 土壤有机质</span><p><b>SOC</b> = 面积 × δSOC × 44/12；δSOC 按土壤类型与「整地造林后第几年」查表 C.1（≤5、6–20、21–40、≥41）。</p></div>
        <div><span>为什么 07 表不叠加</span><p>附录 D（木竹产品）是并列的另一套完整算法，其 BIOM/DOM/SOC 与附录 A/B/C 相同；若叠加进 05 的清除量会翻倍。一般无采伐项目取 0 即可。</p></div>
      </div>
    </section>
  </div>;
}

/* ------------------------------ ③ 填表说明 ------------------------------ */

function GuideTab({ result }: { result: ToolkitResult }) {
  const [checked, setChecked] = useState<boolean[]>(() => {
    try {
      const raw = JSON.parse(window.localStorage.getItem(CHECK_KEY) || "[]");
      if (Array.isArray(raw) && raw.length === GUIDE_CHECKLIST.length) return raw.map(Boolean);
    } catch { /* 忽略 */ }
    return GUIDE_CHECKLIST.map(() => false);
  });
  useEffect(() => {
    try { window.localStorage.setItem(CHECK_KEY, JSON.stringify(checked)); } catch { /* 忽略 */ }
  }, [checked]);

  return <div className="ft-guide-layout">
    <aside className="ft-guide-toc">
      <span className="eyebrow">CONTENTS</span>
      <strong>填表说明 · 11 节</strong>
      <nav>{GUIDE_SECTIONS.map((section) => <a key={section.id} href={`#guide-${section.id}`}><span>{section.no}</span>{section.title}</a>)}</nav>
      <div className="ft-guide-live">
        <span>当前模板实时结果</span>
        <div><small>碳层</small><b>{result.layers.length} 个</b></div>
        <div><small>计入面积</small><b>{fmt(result.totalAreaHa)} hm²</b></div>
        <div><small>累计净减排量</small><b>{fmt(result.totals.net, 0)} tCO₂e</b></div>
        <div><small>年均</small><b>{fmt(result.totals.average, 0)} tCO₂e</b></div>
      </div>
    </aside>
    <div className="ft-guide-main">
      <div className="ft-guide-banner">
        <div><span className="eyebrow">CCER—14—001—V02 · 2026-12-15 版</span><h3>CCER 造林碳汇 40 年减排量计算表 · 填表说明与方法学核对</h3><p>核对对象：《温室气体自愿减排项目方法学 造林碳汇》CCER—14—001—V02（45 页）。应用项目：山西省吕梁市岚县防护林及生态公益林人工植苗造林碳汇项目。口径：10 张工作表 / 8 个碳层 / 合格面积口径 / 设计阶段（损益法）。</p></div>
      </div>
      {GUIDE_SECTIONS.map((section) => <section key={section.id} id={`guide-${section.id}`} className="ft-guide-section">
        <div className="ft-guide-title"><span>{section.no}</span><h3>{section.title}</h3></div>
        {section.id === "checklist" ? <Checklist checked={checked} setChecked={setChecked} /> : section.blocks.map((block, index) => <GuideBlockView key={index} block={block} />)}
      </section>)}
    </div>
  </div>;
}

function Checklist({ checked, setChecked }: { checked: boolean[]; setChecked: (next: boolean[]) => void }) {
  const done = checked.filter(Boolean).length;
  return <>
    <div className="ft-progress"><div><strong>{done} / {GUIDE_CHECKLIST.length}</strong><span>项已核对</span></div><i><b style={{ width: `${(done / GUIDE_CHECKLIST.length) * 100}%` }} /></i><button className="ghost-button small" onClick={() => setChecked(GUIDE_CHECKLIST.map(() => false))}>重置核对</button></div>
    <ul className="ft-checklist">
      {GUIDE_CHECKLIST.map((item, index) => <li key={index} className={checked[index] ? "done" : ""}>
        <label><input type="checkbox" checked={checked[index]} onChange={(event) => { const next = [...checked]; next[index] = event.target.checked; setChecked(next); }} /><span>{item}</span></label>
      </li>)}
    </ul>
  </>;
}

function GuideBlockView({ block }: { block: GuideBlock }) {
  if (block.kind === "p") return <p className="ft-guide-p">{block.text}</p>;
  if (block.kind === "lead") return <div className="ft-guide-lead">{block.text}</div>;
  if (block.kind === "list") return block.ordered ? <ol className="ft-guide-list">{block.items.map((item, index) => <li key={index}>{item}</li>)}</ol> : <ul className="ft-guide-list">{block.items.map((item, index) => <li key={index}>{item}</li>)}</ul>;
  if (block.kind === "callout") return <div className={`ft-callout ${block.tone}`}><strong>{block.title}</strong><p>{block.text}</p></div>;
  if (block.kind === "cards") return <div className="ft-guide-cards">{block.items.map((item, index) => <div key={index}><span>{item.label}</span><strong>{item.value}</strong>{item.note && <p>{item.note}</p>}</div>)}</div>;
  if (block.kind === "steps") return <div className="ft-guide-steps">{block.items.map((item) => <div key={item.no}><span>{item.no}</span><div><strong>{item.title}</strong><p>{item.text}</p></div></div>)}</div>;
  return <div className="ft-table-scroll"><table className="ft-guide-table">
    {block.caption && <caption>{block.caption}</caption>}
    <thead><tr>{block.headers.map((header, index) => <th key={index}>{header}</th>)}</tr></thead>
    <tbody>{block.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody>
  </table></div>;
}

/* ------------------------------ ④ PDD 模板范文 ------------------------------ */

function PddTab() {
  const groups = ["全部", ...Array.from(new Set(PDD_OUTLINE.map((item) => item.group)))];
  const [group, setGroup] = useState("全部");
  const shown = PDD_OUTLINE.filter((item) => group === "全部" || item.group === group);
  return <div className="ft-pdd">
    <section className="ft-card">
      <div className="ft-card-head">
        <div><span className="eyebrow">PDD TEMPLATE · 00岚县防护林及生态公益林人工植苗造林碳汇项目.docx</span><h3>PDD 模板范文：按 A → B → C → D → 附件 6 的结构写</h3><p>这份岚县 PDD 是完整的 1.0 版范文（23 个表格、封面、正文、附件）。把它的章节结构、表格口径与关键数字保留下来，换成自己项目的证据即可。</p></div>
      </div>
      <div className="ft-facts">{PDD_SAMPLE_FACTS.map((item) => <div key={item.label}><span>{item.label}</span><strong>{item.value}</strong><p>{item.note}</p></div>)}</div>
      <div className="ft-callout info"><strong>以后建立新方法学的项目模板，也按这个套路来</strong><p>① 先读方法学原文，逐条列出适用条件、参数表（A.1—A.8 / B.1—B.2 / C.1 / D.1 等）与公式；② 复刻同样的 7 步流程（封面、项目描述 A、基线与方法学 B、期限 C、环境影响 D、附件、出报告）；③ 把可自动计算的部分做成「唯一面积/数据入口 + 公式链 + 汇总表」，附一份填表说明；④ 用一份已公示或示例项目做范文（PDD 模板），并在报审前按自检清单逐项核对。</p></div>
    </section>
    <section className="ft-card">
      <div className="ft-pdd-filters">{groups.map((item) => <button key={item} className={group === item ? "active" : ""} onClick={() => setGroup(item)}>{item}</button>)}</div>
      <div className="ft-pdd-list">
        {shown.map((item) => <article key={item.id} className="ft-pdd-card">
          <div className="ft-pdd-card-head"><span>{item.group}</span><h4>{item.title}</h4></div>
          <div className="ft-pdd-row"><span>写作要点</span><p>{item.writeHint}</p></div>
          <div className="ft-pdd-row ft-pdd-sample"><span>岚县范文</span><p>{item.sample}</p></div>
        </article>)}
      </div>
      <p className="ft-hint">口径提示：PDD 范文按小班矢量汇总为 15,848.59 公顷；计算表按拆分表逐行四舍五入为 15,848.61 公顷，报审时应统一到同一面积口径。范文中的项目名称、业主、批复、坐标等均为岚县项目信息，新项目须逐项替换成自己的证据。</p>
    </section>
  </div>;
}

