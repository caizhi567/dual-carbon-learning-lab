"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, BarChart3, BookOpen, Check, ChevronDown, ChevronRight, CircleAlert, Database,
  Download, ExternalLink, FileBarChart, FileText, FolderOpen, Trees, Gauge, Home, Leaf, MapPinned,
  LineChart as LineChartIcon, ListChecks, Plus, Save, Settings2, ShieldCheck, Sparkles, Trash2, Upload,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { calculateEmissions, calculateProduct, calculateScenario } from "@/src/calculation/emission";
import { calculateForestry } from "@/src/calculation/forestry";
import { exportCcerCalculationWorkbook } from "@/src/ccer/excel";
import { buildPddGenerationChecks, isFormalPddBlocked } from "@/src/ccer/formal-export";
import { createBlankProject, demoProjects } from "@/src/data/demo-projects";
import { exportProjectCsv, exportProjectJson, exportProjectXlsx, parseProjectJson } from "@/src/reports/data-exchange";
import { exportDocx, exportPdf } from "@/src/reports/export";
import { buildNarrative } from "@/src/reports/narrative";
import { useProjectStore } from "@/src/store/project-store";
import type { ActivityRecord, CarbonProject, ForestrySubcompartment, ProjectKind } from "@/src/types/project";
import { completeness, validateProject } from "@/src/validation/project";
import { ccerStepForPath } from "@/src/ccer/field-manifest";
import { ReportDocument } from "./report-document";
import { CcerPddPreview } from "./ccer-pdd-preview";
import { SourcePddWorkspace } from "./source-pdd-workspace";
import { pddGroups } from "@/src/ccer/source-pdd";
import { disclosureSections, linkedEmissionSummary } from "@/src/disclosure/draft";
import { buildCeaBoundaryText, buildEsgBoundaryText, ceaBoundaryBasis, ceaBoundaryStatement, esgBoundaryMethods, esgGeneratedBoundaryTexts, productionSystemGroups, type ProductionSystemGroup } from "@/src/accounting/boundary-options";
import { isWritingRequestCurrent, useWritingAssist, writingPrompt } from "@/src/assistant/writing-assist";
import { WritingAssistButtons, WritingAssistPanel } from "./writing-assist";
import { DiagnosisBoard } from "./diagnosis-board";
import { MethodologyBoard } from "./methodology-board";
import { EnterpriseReportWorkspace } from "./enterprise-report-workspace";
import { EnterpriseReportDocument } from "./enterprise-report-document";
import { BusinessGuidance } from "./business-guidance";
import { PracticeModuleBoard } from "./practice-module-board";
import { AccountingGuidance } from "./accounting-guidance";
import { RegionalInventoryBoard } from "./regional-inventory-board";
import { enterpriseFormalProblems } from "@/src/enterprise/template";
import { isMethodologyRequestCurrent, methodologyPrompt, useMethodologyAnalysis } from "@/src/methodology/guide";
import { moduleNames, newProject, parseProjects, PROJECT_STORAGE_KEY, type PracticeProject } from "../../../lib/practice";
import { courseChapters } from "../../../lib/mooc-course";
import { CoursePracticeBoard } from "./course-practice-board";
import { blankProject, loadProjects, saveProjects, type RegionalProject } from "@/src/regional/model";
import { handoffToLcaPlatform } from "@/src/product/lca-export";
import { ProductBoundaryForm, ProductDataTable, ProductHotspots, ProductInterpretation, ProductProfileCard, ProductReportDocument, ProductStartGuide } from "./product-footprint";
import { ProductWorkflowGuide } from "./product-workflow-guide";
import { ProjectOverview, overviewBusinesses, type OverviewItem } from "./project-overview";
import { ForestryToolkitBoard, type ToolkitTab } from "./forestry-toolkit-board";
import { CcerFlowBoard } from "./ccer-flow-board";
import { CetsWorkspace } from "./cets-workspace";

const kindMeta: Record<ProjectKind, { label: string; short: string; tone: string; icon: typeof Leaf }> = {
  emission: { label: "组织碳排放核算", short: "组织核算", tone: "teal", icon: Gauge },
  product: { label: "产品碳足迹核算", short: "产品碳足迹", tone: "blue", icon: FileBarChart },
  forestry: { label: "林业碳汇", short: "林业碳汇", tone: "green", icon: Trees },
  disclosure: { label: "碳信息披露 / ESG", short: "ESG 披露", tone: "blue", icon: FileText },
};
type CreateTarget = ProjectKind | "emission-report" | "cbam" | "park" | "regional" | "ccer";
const createTargetMeta: Record<CreateTarget, { label: string; desc: string; tone: string; placeholder: string }> = {
  emission: { label: "组织碳排放核算", tone: "teal", desc: "全国碳市场发电、钢铁、水泥、铝冶炼四行业：先判定是否纳入，再按官方指南逐步填表、计算并出排放报告。", placeholder: "例如：某发电企业 2026 年度温室气体排放报告" },
  "emission-report": { label: "企业温室气体排放报告（通用 11 步）", tone: "teal", desc: "Carbon Report Studio 的 11 步通用报告流程：项目概况、边界、数据、参数、核算、分析、报告编制与导出；适合课程演练、非四行业企业或自愿披露草稿，不替代全国碳市场官方填报。", placeholder: "例如：某企业 2025 年度温室气体排放报告" },
  product: { label: "产品碳足迹核算", tone: "blue", desc: "按课程 7 步核算流程：目的与范围、功能/声明单位、系统边界、取舍原则、数据收集与分配、计算、结果解释；输入数据后自动生成并导出报告。", placeholder: "例如：某产品碳足迹核算" },
  forestry: { label: "林业碳汇", tone: "green", desc: "造林碳汇项目小班数据与碳汇量核算。", placeholder: "例如：某造林碳汇项目" },
  ccer: { label: "CCER 项目开发", tone: "green", desc: "先判断 16 个专业领域与 11 项准入条件，再选方法学、编制造林碳汇 PDD、按十步流程推进并导出报告。", placeholder: "例如：×× 县 10 万亩造林碳汇项目" },
  disclosure: { label: "ESG 信息披露", tone: "blue", desc: "填写披露内容、关联已有核算结果，导出 Word 草稿。", placeholder: "例如：某公司 2026 年度碳信息披露" },
  cbam: { label: "CBAM 欧盟", tone: "blue", desc: "按出口产品记录直接与间接排放，做成本情景测算。", placeholder: "例如：某出口产品 CBAM 测算" },
  park: { label: "零碳园区", tone: "green", desc: "填园区基线与节能、光伏、绿电措施，测算减排与节省电费。", placeholder: "例如：某园区零碳建设方案" },
  regional: { label: "区域级别温室气体清单", tone: "teal", desc: "五大领域可填工作表，自动汇总 CO₂e 与关键类别，可导出 Excel。", placeholder: "例如：某省 2025 年温室气体清单" },
};
const createChooserGroups: Array<{ id: string; title: string; note: string; tone: string; targets: CreateTarget[] }> = [
  { id: "asset", title: "01 碳资产管理", note: "碳配额资产（CEA）· 碳减排资产（CCER）", tone: "teal", targets: ["emission", "emission-report", "product", "ccer"] },
  { id: "cbam", title: "02 CBAM 欧盟", note: "出口产品范围与嵌入排放测算", tone: "blue", targets: ["cbam"] },
  { id: "esg", title: "03 ESG 信息披露", note: "披露草稿、关联核算与证据", tone: "blue", targets: ["disclosure"] },
  { id: "park", title: "04 零碳园区", note: "园区基线与减排方案测算", tone: "green", targets: ["park"] },
  { id: "regional", title: "05 区域级别温室气体清单", note: "五大领域清单与关键类别分析", tone: "teal", targets: ["regional"] },
];
const stepList = [
  ["项目概况", Home], ["边界设定", ShieldCheck], ["数据录入", Database], ["参数与因子", Settings2],
  ["核算结果", Gauge], ["结果分析", BookOpen], ["图表中心", BarChart3], ["情景分析", LineChartIcon],
  ["报告设置", FileText], ["报告编辑", FileBarChart], ["预览导出", Download],
] as const;
const forestryStepList = [
  ["封面", Home], ["A 项目描述", Trees], ["B 基线与方法学", BookOpen], ["C 项目期限", FileText],
  ["D 环境影响", ShieldCheck], ["附件 1—6", Database], ["出报告", Download],
] as const;
const disclosureStepList = [["基本信息", Home], ["披露内容", FileText], ["证据与关联", Database], ["草稿导出", Download]] as const;
const colors = ["#176b5b", "#5fae9b", "#d5a73b", "#2f6f9f", "#8a6d9e", "#d46d5d"];
const fmt = (value: number, digits = 2) => new Intl.NumberFormat("zh-CN", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
const shortTime = (iso?: string) => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
};
const workbenchPath = "index.html";

function syncParentCourse(number: number | null) {
  try {
    if (window.parent === window || window.parent.location.pathname !== "/workbench") return;
    const url = new URL(window.parent.location.href);
    if (number === null) url.searchParams.delete("course");
    else url.searchParams.set("course", String(number));
    window.parent.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  } catch { /* Standalone embedding may be cross-origin. */ }
}

export function StudioApp() {
  const store = useProjectStore();
  const [learningMode, setLearningMode] = useState<"regional" | "organization">("regional");
  const [regionalTab, setRegionalTab] = useState<"learn" | "project">("learn");
  const [toolkitTab, setToolkitTab] = useState<ToolkitTab>("layers");
  const [regionalProjectId, setRegionalProjectId] = useState<string | null>(null);
  const [courseChapterNumber, setCourseChapterNumber] = useState<number | null>(null);
  const [returnDomain, setReturnDomain] = useState<number | null>(null);
  useEffect(() => {
    void store.initialize();
    const params = new URLSearchParams(window.location.search);
    const requestedMode = params.get("learn");
    const requestedRegional = params.get("regional");
    const requestedToolkit = params.get("toolkit");
    if (params.get("ccer") === "flow") store.setScreen("ccer-flow");
    if (requestedToolkit === "layers" || requestedToolkit === "calc" || requestedToolkit === "guide" || requestedToolkit === "pdd") {
      setToolkitTab(requestedToolkit);
      store.setScreen("forestry-toolkit");
    }
    if (requestedRegional === "learn" || requestedRegional === "project") {
      const requestedProject = params.get("project");
      setRegionalTab(requestedRegional);
      setRegionalProjectId(requestedProject || null);
      store.setScreen("regional");
    }
    let requestedChapter = params.get("course");
    try { if (!requestedChapter && window.parent !== window) requestedChapter = new URLSearchParams(window.parent.location.search).get("course"); } catch { /* Standalone embedding may be cross-origin. */ }
    if (courseChapters.some((chapter) => chapter.number === Number(requestedChapter))) setCourseChapterNumber(Number(requestedChapter));
    if (requestedMode === "regional" || requestedMode === "organization") { setLearningMode(requestedMode); store.setScreen("accounting"); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => registerWebMcpTools(), []);
  // 从首页「项目情况」点项目进入全屏工作台时回到顶部，避免沿用列表处的滚动位置
  useEffect(() => {
    if (store.screen !== "dashboard") window.scrollTo(0, 0);
  }, [store.screen]);
  if (!store.initialized) return <div className="app-loading"><Leaf /> 正在载入本地项目库…</div>;
  if (courseChapterNumber !== null) return <CoursePracticeBoard chapterNumber={courseChapterNumber} onBack={() => { setCourseChapterNumber(null); syncParentCourse(null); window.history.replaceState(null, "", workbenchPath); store.setScreen("dashboard"); }} onOpenTool={() => {
    const chapter = courseChapterNumber;
    setCourseChapterNumber(null);
    syncParentCourse(null);
    if (chapter === 2 || chapter === 3) { const mode = chapter === 2 ? "regional" : "organization"; setLearningMode(mode); window.history.replaceState(null, "", `${workbenchPath}?learn=${mode}`); store.setScreen("accounting"); }
    else if (chapter === 4) { window.history.replaceState(null, "", workbenchPath); store.setScreen("methodology"); }
    else if (chapter === 5) { window.history.replaceState(null, "", workbenchPath); store.setScreen("diagnosis"); }
    else if (chapter === 6) { window.history.replaceState(null, "", workbenchPath); void store.addProject(createBlankProject("disclosure", "碳资产信息披露草稿")); }
  }} />;
  if (store.screen === "diagnosis") return <DiagnosisBoard onBack={() => store.setScreen("dashboard")} />;
  if (store.screen === "methodology") return <MethodologyBoard onBack={() => store.setScreen("dashboard")} />;
  if (store.screen === "ccer-flow") return <CcerFlowBoard onBack={() => { window.history.replaceState(null, "", `${workbenchPath}#enterprise-carbon-section`); store.setScreen("dashboard"); }} onOpenMethodology={() => { window.history.replaceState(null, "", workbenchPath); store.setScreen("methodology"); }} onOpenForestryToolkit={(tab) => { setToolkitTab(tab); window.history.replaceState(null, "", `${workbenchPath}?toolkit=${tab}`); store.setScreen("forestry-toolkit"); }} />;

  if (store.screen === "accounting") return <AccountingGuidance mode={learningMode} onBack={() => { setReturnDomain(0); window.history.replaceState(null, "", `${workbenchPath}#enterprise-carbon-section`); store.setScreen("dashboard"); }} onHome={() => { setReturnDomain(null); window.history.replaceState(null, "", workbenchPath); store.setScreen("dashboard"); }} />;
  if (store.screen === "regional") return <RegionalInventoryBoard initialTab={regionalTab} initialProjectId={regionalProjectId} onBack={() => { setReturnDomain(4); window.history.replaceState(null, "", `${workbenchPath}#regional-section`); store.setScreen("dashboard"); }} onHome={() => { setRegionalProjectId(null); setReturnDomain(null); window.history.replaceState(null, "", workbenchPath); store.setScreen("dashboard"); }} />;
  if (store.screen === "forestry-toolkit") return <ForestryToolkitBoard initialTab={toolkitTab} onBack={() => { setReturnDomain(0); window.history.replaceState(null, "", `${workbenchPath}#enterprise-carbon-section`); store.setScreen("dashboard"); }} onHome={() => { setReturnDomain(null); setToolkitTab("layers"); window.history.replaceState(null, "", workbenchPath); store.setScreen("dashboard"); }} />;
  if (store.screen === "factors" || store.screen === "species") return <LibraryPage type={store.screen} />;
  if (store.screen === "product-flow") return <ProductWorkflowGuide />;
  if (store.screen === "workspace" && store.current) return store.current.kind === "emission" && store.current.cets ? <CetsWorkspace /> : <Workspace />;
  return <Dashboard initialExpandedDomain={returnDomain} onOpenLearning={(mode) => { setLearningMode(mode); window.history.replaceState(null, "", `${workbenchPath}?learn=${mode}`); store.setScreen("accounting"); }} onOpenRegional={(tab, projectId) => { setRegionalTab(tab); setRegionalProjectId(projectId ?? null); window.history.replaceState(null, "", `${workbenchPath}?regional=${tab}${projectId ? `&project=${encodeURIComponent(projectId)}` : ""}`); store.setScreen("regional"); }} />;
}

function TopBrand({ compact = false }: { compact?: boolean }) {
  return <div className="brand-lockup"><span className="brand-mark"><Leaf size={21} /></span><div><strong>Carbon Report Studio</strong>{!compact && <small>碳咨询报告工作台</small>}</div></div>;
}

function Dashboard({ initialExpandedDomain, onOpenLearning, onOpenRegional }: { initialExpandedDomain: number | null; onOpenLearning: (mode: "regional" | "organization") => void; onOpenRegional: (tab: "learn" | "project", projectId?: string) => void }) {
  const { projects, openProject, addProject, deleteProject, importProject, setScreen } = useProjectStore();
  const [creating, setCreating] = useState<CreateTarget | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [expandedDomains, setExpandedDomains] = useState(() => Array.from({ length: 5 }, (_, index) => index === initialExpandedDomain));
  const [overviewVersion, setOverviewVersion] = useState(0);
  const [practiceReloadKey, setPracticeReloadKey] = useState(0);
  const [focusModule, setFocusModule] = useState<{ kind: "cbam" | "park"; id: string; seq: number } | null>(null);
  useEffect(() => {
    if (initialExpandedDomain === null) return;
    const targetId = initialExpandedDomain === 0 ? "enterprise-carbon-section" : initialExpandedDomain === 4 ? "regional-section" : `domain-section-${initialExpandedDomain + 1}`;
    document.getElementById(targetId)?.scrollIntoView({ block: "start" });
  }, [initialExpandedDomain]);
  const fileRef = useRef<HTMLInputElement>(null);
  const practiceProjects = useMemo<PracticeProject[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return parseProjects(window.localStorage.getItem(PROJECT_STORAGE_KEY)).filter((item) => item.kind === "cbam" || item.kind === "park");
    } catch { return []; }
  }, [overviewVersion]);
  const regionalProjects = useMemo<RegionalProject[]>(() => {
    if (typeof window === "undefined") return [];
    try { return loadProjects(); } catch { return []; }
  }, [overviewVersion]);
  const toggleDomain = (target: number) => setExpandedDomains((current) => current.map((expanded, index) => index === target ? !expanded : expanded));
  const openLearning = onOpenLearning;

  function openCreate(target?: CreateTarget) {
    setCreating(target ?? null);
    setName("");
    setCreateOpen(true);
  }
  function closeCreator() {
    setCreateOpen(false);
    setCreating(null);
    setName("");
  }
  async function create() {
    if (!creating || !name.trim()) return;
    const target = creating;
    const trimmed = name.trim();
    if (target === "ccer") {
      try {
        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, "0");
        const applyDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        window.localStorage.setItem("ccer-flow-progress-v1", JSON.stringify({ projectName: trimmed, applyDate }));
      } catch { /* 本地存储不可用时仍可进入流程 */ }
      closeCreator();
      window.history.replaceState(null, "", `${workbenchPath}?ccer=flow`);
      setScreen("ccer-flow");
      return;
    }
    if (target === "emission-report") {
      // 通用 11 步报告流程：不注入全国碳市场四行业数据，进入 Carbon Report Studio 的通用报告工作台。
      closeCreator();
      const project = createBlankProject("emission", trimmed);
      project.cets = undefined;
      await addProject(project);
      return;
    }
    if (target === "emission" || target === "product" || target === "forestry" || target === "disclosure") {
      closeCreator();
      await addProject(createBlankProject(target, trimmed));
      return;
    }
    if (target === "cbam" || target === "park") {
      const fresh = newProject(target);
      fresh.name = trimmed;
      try {
        const all = parseProjects(window.localStorage.getItem(PROJECT_STORAGE_KEY));
        window.localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify([fresh, ...all.filter((item) => item.id !== fresh.id)]));
      } catch { /* 存储不可用时仍可进入工作台 */ }
      closeCreator();
      setOverviewVersion((value) => value + 1);
      openPracticeModuleProject(target, fresh.id);
      return;
    }
    const fresh = blankProject();
    fresh.name = trimmed;
    fresh.year = String(new Date().getFullYear());
    try { saveProjects([fresh, ...loadProjects()]); } catch { /* 存储不可用时仍可进入工作台 */ }
    closeCreator();
    setOverviewVersion((value) => value + 1);
    onOpenRegional("project", fresh.id);
  }
  async function importFile(file?: File) {
    if (!file) return;
    try { await importProject(await parseProjectJson(file)); } catch (error) { alert(error instanceof Error ? error.message : "导入失败"); }
  }
  function openPracticeModuleProject(kind: "cbam" | "park", id: string) {
    const domainIndex = kind === "cbam" ? 1 : 3;
    const targetId = kind === "cbam" ? "domain-section-2" : "domain-section-4";
    setExpandedDomains(Array.from({ length: 5 }, (_, index) => index === domainIndex));
    setFocusModule((current) => ({ kind, id, seq: (current?.seq ?? 0) + 1 }));
    window.history.replaceState(null, "", `${workbenchPath}#${targetId}`);
    window.setTimeout(() => document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }
  function deletePracticeProject(project: PracticeProject) {
    if (!window.confirm(`确定删除“${project.name || "未命名项目"}”？删除后只能从此前导出的备份恢复。`)) return;
    try {
      const all = parseProjects(window.localStorage.getItem(PROJECT_STORAGE_KEY));
      window.localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(all.filter((item) => item.id !== project.id)));
      setPracticeReloadKey((value) => value + 1);
      setOverviewVersion((value) => value + 1);
    } catch { window.alert("删除失败，请重试"); }
  }
  function deleteRegionalProject(project: RegionalProject) {
    if (!window.confirm(`确认删除本地项目「${project.name || "未命名项目"}」？`)) return;
    try {
      saveProjects(loadProjects().filter((item) => item.id !== project.id));
      setOverviewVersion((value) => value + 1);
    } catch { window.alert("删除失败，请重试"); }
  }
  function goToDomain(index: number) {
    const targetId = index === 0 ? "enterprise-carbon-section" : index === 4 ? "regional-section" : `domain-section-${index + 1}`;
    setExpandedDomains(Array.from({ length: 5 }, (_, current) => current === index));
    window.history.replaceState(null, "", `${workbenchPath}#${targetId}`);
    window.setTimeout(() => document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  const domainPanels: Array<{ id?: string; title: string; note: string; body: React.ReactNode }> = [
    {
      id: "enterprise-carbon-section",
      title: "01 碳资产管理",
      note: "碳配额资产（CEA）· 碳减排资产（CCER）",
      body: <div className="asset-groups">
        <section className="asset-group">
          <div className="asset-group-head"><span className="asset-badge quota">碳配额资产（CEA）</span><p>政府分配的排放额度，核心是企业碳排放核算：先把组织（企业）自身排放算清楚，再看产品碳足迹。</p></div>
          <h4 className="domain-subheading">组织（企业）碳排放</h4>
          <div className="kind-grid">
            <article className="kind-card teal">
              <span className="kind-icon"><Gauge /></span>
              <strong>企业碳排放核算（全国碳市场）</strong>
              <p>发电、钢铁、水泥、铝冶炼四行业：先判定是否纳入（年度直接排放 2.6 万吨 CO₂e 门槛），纳入的按最新官方指南逐步填表、计算并直接出报告；未纳入的先空着。</p>
              <div className="kind-card-actions">
                <button type="button" onClick={() => openCreate("emission")}>全国碳配额项目核算 <ChevronRight size={16} /></button>
                <button type="button" className="kind-card-link" onClick={() => openCreate("emission-report")}>通用企业碳排放核算 <ChevronRight size={16} /></button>
                <button type="button" className="kind-card-link" onClick={() => openLearning("organization")}>企业温室气体核算指南 <ChevronRight size={16} /></button>
              </div>
            </article>
          </div>
          <h4 className="domain-subheading">产品碳足迹</h4>
          <div className="kind-grid">
            <article className="kind-card blue">
              <span className="kind-icon"><FileBarChart /></span>
              <strong>产品碳足迹核算</strong>
              <p>按生命周期阶段、功能单位与热点识别，核算单位产品碳排放。</p>
              <div className="kind-card-actions">
                <button type="button" onClick={() => openCreate("product")}>开始创建 <ChevronRight size={16} /></button>
                <button type="button" className="kind-card-link" onClick={() => setScreen("product-flow")}>产品碳足迹流程 <ChevronRight size={16} /></button>
              </div>
            </article>
          </div>
        </section>
        <section className="asset-group">
          <div className="asset-group-head"><span className="asset-badge reduction">碳减排资产（CCER）</span><p>企业通过减排项目挣得的核证自愿减排量，核心是方法学与项目开发。</p></div>
          <h4 className="domain-subheading">项目开发全流程</h4>
          <div className="kind-grid">
            <button className="kind-card green ccer-entry ccer-entry-feature" type="button" onClick={() => { window.history.replaceState(null, "", `${workbenchPath}?ccer=flow`); setScreen("ccer-flow"); }}>
              <span className="kind-icon"><ListChecks /></span>
              <strong>CCER 项目开发</strong>
              <p>一个入口完成 CCER 项目开发：先判断 16 个专业领域与 11 项准入条件能否开展，再选对应方法学并下载官网原文；进入「方法学与设计文件」后可直接编制造林碳汇 PDD、做碳层划分与 40 年减排量计算、用方法学分析指南拆解原文，最后按十步开发与交易流程推进并查看项目进度。</p>
              <div className="ccer-entry-tags">
                <span>领域准入判断</span>
                <span>方法学官网下载与分析指南</span>
                <span>造林碳汇 PDD 编制</span>
                <span>碳层划分与 40 年计算</span>
                <span>十步开发流程与进度</span>
              </div>
              <span>进入 CCER 项目开发 <ChevronRight size={16} /></span>
            </button>
          </div>
        </section>
      </div>,
    },
    {
      id: "domain-section-2",
      title: "02 CBAM 欧盟",
      note: "出口产品范围、嵌入排放测算与申报资料",
      body: <div className="domain-module">
        <PracticeModuleBoard kind="cbam" initialProjectId={focusModule?.kind === "cbam" ? focusModule.id : null} focusKey={focusModule?.kind === "cbam" ? focusModule.seq : 0} reloadKey={practiceReloadKey} onProjectsChange={() => setOverviewVersion((value) => value + 1)} />
        <h4 className="domain-subheading">准备工作步骤与依据</h4>
        <BusinessGuidance mode="cbam" />
      </div>,
    },
    {
      id: "domain-section-3",
      title: "03 ESG 信息披露",
      note: "通用披露草稿、关联已有核算结果和证据来源",
      body: <div className="kind-grid">
        <button className={`kind-card ${kindMeta.disclosure.tone}`} type="button" onClick={() => openCreate("disclosure")}>
          <span className="kind-icon"><FileText /></span>
          <strong>{kindMeta.disclosure.label}</strong>
          <p>填写披露内容并导出 Word 草稿，可关联已有企业核算结果。</p>
          <span>开始创建 <ChevronRight size={16} /></span>
        </button>
      </div>,
    },
    {
      id: "domain-section-4",
      title: "04 零碳园区",
      note: "园区边界、能源与排放基线、减排方案测算",
      body: <div className="domain-module">
        <PracticeModuleBoard kind="park" initialProjectId={focusModule?.kind === "park" ? focusModule.id : null} focusKey={focusModule?.kind === "park" ? focusModule.seq : 0} reloadKey={practiceReloadKey} onProjectsChange={() => setOverviewVersion((value) => value + 1)} />
        <h4 className="domain-subheading">准备工作步骤与依据</h4>
        <BusinessGuidance mode="park" />
      </div>,
    },
    {
      id: "regional-section",
      title: "05 区域级别温室气体清单",
      note: "学习理解 + 项目建立；按能源、工业、农业、林草、废弃物五个领域编制",
      body: <div className="kind-grid">
        <button className="kind-card teal" type="button" onClick={() => onOpenRegional("learn")}>
          <span className="kind-icon"><BookOpen /></span>
          <strong>① 学习理解</strong>
          <p>教材 46 页原图、表 3-1～3-26 模板、2022 年 C 市案例，配通俗讲解与官方依据。</p>
          <span>进入学习理解 <ChevronRight size={16} /></span>
        </button>
        <button className="kind-card green" type="button" onClick={() => onOpenRegional("project")}>
          <span className="kind-icon"><MapPinned /></span>
          <strong>② 项目建立</strong>
          <p>五大领域八张可填工作表，填活动水平与因子即出 CO₂e、汇总表与关键类别，可导出 Excel。</p>
          <span>新建清单项目 <ChevronRight size={16} /></span>
        </button>
      </div>,
    },
  ];

  const overviewItems: OverviewItem[] = [
    ...projects.map((project): OverviewItem => {
      const issues = validateProject(project);
      const errors = issues.filter((issue) => issue.severity === "error").length;
      const warnings = issues.filter((issue) => issue.severity === "warning").length;
      return {
        id: project.id,
        name: project.info.name,
        meta: `${kindMeta[project.kind].label} · ${project.info.year || "未填年度"} · ${project.info.client || "未填写委托单位"}`,
        domain: project.kind === "disclosure" ? 2 : 0,
        icon: project.kind === "forestry" ? "forestry" : project.kind === "product" ? "product" : project.kind === "disclosure" ? "disclosure" : "emission",
        source: "store",
        note: errors || warnings ? `规则检查：${errors} 项错误 · ${warnings} 项待复核` : "规则检查无提示 · 仍需人工复核",
        noteTone: errors ? "error" : "note",
        badge: project.isDemo ? "演示" : undefined,
        status: project.status === "complete" ? "标记完成" : project.status === "review" ? "待复核" : "草稿",
        updatedAt: project.updatedAt,
        open: () => { void openProject(project); },
        remove: () => { if (window.confirm("确认删除这个本地项目？")) void deleteProject(project.id); },
      };
    }),
    ...practiceProjects.map((project): OverviewItem => ({
      id: project.id,
      name: project.name,
      meta: `${moduleNames[project.kind]} · ${project.year || "未填年度"} · ${project.organization || "未填写主体"}`,
      domain: project.kind === "cbam" ? 1 : 3,
      icon: project.kind === "cbam" ? "cbam" : "park",
      source: "practice",
      note: project.updatedAt ? `最近更新 ${shortTime(project.updatedAt)}` : undefined,
      updatedAt: project.updatedAt,
      open: () => openPracticeModuleProject(project.kind as "cbam" | "park", project.id),
      remove: () => deletePracticeProject(project),
    })),
    ...regionalProjects.map((project): OverviewItem => ({
      id: project.id,
      name: project.name || "未命名区域清单",
      meta: `区域温室气体清单 · ${project.year || "未填年度"} · ${project.region || "未填写区域"} · ${project.organization || "未填写主体"}`,
      domain: 4,
      icon: "regional",
      source: "regional",
      note: project.updatedAt ? `最近更新 ${shortTime(project.updatedAt)}` : undefined,
      updatedAt: project.updatedAt,
      open: () => onOpenRegional("project", project.id),
      remove: () => deleteRegionalProject(project),
    })),
  ];
  const countByBusiness = (index: number) => overviewItems.filter((item) => item.domain === index).length;

  return <main className="dashboard-shell">
    <header className="dashboard-header"><TopBrand /><nav><button onClick={() => setScreen("factors")}>排放因子库</button><button onClick={() => setScreen("species")}>树种参数库</button><button className="ghost-button" onClick={() => fileRef.current?.click()}><Upload size={16} /> 导入项目</button><input ref={fileRef} type="file" accept=".json" hidden onChange={(e) => void importFile(e.target.files?.[0])} /></nav></header>
    <section className="hero-panel">
      <div><span className="eyebrow">CARBON WORKSPACE · LOCAL-FIRST</span><h1>把双碳业务，<br /><em>一步步算清楚、写出来。</em></h1><p>Carbon Report Studio 是一个覆盖碳核算、碳资产与碳披露的工作台：可按全国碳市场最新官方指南，完成发电、钢铁、水泥、铝冶炼四行业组织碳排放核算并导出排放报告；也可开发 CCER 项目、编制造林碳汇 PDD、核算产品碳足迹、应对 CBAM、起草 ESG 披露、建设零碳园区和区域温室气体清单。已开放模块可直接填写、自动计算并导出 Word / Excel，项目数据保存在当前浏览器。</p><div className="hero-actions"><button className="primary-button" onClick={() => openCreate()}><Plus size={18} /> 新建项目</button><a className="ghost-button" href="#project-overview"><FolderOpen size={17} /> 项目情况</a></div></div>
      <div className="hero-stat-card"><span>项目情况总览</span><strong>{overviewItems.length}</strong><p>个可继续编辑的项目</p><div>{overviewBusinesses.map((business) => <div key={business.index}><i className={`dot ${business.tone === "teal" ? "" : business.tone}`} />{business.short}<b>{countByBusiness(business.index)}</b></div>)}</div></div>
    </section>
    <section className="dashboard-section daily-briefing"><div><span className="eyebrow">DAILY BRIEFING</span><h2>每日双碳资讯与工作点</h2><p>每天 9:00 在 Codex 对话中接收最新简报；工作台提供权威来源入口，正式判断以原文和项目适用范围为准。</p></div><div className="daily-briefing-links"><a href="https://www.mee.gov.cn/ywgz/ydqhbh/wsqtkz/index.shtml" target="_blank" rel="noopener noreferrer">生态环境部 · 气候政策 ↗</a><a href="https://www.ndrc.gov.cn/xwdt/tzgg/" target="_blank" rel="noopener noreferrer">国家发展改革委 · 通知 ↗</a><a href="https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism_en" target="_blank" rel="noopener noreferrer">欧盟委员会 · CBAM ↗</a><a href="https://kjs.mof.gov.cn/zt/qykcxplzz/kcxplzz/" target="_blank" rel="noopener noreferrer">财政部 · 可持续披露 ↗</a></div></section>
    <section className="dashboard-section"><div className="section-heading"><div><span className="eyebrow">BUSINESS MODULES</span><h2>五大业务界面</h2></div><p>选择业务方向，进入已开放的填写与报告流程。</p></div><div className="domain-list">
      {domainPanels.map((domain, index) => <section id={domain.id} key={domain.title} onClick={(event) => { if (!(event.target as Element).closest("button, a, .domain-content")) toggleDomain(index); }} className={`domain-panel${expandedDomains[index] ? "" : " collapsed"}`} style={{ order: index }}>
        <header><div><h3>{domain.title}</h3><p>{domain.note}</p></div><button className="domain-toggle" type="button" aria-expanded={expandedDomains[index]} aria-controls={`domain-content-${index + 1}`} aria-label={`${expandedDomains[index] ? "收起" : "展开"}${domain.title}`} onClick={() => toggleDomain(index)}>{expandedDomains[index] ? "收起" : "展开"}<ChevronDown size={16} /></button></header>
        <div className="domain-content" id={`domain-content-${index + 1}`} hidden={!expandedDomains[index]}>{domain.body}</div>
      </section>)}
    </div></section>
    <ProjectOverview items={overviewItems} onGoDomain={goToDomain} />
    {createOpen && <div className="modal-backdrop" onMouseDown={closeCreator}><div className={`modal-card${creating ? "" : " create-modal"}`} onMouseDown={(e) => e.stopPropagation()}>
      {creating ? <>
        <span className={`project-icon ${createTargetMeta[creating].tone === "teal" ? "" : createTargetMeta[creating].tone}`}>{creating === "forestry" ? <Trees /> : creating === "ccer" ? <ListChecks /> : creating === "product" || creating === "cbam" ? <FileBarChart /> : creating === "disclosure" ? <FileText /> : creating === "park" ? <Home /> : creating === "regional" ? <MapPinned /> : <Gauge />}</span>
        <h3>新建{createTargetMeta[creating].label}项目</h3>
        <p>先给项目一个清晰名称，其他信息可在工作台中逐步补充。</p>
        <label>项目名称<input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void create()} placeholder={createTargetMeta[creating].placeholder} /></label>
        <div><button className="ghost-button" onClick={() => { setCreating(null); setName(""); }}>返回选择业务</button><button className="primary-button" disabled={!name.trim()} onClick={() => void create()}>创建并进入</button></div>
      </> : <div className="create-chooser">
        <span className="eyebrow">NEW PROJECT · 五大业务</span>
        <h3>新建项目</h3>
        <p>从下方五大业务中选择一项，建立对应的项目并直接进入工作台；项目会同时汇总到「项目情况」。</p>
        <div className="create-domain-list">
          {createChooserGroups.map((group) => <div key={group.id} className={`create-domain ${group.tone}`}>
            <div className="create-domain-head"><strong>{group.title}</strong><small>{group.note}</small></div>
            <div className="create-domain-targets">
              {group.targets.map((target) => <button key={target} type="button" className="create-target" onClick={() => { setCreating(target); setName(""); }}>
                <span><strong>{createTargetMeta[target].label}</strong><small>{createTargetMeta[target].desc}</small></span>
                <ChevronRight size={16} />
              </button>)}
            </div>
          </div>)}
        </div>
        <div><button className="ghost-button" onClick={closeCreator}>取消</button></div>
      </div>}
    </div></div>}
  </main>;
}

function Workspace() {
  const { current: project, step, setStep, closeProject, persistCurrent, updateCurrent } = useProjectStore();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  if (!project) return null;
  const projectKind = project.kind;
  const issues = validateProject(project);
  const steps = getStepList(project.kind);
  async function save() {
    setSaving(true);
    setSaveError("");
    try {
      await persistCurrent();
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1400);
      return true;
    } catch {
      setSaveError("保存失败，请重试");
      return false;
    } finally {
      setSaving(false);
    }
  }
  async function saveAndGo(target: number) {
    if (target === step || await save()) setStep(target);
  }
  function locateIssue(path: string) {
    const target = projectKind === "forestry" ? ccerStepForPath(path) : path.startsWith("source-") ? 4 : path.startsWith("info.boundary") ? 2 : path.startsWith("info.") ? 1 : path.startsWith("activities") || path.startsWith("products") ? 3 : 4;
    if (!target) return;
    setStep(target);
    requestAnimationFrame(() => document.getElementById(path)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }
  const lastStep = steps.length;
  return <main className="workspace-shell">
    <header className="workspace-header"><button className="back-button" onClick={closeProject}><ArrowLeft size={18} /></button><TopBrand compact /><div className="workspace-title"><strong>{project.info.name}</strong><span>{kindMeta[project.kind].label} · {project.isDemo ? "演示参数" : "本地项目"}</span></div><div className="workspace-progress"><span>完整度</span><strong>{completeness(project)}%</strong><i><b style={{ width: `${completeness(project)}%` }} /></i></div>{project.kind === "forestry" && <button className="ghost-button" disabled={saving} onClick={() => { void save().then((ok) => { if (ok) window.location.href = "index.html?toolkit=layers"; }); }}><Trees size={16} /> 造林碳汇模板</button>}<button className="ghost-button" disabled={saving} onClick={() => void save()}>{saved ? <Check size={17} /> : <Save size={17} />}{saving ? "保存中" : saved ? "已保存" : "保存"}</button><button className="primary-button small" disabled={saving} onClick={() => void saveAndGo(lastStep)}>{project.kind === "forestry" || project.kind === "emission" ? "直接出报告" : project.kind === "disclosure" ? "导出披露草稿" : "预览与导出"}</button></header>
    <div className={`workspace-body${projectKind === "product" ? " product-layout" : ""}`}><aside className={`step-rail${projectKind === "product" ? " product-rail" : ""}`}><span className="rail-label">报告流程</span>{projectKind === "product" ? productRailGroups.map((group) => <div className="step-group" key={group.number}><div className="step-group-title"><span>{group.number}</span><b>{group.title}</b></div>{group.steps.map((stepIndex) => { const [label, Icon] = steps[stepIndex] as readonly [string, typeof Home]; const count = issueCountForStep(project, issues, stepIndex + 1); return <button key={label} className={step === stepIndex + 1 ? "active" : ""} disabled={saving} onClick={() => void saveAndGo(stepIndex + 1)}><span>{stepIndex + 1 < step ? <Check size={14} /> : stepIndex + 1}</span><Icon size={17} /><b>{label}</b>{count > 0 && <i className="warn-dot" title={`${count} 项待处理`} />}</button>; })}</div>) : steps.map(([label, Icon], index) => { const count = issueCountForStep(project, issues, index + 1); return <button key={label} className={step === index + 1 ? "active" : ""} disabled={saving} onClick={() => void saveAndGo(index + 1)}><span>{index + 1 < step ? <Check size={14} /> : index + 1}</span><Icon size={17} /><b>{label}</b>{count > 0 && <i className="warn-dot" title={`${count} 项待处理`} />}</button>; })}</aside>
      <section className="workspace-content"><StepHeader step={step} project={project} issues={issueCountForStep(project, issues, step)} /><StepContent project={project} step={step} update={updateCurrent} onLocateIssue={locateIssue} /><footer className="step-footer"><button className="ghost-button" disabled={step === 1 || saving} onClick={() => void saveAndGo(step - 1)}>上一步</button><span>{saveError || `第 ${step} / ${lastStep} 步`}</span><button className="primary-button" disabled={step === lastStep || saving} onClick={() => void saveAndGo(step + 1)}>{saving ? "保存中" : "保存并继续"} <ChevronRight size={17} /></button></footer></section>
    </div>
    <WritingAssistPanel />
  </main>;
}

function StepHeader({ step, project, issues }: { step: number; project: CarbonProject; issues: number }) {
  return <div className="step-header"><div><span className="eyebrow">STEP {String(step).padStart(2, "0")} · {kindMeta[project.kind].short.toUpperCase()}</span><h1>{getStepList(project.kind)[step - 1][0]}</h1><p>{stepDescription(step, project.kind)}</p></div><span className={issues ? "issue-pill" : "ok-pill"}>{project.kind === "forestry" && step !== forestryStepList.length ? "按原 Word 逐节填写" : <>{issues ? <CircleAlert size={15} /> : <Check size={15} />}{issues ? `${issues} 项待处理` : "检查通过"}</>}</span></div>;
}

function StepContent({ project, step, update, onLocateIssue }: { project: CarbonProject; step: number; update: (fn: (p: CarbonProject) => CarbonProject) => void; onLocateIssue: (path: string) => void }) {
  if (project.kind === "forestry") return <SourcePddWorkspace project={project} group={pddGroups[step - 1].id} update={update} />;
  if (project.kind === "disclosure") return <DisclosureStep project={project} step={step} update={update} />;
  if (project.kind === "product") {
    if (step === 1) return <div className="stack"><ProductStartGuide project={project} update={update} /><ProjectInfoForm project={project} update={update} /><ProductProfileCard project={project} update={update} /></div>;
    if (step === 2) return <ProductBoundaryForm project={project} update={update} />;
    if (step === 6) return <ProductInterpretation project={project} update={update} />;
    if (step === 8) return <ProductHotspots project={project} />;
  }
  if (step === 1) return <ProjectInfoForm project={project} update={update} />;
  if (step === 2) return <BoundaryForm project={project} update={update} />;
  if (step === 3) return <DataEntry project={project} update={update} />;
  if (step === 4) return <div className="stack"><FactorSelectionGuide /><EnterpriseQualityPanel project={project} update={update} onLocateIssue={onLocateIssue} /><ParameterReview project={project} update={update} /></div>;
  if (step === 5) return <Results project={project} />;
  if (step === 6) return <Narrative project={project} />;
  if (step === 7) return <Charts project={project} />;
  if (step === 8) return <Scenario project={project} update={update} />;
  if (step === 9) return <ReportSettings project={project} update={update} />;
  if (step === 10) return project.kind === "emission" ? <EnterpriseReportWorkspace project={project} update={update} /> : <ReportEditor project={project} update={update} />;
  if (step === 11 && project.kind === "emission") return <EnterpriseExportCenter project={project} />;
  return <ExportCenter project={project} onLocateIssue={onLocateIssue} />;
}

function DisclosureStep({ project, step, update }: EditorProps & { step: number }) {
  const projects = useProjectStore((state) => state.projects);
  const persistCurrent = useProjectStore((state) => state.persistCurrent);
  const [busy, setBusy] = useState(false);
  const linked = projects.find((item) => item.id === project.disclosure?.linkedEmissionProjectId && item.kind === "emission");
  const summary = linkedEmissionSummary(linked);
  const change = (key: string, value: string) => update((p) => ({ ...p, disclosure: { linkedEmissionProjectId: p.disclosure?.linkedEmissionProjectId, boundaryMethod: p.disclosure?.boundaryMethod, evidence: p.disclosure?.evidence || "", sections: { ...p.disclosure?.sections, [key]: value } } }));
  const selectBoundaryMethod = (id: string) => update((p) => {
    let prev = (p.disclosure?.sections?.boundary || "").trim();
    for (const generated of esgGeneratedBoundaryTexts) { if (prev === generated) { prev = ""; break; } if (prev.startsWith(generated)) { prev = prev.slice(generated.length).trim(); break; } }
    const text = buildEsgBoundaryText(id) + (prev ? `\n${prev}` : "");
    return { ...p, disclosure: { linkedEmissionProjectId: p.disclosure?.linkedEmissionProjectId, boundaryMethod: id, evidence: p.disclosure?.evidence || "", sections: { ...p.disclosure?.sections, boundary: text } } };
  });
  if (step === 1) return <Card title="披露项目基本信息" note="本模块先生成通用草稿，不声明符合某一特定 ESG 披露准则。"><div className="form-grid"><Field label="项目名称" wide><input value={project.info.name} onChange={(e) => update((p) => ({ ...p, info: { ...p.info, name: e.target.value } }))} /></Field><Field label="披露主体"><input value={project.info.client} onChange={(e) => update((p) => ({ ...p, info: { ...p.info, client: e.target.value }, report: { ...p.report, client: e.target.value } }))} /></Field><Field label="报告年度"><input type="number" value={project.info.year || ""} onChange={(e) => update((p) => ({ ...p, info: { ...p.info, year: Number(e.target.value) } }))} /></Field><Field label="报告标题" wide><input value={project.report.title} onChange={(e) => update((p) => ({ ...p, report: { ...p.report, title: e.target.value } }))} /></Field></div></Card>;
  if (step === 2) return <div className="stack"><Card title="组织边界方法（三选一）" note="依据 GHG Protocol 企业标准与 ISO 14064-1。选定后自动生成下方“披露主体与边界”的开头文字；全集团统一口径，逐年保持一致。"><div className="method-options">{esgBoundaryMethods.map((method) => { const active = project.disclosure?.boundaryMethod === method.id; return <button type="button" key={method.id} className={`method-option${active ? " selected" : ""}`} aria-pressed={active} onClick={() => selectBoundaryMethod(method.id)}><header><strong>{method.label}</strong><span>{method.question}</span>{active && <Check size={15} />}</header><p>{method.rule}</p><small>{method.example}</small></button>; })}</div></Card>{disclosureSections.map((section) => <Card key={section.id} title={section.title} note={section.prompt}><textarea rows={6} className="disclosure-textarea" value={project.disclosure?.sections[section.id] || ""} onChange={(e) => change(section.id, e.target.value)} placeholder="请填写经核实的正式披露内容；空白将在草稿中标记为待填写。" /><WritingAssistButtons project={project} fieldId={`disclosure:${section.id}`} fieldTitle={section.title} value={project.disclosure?.sections[section.id] || ""} guidance={section.prompt} /></Card>)}</div>;
  if (step === 3) return <div className="stack"><Card title="关联企业排放核算项目" note="仅引用当前浏览器已有项目的实时计算值；关联结果不自动成为已核实披露数据。"><select className="disclosure-select" value={project.disclosure?.linkedEmissionProjectId || ""} onChange={(e) => update((p) => ({ ...p, disclosure: { sections: p.disclosure?.sections || {}, boundaryMethod: p.disclosure?.boundaryMethod, evidence: p.disclosure?.evidence || "", linkedEmissionProjectId: e.target.value || undefined } }))}><option value="">不关联核算项目</option>{projects.filter((item) => item.kind === "emission" && item.id !== project.id).map((item) => <option key={item.id} value={item.id}>{item.info.name} · {item.info.year}</option>)}</select>{summary && <p className="plain-copy">{summary.valid ? `${summary.year} 年排放总量 ${fmt(summary.total!)} tCO2e` : "关联项目计算未通过，暂不呈现排放数值"} · {summary.verified ? "因子已标记核实，仍需复核凭证与边界" : "待核实，不可直接用于正式披露"}</p>}</Card><Card title="证据来源与待补项" note="逐条写明凭证编号、文件名或数据来源。此处记录引用，不上传或嵌入扫描件。"><textarea rows={8} className="disclosure-textarea" value={project.disclosure?.evidence || ""} onChange={(e) => update((p) => ({ ...p, disclosure: { linkedEmissionProjectId: p.disclosure?.linkedEmissionProjectId, boundaryMethod: p.disclosure?.boundaryMethod, sections: p.disclosure?.sections || {}, evidence: e.target.value } }))} placeholder="例如：能源台账-2026-01；目标批准文件-2026-02；待补：供应链排放数据" /></Card></div>;
  const missing = disclosureSections.filter((section) => !project.disclosure?.sections[section.id]?.trim());
  return <div className="stack"><Card title="草稿检查" note="空白内容将在 Word 中标为【待填写】；导出不构成正式 ESG 合规意见。"><p className="plain-copy">{missing.length ? `待填写章节：${missing.map((section) => section.title).join("、")}` : "五个披露章节均已填写，请继续核对数据与证据。"}</p>{summary && <p className="plain-copy">关联核算：{summary.name} · {summary.verified ? "因子已标记核实" : "存在待核实数据"}</p>}</Card><Card title="导出可编辑草稿"><div className="disclosure-actions"><button className="ghost-button" onClick={() => exportProjectJson(project)}><FileText size={16} /> 备份项目 JSON</button><button className="primary-button" disabled={busy} onClick={async () => { try { setBusy(true); await persistCurrent(); await exportDocx(project, "draft", linked); } catch (error) { alert(error instanceof Error ? error.message : "导出失败"); } finally { setBusy(false); } }}><Download size={16} /> {busy ? "正在生成…" : "导出 Word 草稿"}</button></div></Card></div>;
}

function EnterpriseQualityPanel({ project, update, onLocateIssue }: EditorProps & { onLocateIssue: (path: string) => void }) {
  const sourceTarget = (path: string) => {
    const parts = path.split(".");
    const row = parts[0] === "activities" ? project.activities[Number(parts[1])]
      : parts[0] === "products" ? project.products[Number(parts[1])]?.stages[Number(parts[3])]?.activities[Number(parts[5])]
      : undefined;
    return row ? `source-${row.id}` : path;
  };
  const issues = validateProject(project).map((issue) => ({
    path: issue.path, message: issue.message,
    status: issue.severity === "error" && !/缺少|尚未|至少|为空/.test(issue.message) ? "冲突" : /缺少|尚未|至少|为空/.test(issue.message) ? "待填写" : "待核实",
    affects: issue.path.startsWith("info") ? "项目概况与边界" : "核算结果与报告结论",
    sourceTarget: sourceTarget(issue.path),
  }));
  const records = project.kind === "product"
    ? project.products.flatMap((product) => product.stages.flatMap((stage) => stage.activities.map((row) => ({ row, label: `${product.name} / ${stage.name} / ${row.name}` }))))
    : project.activities.map((row) => ({ row, label: row.name }));
  const updateRecord = (id: string, key: "evidenceNo" | "source", value: string) => update((p) => {
    const patch = <T extends Pick<ActivityRecord, "id" | "evidenceNo" | "sourceMeta">>(row: T): T => row.id !== id ? row : key === "source"
      ? { ...row, sourceMeta: { ...row.sourceMeta, source: value, verified: false } }
      : { ...row, evidenceNo: value };
    return { ...p, activities: p.activities.map(patch), products: p.products.map((product) => ({ ...product, stages: product.stages.map((stage) => ({ ...stage, activities: stage.activities.map(patch) })) })) };
  });
  return <Card title="资料缺口与内部预核对" note="按缺口查看受影响报告内容并跳转补录；这是内部检查，不是第三方核查意见。">
    <div className="quality-list">{issues.map((issue, index) => <div key={`${issue.path}-${index}`}><b className={issue.status === "冲突" ? "conflict" : ""}>{issue.status}</b><span>{issue.message}<small>影响：{issue.affects}</small></span><button className="ghost-button small" onClick={() => onLocateIssue(issue.message.includes("未核实因子") ? issue.sourceTarget : issue.path)}>去补录 <ChevronRight size={14} /></button></div>)}
      {records.filter(({ row }) => !row.evidenceNo?.trim()).map(({ row, label }) => <div key={`evidence-${row.id}`}><b>待填写</b><span>{label} 缺少凭证编号<small>影响：数据来源与报告可追溯性</small></span><button className="ghost-button small" onClick={() => onLocateIssue(`evidence-${row.id}`)}>去补录 <ChevronRight size={14} /></button></div>)}
      {!issues.length && records.every(({ row }) => row.evidenceNo?.trim()) && <p className="plain-copy">当前规则检查未发现缺口；仍需人工核对原始凭证及适用口径。</p>}</div>
    <h3 className="quality-subtitle">数据—证据—报告去向</h3><div className="quality-trace">{records.map(({ row, label }) => <div key={row.id} id={`evidence-${row.id}`}><strong>{label}</strong><label>凭证编号<input value={row.evidenceNo || ""} onChange={(e) => updateRecord(row.id, "evidenceNo", e.target.value)} placeholder="填写原始凭证编号" /></label><label>因子来源<input value={row.sourceMeta.source} onChange={(e) => updateRecord(row.id, "source", e.target.value)} placeholder="填写因子来源" /></label><span>去向：核算结果 / 报告结论</span></div>)}</div>
  </Card>;
}

function ProjectInfoForm({ project, update }: EditorProps) {
  const set = (key: keyof CarbonProject["info"], value: string | number) => update((p) => ({ ...p, info: { ...p.info, [key]: value }, report: key === "client" ? { ...p.report, client: String(value) } : p.report }));
  return <Card title="基础信息" note="这些信息会自动进入报告封面和项目概况章节。"><div className="form-grid"><Field label="项目名称" wide><input value={project.info.name} onChange={(e) => set("name", e.target.value)} /></Field><Field label="委托单位"><input value={project.info.client} onChange={(e) => set("client", e.target.value)} /></Field><Field label="核算年度"><input type="number" value={project.info.year} onChange={(e) => set("year", Number(e.target.value))} /></Field><Field label="项目地点" wide><input value={project.info.location} onChange={(e) => set("location", e.target.value)} placeholder="省 / 市 / 县或详细地点" /></Field>{project.kind === "forestry" && <><Field label="项目业主"><input value={project.info.owner || ""} onChange={(e) => set("owner", e.target.value)} /></Field><Field label="开始日期"><input type="date" value={project.info.startDate || ""} onChange={(e) => set("startDate", e.target.value)} /></Field><Field label="经度"><input type="number" value={project.info.longitude || ""} onChange={(e) => set("longitude", Number(e.target.value))} /></Field><Field label="纬度"><input type="number" value={project.info.latitude || ""} onChange={(e) => set("latitude", Number(e.target.value))} /></Field></>}</div></Card>;
}

function BoundaryForm({ project, update }: EditorProps) {
  if (project.kind === "emission") return <CeaBoundaryForm project={project} update={update} />;
  return <div className="two-column"><Card title="边界说明" note="明确哪些组织、设施、生命周期阶段或林业小班被纳入计算。"><Field label="核算 / 项目边界"><textarea rows={8} value={project.info.boundary} onChange={(e) => update((p) => ({ ...p, info: { ...p.info, boundary: e.target.value } }))} /></Field><WritingAssistButtons project={project} fieldId="info:boundary" fieldTitle="核算 / 项目边界" value={project.info.boundary} guidance="明确组织、设施或生命周期阶段的纳入范围，说明排除项及理由。" /></Card><Card title="边界检查" note="报告出具前建议逐项确认。"><CheckList items={project.kind === "product" ? ["产品系统边界已说明", "功能单位明确且可测量", "生命周期阶段无重大遗漏", "分配原则已记录"] : ["项目边界与小班清单一致", "计入期和开始日期明确", "碳库选择符合方法学", "基准线、泄漏与缓冲已考虑"]} /></Card></div>;
}

function CeaBoundaryForm({ project, update }: EditorProps) {
  const selected = project.info.productionSystems || [];
  const applySelection = (next: string[]) => update((p) => ({ ...p, info: { ...p.info, productionSystems: next, boundary: buildCeaBoundaryText(next) } }));
  const toggleItem = (item: string) => applySelection(selected.includes(item) ? selected.filter((x) => x !== item) : [...selected, item]);
  const toggleGroup = (group: ProductionSystemGroup) => {
    const allIn = group.items.every((item) => selected.includes(item));
    applySelection(allIn ? selected.filter((item) => !group.items.includes(item)) : [...new Set([...selected, ...group.items])]);
  };
  return <div className="two-column"><Card title="CEA 核算边界（法人边界）" note={ceaBoundaryBasis}>
    <p className="boundary-statement">{ceaBoundaryStatement}</p>
    <div className="boundary-groups">{productionSystemGroups.map((group) => { const allIn = group.items.every((item) => selected.includes(item)); return <div className="boundary-group" key={group.id}>
      <header><div><strong>{group.label}</strong><small>{group.note}</small></div><button type="button" className="ghost-button small" onClick={() => toggleGroup(group)}>{allIn ? "取消全选" : "全选"}</button></header>
      <div className="boundary-options">{group.items.map((item) => <label className={`boundary-option${selected.includes(item) ? " checked" : ""}`} key={item}><input type="checkbox" checked={selected.includes(item)} onChange={() => toggleItem(item)} /><span>{item}</span></label>)}</div>
    </div>; })}</div>
    <Field label="核算边界（随勾选自动生成，可补充修改）"><textarea rows={5} value={project.info.boundary} onChange={(e) => update((p) => ({ ...p, info: { ...p.info, boundary: e.target.value } }))} placeholder="勾选上方生产系统设施后自动生成边界说明" /></Field>
    <WritingAssistButtons project={project} fieldId="info:boundary" fieldTitle="核算 / 项目边界" value={project.info.boundary} guidance="以企业法人或视同法人的独立核算单位为边界，说明纳入的主要、辅助、附属生产系统及排除项理由。" />
  </Card><Card title="边界检查" note="报告出具前建议逐项确认。"><CheckList items={["报告主体为企业法人或视同法人的独立核算单位", "主要 / 辅助 / 附属生产系统已逐项勾选", "核算期与报告年度一致", "排除项及理由已留痕"]} /></Card></div>;
}

function DataEntry({ project, update }: EditorProps) {
  if (project.kind === "forestry") return <ForestryTable project={project} update={update} />;
  if (project.kind === "product") return <ProductDataTable project={project} update={update} />;
  return <div className="stack"><DataPriorityGuide /><ActivityTable project={project} update={update} /></div>;
}

function DataPriorityGuide() {
  return <Card title="数据优先级与交叉验证" note="按课程资料整理；正式项目还应执行适用标准、指南和数据质量控制要求。">
    <div className="check-list">
      <div><span><Check size={15} /></span><b>高 · 原始数据：</b>直接计量、监测获得的数据。</div>
      <div><span><Check size={15} /></span><b>中 · 二次数据：</b>通过原始数据折算获得的数据，如根据购买量、库存变化或财务数据折算。</div>
      <div><span><Check size={15} /></span><b>低 · 替代数据：</b>来自相似过程或活动的数据，如相似设备的冷媒填充量；应说明替代理由和影响。</div>
    </div>
    <p className="plain-copy">活动数据可结合能源平衡表、原料消耗表、财务报表等交叉验证；台账、记录、数据监测表应留存，以保证可追溯、可验证。</p>
  </Card>;
}

function FactorSelectionGuide() {
  return <Card title="排放因子选择口径" note="按课程资料整理；具体取值仍应以适用标准、指南和官方来源为准。">
    <div className="check-list">
      <div><span><Check size={15} /></span><b>优先级：</b>企业实测或通过能量平衡、物料平衡等方法测算的排放因子优先；指南缺省值、参考值作为参考，并在报告中标明来源与年份。</div>
      <div><span><Check size={15} /></span><b>四项检查：</b>来源明确、有公信力、适用性（地区 / 行业 / 技术 / 年度）、时效性。</div>
      <div><span><Check size={15} /></span><b>化石燃料：</b>CO₂ 排放因子可由“单位热值含碳量 × 碳氧化率 × 44/12”推导；低位发热量、单位热值含碳量可采用实测值或结算凭证值，否则采用适用缺省值并说明。</div>
    </div>
  </Card>;
}

function ActivityTable({ project, update }: EditorProps) {
  const setRow = (index: number, key: keyof ActivityRecord, value: unknown) => update((p) => ({ ...p, activities: p.activities.map((row, i) => i === index ? { ...row, [key]: value } : row) }));
  const add = () => update((p) => ({ ...p, activities: [...p.activities, blankActivity()] }));
  return <Card title="活动数据台账" note="每行活动数据都绑定一个排放因子和来源，计算结果可逐行追溯。" action={<button className="primary-button small" onClick={add}><Plus size={16} /> 添加排放源</button>}><div className="table-scroll"><table className="data-table"><thead><tr><th>范围</th><th>类别</th><th>排放源</th><th>活动数据</th><th>单位</th><th>排放因子</th><th>因子单位</th><th>质量</th><th /></tr></thead><tbody>{project.activities.map((row, i) => <tr key={row.id}><td><select value={row.scope} onChange={(e) => setRow(i, "scope", Number(e.target.value))}><option value={1}>S1</option><option value={2}>S2</option><option value={3}>S3</option></select></td><td><input value={row.category} onChange={(e) => setRow(i, "category", e.target.value)} /></td><td><input value={row.name} onChange={(e) => setRow(i, "name", e.target.value)} /></td><td><input type="number" value={row.quantity} onChange={(e) => setRow(i, "quantity", Number(e.target.value))} /></td><td><input value={row.unit} onChange={(e) => setRow(i, "unit", e.target.value)} /></td><td><input type="number" step="any" value={row.factor} onChange={(e) => setRow(i, "factor", Number(e.target.value))} /></td><td><span className="unit-pair"><select value={row.factorMassUnit} onChange={(e) => setRow(i, "factorMassUnit", e.target.value)}><option>kgCO2e</option><option>tCO2e</option></select>/<input value={row.factorActivityUnit} onChange={(e) => setRow(i, "factorActivityUnit", e.target.value)} /></span></td><td><select value={row.quality} onChange={(e) => setRow(i, "quality", e.target.value)}><option value="high">高</option><option value="medium">中</option><option value="low">低</option></select></td><td><button className="icon-button danger" onClick={() => update((p) => ({ ...p, activities: p.activities.filter((_, x) => x !== i) }))}><Trash2 size={15} /></button></td></tr>)}</tbody></table>{!project.activities.length && <EmptyRows text="尚无活动数据。添加第一条排放源开始核算。" />}</div></Card>;
}

function ForestryTable({ project, update }: EditorProps) {
  const setRow = (index: number, key: keyof ForestrySubcompartment, value: unknown) => update((p) => ({ ...p, forestry: p.forestry.map((row, i) => i === index ? { ...row, [key]: value } : row) }));
  return <Card title="林业小班台账" note="面积、蓄积量与树种参数共同决定碳库变化；演示参数仅用于功能验证。" action={<button className="primary-button small" onClick={() => update((p) => ({ ...p, forestry: [...p.forestry, blankForest()] }))}><Plus size={16} /> 添加小班</button>}>
    <div className="table-scroll">
      <table className="data-table forest-table">
        <thead><tr><th>林班</th><th>小班</th><th>面积 ha</th><th>树种</th><th>造林年</th><th>蓄积 m³/ha</th><th>BEF</th><th>根茎比</th><th>木材密度</th><th>含碳率</th><th>缓冲</th><th /></tr></thead>
        <tbody>
          {project.forestry.map((row, i) => <tr key={row.id}>
            <td><input value={row.forestUnit} onChange={(e) => setRow(i, "forestUnit", e.target.value)} /></td>
            <td><input value={row.code} onChange={(e) => setRow(i, "code", e.target.value)} /></td>
            <td><input type="number" value={row.areaHa} onChange={(e) => setRow(i, "areaHa", Number(e.target.value))} /></td>
            <td><input value={row.species} onChange={(e) => setRow(i, "species", e.target.value)} /></td>
            <td><input type="number" value={row.plantingYear} onChange={(e) => setRow(i, "plantingYear", Number(e.target.value))} /></td>
            <td><input type="number" value={row.stockM3Ha} onChange={(e) => setRow(i, "stockM3Ha", Number(e.target.value))} /></td>
            <td><input type="number" step="any" value={row.bef} onChange={(e) => setRow(i, "bef", Number(e.target.value))} /></td>
            <td><input type="number" step="any" value={row.rootShootRatio} onChange={(e) => setRow(i, "rootShootRatio", Number(e.target.value))} /></td>
            <td><input type="number" step="any" value={row.woodDensityTPerM3} onChange={(e) => setRow(i, "woodDensityTPerM3", Number(e.target.value))} /></td>
            <td><input type="number" step="any" value={row.carbonFraction} onChange={(e) => setRow(i, "carbonFraction", Number(e.target.value))} /></td>
            <td><input type="number" step="any" value={row.bufferRate} onChange={(e) => setRow(i, "bufferRate", Number(e.target.value))} /></td>
            <td><button className="icon-button danger" onClick={() => update((p) => ({ ...p, forestry: p.forestry.filter((_, x) => x !== i) }))}><Trash2 size={15} /></button></td>
          </tr>)}
        </tbody>
      </table>
      {!project.forestry.length && <EmptyRows text="尚无小班数据。添加小班后即可计算碳汇量。" />}
    </div>
  </Card>;
}

function ParameterReview({ project, update }: EditorProps) {
  const rows = project.kind === "forestry" ? project.forestry.map((row) => ({ id: row.id, name: `${row.species} · ${row.code}`, values: `BEF ${row.bef} / R ${row.rootShootRatio} / WD ${row.woodDensityTPerM3} / CF ${row.carbonFraction}`, meta: row.sourceMeta })) : project.kind === "product" ? project.products.flatMap((product) => product.stages.flatMap((stage) => stage.activities.map((row) => ({ id: row.id, name: `${stage.name} · ${row.name}`, values: `${row.factor} ${row.factorMassUnit}/${row.factorActivityUnit}`, meta: row.sourceMeta })))) : project.activities.map((row) => ({ id: row.id, name: row.name, values: `${row.factor} ${row.factorMassUnit}/${row.factorActivityUnit}`, meta: row.sourceMeta }));
  const setVerified = (id: string, verified: boolean) => update((p) => ({ ...p, activities: p.activities.map((r) => r.id === id ? { ...r, sourceMeta: { ...r.sourceMeta, verified, isDemo: verified ? false : r.sourceMeta.isDemo } } : r), forestry: p.forestry.map((r) => r.id === id ? { ...r, sourceMeta: { ...r.sourceMeta, verified, isDemo: verified ? false : r.sourceMeta.isDemo } } : r), products: p.products.map((product) => ({ ...product, stages: product.stages.map((stage) => ({ ...stage, activities: stage.activities.map((r) => r.id === id ? { ...r, sourceMeta: { ...r.sourceMeta, verified, isDemo: verified ? false : r.sourceMeta.isDemo } } : r) })) })) }));
  return <Card title="参数与来源审查" note="“已核实”应只在您确实对照了适用官方文件、方法学或实测资料后勾选。"><div className="source-list">{rows.map((row) => <div key={row.id} id={`source-${row.id}`}><span className={row.meta.verified ? "source-state verified" : "source-state unverified"}>{row.meta.verified ? <Check size={15} /> : <CircleAlert size={15} />}</span><div><strong>{row.name}</strong><span>{row.values}</span><small>{row.meta.source || "未填写来源"}{row.meta.sourceYear ? ` · ${row.meta.sourceYear}` : ""}</small></div><label className="toggle"><input type="checkbox" checked={row.meta.verified} onChange={(e) => setVerified(row.id, e.target.checked)} /><i />已核实</label></div>)}{!rows.length && <EmptyRows text="录入活动数据或小班数据后，参数会在这里集中显示。" />}</div></Card>;
}

function Results({ project }: { project: CarbonProject }) {
  const result = useMemo(() => getResult(project), [project]);
  return <div className="stack"><div className="metric-grid">{result.metrics.map((item) => <div className="metric-card" key={item.label}><span>{item.label}</span><strong>{item.value}</strong><small>{item.note}</small></div>)}</div><Card title="计算审计链" note="展开每条记录可核对活动数据、因子、换算关系与风险提示。"><div className="audit-list">{result.audits.map((audit) => <details key={audit.id}><summary><span>{audit.label}</span><strong>{audit.result === null ? "无法计算" : `${fmt(audit.result)} ${audit.unit}`}</strong>{audit.warnings.length ? <CircleAlert size={16} /> : <Check size={16} />}</summary><p>{audit.formula}</p>{audit.warnings.map((warning) => <span className="audit-warning" key={warning}>{warning}</span>)}</details>)}</div></Card></div>;
}

function Narrative({ project }: { project: CarbonProject }) {
  return <div className="two-column narrative-layout"><Card title="自动生成的专业分析" note="文字会随数据变化实时更新，可在报告设置中补充人工结论。"><div className="narrative"><span className="narrative-tag"><Sparkles size={14} /> 数据驱动生成</span>{buildNarrative(project).map((text) => <p key={text}>{text}</p>)}</div></Card><Card title="审阅建议"><CheckList items={["核对最大贡献源是否符合业务实际", "解释异常波动或结构性变化", "明确数据缺口及估算方法", "把建议写成可执行、可量化的行动"]} /></Card></div>;
}

function Charts({ project }: { project: CarbonProject }) {
  const data = chartData(project);
  const trend = Array.from({ length: 6 }, (_, i) => ({ year: project.info.year + i, value: data.reduce((s, x) => s + x.value, 0) * (project.kind === "forestry" ? (i + 1) / 6 : 1 - i * 0.025) }));
  return <div className="chart-grid"><Card title="结构贡献"><div className="chart-box"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={54} outerRadius={86} paddingAngle={3}>{data.map((_, i) => <Cell fill={colors[i % colors.length]} key={i} />)}</Pie><Tooltip formatter={(value) => fmt(Number(value))} /><Legend /></PieChart></ResponsiveContainer></div></Card><Card title="贡献排序"><div className="chart-box"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} layout="vertical" margin={{ left: 24 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" hide /><YAxis dataKey="name" type="category" width={88} tick={{ fontSize: 12 }} /><Tooltip formatter={(value) => fmt(Number(value))} /><Bar dataKey="value" fill="#176b5b" radius={[0, 5, 5, 0]} /></BarChart></ResponsiveContainer></div></Card><Card title={project.kind === "forestry" ? "计入期趋势示意" : "基线趋势示意"}><div className="chart-box wide"><ResponsiveContainer width="100%" height="100%"><LineChart data={trend}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="year" /><YAxis /><Tooltip formatter={(value) => fmt(Number(value))} /><Line type="monotone" dataKey="value" stroke="#176b5b" strokeWidth={3} dot={{ r: 4 }} /></LineChart></ResponsiveContainer></div></Card></div>;
}

function Scenario({ project, update }: EditorProps) {
  if (project.kind !== "emission") return <Card title="情景说明"><p className="plain-copy">{project.kind === "product" ? "产品情景可通过复制阶段数据并调整材料、能源或运输参数进行比较。当前版本保留基线结果与热点识别，后续可按实际项目方法增加替代材料情景。" : "林业项目的年度趋势和树种贡献已在图表中心展示。正式预测应基于适用方法学、监测期与生长模型。"}</p></Card>;
  const scenario = project.scenarios[0] || { id: crypto.randomUUID(), name: "减排情景", reductions: {} };
  const result = calculateScenario(project.activities, scenario);
  const setReduction = (id: string, value: number) => update((p) => ({ ...p, scenarios: [{ ...scenario, reductions: { ...scenario.reductions, [id]: value } }, ...p.scenarios.slice(1)] }));
  return <div className="two-column"><Card title="减排措施参数" note="输入各排放源活动水平的预计下降比例。"><div className="scenario-list">{project.activities.map((row) => <label key={row.id}><span>{row.name}<small>基线 {fmt(calculateEmissions([row]).total)} tCO2e</small></span><input type="range" min="0" max="100" value={scenario.reductions[row.id] || 0} onChange={(e) => setReduction(row.id, Number(e.target.value))} /><b>{scenario.reductions[row.id] || 0}%</b></label>)}</div></Card><Card title="情景结果"><div className="scenario-result"><span>基线排放<strong>{fmt(result.baseline)} tCO2e</strong></span><ChevronRight /><span>情景排放<strong>{fmt(result.scenarioTotal)} tCO2e</strong></span></div><div className="big-saving"><span>预计减排</span><strong>{fmt(result.reduction)} tCO2e</strong><small>{result.rate === null ? "基线为 0" : `较基线下降 ${fmt(result.rate * 100, 1)}%`}</small></div></Card></div>;
}

function ReportSettings({ project, update }: EditorProps) {
  const set = (key: keyof CarbonProject["report"], value: string) => update((p) => ({ ...p, report: { ...p.report, [key]: value } }));
  return <Card title="报告信息" note="设置封面、编制信息和人工结论。"><div className="form-grid"><Field label="报告标题" wide><input value={project.report.title} onChange={(e) => set("title", e.target.value)} /></Field><Field label="委托单位"><input value={project.report.client} onChange={(e) => set("client", e.target.value)} /></Field><Field label="编制单位 / 人"><input value={project.report.compiler} onChange={(e) => set("compiler", e.target.value)} placeholder="待填写" /></Field><Field label="报告日期"><input type="date" value={project.report.date} onChange={(e) => set("date", e.target.value)} /></Field><Field label="人工结论" wide><textarea rows={7} value={project.report.customConclusion || ""} onChange={(e) => set("customConclusion", e.target.value)} placeholder="可补充项目负责人判断、管理建议或报告使用限制。" /></Field><WritingAssistButtons project={project} fieldId="report:customConclusion" fieldTitle="人工结论" value={project.report.customConclusion || ""} guidance="结合已经核实的核算结果，说明管理建议、限制条件及待核实事项；不要把内部核对写成第三方核查结论。" /></div></Card>;
}

function ReportEditor({ project, update }: EditorProps) {
  const issues = validateProject(project);
  const sections = project.kind === "product" ? ["封面", "目标与范围", "清单分析", "碳足迹计算", "结果解释与建议", "数据来源", "复核待办"] : ["封面", "项目概况", "核算结果", "结果分析", "方法说明", "风险清单"];
  return <div className="report-editor"><aside><span>报告结构</span>{sections.map((item, i) => <button className={i === 2 ? "active" : ""} key={item}><span>{String(i + 1).padStart(2, "0")}</span>{item}</button>)}</aside><div className="report-canvas">{project.kind === "product" ? <ProductReportDocument project={project} /> : <ReportDocument project={project} />}</div><aside className="report-inspector"><span>本节设置</span><label>人工结论<textarea rows={8} value={project.report.customConclusion || ""} onChange={(e) => update((p) => ({ ...p, report: { ...p.report, customConclusion: e.target.value } }))} placeholder="在此补充结论…" /></label><WritingAssistButtons project={project} fieldId="report:customConclusion" fieldTitle="人工结论" value={project.report.customConclusion || ""} guidance="结合已经核实的核算结果，说明管理建议、限制条件及待核实事项；不要把内部核对写成第三方核查结论。" /><div className="risk-summary"><strong>完整性检查</strong><b>{completeness(project)}%</b><p>{issues.length ? `${issues.length} 项仍需处理` : "当前检查通过"}</p></div></aside></div>;
}

function EnterpriseExportCenter({ project }: { project: CarbonProject }) {
  const issues = validateProject(project).filter((issue) => issue.severity !== "info");
  const problems = [...issues.map((issue) => issue.message), ...enterpriseFormalProblems(project)];
  const [busy, setBusy] = useState<"draft" | "formal" | "pdf" | null>(null);
  async function run(mode: "draft" | "formal" | "pdf") {
    setBusy(mode);
    try { if (mode === "pdf") await exportPdf(project); else await exportDocx(project, mode); }
    catch (error) { alert(error instanceof Error ? error.message : "导出失败"); }
    finally { setBusy(null); }
  }
  return <div className="export-layout ccer-export-layout"><div className="export-preview"><EnterpriseReportDocument project={project} /></div><aside className="export-panel"><h2>企业碳核算报告</h2><p className="export-note">草稿可直接导出，缺项会标记为【待填写】或【待核实】。正式版须完成数据、因子及正文检查。</p>{problems.length > 0 && <div className="export-warning"><CircleAlert /><div><strong>正式版待处理 {problems.length} 项</strong><p>{problems.slice(0, 4).join("；")}</p></div></div>}<div className="export-buttons"><button onClick={() => exportProjectJson(project)}><FileText />项目备份 JSON</button><button onClick={() => exportProjectXlsx(project)}><Database />完整工作簿 XLSX</button><button disabled={busy !== null} onClick={() => void run("draft")}><Download />{busy === "draft" ? "正在生成…" : "直接导出 Word 草稿"}</button><button className="primary-export" disabled={busy !== null || problems.length > 0} onClick={() => void run("formal")}><Download />{busy === "formal" ? "正在生成…" : "导出正式 Word 报告"}</button><button disabled={busy !== null} onClick={() => void run("pdf")}><Download />{busy === "pdf" ? "正在生成…" : "导出核算摘要 PDF"}</button></div></aside></div>;
}

function ExportCenter({ project, onLocateIssue }: { project: CarbonProject; onLocateIssue: (path: string) => void }) {
  const issues = validateProject(project);
  const unverified = issues.some((i) => i.message.includes("未核实"));
  const errors = issues.filter((i) => i.severity === "error");
  const pddChecks = project.kind === "forestry" ? buildPddGenerationChecks(project) : [];
  const formalBlocked = isFormalPddBlocked(pddChecks);
  const isProduct = project.kind === "product";
  const [force, setForce] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  async function guarded(type: "draft" | "formal" | "pdf") {
    if (type === "formal" && formalBlocked) return;
    if (type !== "formal" && (unverified || errors.length) && !force) return;
    try { setBusy(type); if (type === "draft") await exportDocx(project, "draft"); else if (type === "formal") await exportDocx(project, "formal"); else await exportPdf(project); } catch (error) { alert(error instanceof Error ? error.message : "导出失败"); } finally { setBusy(null); }
  }
  const blocked = (unverified || errors.length > 0) && !force;
  const preview = project.kind === "forestry" ? <CcerPddPreview project={project} onLocate={onLocateIssue} /> : isProduct ? <ProductReportDocument project={project} /> : <ReportDocument project={project} />;
  const formatNote = isProduct
    ? "按课程 7 步流程、ISO 14067 与 GB/T 24067 结构自动生成产品碳足迹报告：目的与范围、功能/声明单位与基准流、系统边界、清单与数据质量、碳足迹计算、敏感性、不确定性、局限性、结论与建议、证据索引。草稿中【待填写】【待核实】及教学示例内容会明确标注。"
    : "建议先导出 JSON 作为项目备份。Word 报告可继续编辑，PDF 用于定稿预览。";
  return <div className={`export-layout ${project.kind === "forestry" ? "ccer-export-layout" : ""}`}>
    <div className="export-preview">{preview}</div>
    <aside className="export-panel">
      <div className="score-ring"><strong>{completeness(project)}</strong><span>报告完整度</span></div>
      {(unverified || errors.length > 0 || formalBlocked) && <div className="export-warning"><CircleAlert /><div><strong>{project.kind === "forestry" ? "正式 PDD 导出受限" : isProduct ? "导出前请复核" : "正式文件导出受限"}</strong><p>{errors.length ? `有 ${errors.length} 项必填错误；` : ""}{unverified ? "包含未核实参数；" : ""}{project.kind === "forestry" && pddChecks.some((check) => check.id === "excel-not-verified") ? "Excel 结果未核实。" : ""}</p></div></div>}
      <div className="export-buttons">
        <button onClick={() => exportProjectJson(project)}><FileText />项目备份 JSON</button>
        <button onClick={() => exportProjectCsv(project)}><FileBarChart />数据清单 CSV</button>
        {project.kind === "forestry" ? <button onClick={() => void exportCcerCalculationWorkbook(project)}><Database />CCER 计算工作簿</button> : <button onClick={() => exportProjectXlsx(project)}><Database />完整工作簿 XLSX</button>}
        {project.kind === "forestry" ? <><button disabled={blocked || busy !== null} onClick={() => void guarded("draft")}><Download />{busy === "draft" ? "正在生成…" : "PDD 草稿 Word"}</button><button className="primary-export" disabled={formalBlocked || busy !== null} onClick={() => void guarded("formal")}><Download />{busy === "formal" ? "正在生成…" : "正式 PDD Word"}</button></> : <button className="primary-export" disabled={blocked || busy !== null} onClick={() => void guarded("draft")}><Download />{busy === "draft" ? "正在生成…" : isProduct ? "产品碳足迹报告 DOCX" : "可编辑报告 DOCX"}</button>}
        <button className="primary-export" disabled={blocked || busy !== null} onClick={() => void guarded("pdf")}><Download />{busy === "pdf" ? "正在生成…" : project.kind === "forestry" ? "当前网页预览 PDF" : isProduct ? "导出报告 PDF" : "正式版报告 PDF"}</button>
      </div>
      {(unverified || errors.length > 0) && <label className="risk-confirm"><input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} /><span>我已了解缺失和示例风险，仅导出带明确标记的草稿文件。</span></label>}
      <p className="export-note">{formatNote}</p>
      {isProduct && <button type="button" className="product-export-link" onClick={() => handoffToLcaPlatform(project)}><ExternalLink size={14} /> 需要生命周期建模？导出建模数据并打开 LCA 平台</button>}
    </aside>
  </div>;
}

function LibraryPage({ type }: { type: "factors" | "species" }) {
  const { setScreen } = useProjectStore();
  const factors = demoProjects.flatMap((p) => p.activities.map((r) => ({ name: r.name, value: `${r.factor} ${r.factorMassUnit}/${r.factorActivityUnit}`, source: r.sourceMeta.source }))).filter((row, i, all) => all.findIndex((x) => x.name === row.name) === i);
  const species = demoProjects.flatMap((p) => p.forestry.map((r) => ({ name: r.species, value: `BEF ${r.bef} · R ${r.rootShootRatio} · WD ${r.woodDensityTPerM3} · CF ${r.carbonFraction}`, source: r.sourceMeta.source }))).filter((row, i, all) => all.findIndex((x) => x.name === row.name) === i);
  const rows = type === "factors" ? factors : species;
  return <main className="library-shell"><header className="dashboard-header"><TopBrand /><button className="ghost-button" onClick={() => setScreen("dashboard")}><ArrowLeft size={16} /> 返回项目中心</button></header><section className="library-content"><span className="eyebrow">REFERENCE LIBRARY</span><h1>{type === "factors" ? "排放因子库" : "树种参数库"}</h1><p>集中查看当前系统内置的演示参数。正式项目请依据适用地区、核算年度、行业标准或方法学替换并核实。</p><div className="library-alert"><CircleAlert /><span>以下全部为功能演示参数，不构成正式核算依据。</span></div><div className="library-table"><div className="library-head"><span>名称</span><span>参数值</span><span>来源说明</span><span>状态</span></div>{rows.map((row) => <div key={row.name}><strong>{row.name}</strong><code>{row.value}</code><span>{row.source}</span><b>待核实</b></div>)}</div></section></main>;
}

type EditorProps = { project: CarbonProject; update: (fn: (p: CarbonProject) => CarbonProject) => void };
function Card({ title, note, action, children }: { title: string; note?: string; action?: React.ReactNode; children: React.ReactNode }) { return <section className="content-card"><header><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{action}</header>{children}</section>; }
function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) { return <label className={wide ? "field wide" : "field"}><span>{label}</span>{children}</label>; }
function CheckList({ items }: { items: string[] }) { return <div className="check-list">{items.map((item) => <div key={item}><span><Check size={15} /></span>{item}</div>)}</div>; }
function EmptyRows({ text }: { text: string }) { return <div className="empty-rows"><Database size={22} /><span>{text}</span></div>; }

function blankActivity(): ActivityRecord {
  return { id: crypto.randomUUID(), scope: 1, category: "待分类", name: "新排放源", quantity: 0, unit: "t", factor: 0, factorMassUnit: "tCO2e", factorActivityUnit: "t", quality: "medium", sourceMeta: { source: "待填写", verified: false, isDemo: false, owner: "user" } };
}
function blankForest(): ForestrySubcompartment {
  return { id: crypto.randomUUID(), forestUnit: "新林班", code: `XB-${Date.now().toString().slice(-4)}`, areaHa: 0, species: "待填写", plantingYear: new Date().getFullYear(), initialAge: 1, densityPerHa: 0, survivalRate: 1, preservationRate: 1, averageDbhCm: 0, averageHeightM: 0, stockM3Ha: 0, bef: 0, rootShootRatio: 0, woodDensityTPerM3: 0, carbonFraction: 0.47, baselineTco2e: 0, projectEmissionsTco2e: 0, leakageTco2e: 0, bufferRate: 0.1, sourceMeta: { source: "待填写", verified: false, isDemo: false, owner: "user" } };
}
function getResult(project: CarbonProject) {
  if (project.kind === "forestry") {
    const r = calculateForestry(project.forestry, project.forestrySettings);
    return { metrics: [{ label: "累计净碳汇", value: `${fmt(r.netTco2e)} tCO2e`, note: "扣除基准线、排放、泄漏与缓冲" }, { label: "年均净碳汇", value: `${fmt(r.annualTco2e)} tCO2e/a`, note: `${project.forestrySettings.creditingYears} 年计入期` }, { label: "单位面积碳汇", value: `${fmt(r.perHaTco2e)} tCO2e/ha`, note: `${fmt(r.totalAreaHa)} ha 纳入核算` }], audits: r.audits };
  }
  if (project.kind === "product") {
    const product = project.products[0];
    const r = product ? calculateProduct(product) : { total: 0, perUnit: null, perUnitKg: null, stages: [] };
    const audits = product ? product.stages.flatMap((stage) => calculateEmissions(stage.activities.map((a) => ({ ...a, scope: 3 as const }))).audits.map((audit) => ({ ...audit, label: `${stage.name} · ${audit.label}` }))) : [];
    const top = r.stages.length ? [...r.stages].sort((a, b) => b.value - a.value)[0] : null;
    const topShare = top ? top.share : 0;
    return { metrics: [
      { label: "生命周期总排放", value: `${fmt(r.total)} tCO2e`, note: `${r.stages.length} 个生命周期阶段` },
      { label: "单位产品碳足迹", value: r.perUnitKg === null ? "待补充产量" : `${fmt(r.perUnitKg, 3)} kgCO2e/${product?.outputUnit || "件"}`, note: product?.functionalUnit || "功能单位待填写" },
      { label: "主要贡献阶段", value: top ? `${top.name} ${fmt(topShare * 100, 1)}%` : "暂无", note: "按阶段贡献排序" },
    ], audits };
  }
  const r = calculateEmissions(project.activities);
  return { metrics: [{ label: "排放总量", value: `${fmt(r.total)} tCO2e`, note: `${project.activities.length} 条活动数据` }, { label: "Scope 1", value: `${fmt(r.byScope[1])} tCO2e`, note: "直接排放" }, { label: "Scope 2 + 3", value: `${fmt(r.byScope[2] + r.byScope[3])} tCO2e`, note: "能源与其他间接排放" }], audits: r.audits };
}
function chartData(project: CarbonProject) { if (project.kind === "forestry") return calculateForestry(project.forestry, project.forestrySettings).bySpecies; if (project.kind === "product") return project.products[0] ? calculateProduct(project.products[0]).stages.map((stage) => ({ name: stage.name, value: stage.value })) : []; return calculateEmissions(project.activities).bySource.slice(0, 6); }
const productStepTexts = [
  "填写项目信息、核算目的、功能单位或声明单位、基准流与产量；可先点击「载入教材示例：电容器用压嵌绝缘套管」参照案例。",
  "确定边界类型（摇篮到大门 / 摇篮到坟墓 / 摇篮到摇篮）、地理与时间边界、取舍原则、分配情形与方法、数据来源和假设。",
  "按生命周期阶段录入活动数据、数据类型（初级/现场/次级）、排放因子、来源与凭证，自动计算各阶段排放；可一键载入教材示例。",
  "集中核对排放因子来源、数据类型、凭证编号和核实状态。",
  "按 E = Σ(Qi × Ci) 汇总阶段排放、总排放与单位产品碳足迹（kgCO2e/单位），查看逐行审计链。",
  "查看自动生成的结果解释、±10% 敏感性、不确定性、局限性、数据质量评价与阶段完整性提示，可补充人工判断。",
  "查看阶段排放结构图与贡献排序。",
  "按活动数据排放量排序识别热点，并给出数据质量与改进建议；需要建模时可导出 GIS-LCA 导入文件并打开平台。",
  "配置报告标题、委托单位、编制信息与人工结论。",
  "按产品碳足迹报告结构审阅目标范围、清单分析、计算、结果解释与结论。",
  "导出可编辑的产品碳足迹报告 DOCX 或 PDF；需要建模时可一键导出建模数据并打开 LCA 平台。",
];
function stepDescription(step: number, kind: ProjectKind) {
  if (kind === "forestry") return ["填写封面及项目身份。", "依次填写 A.1—A.8。", "依次填写 B.1—B.7.3，并核对计算底稿。", "填写 C.1—C.3 的日期与期限。", "填写 D.1—D.2 的环境影响。", "填写附件 1—6，并上传附件 2、3 扫描页。", "一键生成带待填写标记的 Word 草稿；正式版须通过检查。"][step - 1];
  if (kind === "disclosure") return ["填写披露主体、年度和报告标题。", "逐节填写经核实的披露文字。", "关联已有企业核算结果，记录凭证来源。", "检查待补项并导出可编辑 Word 草稿。"][step - 1];
  if (kind === "product") return productStepTexts[step - 1];
  const texts = ["建立报告封面与项目识别信息。", "定义本次核算所覆盖的组织、过程或地块。", "录入 Scope 1、2、3 活动数据；区分原始数据、二次数据与替代数据，并留存台账、记录和监测表供交叉验证。", "集中核对参数值、来源和核实状态；排放因子优先采用实测或测算值，并检查来源、适用性与时效性。", "查看关键指标及逐行计算审计链。", "将计算结果转换为可用于报告的专业文字。", "通过结构图、排序图和趋势图识别重点。", "比较基线与措施实施后的变化。", "配置报告封面、编制信息与人工结论。", "按报告章节审阅并补充：企业核算概述、核算开展、排放量计算、基准年与历史数据、数据质量与不确定性、保证/核查声明、管理与减排行动。", "完成最后检查并导出项目与正式文件。"]; return texts[step - 1];
}

const productStepLabels = ["项目概况", "边界设定", "数据录入", "参数与因子", "碳足迹计算", "结果解释", "排放结构", "热点与建议", "报告设置", "报告预览", "导出报告"];
// 产品碳足迹左侧报告流程：按教材 3.4 节的 5 大流程归组，组内为 11 个小步骤（索引对应 productStepLabels）
const productRailGroups = [
  { number: 1, title: "确定功能单位", steps: [0] },
  { number: 2, title: "确定核算边界", steps: [1] },
  { number: 3, title: "收集与分配数据", steps: [2, 3] },
  { number: 4, title: "计算 E = ΣQi×Ci", steps: [4] },
  { number: 5, title: "结果解释与报告", steps: [5, 6, 7, 8, 9, 10] },
] as const;
function getStepList(kind: ProjectKind) {
  if (kind === "forestry") return forestryStepList;
  if (kind === "disclosure") return disclosureStepList;
  if (kind === "emission") return stepList.map(([label, icon], index) => [index === 9 ? "企业报告编制" : label, icon] as const);
  if (kind === "product") return stepList.map(([label, icon], index) => [productStepLabels[index] || label, icon] as const);
  return stepList;
}
function issueCountForStep(project: CarbonProject, issues: ReturnType<typeof validateProject>, step: number) {
  if (project.kind !== "forestry") return issues.length;
  return step === forestryStepList.length ? issues.length : 0;
}

type WebMcpTool = { name: string; title: string; description: string; inputSchema: object; annotations: { readOnlyHint: boolean; untrustedContentHint: boolean }; execute: (input: unknown) => unknown | Promise<unknown> };
type WebMcpContext = { registerTool: (tool: WebMcpTool, options?: { signal?: AbortSignal }) => void | Promise<void> };

function registerWebMcpTools() {
  const context = (document as Document & { modelContext?: WebMcpContext }).modelContext;
  if (!context?.registerTool) return;
  const lifecycle = new AbortController();
  const common = { annotations: { readOnlyHint: true, untrustedContentHint: true } };
  const tools: WebMcpTool[] = [
    {
      name: "list_carbon_projects", title: "列出碳项目", description: "读取当前浏览器本地保存的碳核算和碳汇项目摘要。",
      inputSchema: { type: "object", properties: {}, additionalProperties: false }, ...common,
      execute: () => useProjectStore.getState().projects.map((p) => ({ id: p.id, name: p.info.name, kind: p.kind, year: p.info.year, status: p.status })),
    },
    {
      name: "open_carbon_project", title: "打开碳项目", description: "在可见工作台中打开一个已有项目。",
      inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"], additionalProperties: false }, annotations: { readOnlyHint: false, untrustedContentHint: true },
      execute: (input) => { const id = typeof input === "object" && input && "id" in input ? String(input.id) : ""; const p = useProjectStore.getState().projects.find((item) => item.id === id); if (!p) throw new Error("未找到指定项目"); useProjectStore.getState().openProject(p); return { id: p.id, name: p.info.name, opened: true }; },
    },
    {
      name: "create_carbon_project", title: "创建碳项目", description: "创建组织碳排放核算、产品碳排放核算、造林碳汇 PDD 或披露项目，并在可见工作台中打开。",
      inputSchema: { type: "object", properties: { name: { type: "string" }, kind: { type: "string", enum: ["emission", "product", "forestry", "disclosure"] } }, required: ["name", "kind"], additionalProperties: false }, annotations: { readOnlyHint: false, untrustedContentHint: false },
      execute: async (input) => { if (!input || typeof input !== "object" || !("name" in input) || !("kind" in input)) throw new Error("需要项目名称和类型"); const name = String(input.name).trim(); const kind = String(input.kind) as ProjectKind; if (!name || !["emission", "product", "forestry", "disclosure"].includes(kind)) throw new Error("项目名称或类型无效"); const p = createBlankProject(kind, name); await useProjectStore.getState().addProject(p); return { id: p.id, name: p.info.name, kind: p.kind, created: true }; },
    },
    {
      name: "get_current_writing_request", title: "读取当前写作请求", description: "读取用户在工作台点击“请 Codex 帮写”或“AI 润色”后准备的当前字段及填写提示。只读取当前打开项目。",
      inputSchema: { type: "object", properties: {}, additionalProperties: false }, ...common,
      execute: () => { const request = useWritingAssist.getState().request; const project = useProjectStore.getState().current; if (!request || !isWritingRequestCurrent(request, project)) throw new Error("写作请求已过期或原文已变化，请重新发起"); return { id: request.id, projectId: request.projectId, fieldId: request.fieldId, prompt: writingPrompt(request) }; },
    },
    {
      name: "submit_writing_suggestion", title: "提交写作建议供用户预览", description: "将当前字段的建议稿送入工作台预览，不修改报告正文；用户需自行确认采用。",
      inputSchema: { type: "object", properties: { requestId: { type: "string" }, suggestion: { type: "string" } }, required: ["requestId", "suggestion"], additionalProperties: false }, annotations: { readOnlyHint: false, untrustedContentHint: true },
      execute: (input) => { if (!input || typeof input !== "object" || !("requestId" in input) || !("suggestion" in input)) throw new Error("需要写作请求 ID 和建议稿"); const request = useWritingAssist.getState().request; const project = useProjectStore.getState().current; if (!request || request.id !== String(input.requestId) || !isWritingRequestCurrent(request, project)) throw new Error("写作请求已过期或原文已变化，请重新发起"); const suggestion = String(input.suggestion); if (!suggestion.trim()) throw new Error("建议稿不能为空"); if (!useWritingAssist.getState().suggest(request.id, suggestion, "codex")) throw new Error("建议框已有内容，已保留用户现有修改；请用户先处理或重新发起"); return { received: true, previewOnly: true, fieldId: request.fieldId }; },
    },
    {
      name: "get_current_methodology_request", title: "读取当前方法学分析请求", description: "读取用户在方法学分析板块发起的请求、编制要求和原文页数。逐页文字由 get_methodology_source_page 读取。",
      inputSchema: { type: "object", properties: {}, additionalProperties: false }, ...common,
      execute: () => { const { guide, request } = useMethodologyAnalysis.getState(); if (useProjectStore.getState().screen !== "methodology" || !request || !isMethodologyRequestCurrent(request, guide) || !guide) throw new Error("当前没有有效的方法学分析请求"); return { requestId: request.id, guideId: guide.id, sourceFile: guide.sourceFile, pageCount: guide.sourcePages.length, prompt: methodologyPrompt(guide) }; },
    },
    {
      name: "get_methodology_source_page", title: "读取方法学原文页", description: "读取当前有效分析请求对应 PDF 的指定页提取文字，供逐页核对。",
      inputSchema: { type: "object", properties: { requestId: { type: "string" }, page: { type: "integer", minimum: 1 } }, required: ["requestId", "page"], additionalProperties: false }, ...common,
      execute: (input) => { if (!input || typeof input !== "object" || !("requestId" in input) || !("page" in input)) throw new Error("需要请求 ID 和页码"); const { guide, request } = useMethodologyAnalysis.getState(); if (useProjectStore.getState().screen !== "methodology" || !request || request.id !== String(input.requestId) || !isMethodologyRequestCurrent(request, guide) || !guide) throw new Error("分析请求已过期，请重新发起"); const pageNumber = Number(input.page); const page = guide.sourcePages.find((item) => item.number === pageNumber); if (!Number.isInteger(pageNumber) || !page) throw new Error("页码无效"); return { sourceFile: guide.sourceFile, page: page.number, extraction: page.extraction, text: page.text }; },
    },
    {
      name: "submit_methodology_guide", title: "提交方法学分析指南供预览", description: "把完整 Markdown 指南送入工作台预览；不会覆盖正文或自动保存，用户核对后自行采用。",
      inputSchema: { type: "object", properties: { requestId: { type: "string" }, suggestion: { type: "string" } }, required: ["requestId", "suggestion"], additionalProperties: false }, annotations: { readOnlyHint: false, untrustedContentHint: true },
      execute: (input) => { if (!input || typeof input !== "object" || !("requestId" in input) || !("suggestion" in input)) throw new Error("需要请求 ID 和完整指南"); const { guide, request } = useMethodologyAnalysis.getState(); if (useProjectStore.getState().screen !== "methodology" || !request || request.id !== String(input.requestId) || !isMethodologyRequestCurrent(request, guide)) throw new Error("分析请求已过期，请重新发起"); const suggestion = String(input.suggestion); if (!suggestion.trim()) throw new Error("指南不能为空"); if (!useMethodologyAnalysis.getState().suggest(request.id, suggestion, "codex")) throw new Error("建议框已有内容，已保留用户现有修改；请用户先处理或重新发起"); return { received: true, previewOnly: true, guideId: request.guideId }; },
    },
  ];
  for (const tool of tools) void Promise.resolve(context.registerTool(tool, { signal: lifecycle.signal })).catch(() => undefined);
  return () => lifecycle.abort();
}
