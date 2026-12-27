"use client";

import { useEffect, useMemo, useState } from "react";
/* eslint-disable @next/next/no-html-link-for-pages */
import {
  competencyChecklist,
  learningStages,
  lessons,
  officialDocuments,
  resourceGroups,
  resourceVerifiedOn,
  specialTopics,
  templates,
} from "../../lib/learning-content";
import {
  calculateInventory,
  defaultInventoryInputs,
  sourceDefinitions,
  type InventoryInputs,
  type SourceInput,
  type SourceKey,
} from "../../lib/carbon-calculator";
import { courseChapters, courseUrl } from "../../lib/mooc-course";

const STORAGE_KEY = "dual-carbon-learning-progress-v1";
const SIMULATOR_STORAGE_KEY = "dual-carbon-simulator-v1";
const COURSE_STORAGE_KEY = "dual-carbon-course-progress-v1";
const industries = ["制造业", "商业楼宇", "物流运输", "数据中心"] as const;
const specialPractice: Record<string, string> = {
  "carbon-sink": "ccer", "inventory-consulting": "enterprise",
  "zero-carbon-park": "park", "energy-retrofit": "energy",
};

type ProgressState = {
  version: 1;
  startDate: string;
  completedDays: number[];
  completedSkills: string[];
  completedSpecialLessons: string[];
};

type SimulatorState = {
  version: 1;
  inventoryInputs: InventoryInputs;
  includeScope3: boolean;
  industry: string;
};

function normalizeInventoryInputs(value: unknown): InventoryInputs | null {
  if (!value || typeof value !== "object") return null;
  const storedInputs = value as Record<string, unknown>;
  const normalized = {} as InventoryInputs;

  for (const source of sourceDefinitions) {
    const stored = storedInputs[source.key];
    if (!stored || typeof stored !== "object") return null;
    const input = stored as Partial<SourceInput>;
    normalized[source.key] = {
      value: typeof input.value === "string" ? input.value : defaultInventoryInputs[source.key].value,
      unit: input.unit === source.unit || input.unit === source.alternateUnit
        ? input.unit
        : defaultInventoryInputs[source.key].unit,
      evidence: typeof input.evidence === "boolean"
        ? input.evidence
        : defaultInventoryInputs[source.key].evidence,
    };
  }

  return normalized;
}

function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function getCurrentDay(startDate: string) {
  const start = new Date(`${startDate}T00:00:00`);
  const today = new Date(`${todayString()}T00:00:00`);
  if (Number.isNaN(start.getTime())) return 1;
  const elapsed = Math.floor((today.getTime() - start.getTime()) / 86_400_000);
  return Math.min(30, Math.max(1, elapsed + 1));
}

function formatEmission(value: number | null) {
  return value === null ? "未核算" : `${value.toFixed(2)} tCO2e`;
}

export default function Home() {
  const [progress, setProgress] = useState<ProgressState>({
    version: 1,
    startDate: todayString(),
    completedDays: [],
    completedSkills: [],
    completedSpecialLessons: [],
  });
  const [selectedDay, setSelectedDay] = useState(1);
  const [showAnswer, setShowAnswer] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);
  const [inventoryInputs, setInventoryInputs] = useState<InventoryInputs>(defaultInventoryInputs);
  const [includeScope3, setIncludeScope3] = useState(true);
  const [industry, setIndustry] = useState("制造业");
  const [activeResourceGroup, setActiveResourceGroup] = useState(0);
  const [activeSpecialTopic, setActiveSpecialTopic] = useState(0);
  const [activeCourseChapter, setActiveCourseChapter] = useState(0);
  const [completedCourseTopics, setCompletedCourseTopics] = useState<string[]>([]);
  const [copyStatus, setCopyStatus] = useState("复制报告摘要");

  useEffect(() => {
    let storedProgress: ProgressState | null = null;
    let storedSimulator: SimulatorState | null = null;
    let storedCourseTopics: string[] = [];
    let storageFailed = false;
    const requestedChapter = Number(new URLSearchParams(window.location.search).get("course"));
    const chapterIndex = courseChapters.findIndex((chapter) => chapter.number === requestedChapter);
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<ProgressState>;
        if (parsed.version === 1 && Array.isArray(parsed.completedDays) && parsed.startDate) {
          storedProgress = {
            version: 1,
            startDate: parsed.startDate,
            completedDays: parsed.completedDays.filter((day) => Number.isInteger(day) && day >= 1 && day <= 30),
            completedSkills: Array.isArray(parsed.completedSkills) ? parsed.completedSkills : [],
            completedSpecialLessons: Array.isArray(parsed.completedSpecialLessons) ? parsed.completedSpecialLessons : [],
          };
        }
      }

      const storedSimulatorValue = window.localStorage.getItem(SIMULATOR_STORAGE_KEY);
      if (storedSimulatorValue) {
        const parsed = JSON.parse(storedSimulatorValue) as Partial<SimulatorState>;
        const normalizedInputs = normalizeInventoryInputs(parsed.inventoryInputs);
        if (parsed.version === 1 && normalizedInputs) {
          storedSimulator = {
            version: 1,
            inventoryInputs: normalizedInputs,
            includeScope3: typeof parsed.includeScope3 === "boolean" ? parsed.includeScope3 : true,
            industry: industries.includes(parsed.industry as (typeof industries)[number])
              ? parsed.industry as string
              : "制造业",
          };
        }
      }
      const courseProgress = JSON.parse(window.localStorage.getItem(COURSE_STORAGE_KEY) ?? "[]") as unknown;
      if (Array.isArray(courseProgress)) {
        const validIds = new Set(courseChapters.flatMap((chapter) => chapter.topics.map((topic) => topic.id)));
        storedCourseTopics = courseProgress.filter((id): id is string => typeof id === "string" && validIds.has(id));
      }
    } catch {
      storageFailed = true;
    }

    const loadTimer = window.setTimeout(() => {
      if (storedProgress) {
        setProgress(storedProgress);
        setSelectedDay(getCurrentDay(storedProgress.startDate));
      }
      if (storedSimulator) {
        setInventoryInputs(storedSimulator.inventoryInputs);
        setIncludeScope3(storedSimulator.includeScope3);
        setIndustry(storedSimulator.industry);
      }
      setCompletedCourseTopics(storedCourseTopics);
      if (chapterIndex >= 0) setActiveCourseChapter(chapterIndex);
      if (storageFailed) setStorageWarning(true);
      setStorageReady(true);
    }, 0);

    return () => window.clearTimeout(loadTimer);
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
      window.localStorage.setItem(SIMULATOR_STORAGE_KEY, JSON.stringify({
        version: 1,
        inventoryInputs,
        includeScope3,
        industry,
      } satisfies SimulatorState));
    } catch {
      const warningTimer = window.setTimeout(() => setStorageWarning(true), 0);
      return () => window.clearTimeout(warningTimer);
    }
  }, [includeScope3, industry, inventoryInputs, progress, storageReady]);

  useEffect(() => {
    if (!storageReady) return;
    try { window.localStorage.setItem(COURSE_STORAGE_KEY, JSON.stringify(completedCourseTopics)); }
    catch { const timer = window.setTimeout(() => setStorageWarning(true), 0); return () => window.clearTimeout(timer); }
  }, [completedCourseTopics, storageReady]);

  const lesson = lessons[selectedDay - 1];
  const completed = progress.completedDays.length;
  const completion = Math.round((completed / lessons.length) * 100);
  const currentStage = useMemo(() => learningStages.find((stage) => stage.id === lesson.stage), [lesson.stage]);
  const todayOfficialDocument = officialDocuments[(selectedDay - 1) % officialDocuments.length];
  const specialTopic = specialTopics[activeSpecialTopic];
  const courseChapter = courseChapters[activeCourseChapter];
  const courseTopicCount = courseChapters.reduce((sum, chapter) => sum + chapter.topics.length, 0);
  const specialLessonCount = specialTopics.reduce((sum, topic) => sum + topic.lessons.length, 0);
  const resourceCount = resourceGroups.reduce((sum, group) => sum + group.links.length, 0);
  const inventory = useMemo(() => calculateInventory(inventoryInputs, includeScope3), [inventoryInputs, includeScope3]);

  const reportSummary = inventory.valid
    ? `本模拟主体属于${industry}，核算边界采用运营控制法。教学数据计算得到范围一排放 ${inventory.scope1?.toFixed(2)} tCO2e，范围二所在地法排放 ${inventory.scope2?.toFixed(2)} tCO2e，${includeScope3 ? `已核算范围三排放 ${inventory.scope3?.toFixed(2)} tCO2e` : "范围三本期未核算"}，报告总量为 ${inventory.total?.toFixed(2)} tCO2e。范围二市场法本期未核算，不与所在地法相加。正式使用前应复核活动数据、凭证、单位及适用年度排放因子。`
    : "请先处理左侧数据错误，系统不会把缺失值或单位错误按零排放生成报告。";

  function selectLesson(day: number, scroll = false) {
    setSelectedDay(day);
    setShowAnswer(false);
    if (scroll) document.getElementById("today")?.scrollIntoView({ behavior: "smooth" });
  }

  function toggleCompleted() {
    setProgress((current) => ({
      ...current,
      completedDays: current.completedDays.includes(selectedDay)
        ? current.completedDays.filter((day) => day !== selectedDay)
        : [...current.completedDays, selectedDay].sort((a, b) => a - b),
    }));
  }

  function toggleSkill(skill: string) {
    setProgress((current) => ({
      ...current,
      completedSkills: current.completedSkills.includes(skill)
        ? current.completedSkills.filter((item) => item !== skill)
        : [...current.completedSkills, skill],
    }));
  }

  function toggleSpecialLesson(lessonId: string) {
    setProgress((current) => ({
      ...current,
      completedSpecialLessons: current.completedSpecialLessons.includes(lessonId)
        ? current.completedSpecialLessons.filter((item) => item !== lessonId)
        : [...current.completedSpecialLessons, lessonId],
    }));
  }

  function toggleCourseTopic(topicId: string) {
    setCompletedCourseTopics((current) => current.includes(topicId)
      ? current.filter((id) => id !== topicId) : [...current, topicId]);
  }

  function updateSource(key: SourceKey, patch: Partial<SourceInput>) {
    setInventoryInputs((current) => ({ ...current, [key]: { ...current[key], ...patch } }));
  }

  async function copyReport() {
    if (!inventory.valid) return;
    try {
      await navigator.clipboard.writeText(reportSummary);
      setCopyStatus("已复制");
      window.setTimeout(() => setCopyStatus("复制报告摘要"), 1600);
    } catch {
      setCopyStatus("复制失败，请手动选择");
    }
  }

  const totalForChart = inventory.total && inventory.total > 0 ? inventory.total : 1;

  return (
    <main className="site-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="双碳学习与实践平台首页">
          <span>DC</span>
          <strong>双碳学习与实践平台</strong>
        </a>
        <nav aria-label="主要功能">
          <a href="/">首页</a>
          <a href="#today" aria-current="page">学习中心</a>
          <a href="/workbench">专业工作台</a>
          <a href="/jump-plan">跳跃计划</a>
          <a href="#courses">课程学习</a>
          <a href="#practice">实践训练</a>
          <a href="#kit">模板与资料</a>
        </nav>
        <div className="top-stats" aria-label="学习概况">
          <span>{completed}/30 已完成</span>
          <span>本机保存</span>
        </div>
      </header>

      <section className="workspace-intro" id="today">
        <div>
          <p className="eyebrow">PERSONAL CARBON LEARNING LAB</p>
          <h1>今天学一点，月底能做一份企业碳核算初稿</h1>
          <p>课程直接对应你的 Word、Excel、PPT 模板套件。每天推进一个知识点、一次实际操作和一道自检。</p>
        </div>
        <div className="progress-summary">
          <span>30 天总进度</span>
          <strong>{completion}%</strong>
          <div className="meter" aria-label={`已完成 ${completion}%`}><i style={{ width: `${completion}%` }} /></div>
        </div>
      </section>

      {storageWarning ? <p className="notice">浏览器未能保存进度，本次学习仍可继续。</p> : null}

      <section className="today-grid content-width" aria-labelledby="today-title">
        <article className="lesson-panel">
          <div className="lesson-heading">
            <div>
              <span className="stage-label">阶段 {lesson.stage} · {currentStage?.title}</span>
              <h2 id="today-title">第 {lesson.day} 天：{lesson.title}</h2>
            </div>
            <span className="duration">{lesson.duration}</span>
          </div>
          <div className="lesson-block">
            <span>今天要懂</span>
            <p>{lesson.concept}</p>
          </div>
          <div className="lesson-block practice-block">
            <span>今天要做</span>
            <p>{lesson.practice}</p>
            <small>对应模板：{lesson.workbook}</small>
            <a className="learning-practice-link" href="/practice?module=enterprise">打开企业核算实践 →</a>
          </div>
          <div className="self-check">
            <span>自检问题</span>
            <strong>{lesson.selfCheck}</strong>
            <button type="button" className="text-button" onClick={() => setShowAnswer((current) => !current)}>
              {showAnswer ? "收起答案" : "查看答案"}
            </button>
            {showAnswer ? <p>{lesson.answer}</p> : null}
          </div>
          <a className="lesson-resource" href={lesson.resource.url} target="_blank" rel="noreferrer">
            今日延伸：{lesson.resource.title} ↗
          </a>
          <div className="official-download">
            <div>
              <span>今日官方文件 · {todayOfficialDocument.type}</span>
              <strong>{todayOfficialDocument.title}</strong>
              <p>{todayOfficialDocument.learn}</p>
              <small>{todayOfficialDocument.source} · 核验 {todayOfficialDocument.verifiedOn}</small>
            </div>
            <a href={todayOfficialDocument.url} target="_blank" rel="noreferrer" download={todayOfficialDocument.type === "PDF" ? "" : undefined}>
              {todayOfficialDocument.type === "PDF" ? "官网下载 ↓" : "打开标准页 ↗"}
            </a>
          </div>
          <div className="lesson-actions">
            <button type="button" className="secondary-button" disabled={selectedDay === 1} onClick={() => selectLesson(selectedDay - 1)}>← 上一课</button>
            <button type="button" className="primary-button" onClick={toggleCompleted}>
              {progress.completedDays.includes(selectedDay) ? "取消完成" : "完成今天学习"}
            </button>
            <button type="button" className="secondary-button" disabled={selectedDay === 30} onClick={() => selectLesson(selectedDay + 1)}>下一课 →</button>
          </div>
        </article>

        <aside className="route-panel" aria-label="30 天课程路线">
          <div className="route-heading"><span>快速选课</span><strong>第 {selectedDay} 天</strong></div>
          <div className="day-grid">
            {lessons.map((item) => (
              <button
                type="button"
                key={item.day}
                className={`${item.day === selectedDay ? "active" : ""} ${progress.completedDays.includes(item.day) ? "done" : ""}`}
                aria-label={`第 ${item.day} 天：${item.title}${progress.completedDays.includes(item.day) ? "，已完成" : ""}`}
                onClick={() => selectLesson(item.day)}
              >
                {String(item.day).padStart(2, "0")}
              </button>
            ))}
          </div>
          <div className="stage-list">
            {learningStages.map((stage) => (
              <div key={stage.id} className={stage.id === lesson.stage ? "current" : ""}>
                <span>{stage.days}</span>
                <p><strong>{stage.title}</strong>{stage.detail}</p>
              </div>
            ))}
          </div>
        </aside>
      </section>

      <section className="page-section learn-map-section" id="learning-map" aria-labelledby="learning-map-title">
        <div className="content-width">
          <div className="section-heading">
            <p className="eyebrow">LEARNING MAP · BY TYPES</p>
            <h2 id="learning-map-title">学习内容分类：同类型内容放在一块</h2>
            <p>学习中心按内容类型分成三组：课程学习、实践训练、模板与资料。下方各区块也按这三组顺序排列，点分类卡片可直达对应内容。</p>
          </div>
          <div className="learn-map-groups">
            <article className="learn-map-card">
              <header><span>01</span><div><h3>课程学习</h3><p>系统课程，按天数或章节顺序推进</p></div></header>
              <a href="#roadmap"><strong>30 天入门课程</strong><small>30 天 · {learningStages.length} 个阶段 · 每日一课</small><b>去学习 →</b></a>
              <a href="#mooc-course"><strong>高校课程 · 第二至第七章实训</strong><small>{courseChapters.length} 章 · {courseTopicCount} 个小节练习</small><b>去学习 →</b></a>
            </article>
            <article className="learn-map-card">
              <header><span>02</span><div><h3>实践训练</h3><p>动手练习与自检，把知识变成成果</p></div></header>
              <a href="#special"><strong>专项咨询与节能实践</strong><small>{specialTopics.length} 个专题 · {specialLessonCount} 课</small><b>去实践 →</b></a>
              <a href="#simulator"><strong>企业温室气体核算实训</strong><small>在线试算 · 范围一 / 二 / 三与报告摘要</small><b>去实训 →</b></a>
              <a href="#skills"><strong>实践能力清单</strong><small>{competencyChecklist.length} 项能力自检</small><b>去自检 →</b></a>
            </article>
            <article className="learn-map-card">
              <header><span>03</span><div><h3>模板与资料</h3><p>边学边用的模板与可核验来源</p></div></header>
              <a href="#templates"><strong>模板中心</strong><small>{templates.length} 套 Word / Excel / PPT 模板</small><b>去下载 →</b></a>
              <a href="#resources"><strong>行业资源库</strong><small>{resourceGroups.length} 类 · {resourceCount} 条官方资源</small><b>去查阅 →</b></a>
            </article>
          </div>
        </div>
      </section>

      <div className="learn-group-band" id="courses">
        <div className="content-width">
          <span>01</span>
          <div><p className="eyebrow">GROUP 01 · COURSES</p><h2>课程学习</h2></div>
          <p>30 天入门课程与高校课程第二至第七章实训放在同一组，按天数或章节顺序学习。</p>
        </div>
      </div>

      <section className="page-section roadmap-section" id="roadmap">
        <div className="content-width">
          <div className="section-heading">
            <p className="eyebrow">30-DAY ROUTE</p>
            <h2>30 天，从核算边界走到完整报告</h2>
            <p>按阶段学习，也可以直接点某一天回到今日学习区。</p>
          </div>
          <div className="roadmap-list">
            {learningStages.map((stage) => (
              <article key={stage.id}>
                <div className="roadmap-stage">
                  <span>阶段 {stage.id}</span>
                  <h3>{stage.title}</h3>
                  <p>{stage.detail}</p>
                </div>
                <div className="roadmap-days">
                  {lessons.filter((item) => item.stage === stage.id).map((item) => (
                    <button type="button" key={item.day} onClick={() => selectLesson(item.day, true)}>
                      <span>{String(item.day).padStart(2, "0")}</span>
                      <strong>{item.title}</strong>
                      <small>{item.duration}{progress.completedDays.includes(item.day) ? " · 已完成" : ""}</small>
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="page-section course-section" id="mooc-course">
        <div className="content-width">
          <div className="section-heading"><p className="eyebrow">UNIVERSITY COURSE · 第二至第七章实训</p><h2>碳资产管理与核算 · 第二至第七章</h2><p>依据西北大学课程公开大纲编写的原创学习任务，非课程视频或讲义摘录。点选章节卡片查看本节知识要点与动手任务，{completedCourseTopics.length}/{courseTopicCount} 小节已完成。</p><a href={courseUrl} target="_blank" rel="noreferrer">查看中国大学 MOOC 原课程 ↗</a></div>
          <div className="course-chapter-grid" role="tablist" aria-label="第二至第七章实训">
            {courseChapters.map((chapter, index) => {
              const done = chapter.topics.filter((topic) => completedCourseTopics.includes(topic.id)).length;
              return <button type="button" role="tab" aria-selected={index === activeCourseChapter} className={index === activeCourseChapter ? "active" : ""} key={chapter.number} onClick={() => setActiveCourseChapter(index)}><span>第 {chapter.number} 章{done > 0 ? ` · 已完成 ${done}/${chapter.topics.length}` : ""}</span><strong>{chapter.title}</strong><small>{chapter.topics.length} 个练习 · {chapter.outcome}</small><i aria-hidden="true">→</i></button>;
            })}
          </div>
          <div className="course-chapter-heading"><div><h3>第 {courseChapter.number} 章 · {courseChapter.title}</h3><p>本章成果：{courseChapter.outcome}</p><small>{courseChapter.caution}</small></div><a href={`/workbench?course=${courseChapter.number}`}>进入第 {courseChapter.number} 章实训记录 →</a></div>
          <div className="course-topic-list">
            {courseChapter.topics.map((topic) => <article key={topic.id}><div className="course-topic-title"><span>{topic.id}</span><h4>{topic.title}</h4><label><input type="checkbox" checked={completedCourseTopics.includes(topic.id)} onChange={() => toggleCourseTopic(topic.id)} /> 已完成</label></div><p><strong>知识要点</strong>{topic.point}</p><p><strong>动手任务</strong>{topic.task}</p></article>)}
          </div>
          <div className="course-source"><span>本章官方延伸</span><a href={courseChapter.source.url} target="_blank" rel="noreferrer">{courseChapter.source.title} ↗</a></div>
        </div>
      </section>

      <div className="learn-group-band" id="practice">
        <div className="content-width">
          <span>02</span>
          <div><p className="eyebrow">GROUP 02 · PRACTICE</p><h2>实践训练</h2></div>
          <p>专项咨询与节能实践、企业核算实训和能力自检放在同一组，学完就动手做。</p>
        </div>
      </div>

      <section className="page-section special-section" id="special">
        <div className="content-width">
          <div className="section-heading special-heading">
            <div>
              <p className="eyebrow">SPECIAL PRACTICE TRACKS</p>
              <h2>专项咨询与节能实践</h2>
              <p>每个专题按“知识、操作、成果”学习三天。完成后，把成果直接填进配套模板。</p>
            </div>
            <div className="special-progress">
              <strong>{progress.completedSpecialLessons.length}</strong>
              <span>/ {specialLessonCount} 课已完成</span>
            </div>
          </div>
          <div className="special-tabs" role="tablist" aria-label="专项学习主题">
            {specialTopics.map((topic, index) => (
              <button
                type="button"
                role="tab"
                aria-selected={activeSpecialTopic === index}
                className={activeSpecialTopic === index ? "active" : ""}
                key={topic.id}
                onClick={() => setActiveSpecialTopic(index)}
              >
                <strong>{topic.title}</strong>
                <span>{topic.subtitle}</span>
              </button>
            ))}
          </div>
          <div className="special-outcome"><span>完成成果</span><strong>{specialTopic.outcome}</strong></div>
          <div className="special-lessons">
            {specialTopic.lessons.map((item) => {
              const isCompleted = progress.completedSpecialLessons.includes(item.id);
              return (
                <article key={item.id} className={isCompleted ? "completed" : ""}>
                  <div className="special-lesson-title">
                    <span>第 {item.step} 天 · {item.duration}</span>
                    <strong>{item.title}</strong>
                  </div>
                  <div><span>要懂</span><p>{item.concept}</p></div>
                  <div><span>要做</span><p>{item.practice}</p></div>
                  <div className="deliverable"><span>交付成果</span><p>{item.deliverable}</p></div>
                  <small>自检：{item.selfCheck}</small>
                  <small>对应模板：{item.workbook}</small>
                  <footer>
                    <a href={item.resource.url} target="_blank" rel="noreferrer">官方资料 ↗</a>
                    <a href={`/practice?module=${specialPractice[specialTopic.id]}`}>进入实践工具 →</a>
                    <button type="button" onClick={() => toggleSpecialLesson(item.id)}>{isCompleted ? "已完成 ✓" : "标记完成"}</button>
                  </footer>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="page-section simulator-section" id="simulator">
        <div className="content-width">
          <div className="section-heading">
            <p className="eyebrow">ACCOUNTING PRACTICE</p>
            <h2>企业温室气体核算实训</h2>
            <p>教学案例用于理解公式和报告结构。正式核算时，请使用适用年度、地区和行业的官方因子。</p>
            <a className="learning-practice-link" href="/practice?module=enterprise">创建可保存的企业核算项目 →</a>
          </div>
          <div className="simulator-toolbar">
            <label>
              模拟主体
              <select value={industry} onChange={(event) => setIndustry(event.target.value)}>
              {industries.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
            <label className="switch-label">
              <input type="checkbox" checked={includeScope3} onChange={(event) => setIncludeScope3(event.target.checked)} />
              <span>核算范围三商务差旅</span>
            </label>
            <span className="method-status">范围二市场法：本期未核算</span>
          </div>

          <div className="simulator-grid">
            <div className="source-panel">
              {sourceDefinitions.map((source) => {
                const disabled = source.scope === 3 && !includeScope3;
                const issue = inventory.errors.find((item) => item.key === source.key);
                return (
                  <article className={`source-row ${disabled ? "disabled" : ""} ${issue ? "has-error" : ""}`} key={source.key}>
                    <div className="source-title">
                      <span>范围 {source.scope} · {source.category}</span>
                      <strong>{source.label}</strong>
                    </div>
                    <label>
                      活动数据
                      <input
                        value={inventoryInputs[source.key].value}
                        inputMode="decimal"
                        disabled={disabled}
                        aria-invalid={Boolean(issue)}
                        onChange={(event) => updateSource(source.key, { value: event.target.value })}
                      />
                    </label>
                    <label>
                      单位
                      <select disabled={disabled} value={inventoryInputs[source.key].unit} onChange={(event) => updateSource(source.key, { unit: event.target.value })}>
                        <option>{source.unit}</option><option>{source.alternateUnit}</option>
                      </select>
                    </label>
                    <label className="evidence-check">
                      <input type="checkbox" disabled={disabled} checked={inventoryInputs[source.key].evidence} onChange={(event) => updateSource(source.key, { evidence: event.target.checked })} />
                      已有凭证
                    </label>
                    <details>
                      <summary>因子与公式</summary>
                      <p>活动数据 × {source.factor} {source.factorUnit} ÷ 1000</p>
                      <small>{source.factorLabel}：{source.factorSource}</small>
                    </details>
                    {disabled ? <p className="row-status">本期未核算，不计为零</p> : null}
                    {issue ? <p className="field-error">{issue.message}</p> : null}
                  </article>
                );
              })}
            </div>

            <aside className="result-panel">
              <div className={`quality-status ${inventory.valid ? "valid" : "invalid"}`}>
                <span>{inventory.valid ? "数据校验通过" : `${inventory.errors.length} 项需要处理`}</span>
                <strong>{inventory.valid ? "可以生成教学报告" : "结果暂不发布"}</strong>
              </div>
              {inventory.errors.length > 0 ? (
                <ul className="issue-list">{inventory.errors.map((issue) => <li key={`${issue.key}-${issue.message}`}>{issue.message}</li>)}</ul>
              ) : null}
              {inventory.warnings.length > 0 ? (
                <ul className="warning-list">{inventory.warnings.map((warning) => <li key={`${warning.key}-${warning.message}`}>{warning.message}</li>)}</ul>
              ) : null}

              <div className="result-numbers">
                <div><span>范围一</span><strong>{formatEmission(inventory.scope1)}</strong></div>
                <div><span>范围二所在地法</span><strong>{formatEmission(inventory.scope2)}</strong></div>
                <div><span>范围三已核算</span><strong>{formatEmission(inventory.scope3)}</strong></div>
              </div>
              <div className="result-total"><span>报告总量</span><strong>{formatEmission(inventory.total)}</strong></div>

              {inventory.valid ? (
                <div className="emission-chart" aria-label="排放结构图">
                  <span style={{ width: `${((inventory.scope1 ?? 0) / totalForChart) * 100}%` }}>范围一</span>
                  <span style={{ width: `${((inventory.scope2 ?? 0) / totalForChart) * 100}%` }}>范围二</span>
                  {includeScope3 ? <span style={{ width: `${((inventory.scope3 ?? 0) / totalForChart) * 100}%` }}>三</span> : null}
                </div>
              ) : null}

              <div className="report-draft">
                <div><span>自动报告摘要</span><button type="button" className="text-button" disabled={!inventory.valid} onClick={copyReport}>{copyStatus}</button></div>
                <p>{reportSummary}</p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="page-section skill-section" id="skills">
        <div className="content-width skill-layout">
          <div className="section-heading">
            <p className="eyebrow">PRACTICE CHECKLIST</p>
            <h2>最终目标不是“看完”，而是能独立复算</h2>
            <p>能力清单也保存在当前浏览器中。全部完成后，就可以使用模板做一次自己的迷你盘查。</p>
            <div className="skill-score"><strong>{progress.completedSkills.length}</strong><span>/ {competencyChecklist.length} 项能力</span></div>
          </div>
          <div className="skill-checklist">
            {competencyChecklist.map((skill) => (
              <label key={skill} className={progress.completedSkills.includes(skill) ? "checked" : ""}>
                <input type="checkbox" checked={progress.completedSkills.includes(skill)} onChange={() => toggleSkill(skill)} />
                <span>{skill}</span>
              </label>
            ))}
          </div>
        </div>
      </section>

      <div className="learn-group-band" id="kit">
        <div className="content-width">
          <span>03</span>
          <div><p className="eyebrow">GROUP 03 · KIT &amp; SOURCES</p><h2>模板与资料</h2></div>
          <p>Word / Excel / PPT 模板与官方行业资源放在同一组，学习和实务都用得上。</p>
        </div>
      </div>

      <section className="page-section template-section" id="templates">
        <div className="content-width">
          <div className="section-heading">
            <p className="eyebrow">YOUR TEMPLATE KIT</p>
            <h2>模板中心：边学边用同一套成果</h2>
            <p>建议顺序：先看 Word 流程，再用 Excel 核算，最后用 PPT 汇报。Excel 始终是唯一计算源。</p>
          </div>
          <div className="template-grid">
            {templates.map((template, index) => (
              <article key={template.kind}>
                <span>{String(index + 1).padStart(2, "0")} · {template.kind}</span>
                <h3>{template.title}</h3>
                <p>{template.detail}</p>
                <small>{template.use}</small>
                <a href={template.href} download>下载 {template.kind} 模板 ↓</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="page-section resource-section" id="resources">
        <div className="content-width">
          <div className="section-heading resource-heading">
            <div>
              <p className="eyebrow">VERIFIED LEARNING SOURCES</p>
              <h2>行业资源库</h2>
              <p>优先采用官方政策、标准机构、国际方法学和企业官网。每条资源都说明应该学什么。</p>
            </div>
            <div className="verification-badge"><span>最近核验</span><strong>{resourceVerifiedOn}</strong><small>每周一继续检测</small></div>
          </div>
          <div className="resource-tabs" role="tablist" aria-label="资源分类">
            {resourceGroups.map((group, index) => (
              <button type="button" role="tab" aria-selected={activeResourceGroup === index} className={activeResourceGroup === index ? "active" : ""} key={group.category} onClick={() => setActiveResourceGroup(index)}>
                {group.category}
              </button>
            ))}
          </div>
          <div className="resource-list">
            {resourceGroups[activeResourceGroup].links.map((link) => (
              <a key={link.url} href={link.url} target="_blank" rel="noreferrer">
                <div className="resource-meta"><span>{link.type}</span><small>{link.source}</small></div>
                <strong>{link.title}</strong>
                <p>{link.summary}</p>
                <small>建议阅读：{link.read}</small>
                <footer><span>核验 {link.verifiedOn}</span><b>打开官网 ↗</b></footer>
              </a>
            ))}
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="content-width">
          <strong>双碳每日学习工作台</strong>
          <p>公开网页，无需 ChatGPT 登录。学习进度只保存在当前浏览器，不上传个人数据。</p>
          <a href="#today">回到今日学习 ↑</a>
        </div>
      </footer>
    </main>
  );
}
