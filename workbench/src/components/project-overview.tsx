"use client";

import { useState } from "react";
import {
  ChevronRight, Database, FileBarChart, FileText, FolderOpen, Gauge, Home, Layers,
  MapPinned, ShieldCheck, Trash2, Trees,
} from "lucide-react";

type IconComponent = typeof Gauge;

export type OverviewIconKey = "emission" | "product" | "forestry" | "disclosure" | "cbam" | "park" | "regional";
export type OverviewSource = "store" | "practice" | "regional";
export type OverviewTone = "teal" | "blue" | "green";

export type OverviewItem = {
  id: string;
  name: string;
  meta: string;
  domain: number;
  icon: OverviewIconKey;
  source: OverviewSource;
  note?: string;
  noteTone?: "error" | "note";
  badge?: string;
  status?: string;
  updatedAt?: string;
  open: () => void;
  remove?: () => void;
};

export const overviewBusinesses: Array<{ index: number; title: string; short: string; note: string; tone: OverviewTone }> = [
  { index: 0, title: "01 碳资产管理", short: "01 碳资产管理", note: "CEA 配额资产 · CCER 减排资产", tone: "teal" },
  { index: 1, title: "02 CBAM 欧盟", short: "02 CBAM 欧盟", note: "出口产品嵌入排放测算", tone: "blue" },
  { index: 2, title: "03 ESG 信息披露", short: "03 ESG 信息披露", note: "披露草稿 · 关联核算与证据", tone: "blue" },
  { index: 3, title: "04 零碳园区", short: "04 零碳园区", note: "园区基线 · 减排方案测算", tone: "green" },
  { index: 4, title: "05 区域级别温室气体清单", short: "05 区域清单", note: "五大领域清单 · 关键类别分析", tone: "teal" },
];

const businessIcons: Record<number, IconComponent> = { 0: Database, 1: FileBarChart, 2: FileText, 3: Home, 4: MapPinned };
const itemIcons: Record<OverviewIconKey, IconComponent> = {
  emission: Gauge, product: FileBarChart, forestry: Trees, disclosure: FileText,
  cbam: FileBarChart, park: Home, regional: MapPinned,
};
const itemIconTone = (key: OverviewIconKey) => key === "product" || key === "cbam" ? "blue" : key === "park" ? "green" : key === "forestry" ? "forestry" : "";

export function ProjectOverview({ items, onGoDomain }: { items: OverviewItem[]; onGoDomain: (domain: number) => void }) {
  const [selected, setSelected] = useState<number | "all">("all");
  const sorted = [...items].sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  const visible = selected === "all" ? sorted : sorted.filter((item) => item.domain === selected);
  const current = selected === "all" ? null : overviewBusinesses.find((business) => business.index === selected) ?? null;
  const countOf = (index: number) => items.filter((item) => item.domain === index).length;

  return <section id="project-overview" className="dashboard-section po-section" aria-labelledby="project-overview-title">
    <div className="section-heading">
      <div><span className="eyebrow">PROJECT OVERVIEW</span><h2 id="project-overview-title">项目情况</h2></div>
      <p>五大业务界面创建的项目统一汇总在这里；左侧按业务目录切换，点项目直接打开继续。</p>
    </div>
    <div className="po-layout">
      <aside className="po-tree" aria-label="五大业务目录">
        <div className="po-tree-head"><FolderOpen size={15} /><span>业务目录</span><small>5 个业务</small></div>
        <button type="button" className={`po-folder po-folder-all${selected === "all" ? " active" : ""}`} aria-pressed={selected === "all"} onClick={() => setSelected("all")}>
          <span className="po-folder-icon"><Layers size={17} /></span>
          <span className="po-folder-text"><strong>全部项目</strong><small>五大业务统一查看</small></span>
          <em>{items.length}</em>
        </button>
        <div className="po-branch" aria-hidden="true" />
        {overviewBusinesses.map((business) => {
          const Icon = businessIcons[business.index];
          const active = selected === business.index;
          const count = countOf(business.index);
          return <button key={business.index} type="button" className={`po-folder${active ? " active" : ""}${count ? "" : " empty"}`} aria-pressed={active} onClick={() => setSelected(business.index)}>
            <span className={`po-folder-icon ${business.tone}`}><Icon size={17} /></span>
            <span className="po-folder-text"><strong>{business.title}</strong><small>{business.note}</small></span>
            <em>{count}</em>
          </button>;
        })}
        <p className="po-tree-foot">左侧目录就是五大业务界面；这里只汇总从这五个业务入口建立的项目，数据保存在当前浏览器。</p>
      </aside>
      <div className="po-main">
        <div className="po-main-head">
          <div>
            <span className="eyebrow">{current ? "BUSINESS FOLDER" : "ALL BUSINESSES"}</span>
            <h3>{current ? current.title : "全部项目"}</h3>
            <p>{current ? `${current.note}。点项目直接进入对应工作台继续填报。` : "五大业务统一目录；每条项目右侧都标注所属业务，也可以点左侧目录只看某一类。"}</p>
          </div>
          <span className="po-count"><ShieldCheck size={14} /> {current ? current.short : "五大业务"} · {visible.length} 个项目</span>
        </div>
        {visible.length > 0 ? <div className="po-list">
          {visible.map((item) => {
            const Icon = itemIcons[item.icon];
            const business = overviewBusinesses[item.domain];
            return <article key={`${item.source}-${item.id}`} className="po-item" role="button" tabIndex={0} onClick={item.open} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); item.open(); } }}>
              <span className={`project-icon ${itemIconTone(item.icon)}`}><Icon size={19} /></span>
              <div className="project-main">
                <strong>{item.name || "未命名项目"}{item.badge && <span className="demo-badge">{item.badge}</span>}</strong>
                <span>{item.meta}</span>
                {item.note && <small className={item.noteTone === "error" ? "project-review-error" : "project-review-note"}>{item.note}</small>}
              </div>
              <span className={`po-biz-tag ${business.tone}`} title={business.title}>{business.short}</span>
              {item.status && <span className="status-badge">{item.status}</span>}
              {item.remove && <button type="button" className="icon-button danger" title="删除项目" aria-label={`删除项目 ${item.name}`} onClick={(event) => { event.stopPropagation(); item.remove?.(); }}><Trash2 size={16} /></button>}
              <ChevronRight size={18} />
            </article>;
          })}
        </div> : <div className="po-empty">
          <FolderOpen size={34} />
          <strong>{current ? `「${current.title}」下还没有项目` : "还没有项目"}</strong>
          <p>{current ? "到上方对应的业务界面里新建或导入项目，建立后会立刻出现在这里。" : "在上方五大业务界面里新建项目后，会按业务自动归类到这里。"}</p>
          {current && <button type="button" className="ghost-button small" onClick={() => onGoDomain(current.index)}>去 {current.title} 新建 <ChevronRight size={15} /></button>}
        </div>}
      </div>
    </div>
  </section>;
}
