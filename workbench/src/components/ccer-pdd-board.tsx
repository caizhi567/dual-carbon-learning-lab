"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Download, FileText, RotateCcw } from "lucide-react";
import { buildTemplatePddDocx } from "@/src/ccer/pdd-template-docx";
import { templateItemCount, type PddTemplate, type PddTemplateGroup } from "@/src/ccer/pdd-templates";
import { download, safeName } from "@/src/reports/data-exchange";

type Draft = { projectName: string; values: Record<string, string> };

function initialDraft(defaultName: string): Draft {
  const name = defaultName.trim();
  return { projectName: name, values: name ? { "cover-name": name } : {} };
}

function loadDraft(storageKey: string, defaultName: string): Draft {
  const base = initialDraft(defaultName);
  if (typeof window === "undefined") return base;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Draft>;
    return {
      projectName: typeof parsed.projectName === "string" ? parsed.projectName : base.projectName,
      values: { ...base.values, ...(parsed.values ?? {}) },
    };
  } catch {
    return base;
  }
}

function filledGroup(group: PddTemplateGroup, values: Record<string, string>): { done: number; total: number } {
  const fields = group.coverFields ?? [];
  const total = fields.length + group.sections.length;
  const done = fields.filter((field) => Boolean(values[field.id]?.trim())).length
    + group.sections.filter((section) => Boolean(values[section.id]?.trim())).length;
  return { done, total };
}

/**
 * 通用 PDD 编制台：按生态环境部附 3（避免、减少排放类）或附 4（林业和其他碳汇类型）
 * 项目设计文件模板逐组逐节填写，草稿自动保存在当前浏览器，可导出 Word 草稿。
 */
export function CcerPddBoard({ template, defaultProjectName = "", storageKey }: {
  template: PddTemplate;
  defaultProjectName?: string;
  storageKey: string;
}) {
  const [draft, setDraft] = useState<Draft>(() => loadDraft(storageKey, defaultProjectName));
  const [groupIndex, setGroupIndex] = useState(0);
  const [message, setMessage] = useState("草稿会按模板逐节自动保存在当前浏览器，可随时导出 Word 草稿。");
  const [exporting, setExporting] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    try { window.localStorage.setItem(storageKey, JSON.stringify(draft)); } catch { /* 浏览器禁用本地存储时仍可在当前会话使用 */ }
  }, [draft, storageKey]);

  const groups = template.groups;
  const safeIndex = Math.min(groups.length - 1, Math.max(0, groupIndex));
  const group = groups[safeIndex];
  const stats = useMemo(() => groups.map((item) => filledGroup(item, draft.values)), [groups, draft.values]);
  const done = stats.reduce((sum, item) => sum + item.done, 0);
  const total = templateItemCount(template);
  const percent = total ? Math.round((done / total) * 100) : 0;
  const projectName = draft.projectName.trim() || defaultProjectName.trim();

  const setValue = (id: string, value: string) => setDraft((prev) => ({ ...prev, values: { ...prev.values, [id]: value } }));

  async function exportDocx() {
    setExporting(true);
    try {
      const blob = await buildTemplatePddDocx(template, projectName, draft.values);
      download(blob, `${safeName(projectName || `${template.label}项目`)}_PDD草稿.docx`);
      setMessage("已导出 Word 草稿：未填写章节标记为【待填写】，填写说明一并保留在文档中。");
    } catch {
      setMessage("导出失败，请重试。");
    } finally {
      setExporting(false);
    }
  }

  function resetDraft() {
    setDraft(initialDraft(defaultProjectName));
    setGroupIndex(0);
    setResetOpen(false);
    setMessage("已清空当前模板草稿，可重新开始填写。");
  }

  return <div className="ccer-genpdd">
    <div className="ccer-genpdd-meta">
      <div className="ccer-genpdd-tags">
        <span className="ccer-genpdd-tag strong">{template.annex} · {template.label}</span>
        <span className="ccer-genpdd-tag">生态环境部 PDD 模板</span>
        <span className="ccer-genpdd-tag">{groups.length} 个部分 · {total} 项</span>
      </div>
      <div className="ccer-genpdd-progress" aria-label={`PDD 已填 ${done}/${total} 项`}>
        <div className="ccer-genpdd-bar"><span style={{ width: `${percent}%` }} /></div>
        <small>已填 {done}/{total} 项 · {percent}%</small>
      </div>
    </div>

    <details className="ccer-genpdd-about">
      <summary>模板说明与适用领域</summary>
      <p>{template.summary}</p>
      <p>模板出处：{template.source}。本页填写说明依据官方模板原文整理，条款、公式与参数以生态环境部发布的模板和方法学原文为准。</p>
    </details>

    <div className="ccer-pdd-toolbar">
      <div>
        <span className="ccer-pdd-toolbar-label">项目名称</span>
        <input
          className="ccer-genpdd-name"
          value={draft.projectName || defaultProjectName}
          onChange={(event) => setDraft((prev) => ({ ...prev, projectName: event.target.value }))}
          placeholder="用于导出文件名与 PDD 标题"
          aria-label="项目名称"
        />
      </div>
      <div>
        <button type="button" className="primary-button small" disabled={exporting} onClick={() => void exportDocx()}>
          <Download size={14} /> {exporting ? "正在生成…" : "导出 PDD 草稿 Word"}
        </button>
        {!resetOpen
          ? <button type="button" className="ghost-button small" onClick={() => setResetOpen(true)}><RotateCcw size={14} /> 清空重填</button>
          : <span className="ccer-genpdd-confirm">
            <span>确认清空本模板草稿？</span>
            <button type="button" className="ghost-button small danger" onClick={resetDraft}>确认清空</button>
            <button type="button" className="ghost-button small" onClick={() => setResetOpen(false)}>取消</button>
          </span>}
      </div>
    </div>
    <p className="ccer-pdd-status" role="status">{message}</p>

    <nav className="ccer-pdd-stepnav" aria-label={`${template.annex} 模板章节`}>
      {groups.map((item, index) => <button
        key={item.id}
        type="button"
        className={index === safeIndex ? "active" : ""}
        onClick={() => setGroupIndex(index)}
      >
        <b>{index + 1}</b>{item.short}
        <em>{stats[index].done}/{stats[index].total}</em>
      </button>)}
    </nav>

    {group.id === "cover"
      ? <div className="ccer-genpdd-cover">
        {(group.coverFields ?? []).map((field) => {
          const value = draft.values[field.id] ?? "";
          return <label key={field.id} className={field.wide ? "wide" : ""}>
            <span>{field.label}{value.trim() && <i className="ccer-genpdd-ok"><Check size={11} /> 已填</i>}</span>
            <input
              value={value}
              onChange={(event) => setValue(field.id, event.target.value)}
              placeholder={field.placeholder}
            />
          </label>;
        })}
      </div>
      : <div className="ccer-genpdd-sections">
        {group.sections.map((section) => {
          const value = draft.values[section.id] ?? "";
          const filled = Boolean(value.trim());
          return <article key={section.id} className={`ccer-genpdd-sec ${filled ? "filled" : ""}`}>
            <header>
              <div>
                <code>{section.code}</code>
                <strong>{section.title}</strong>
              </div>
              <span className={`ccer-genpdd-state ${filled ? "done" : ""}`}>{filled ? <><Check size={12} /> 已填</> : "待填"}</span>
            </header>
            <p className="ccer-genpdd-prompt">{section.prompt}</p>
            <textarea
              rows={section.rows ?? 4}
              value={value}
              onChange={(event) => setValue(section.id, event.target.value)}
              placeholder={section.placeholder ?? "请按上方填写说明逐项填写，写清事实、数据来源与证据材料……"}
              aria-label={`${section.code} ${section.title}`}
            />
          </article>;
        })}
      </div>}

    <div className="ccer-genpdd-foot">
      <button type="button" className="ghost-button small" disabled={safeIndex === 0} onClick={() => setGroupIndex(Math.max(0, safeIndex - 1))}>
        <ChevronLeft size={14} /> 上一部分：{groups[Math.max(0, safeIndex - 1)].short}
      </button>
      <span><FileText size={13} /> {template.annex} · {group.title}</span>
      {safeIndex < groups.length - 1
        ? <button type="button" className="primary-button small" onClick={() => setGroupIndex(Math.min(groups.length - 1, safeIndex + 1))}>
            下一部分：{groups[safeIndex + 1].short} <ChevronRight size={14} />
          </button>
        : <button type="button" className="primary-button small" disabled={exporting} onClick={() => void exportDocx()}>
            <Download size={14} /> 导出 PDD 草稿 Word
          </button>}
    </div>
  </div>;
}
