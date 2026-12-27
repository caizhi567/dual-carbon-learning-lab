"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, BookOpen, ChevronLeft, ChevronRight, CircleAlert, Download, ExternalLink,
  FileSpreadsheet, FileText, FolderPlus, Layers, MapPinned, Plus, Save,
  Sparkles, Table2, Trash2, Upload, X, ZoomIn,
} from "lucide-react";
import {
  blankProject, demoProject, gasLabels, defaultGwp, loadProjects, normalizeProject,
  saveProjects, sheetTemplates, STORAGE_KEY,
  type GasKey, type InventorySheet, type RegionalProject, type RegionalRow,
} from "@/src/regional/model";
import {
  calculateInventory, formatNumber, rowFormulaText, UNCERTAINTY_KEY,
  type InventoryResult, type UncertaintyRow as DefaultU,
} from "@/src/regional/calculate";
import { exportRegionalJson, exportRegionalWorkbook } from "@/src/regional/excel";
import { officialSources, pageImage, plainChapters } from "@/src/regional/reference";
import { bookDocs, bookParts, caseDomains, type BookBlock, type CaseDomain } from "@/src/regional/book-content";

type Tab = "learn" | "project";
const fmt = formatNumber;
const uid = () => crypto.randomUUID();

function defaultUncertainty(): DefaultU[] {
  return [
    { id: "u-fuel", label: "化石燃料燃烧", method: "部门法（排放因子法）", activityU: 0, factorU: 0, linkId: "fuel-power" },
    { id: "u-industry", label: "工业过程 · 水泥/钢铁", method: "排放因子法", activityU: 0, factorU: 0, linkId: "ind-cement" },
    { id: "u-agri", label: "农业 · 稻田/畜禽", method: "排放因子法", activityU: 0, factorU: 0, linkId: "agr-rice-single" },
    { id: "u-landfill", label: "废弃物 · 填埋", method: "一阶衰减模型", activityU: 0, factorU: 0, linkId: "wst-landfill" },
    { id: "u-fugitive", label: "逸散排放", method: "排放因子法", activityU: 0, factorU: 0, linkId: "fug-underground-key" },
  ];
}

export function RegionalInventoryBoard({ initialTab = "learn", initialProjectId = null, onBack, onHome }: { initialTab?: Tab; initialProjectId?: string | null; onBack: () => void; onHome: () => void }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [projectId, setProjectId] = useState<string | null>(initialProjectId);
  return <main className="library-shell ri-shell">
    <header className="dashboard-header">
      <div className="ri-brand"><span className="brand-mark"><MapPinned size={21} /></span><div><strong>区域级别温室气体清单</strong><small>学习理解 · 项目建立</small></div></div>
      <nav><button className="ghost-button" onClick={onBack}><ArrowLeft size={16} /> 返回上一级</button><button className="ghost-button" onClick={onHome}>返回项目中心</button></nav>
    </header>
    <div className="ri-tabs" role="tablist" aria-label="区域清单两个部分">
      <button role="tab" aria-selected={tab === "learn"} className={tab === "learn" ? "active" : ""} onClick={() => setTab("learn")}><BookOpen size={17} /> ① 学习理解 <small>教材精读 · 通俗讲解 · 案例参考</small></button>
      <button role="tab" aria-selected={tab === "project"} className={tab === "project" ? "active" : ""} onClick={() => setTab("project")}><Table2 size={17} /> ② 项目建立 <small>填数即出结果 · 导出 Excel</small></button>
    </div>
    {tab === "learn" ? <LearningView onStartProject={() => setTab("project")} /> : <ProjectView initialProjectId={projectId} onProjectFocusConsumed={() => setProjectId(null)} />}
  </main>;
}

/* ---------------------------------- ① 学习理解 ---------------------------------- */

type BookFilter = "all" | "p1" | "p2" | "p3" | "p4" | "p5";
const BOOK_FILTERS: [BookFilter, string][] = [
  ["all", "全部 46 页"],
  ["p1", "① 清单内容与排放源"],
  ["p2", "② 活动水平与排放因子"],
  ["p3", "③ 核算方法与填表模板"],
  ["p4", "④ 报告格式与不确定性"],
  ["p5", "⑤ C 市案例（参考）"],
];

function LearningView({ onStartProject }: { onStartProject: () => void }) {
  const [chapterId, setChapterId] = useState(plainChapters[0].id);
  const [filter, setFilter] = useState<BookFilter>("all");
  const [caseDomain, setCaseDomain] = useState<"all" | CaseDomain>("all");
  const [docPage, setDocPage] = useState(bookDocs[0].page);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const chapter = plainChapters.find((c) => c.id === chapterId) ?? plainChapters[0];
  const docs = useMemo(() => bookDocs.filter((d) =>
    (filter === "all" || d.part === filter) && (caseDomain === "all" || d.caseDomain === caseDomain)), [filter, caseDomain]);
  const doc = docs.find((d) => d.page === docPage) ?? docs[0] ?? bookDocs[0];
  const pos = docs.findIndex((d) => d.page === doc.page);
  const shown = lightbox === null ? null : bookDocs[lightbox];

  function selectPage(page: number, scroll = false) {
    setDocPage(page);
    if (scroll) window.requestAnimationFrame(() => document.getElementById("ri-book-doc")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  function applyFilter(key: BookFilter) {
    setFilter(key);
    setCaseDomain("all");
    const list = bookDocs.filter((d) => key === "all" || d.part === key);
    if (list.length && !list.some((d) => d.page === doc.page)) setDocPage(list[0].page);
  }
  function applyCaseDomain(value: "all" | CaseDomain) {
    setCaseDomain(value);
    const list = bookDocs.filter((d) => d.caseDomain && (value === "all" || d.caseDomain === value));
    if (list.length && !list.some((d) => d.page === doc.page)) setDocPage(list[0].page);
  }
  function jumpToCase(domain: CaseDomain) {
    setFilter("p5");
    setCaseDomain(domain);
    const first = bookDocs.find((d) => d.caseDomain === domain);
    if (first) setDocPage(first.page);
    window.requestAnimationFrame(() => document.getElementById("ri-book")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  function openLightbox(page: number) {
    const idx = bookDocs.findIndex((d) => d.page === page);
    if (idx >= 0) setLightbox(idx);
  }

  return <div className="library-content ri-content">
    <span className="eyebrow">PART ONE · LEARN & UNDERSTAND</span>
    <h1>先把账看懂，再去算账</h1>
    <p className="ri-lead">这里把《碳资产管理》第 3 章 46 页教材的标题、要点、表格与公式全部整理成了网页正文，并配上《碳配额一本通》的通俗讲解和 2025 年版指南的现行流程。教材内容与案例只作学习参考；正式编制以现行指南文本为准。</p>
    <div className="ri-callout"><CircleAlert size={18} /><span>教材照片基于 2011 年《省级温室气体清单编制指南（试行）》编排；2025 年版已把工业过程由 12 类扩至 24 类、GWP 改用 AR5、林草与填埋的数据要求大幅提高。下面的「通俗讲解」和项目建立分支按 2025 年版口径组织。</span></div>

    <section className="ri-section" id="ri-plain">
      <div className="section-heading"><div><span className="eyebrow">PLAIN LANGUAGE</span><h2>通俗讲解 · 十一讲</h2></div><p>选自《碳配额一本通》，配教材对应页。</p></div>
      <div className="ri-chapter-layout">
        <nav className="ri-chapter-list" aria-label="通俗讲解章节">
          {plainChapters.map((c, i) => <button key={c.id} className={c.id === chapterId ? "selected" : ""} onClick={() => setChapterId(c.id)}><span>{String(i + 1).padStart(2, "0")}</span><strong>{c.title}</strong></button>)}
        </nav>
        <article className="card ri-chapter-card">
          <span className="eyebrow">{chapter.ppt ? `《碳配额一本通》${chapter.ppt}` : "学习要点"}</span>
          <h2>{chapter.title}</h2>
          <p className="ri-big-lead">{chapter.lead}</p>
          <ul className="ri-points">{chapter.points.map((point) => <li key={point}>{point}</li>)}</ul>
          <div className="ri-page-jump"><span>对应教材页</span>{chapter.pages.map((n) => {
            const hit = bookDocs.find((d) => d.file === `IMG_${n}.jpg`);
            return hit ? <button key={n} onClick={() => selectPage(hit.page, true)}>P{hit.page} 正文 <ChevronRight size={13} /></button> : null;
          })}<button onClick={() => { const first = bookDocs.find((d) => d.file === `IMG_${chapter.pages[0]}.jpg`); if (first) openLightbox(first.page); }}><ZoomIn size={13} /> 对照原图</button></div>
        </article>
      </div>
    </section>

    <section className="ri-section" id="ri-book">
      <div className="section-heading"><div><span className="eyebrow">TEXTBOOK IN FULL · 46 PAGES</span><h2>教材精读 · 46 页全内容</h2></div><button className="primary-button small" onClick={onStartProject}><FolderPlus size={16} /> 去建项目</button></div>
      <p>《碳资产管理》第 3 章「碳排放核算」41—86 页：每一页的标题、要点、表格与公式都已整理成网页正文，直接往下读即可；需要核对原页时，点每页右上角「对照原图」。</p>
      <div className="ri-book-filters">
        {BOOK_FILTERS.map(([key, label]) => <button key={key} className={filter === key ? "active" : ""} onClick={() => applyFilter(key)}>{label}</button>)}
        {filter === "p5" && <select value={caseDomain} onChange={(e) => applyCaseDomain(e.target.value as "all" | CaseDomain)} aria-label="按案例领域筛选">
          <option value="all">全部领域</option>{caseDomains.map((d) => <option key={d.key} value={d.key}>{d.name}</option>)}
        </select>}
        <span className="ri-count">{docs.length} 页</span>
      </div>
      <div className="ri-book-layout">
        <nav className="ri-book-nav" aria-label="教材 46 页目录">
          {bookParts.map((part) => {
            const items = docs.filter((d) => d.part === part.id);
            if (!items.length) return null;
            return <div className="ri-book-group" key={part.id}>
              <div className="ri-book-group-head"><span>{part.label}</span><strong>{part.title}</strong><small>{part.range} · {part.intro}</small></div>
              {items.map((d) => <button key={d.page} className={d.page === doc.page ? "selected" : ""} onClick={() => selectPage(d.page, true)}>
                <em>P{d.page}</em><span>{d.title}</span>
              </button>)}
            </div>;
          })}
        </nav>
        <article className="ri-book-doc" id="ri-book-doc">
          <header className="ri-book-doc-head">
            <div className="ri-book-doc-meta">
              <span className="ri-book-page">教材 P{doc.page}</span>
              <span className="ri-book-tag">{doc.tag}</span>
              <span className="ri-book-sec">{doc.section === "case" ? "案例（参考）" : doc.section === "method" ? "方法 · 模板 · 公式" : "清单框架"}{doc.caseDomain ? ` · ${caseDomains.find((d) => d.key === doc.caseDomain)?.name ?? ""}` : ""}</span>
            </div>
            <h3>{doc.title}</h3>
            <p className="ri-book-lead">{doc.lead}</p>
            <div className="ri-book-doc-tools">
              <span className="ri-book-tools-label">第 {pos + 1} / {docs.length} 页（全 46 页）</span>
              <button className="ghost-button small" onClick={() => openLightbox(doc.page)}><ZoomIn size={14} /> 对照原图</button>
              <div className="ri-book-turn">
                <button className="ghost-button small" disabled={pos <= 0} onClick={() => pos > 0 && selectPage(docs[pos - 1].page, true)}><ChevronLeft size={15} /> 上一页</button>
                <button className="ghost-button small" disabled={pos < 0 || pos >= docs.length - 1} onClick={() => pos >= 0 && pos < docs.length - 1 && selectPage(docs[pos + 1].page, true)}>下一页 <ChevronRight size={15} /></button>
              </div>
            </div>
          </header>
          <div className="ri-book-blocks">{doc.blocks.map((block, i) => <BookBlockView key={i} block={block} />)}</div>
          <footer className="ri-book-doc-foot">
            <button className="ghost-button small" disabled={pos <= 0} onClick={() => pos > 0 && selectPage(docs[pos - 1].page, true)}><ChevronLeft size={15} /> 上一页</button>
            <span>教材 P{doc.page} · {doc.tag}</span>
            <button className="ghost-button small" disabled={pos < 0 || pos >= docs.length - 1} onClick={() => pos >= 0 && pos < docs.length - 1 && selectPage(docs[pos + 1].page, true)}>下一页 <ChevronRight size={15} /></button>
          </footer>
        </article>
      </div>
    </section>

    <section className="ri-section" id="ri-case">
      <div className="section-heading"><div><span className="eyebrow">CASE REFERENCE · 2022 C CITY</span><h2>案例参考：2022 年 C 市温室气体清单</h2></div><p>教材 3.1.6，表 3-17～3-26</p></div>
      <div className="ri-case-note"><FileText size={18} /><p>案例按五大领域分成五段，每段都是「一张排放清单结果表 + 一张清单计算过程表」：结果表列 CH₄ / N₂O / CO₂ / CO₂e / 综合不确定性，计算过程表列活动水平、排放因子、参数与数据来源。点卡片直接进入对应领域第一页正文。</p></div>
      <div className="ri-case-grid">
        {caseDomains.map((d) => <button key={d.key} className="ri-case-card" onClick={() => jumpToCase(d.key)}>
          <span className="eyebrow">{d.tables}</span><strong>{d.name}</strong><p>{d.range} · {d.summary}</p><span>看该领域正文 <ChevronRight size={15} /></span>
        </button>)}
      </div>
    </section>

    <section className="ri-section" id="ri-sources">
      <div className="section-heading"><div><span className="eyebrow">OFFICIAL SOURCES</span><h2>官方依据与现行流程</h2></div><p>链接均为官方原始来源</p></div>
      <ul className="ri-source-list">{officialSources.map((s) => <li key={s.title}><a href={s.url} target="_blank" rel="noopener noreferrer"><span className="ri-source-kind">{s.kind}</span><span><strong>{s.title}</strong><small>{s.version} · {s.use}</small></span><ExternalLink size={16} /></a></li>)}</ul>
      <p className="accounting-source-note">另有「区域清单 9 步」逐步学习清单（按指南章节编排），可在工作台首页「区域清单步骤」入口打开；本板块的项目建立分支则按六张可填表组织，直接出结果。</p>
    </section>

    {shown && <div className="ri-lightbox" onMouseDown={() => setLightbox(null)} role="dialog" aria-modal="true" aria-label={shown.title}>
      <div className="ri-lightbox-inner" onMouseDown={(e) => e.stopPropagation()}>
        <div className="ri-lightbox-head"><div><span className="eyebrow">原图对照 · 教材 P{shown.page} · {shown.tag}</span><strong>{shown.title}</strong><p>{shown.lead}</p></div><button className="ghost-button small" onClick={() => setLightbox(null)}><X size={16} /> 关闭</button></div>
        <img src={pageImage(shown.file)} alt={shown.title} />
        <div className="ri-lightbox-foot"><button className="ghost-button small" disabled={lightbox === 0} onClick={() => setLightbox((v) => (v ?? 1) - 1)}><ChevronLeft size={16} /> 上一页</button><span>{lightbox! + 1} / {bookDocs.length} · 教材 P{bookDocs[lightbox!]?.page} · 正文见同页内容</span><button className="ghost-button small" disabled={lightbox === bookDocs.length - 1} onClick={() => setLightbox((v) => (v ?? 0) + 1)}>下一页 <ChevronRight size={16} /></button></div>
      </div>
    </div>}
  </div>;
}

function BookBlockView({ block }: { block: BookBlock }) {
  switch (block.kind) {
    case "para":
      return <p className="ri-b-para">{block.text}</p>;
    case "points":
      return <div className="ri-b-points">
        {block.title && <h4>{block.title}</h4>}
        <ul>{block.items.map((item) => <li key={item}>{item}</li>)}</ul>
      </div>;
    case "table":
      return <div className="ri-b-table">
        {block.title && <div className="ri-b-table-title">{block.title}</div>}
        <div className="ri-table-wrap"><table className="ri-table ri-book-table">
          <thead><tr>{block.headers.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{block.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
        </table></div>
        {block.note && <p className="ri-b-note">{block.note}</p>}
      </div>;
    case "formula":
      return <div className="ri-b-formula">
        {block.title && <h4>{block.title}</h4>}
        {block.lines.map((line) => <code key={line}>{line}</code>)}
        {block.note && <p className="ri-b-note">{block.note}</p>}
      </div>;
    case "callout":
      return <div className="ri-b-callout"><CircleAlert size={16} /><span>{block.text}</span></div>;
    default:
      return null;
  }
}

/* ---------------------------------- ② 项目建立 ---------------------------------- */

function ProjectView({ initialProjectId = null, onProjectFocusConsumed }: { initialProjectId?: string | null; onProjectFocusConsumed?: () => void }) {
  const [projects, setProjects] = useState<RegionalProject[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [view, setView] = useState<"form" | "result">("form");
  const [sheetId, setSheetId] = useState(sheetTemplates[0].id);
  const [uncertainty, setUncertainty] = useState<DefaultU[]>(defaultUncertainty);
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const stored = loadProjects();
    setProjects(stored);
    setActiveId(stored.some((p) => p.id === initialProjectId) ? initialProjectId : stored[0]?.id ?? null);
    onProjectFocusConsumed?.();
    try {
      const raw = JSON.parse(localStorage.getItem(UNCERTAINTY_KEY) || "null");
      if (Array.isArray(raw)) setUncertainty(raw.filter((u) => u && typeof u.id === "string"));
    } catch { /* 忽略 */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const active = projects.find((p) => p.id === activeId) ?? null;
  const result = useMemo(() => active ? calculateInventory(active, uncertainty) : null, [active, uncertainty]);

  function persist(list: RegionalProject[]) {
    setProjects(list);
    saveProjects(list);
  }
  function commit(next: RegionalProject) {
    const updated = { ...next, updatedAt: new Date().toISOString() };
    persist(projects.map((p) => p.id === updated.id ? updated : p));
    return updated;
  }
  function create() {
    const p = blankProject();
    p.name = "新建区域温室气体清单";
    p.year = String(new Date().getFullYear());
    const list = [p, ...projects];
    persist(list); setActiveId(p.id); setView("form"); setSheetId(sheetTemplates[0].id);
    setMessage("已新建项目，先补项目信息，再逐表填数。");
  }
  function loadDemo() {
    const p = demoProject();
    const list = [p, ...projects];
    persist(list); setActiveId(p.id); setView("result");
    setMessage("已载入演示项目；参数均为演示值，正式编制须逐项核实替换。");
  }
  function remove() {
    if (!active || !confirm(`确认删除本地项目「${active.name}」？`)) return;
    const list = projects.filter((p) => p.id !== active.id);
    persist(list); setActiveId(list[0]?.id ?? null);
  }
  async function importJson(file?: File) {
    if (!file) return;
    try {
      const parsed = normalizeProject(JSON.parse(await file.text()));
      if (!parsed) throw new Error("文件不是有效的区域清单项目");
      const item = { ...parsed, id: uid() };
      persist([item, ...projects]); setActiveId(item.id);
      setMessage("项目已导入，数据保存在当前浏览器。");
    } catch (e) { setMessage(e instanceof Error ? `导入失败：${e.message}` : "导入失败"); }
  }
  function updateUncertainty(next: DefaultU[]) {
    setUncertainty(next);
    localStorage.setItem(UNCERTAINTY_KEY, JSON.stringify(next));
  }

  return <div className="library-content ri-content">
    <span className="eyebrow">PART TWO · BUILD A PROJECT</span>
    <h1>建一个清单项目，填数就出结果</h1>
    <p className="ri-lead">按《碳配额一本通》六张可填表与教材表 3-8～3-26 的表式，把五大领域所有排放源做成了可填的工作表：填活动水平与因子，实时算出气体量、CO₂e、五部门汇总、关键类别和不确定度，一键导出多工作表 Excel。项目数据保存在当前浏览器。</p>

    <div className="ri-project-bar">
      <div className="ri-project-select"><label>当前项目</label><select value={activeId ?? ""} onChange={(e) => setActiveId(e.target.value)}><option value="">（未选择项目）</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name || "未命名项目"} · {p.year || "未填年度"}</option>)}</select><span className="ri-local-badge"><Save size={14} /> 浏览器本地保存 · {projects.length} 个项目</span></div>
      <div className="ri-project-actions">
        <button className="primary-button small" onClick={create}><Plus size={16} /> 新建项目</button>
        <button className="ghost-button small" onClick={loadDemo}><Sparkles size={16} /> 载入演示项目</button>
        <button className="ghost-button small" onClick={() => fileRef.current?.click()}><Upload size={16} /> 导入 JSON</button>
        <input ref={fileRef} type="file" accept=".json" hidden onChange={(e) => void importJson(e.target.files?.[0])} />
        <button className="ghost-button small" disabled={!active} onClick={() => active && exportRegionalJson(active)}><Download size={16} /> 项目存档</button>
        <button className="ghost-button small danger" disabled={!active} onClick={remove}><Trash2 size={16} /> 删除</button>
      </div>
    </div>
    {message && <div className="ri-message">{message}<button onClick={() => setMessage("")}><X size={14} /></button></div>}

    {!active ? <div className="card ri-empty"><FolderPlus size={34} /><h2>还没有区域清单项目</h2><p>点「新建项目」从空白模板开始，或载入演示项目看一遍完整的填表与出结果流程。</p><div><button className="primary-button" onClick={create}><Plus size={17} /> 新建项目</button><button className="ghost-button" onClick={loadDemo}><Sparkles size={17} /> 载入演示项目</button></div></div>
      : <>
        <ProjectMeta project={active} onChange={commit} />
        <div className="ri-workbench-nav">
          <div className="ri-sheet-tabs" role="tablist" aria-label="工作表">
            {active.sheets.map((s, i) => <button key={s.id} role="tab" aria-selected={view === "form" && sheetId === s.id} className={view === "form" && sheetId === s.id ? "active" : ""} onClick={() => { setView("form"); setSheetId(s.id); }}><span>{String(i + 1).padStart(2, "0")}</span>{s.title}</button>)}
          </div>
          <div className="ri-view-switch"><button className={view === "form" ? "active" : ""} onClick={() => setView("form")}><Table2 size={16} /> 填表</button><button className={view === "result" ? "active" : ""} onClick={() => setView("result")}><Layers size={16} /> 结果</button></div>
        </div>
        {view === "form"
          ? <SheetEditor sheet={active.sheets.find((s) => s.id === sheetId) ?? active.sheets[0]} project={active} result={result!} onChange={commit} />
          : <ResultView project={active} result={result!} uncertainty={uncertainty} onUncertainty={updateUncertainty} />}
      </>}
  </div>;
}

function ProjectMeta({ project, onChange }: { project: RegionalProject; onChange: (p: RegionalProject) => void }) {
  const set = (key: keyof RegionalProject, value: unknown) => onChange({ ...project, [key]: value });
  return <section className="card ri-meta"><div className="ri-meta-head"><span className="eyebrow">PROJECT INFO · 00</span><h2>项目信息</h2><p>先写死边界：地理、时间、气体、排放源，中途不改口径。</p></div>
    <div className="ri-meta-grid">
      <label>项目名称<input value={project.name} onChange={(e) => set("name", e.target.value)} placeholder="例如：某省 2025 年温室气体清单" /></label>
      <label>行政区域<input value={project.region} onChange={(e) => set("region", e.target.value)} placeholder="省 / 市 / 县" /></label>
      <label>清单年度<input value={project.year} onChange={(e) => set("year", e.target.value)} placeholder="自然年" /></label>
      <label>编制单位<input value={project.organization} onChange={(e) => set("organization", e.target.value)} placeholder="工作组 / 委托单位" /></label>
      <label className="ri-meta-wide">清单边界与口径<textarea rows={2} value={project.boundary} onChange={(e) => set("boundary", e.target.value)} placeholder="地理边界、时间边界、气体种类、五大部门、信息项口径" /></label>
    </div>
    <div className="ri-gas-picker"><span>纳入气体</span>{(Object.keys(defaultGwp) as GasKey[]).map((g) => <label key={g}><input type="checkbox" checked={project.gases.includes(g)} onChange={(e) => set("gases", e.target.checked ? [...project.gases, g] : project.gases.filter((x) => x !== g))} />{gasLabels[g]}</label>)}<small>NF₃ 暂不纳入计算；含氟气体 GWP 请按指南附表核实后填写</small></div>
  </section>;
}

function SheetEditor({ sheet, project, result, onChange }: { sheet: InventorySheet; project: RegionalProject; result: InventoryResult; onChange: (p: RegionalProject) => void }) {
  const c = sheet.columns;
  const rows = result.rows.filter((r) => r.sheetId === sheet.id);
  const totalGas = rows.reduce((s, r) => s + r.gasTons, 0);
  const totalCo2e = rows.reduce((s, r) => s + r.co2e, 0);

  function setRow(id: string, patch: Partial<RegionalRow>) {
    onChange({ ...project, sheets: project.sheets.map((s) => s.id !== sheet.id ? s : { ...s, rows: s.rows.map((r) => r.id === id ? { ...r, ...patch } : r) }) });
  }
  function setValue(id: string, key: "a" | "b" | "c" | "d", value: string) {
    const r = sheet.rows.find((x) => x.id === id);
    if (!r) return;
    const n = value === "" ? 0 : Number(value);
    setRow(id, { values: { ...r.values, [key]: Number.isFinite(n) ? n : 0 } });
  }
  function addRow() {
    const id = `custom-${uid()}`;
    const template = sheet.rows[0];
    const newRow: RegionalRow = {
      id, label: "自定义排放源", gas: template?.gas ?? "CO2",
      values: { a: 0, b: c[0].preset ?? 0, c: c[1].preset ?? 0, d: c[2].preset ?? c[3].preset ?? 1 },
      gwp: defaultGwp[template?.gas ?? "CO2"], note: "自定义行：请核对方法、因子来源与单位换算",
    };
    onChange({ ...project, sheets: project.sheets.map((s) => s.id !== sheet.id ? s : { ...s, rows: [...s.rows, newRow] }) });
  }
  function deleteRow(id: string) {
    onChange({ ...project, sheets: project.sheets.map((s) => s.id !== sheet.id ? s : { ...s, rows: s.rows.filter((r) => r.id !== id) }) });
  }

  return <section className="ri-sheet-editor">
    <div className="ri-sheet-head"><div><span className="eyebrow">{sheet.eyebrow}</span><h2>{sheet.title}</h2><p>{sheet.formula}</p><small>依据：{sheet.source}</small></div>
      <div className="ri-sheet-totals"><div><span>本表气体量合计</span><strong>{fmt(totalGas)} <small>t</small></strong></div><div><span>本表 CO₂e 合计</span><strong>{fmt(totalCo2e)} <small>t</small></strong></div></div></div>
    <div className="ri-table-wrap"><table className="ri-table">
      <thead><tr><th className="ri-col-label">排放源 / 类别</th><th>气体</th><th>{c[0].label}<small>{c[0].unit}</small></th><th>{c[1].label}<small>{c[1].unit}</small></th><th>{c[2].label}<small>{c[2].unit}</small></th><th>{c[3].label}<small>{c[3].unit}</small></th><th>GWP</th><th className="ri-result-col">气体量 (t)</th><th className="ri-result-col">CO₂e (t)</th><th className="ri-col-note">来源与口径</th><th /></tr></thead>
      <tbody>{sheet.rows.map((r) => {
        const res = rows.find((x) => x.id === r.id);
        return <tr key={r.id}>
          <td className="ri-col-label"><input className="ri-label-input" value={r.label} onChange={(e) => setRow(r.id, { label: e.target.value })} aria-label="排放源名称" /></td>
          <td><select value={r.gas} onChange={(e) => { const gas = e.target.value as GasKey; setRow(r.id, { gas, gwp: defaultGwp[gas] }); }} aria-label="气体种类">{(Object.keys(gasLabels) as GasKey[]).map((g) => <option key={g} value={g}>{g}</option>)}</select></td>
          {(["a", "b", "c", "d"] as const).map((key, i) => <td key={key}><input type="number" step="any" className="ri-num" value={r.values[key] === 0 ? "" : r.values[key]} placeholder={c[i].preset !== undefined ? String(c[i].preset) : "待填"} onChange={(e) => setValue(r.id, key, e.target.value)} aria-label={`${r.label} ${c[i].label}`} /></td>)}
          <td><input type="number" step="any" className="ri-num ri-gwp" value={r.gwp} onChange={(e) => setRow(r.id, { gwp: Number(e.target.value) || 0 })} aria-label={`${r.label} GWP`} /></td>
          <td className="ri-result-col">{fmt(res?.gasTons ?? 0)}</td><td className="ri-result-col ri-strong">{fmt(res?.co2e ?? 0)}</td>
          <td className="ri-col-note"><input className="ri-note-input" value={r.note} onChange={(e) => setRow(r.id, { note: e.target.value })} aria-label="来源与口径" /></td>
          <td>{r.id.startsWith("custom-") && <button className="icon-button danger" title="删除此行" onClick={() => deleteRow(r.id)}><Trash2 size={15} /></button>}</td>
        </tr>;
      })}</tbody>
      <tfoot><tr><td className="ri-col-label">合计</td><td colSpan={6} /><td className="ri-result-col">{fmt(totalGas)}</td><td className="ri-result-col ri-strong">{fmt(totalCo2e)}</td><td colSpan={2} /></tr></tfoot>
    </table></div>
    <div className="ri-sheet-foot"><div><strong>复核公式</strong><code>{rowFormulaText(sheet)}</code></div><div>{c.map((x) => <p key={x.key}><b>{x.label}（{x.unit}）</b> {x.hint}</p>)}</div><button className="ghost-button small" onClick={addRow}><Plus size={16} /> 增加排放源行</button></div>
    <div className="ri-sheet-actions"><span><CircleAlert size={15} /> 结果随输入实时更新，自动保存在当前浏览器：{STORAGE_KEY}</span><button className="primary-button" onClick={() => exportRegionalWorkbook(project)}><FileSpreadsheet size={17} /> 导出 Excel 工作簿</button></div>
  </section>;
}

function ResultView({ project, result, uncertainty, onUncertainty }: { project: RegionalProject; result: InventoryResult; uncertainty: DefaultU[]; onUncertainty: (u: DefaultU[]) => void }) {
  const gasKeys: GasKey[] = ["CO2", "CH4", "N2O", "HFCs", "PFCs", "SF6"];
  const maxDomain = Math.max(1, ...result.domains.map((d) => Math.abs(d.co2e)));
  function updateU(id: string, key: "activityU" | "factorU", value: string) {
    onUncertainty(uncertainty.map((u) => u.id === id ? { ...u, [key]: Number(value) || 0 } : u));
  }
  return <section className="ri-result">
    <div className="ri-result-head"><div><span className="eyebrow">RESULTS · 自动汇总</span><h2>清单结果</h2><p>{project.name || "未命名项目"} · {project.region || "未填区域"} · {project.year || "未填年度"}</p></div><button className="primary-button" onClick={() => exportRegionalWorkbook(project)}><FileSpreadsheet size={17} /> 导出 Excel 工作簿</button></div>
    <div className="ri-kpi-grid">
      <div className="ri-kpi primary"><span>清单总排放 / 净吸收</span><strong>{fmt(result.totalCo2e)}</strong><small>tCO₂e · 五部门合计</small></div>
      {gasKeys.slice(1, 4).map((g) => <div className="ri-kpi" key={g}><span>{gasLabels[g]} 实物量</span><strong>{fmt(result.gasTotals[g])}</strong><small>t · GWP {defaultGwp[g]}</small></div>)}
      <div className="ri-kpi"><span>已填排放源</span><strong>{result.filledRows} / {result.totalRows}</strong><small>共 {project.sheets.length} 张工作表</small></div>
    </div>

    <div className="card ri-result-card"><div className="section-heading"><div><span className="eyebrow">WORKBOOK ⑤ · SUMMARY</span><h3>五部门汇总表</h3></div><p>部门 CO₂e = Σ（气体量 × GWP）；占比 = 部门 CO₂e ÷ 总计</p></div>
      <div className="ri-table-wrap"><table className="ri-table ri-summary-table"><thead><tr><th className="ri-col-label">部门</th>{gasKeys.map((g) => <th key={g}>{g}<small>t 气体量</small></th>)}<th className="ri-result-col">合计 CO₂e (t)</th><th className="ri-result-col">占比</th><th>分布</th></tr></thead>
        <tbody>{result.domains.map((d) => <tr key={d.key}><td className="ri-col-label"><strong>{d.name}</strong><small>{d.note}</small></td>{gasKeys.map((g) => <td key={g}>{fmt(d.gases[g])}</td>)}<td className="ri-result-col ri-strong">{fmt(d.co2e)}</td><td className="ri-result-col">{(d.share * 100).toFixed(2)}%</td><td><span className="ri-bar" style={{ width: `${Math.min(100, Math.abs(d.co2e) / maxDomain * 100)}%`, background: d.color }} /></td></tr>)}</tbody>
        <tfoot><tr><td className="ri-col-label">总计</td>{gasKeys.map((g) => <td key={g}>{fmt(result.gasTotals[g])}</td>)}<td className="ri-result-col ri-strong">{fmt(result.totalCo2e)}</td><td className="ri-result-col">100%</td><td /></tr></tfoot></table></div>
      <p className="ri-hint">林草领域可为负值（净吸收），占比可能出现负数；GWP（AR5）：CH₄ 28、N₂O 265、SF₆ 23500、CF₄ 6630，其余含氟气体以指南附表为准。</p>
    </div>

    <div className="ri-result-two">
      <div className="card ri-result-card"><div className="section-heading"><div><span className="eyebrow">KEY CATEGORY · 80%</span><h3>关键类别分析</h3></div></div>
        <div className="ri-table-wrap"><table className="ri-table"><thead><tr><th>#</th><th className="ri-col-label">排放源</th><th>气体</th><th className="ri-result-col">CO₂e (t)</th><th>占比</th><th>累计</th><th>关键</th></tr></thead><tbody>
          {result.keyCategories.slice(0, 20).map((k, i) => <tr key={k.id}><td>{i + 1}</td><td className="ri-col-label">{k.label}<small>{k.sheetTitle}</small></td><td>{k.gas}</td><td className="ri-result-col">{fmt(k.co2e)}</td><td>{(k.share * 100).toFixed(1)}%</td><td>{(k.cumulative * 100).toFixed(1)}%</td><td>{k.key ? <b className="ri-yes">关键</b> : "—"}</td></tr>)}
          {!result.keyCategories.length && <tr><td colSpan={7}>还没有填入数值，回到「填表」页录入活动水平与因子后这里会自动生成。</td></tr>}
        </tbody></table></div>
        <p className="ri-hint">按 |CO₂e| 从大到小排序，累计占比首次达到 80% 的那一行（含）之前为关键类别；关键类别应优先实测、单独做不确定度、逐项 QA/QC。</p>
      </div>
      <div className="card ri-result-card"><div className="section-heading"><div><span className="eyebrow">WORKBOOK ⑥ · UNCERTAINTY</span><h3>不确定度</h3></div></div>
        <div className="ri-table-wrap"><table className="ri-table"><thead><tr><th className="ri-col-label">关键类别</th><th>估算方法</th><th>活动水平 ±%</th><th>因子 ±%</th><th>合成 ±%</th><th>对总量贡献</th></tr></thead><tbody>
          {result.uncertainty.map((u) => { const src = uncertainty.find((x) => x.id === u.id); return <tr key={u.id}><td className="ri-col-label">{u.label}</td><td>{u.method}</td><td><input type="number" className="ri-num" value={src?.activityU || ""} placeholder="0" onChange={(e) => updateU(u.id, "activityU", e.target.value)} aria-label={`${u.label} 活动水平不确定度`} /></td><td><input type="number" className="ri-num" value={src?.factorU || ""} placeholder="0" onChange={(e) => updateU(u.id, "factorU", e.target.value)} aria-label={`${u.label} 因子不确定度`} /></td><td className="ri-result-col">{fmt(u.combined)}</td><td>{fmt(u.contribution)}%</td></tr>; })}
        </tbody></table></div>
        <p className="ri-hint">合成 ③ = √(①² + ②²)；总量按各源排放量加权后开方，或直接做蒙特卡洛模拟。填 ±% 的相对值，不填绝对值。</p>
      </div>
    </div>

    <div className="card ri-result-card"><div className="section-heading"><div><span className="eyebrow">REVIEW & EXPORT</span><h3>复核与交付</h3></div></div>
      <div className="ri-check-grid">
        {["方法互校：部门法 vs 参考法，差额要能解释", "横向比对：与同规模地区的单位 GDP / 人均排放同量级", "纵向比对：时间序列不能突然翻倍或腰斩，跳变要有解释", "关键源优先：贡献前 80% 的源才值得做实测与评审", "口径别错：生物质 CO₂ 记零、电力按净调入、林草标符号", "留档可复核：数据、假设、参数来源全部归档"].map((t) => <div key={t}><CircleAlert size={15} /><span>{t}</span></div>)}
      </div>
      <div className="ri-sheet-actions"><span>导出的是多工作表 Excel：项目信息、8 张填表、五部门汇总、关键类别、不确定度、依据与口径，结果列已写入数值，可直接打开呈现。</span><button className="primary-button" onClick={() => exportRegionalWorkbook(project)}><Download size={17} /> 导出 Excel 工作簿</button></div>
    </div>
  </section>;
}
