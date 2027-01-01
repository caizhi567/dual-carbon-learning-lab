"use client";

import type { CarbonProject } from "@/src/types/project";
import { calculateCets, fmt } from "@/src/cets/calc";
import { cetsGuide } from "@/src/cets/factors";
import { cetsProfileRows, cetsQualityNarrative, cetsReportTables, cetsSources } from "@/src/cets/report";
import { cetsReportTitle } from "@/src/cets/docx";

/** 报告预览（HTML，用于网页预览与 PDF 导出 #report-document） */
export function CetsReportDocument({ project }: { project: CarbonProject }) {
  const data = project.cets;
  if (!data) return null;
  const calc = calculateCets(data);
  const guide = cetsGuide(data.industry);
  const profile = cetsProfileRows(project, data);
  const tables = cetsReportTables(project, data, calc);
  const sources = cetsSources(data);
  const quality = cetsQualityNarrative(data);

  if (!guide || calc.verdict.status !== "in") {
    return (
      <article className="report-paper cets-report-paper" id="report-document">
        <div className="report-cover">
          <span className="report-brand">CARBON REPORT STUDIO · 全国碳市场</span>
          <div className="report-rule" />
          <h1>暂不出具排放报告</h1>
          <p className="report-subtitle">{calc.verdict.label === "未纳入" ? "企业未纳入全国碳市场配额履约管理范围（先空着）" : "请先完成行业选择、范围确认与年度直接排放量判定"}</p>
          <div className="report-callout">{calc.verdict.reason}</div>
        </div>
      </article>
    );
  }

  return (
    <article className="report-paper cets-report-paper" id="report-document">
      <div className="report-cover">
        <span className="report-brand">CARBON REPORT STUDIO · 全国碳排放权交易市场</span>
        <div className="report-rule" />
        <h1>{cetsReportTitle(data)}</h1>
        <p className="report-subtitle">{project.info.client || project.info.name}</p>
        <div className="report-meta">
          <div><dt>报告主体</dt><dd>{project.info.client || "【待填写】"}</dd></div>
          <div><dt>报告年度</dt><dd>{project.info.year || "—"} 年</dd></div>
          <div><dt>编制单位 / 人</dt><dd>{project.report.compiler || "【待填写】"}</dd></div>
          <div><dt>编制日期</dt><dd>{project.report.date || "【待填写】"}</dd></div>
          <div><dt>核算依据</dt><dd>{guide.guidelineTitle}（{guide.guidelineCode}）</dd></div>
          <div><dt>纳入门槛</dt><dd>年度直接排放量 ≥ 2.6 万 tCO₂e</dd></div>
        </div>
      </div>

      <section className="report-section">
        <header><span>01</span><h2>报告主体基本信息</h2></header>
        <table className="report-table"><tbody>{profile.map(([k, v]) => <tr key={k}><th style={{ width: "26%" }}>{k}</th><td>{v}</td></tr>)}</tbody></table>
        <div className="report-callout"><strong>纳入判定：{calc.verdict.label}。</strong>{calc.verdict.reason}</div>
      </section>

      <section className="report-section">
        <header><span>02</span><h2>核算边界与排放源</h2></header>
        <p>{guide.boundary}</p>
        <table className="report-table">
          <thead><tr><th>排放源</th><th>核算内容</th><th>温室气体</th><th>指南依据</th></tr></thead>
          <tbody>{guide.sources.map((source) => <tr key={source.name}><td>{source.name}</td><td>{source.desc}</td><td>{source.gas}</td><td>{source.basis}</td></tr>)}</tbody>
        </table>
        <p>{guide.applyNote}</p>
      </section>

      <section className="report-section">
        <header><span>03</span><h2>核算方法</h2></header>
        <div className="report-callout">{guide.formula}</div>
        {guide.steps.map((step, index) => (
          <div key={step.title} className="cets-report-step">
            <h3>{index + 1}. {step.title}</h3>
            <ul>{step.points.map((point) => <li key={point}>{point}</li>)}</ul>
          </div>
        ))}
      </section>

      <section className="report-section">
        <header><span>04</span><h2>排放量计算过程与结果</h2></header>
        <table className="report-table">
          <thead><tr><th>项目</th><th>计算公式</th><th>结果</th><th>单位</th></tr></thead>
          <tbody>{calc.audits.map((line, index) => <tr key={`${line.label}-${index}`}><td>{line.label}</td><td>{line.formula}</td><td>{fmt(line.result, 4)}</td><td>{line.unit}</td></tr>)}</tbody>
        </table>
        <div className="report-kpis cets-report-kpis">
          <div><span>{calc.totalLabel}</span><strong>{fmt(calc.total, 2)} tCO₂e</strong></div>
          {calc.metrics.slice(1, 5).map((metric) => <div key={metric.label}><span>{metric.label}</span><strong>{metric.value}</strong></div>)}
        </div>
        {calc.warnings.length > 0 && <div className="report-callout"><strong>待复核事项：</strong>{calc.warnings.slice(0, 6).join("；")}</div>}
      </section>

      <section className="report-section">
        <header><span>05</span><h2>数据质量控制</h2></header>
        <p><strong>数据质量控制方案：</strong>{quality.dqPlan}</p>
        <p><strong>计量与检测说明：</strong>{quality.meterNote}</p>
        <p><strong>证据与台账说明：</strong>{quality.evidenceNote}</p>
        <p><strong>内部复核：</strong>{data.quality.reviewer || "【待填写】"} · {data.quality.reviewDate || "【待填写】"}</p>
      </section>

      <section className="report-section">
        <header><span>06</span><h2>报告附表</h2></header>
        <p><strong>报告格式依据：</strong>{guide.reportAppendix}（共 {guide.reportTables.length} 张附表）</p>
        <p className="cets-report-note">附表目录：{guide.reportTables.join("；")}</p>
        {tables.map((item) => (
          <div key={item.id} className="cets-report-table-block">
            <h3>{item.title}</h3>
            <table className="report-table">
              <thead><tr>{item.columns.map((col) => <th key={col}>{col}</th>)}</tr></thead>
              <tbody>
                {(item.rows.length ? item.rows : [item.columns.map(() => "【待填写】")]).map((row, index) => (
                  <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>
                ))}
              </tbody>
            </table>
            {item.note && <p className="cets-report-note">注：{item.note}</p>}
          </div>
        ))}
      </section>

      <section className="report-section">
        <header><span>07</span><h2>声明</h2></header>
        <p>本单位对本报告的真实性、完整性、准确性负责。如本报告中的信息及支撑材料与实际情况不符，本单位愿承担相应的法律责任，并承担由此产生的一切后果。</p>
        <p>特此声明。</p>
        <p>法定代表人（或授权代表）：【待填写】　报告主体（盖章）：{project.info.client || "【待填写】"}　日期：{project.report.date || "【待填写】"}</p>
      </section>

      {project.report.customConclusion?.trim() && (
        <section className="report-section">
          <header><span>08</span><h2>编制结论</h2></header>
          <p>{project.report.customConclusion}</p>
        </section>
      )}

      <section className="report-section">
        <header><span>{project.report.customConclusion?.trim() ? "09" : "08"}</span><h2>编制依据与资料清单</h2></header>
        {sources.map((source) => <p key={source.url + source.name}><strong>{source.name}</strong>{source.code ? `（${source.code}）` : ""}{source.date ? `，${source.date}` : ""}</p>)}
        <ul className="cets-report-checklist">{guide.checklist.map((item) => <li key={item}>□ {item}</li>)}</ul>
        <div className="report-footer">本报告由 Carbon Report Studio 根据企业录入的活动数据、缺省因子与官方指南自动生成，不构成第三方核查结论；正式报送前应完成数据核实、内部复核与必要的第三方核查。报告主体（盖章）：{project.info.client || "【待填写】"}</div>
      </section>
    </article>
  );
}
