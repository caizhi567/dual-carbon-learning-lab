"use client";

import { useMemo, useState } from "react";
import { Check, CircleAlert, Database, FileText } from "lucide-react";
import { ccerStepForPath } from "@/src/ccer/field-manifest";
import { buildPddGenerationChecks, hasVerifiedExcelResults, type PddGenerationCheck } from "@/src/ccer/formal-export";
import { buildPddRenderContext, type PddRenderValue } from "@/src/ccer/pdd-render-context";
import wordTemplateMap from "@/src/ccer/word-template-map.json";
import type { CarbonProject } from "@/src/types/project";

const chapters = [
  "项目概述", "方法学及适用条件", "项目边界", "项目计入期和寿命期", "碳库和温室气体排放源",
  "基准线情景", "额外性", "碳层划分", "碳储量变化与减排量计算", "项目减排量预测",
  "监测计划", "抽样设计", "不确定性和保守性", "非持久性风险", "激光雷达监测（可选）",
  "数据质量控制与归档", "项目审定关注要点", "项目核查关注要点", "权属与减排权益", "项目附件清单",
] as const;

const repeatChapter: Record<string, number> = {
  "ccer.repeat.participants": 1,
  "ccer.repeat.subcompartments": 3,
  "ccer.repeat.subcompartments.stratification": 8,
  "ccer.repeat.annualResults": 9,
  "ccer.repeat.tenureRecords": 19,
  "ccer.repeat.attachments": 20,
};

export function CcerPddPreview({ project, onLocate }: { project: CarbonProject; onLocate: (path: string) => void }) {
  const [chapter, setChapter] = useState(1);
  const context = useMemo(() => buildPddRenderContext(project), [project]);
  const checks = useMemo(() => buildPddGenerationChecks(project), [project]);
  const fields = wordTemplateMap.controls
    .filter((control) => control.category !== "repeatField" && control.category !== "repeatGroup" && controlChapter(control.location, control.tag) === chapter)
    .map((control) => ({ label: control.location, tag: control.tag, value: context.values[control.tag] }));
  const groups = Object.entries(context.repeatGroups).filter(([tag]) => repeatChapter[tag] === chapter);
  const chapterChecks = checks.filter((check) => chapterForCheck(check) === chapter);
  const verifiedExcel = hasVerifiedExcelResults(project);

  return <div className="pdd-preview-shell">
    <aside className="pdd-chapter-tree"><span>PDD 章节</span>{chapters.map((title, index) => <button key={title} className={chapter === index + 1 ? "active" : ""} onClick={() => setChapter(index + 1)}><b>{String(index + 1).padStart(2, "0")}</b><span>{title}</span></button>)}</aside>
    <section className="pdd-chapter-preview">
      <header><div><span>第 {chapter} 章</span><h2>{chapters[chapter - 1]}</h2></div><span className={verifiedExcel ? "pdd-status verified" : "pdd-status pending"}>{verifiedExcel ? <Check /> : <CircleAlert />}{verifiedExcel ? "已核实计算结果" : "计算结果未核实"}</span></header>
      <div className="pdd-field-list">
        {fields.map((field) => <PddField key={field.tag} label={field.label} tag={field.tag} value={field.value} />)}
        {groups.map(([tag, group]) => <div className="pdd-repeat-preview" key={tag}><div><FileText /><strong>{repeatLabel(tag)}</strong><span>{group.rows.length} 条记录</span></div>{group.rows.slice(0, 5).map((row, index) => <div className="pdd-repeat-row" key={index}>{Object.entries(row).map(([fieldTag, value]) => <PddField key={fieldTag} label={fieldTag.replace(/^ccer\./, "")} tag={fieldTag} value={value} compact />)}</div>)}{group.rows.length > 5 && <small>其余 {group.rows.length - 5} 条将在 Word 中继续展开。</small>}</div>)}
        {!fields.length && !groups.length && <div className="pdd-empty-chapter">本章当前没有可自动填充字段；Word 中保留的方法学正文、公式和人工复核项仍会原样保留。</div>}
      </div>
      {chapterChecks.length > 0 && <div className="pdd-chapter-checks"><strong>本章检查</strong>{chapterChecks.map((check) => <button key={check.id} className={check.level} disabled={!isLocatable(check.path)} onClick={() => check.path && onLocate(check.path)}><CircleAlert /><span>{check.message}</span>{isLocatable(check.path) && <b>定位</b>}</button>)}</div>}
      <footer><Database />网页预览与 Word 共用同一个 PddRenderContext；缺失值显示为“【待填写】”，示例值显示为“【示例填写】”。</footer>
    </section>
  </div>;
}

function PddField({ label, tag, value, compact = false }: { label: string; tag: string; value: PddRenderValue; compact?: boolean }) {
  const state = value.missing ? "missing" : value.example ? "example" : value.verification === "verified" ? "verified" : "review";
  const stateLabel = ({ missing: "缺失", example: "示例", verified: "已核实", review: "待复核" } as const)[state];
  const source = value.source ? [value.source.document, value.source.sheet, value.source.cell].filter(Boolean).join(" · ") : "网站项目数据";
  return <div className={`pdd-field ${compact ? "compact" : ""}`}><div><strong>{label}</strong><code>{tag}</code></div><p>{value.text}</p><span className={state}>{stateLabel}</span><small>{source}</small></div>;
}

function controlChapter(location: string, tag: string): number {
  if (tag.endsWith(".cover") || tag.startsWith("ccer.compilation.")) return 1;
  return Number(/^([0-9]+)/.exec(location)?.[1] || 1);
}

function chapterForCheck(check: PddGenerationCheck): number {
  const path = check.path || "";
  if (path.includes("tenure")) return 19;
  if (path.includes("attachments")) return 20;
  if (path.includes("subcompartments")) return 3;
  if (path.includes("baseline")) return 6;
  if (path.includes("additionality")) return 7;
  if (path.includes("monitoring") || path.includes("plots") || path.includes("trees")) return 11;
  if (path.includes("excel") || path.includes("annualResults")) return 9;
  if (path.includes("timeline")) return 4;
  if (path.includes("methodology")) return 2;
  if (path.includes("location")) return 3;
  return 1;
}

function repeatLabel(tag: string): string {
  return ({
    "ccer.repeat.participants": "项目参与方",
    "ccer.repeat.subcompartments": "项目地块与小班",
    "ccer.repeat.subcompartments.stratification": "碳层划分",
    "ccer.repeat.annualResults": "年度减排结果",
    "ccer.repeat.tenureRecords": "土地权属记录",
    "ccer.repeat.attachments": "项目附件",
  } as Record<string, string>)[tag] || tag;
}

function isLocatable(path?: string): boolean {
  return Boolean(path && ccerStepForPath(path));
}
