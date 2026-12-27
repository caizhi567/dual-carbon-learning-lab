"use client";

import { useEffect, useState } from "react";
/* eslint-disable @next/next/no-html-link-for-pages */
import { ArrowRight, BookOpen, Calculator, FileText, FolderOpen, Leaf, Plus, Target } from "lucide-react";
import { lessons } from "../lib/learning-content";
import { moduleNames, parseProjects, PROJECT_STORAGE_KEY, type PracticeProject } from "../lib/practice";

const legacySections = new Set(["today", "roadmap", "special", "simulator", "templates", "resources", "skills"]);

export default function Home() {
  const [projects, setProjects] = useState<PracticeProject[]>([]);
  const [completed, setCompleted] = useState(0);

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (legacySections.has(hash)) {
      window.location.replace(`/learn#${hash}`);
      return;
    }
    const timer = window.setTimeout(() => {
      try {
        setProjects(parseProjects(window.localStorage.getItem(PROJECT_STORAGE_KEY)));
        const progress = JSON.parse(window.localStorage.getItem("dual-carbon-learning-progress-v1") ?? "{}");
        setCompleted(Array.isArray(progress.completedDays) ? progress.completedDays.length : 0);
      } catch { setProjects([]); }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const recentProjects = [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3);

  return (
    <main className="site-shell dashboard-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="双碳学习与实践平台首页"><span>DC</span><strong>双碳学习与实践平台</strong></a>
        <nav aria-label="主要功能"><a href="/" aria-current="page">首页</a><a href="/learn">学习中心</a><a href="/workbench">专业工作台</a><a href="/jump-plan">跳跃计划</a></nav>
        <div className="top-stats"><span>本机保存</span></div>
      </header>

      <div className="dashboard-content content-width">
        <div className="dashboard-title">
          <div><p className="eyebrow">LEARN · CALCULATE · DELIVER</p><h1>双碳学习与实践平台</h1><p>继续学习，或打开一个项目，把数据算清楚、把过程留完整。</p></div>
          <a className="primary-button" href="/workbench"><Plus size={18} /> 打开专业工作台</a>
        </div>

        <div className="dashboard-overview">
          <a href="/learn#today"><BookOpen size={22} /><span>学习进度</span><strong>{completed} / 30 天</strong><small>进入今日学习 <ArrowRight size={14} /></small></a>
          <a href="/workbench"><FolderOpen size={22} /><span>专项项目</span><strong>{projects.length} 个</strong><small>进入工作台 <ArrowRight size={14} /></small></a>
          <a href="/practice#toolbox"><Calculator size={22} /><span>常用工具</span><strong>即时试算</strong><small>打开计算工具箱 <ArrowRight size={14} /></small></a>
        </div>

        <section className="dashboard-section">
          <div className="dashboard-section-heading"><h2>从这里继续</h2></div>
          <div className="dashboard-entry-grid">
            <a href="/learn#roadmap"><BookOpen size={22} /><strong>学习中心</strong><p>课程学习（30 天课程、高校课程实训）、实践训练、模板与资料按类型归组。</p><span>继续学习 <ArrowRight size={16} /></span></a>
            <a href="/workbench"><Leaf size={22} /><strong>专业工作台</strong><p>组织核算、造林碳汇、零碳园区及专项项目。</p><span>打开工作台 <ArrowRight size={16} /></span></a>
            <a href="/learn#templates"><FileText size={22} /><strong>模板中心</strong><p>下载原有 Word、Excel、PPT 套件，配合项目报告使用。</p><span>查看模板 <ArrowRight size={16} /></span></a>
            <a href="/jump-plan"><Target size={22} /><strong>跳跃计划</strong><p>12 个月项目成果、月度评估与投递前复核。</p><span>查看计划 <ArrowRight size={16} /></span></a>
          </div>
        </section>

        <div className="dashboard-columns">
          <section className="dashboard-section">
            <div className="dashboard-section-heading"><h2>最近专项项目</h2><a href="/workbench">全部项目 <ArrowRight size={15} /></a></div>
            {recentProjects.length ? <div className="dashboard-projects">{recentProjects.map((project) => <a href={`/practice?project=${encodeURIComponent(project.id)}`} key={project.id}><span>{moduleNames[project.kind]}</span><strong>{project.name}</strong><small>更新于 {new Date(project.updatedAt).toLocaleDateString("zh-CN")}</small></a>)}</div> : <p className="dashboard-empty">还没有保存的实践项目。创建第一个项目后会显示在这里。</p>}
          </section>
          <section className="dashboard-section">
            <div className="dashboard-section-heading"><h2>近期学习与政策</h2><a href="/learn#resources">更多资源 <ArrowRight size={15} /></a></div>
            <div className="dashboard-news">
              <a href="/learn#today"><span>课程</span><strong>{lessons[0].title}</strong><small>从核算边界和数据凭证开始</small></a>
              <a href="https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202610/t20261010_1175960.html" target="_blank" rel="noreferrer"><span>官方方法学</span><strong>造林碳汇 CCER V02</strong><small>核对适用条件、权属和版本衔接</small></a>
              <a href="https://std.samr.gov.cn/gb/search/gbDetailed?id=oc44qyT6%2F%2BU%3D&amp;mode=p" target="_blank" rel="noreferrer"><span>国家标准</span><strong>GB/T 47443-2026</strong><small>温室气体声明核查与审定通用要求</small></a>
            </div>
          </section>
        </div>
      </div>
      <footer className="site-footer"><div className="content-width"><strong>双碳学习与实践平台</strong><p>公开网页，无需登录。学习与项目数据保存在当前浏览器；跨设备请导出备份。</p></div></footer>
    </main>
  );
}
