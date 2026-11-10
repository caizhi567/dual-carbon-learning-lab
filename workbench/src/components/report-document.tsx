"use client";

import { calculateEmissions, calculateProduct } from "@/src/calculation/emission";
import { calculateForestry } from "@/src/calculation/forestry";
import { buildNarrative } from "@/src/reports/narrative";
import { evidenceRows } from "@/src/reports/evidence";
import { validateProject } from "@/src/validation/project";
import type { CarbonProject } from "@/src/types/project";

const fmt = (value: number, digits = 2) => new Intl.NumberFormat("zh-CN", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);

export function ReportDocument({ project }: { project: CarbonProject }) {
  const issues = validateProject(project);
  const warnings = issues.filter((issue) => issue.severity !== "info");
  const narrative = buildNarrative(project);

  return (
    <article id="report-document" className="report-paper">
      <section className="report-cover">
        <div className="report-brand">CARBON REPORT STUDIO</div>
        <div className="report-rule" />
        <h1>{project.report.title}</h1>
        <p className="report-subtitle">{project.info.name}</p>
        <dl className="report-meta">
          <div><dt>委托单位</dt><dd>{project.report.client || project.info.client || "待填写"}</dd></div>
          <div><dt>编制单位 / 人</dt><dd>{project.report.compiler || "待填写"}</dd></div>
          <div><dt>报告日期</dt><dd>{project.report.date || "待填写"}</dd></div>
          <div><dt>报告状态</dt><dd>{project.isDemo ? "演示报告 · 参数待核实" : "项目报告"}</dd></div>
        </dl>
      </section>

      <ReportSection number="01" title="项目概况">
        <table className="report-table"><tbody>
          <tr><th>项目名称</th><td>{project.info.name}</td><th>核算年度</th><td>{project.info.year}</td></tr>
          <tr><th>委托单位</th><td>{project.info.client || "待填写"}</td><th>项目地点</th><td>{project.info.location || "待填写"}</td></tr>
          <tr><th>边界说明</th><td colSpan={3}>{project.info.boundary || "待填写"}</td></tr>
        </tbody></table>
      </ReportSection>

      <ReportSection number="02" title="核算结果">
        <ResultBlock project={project} />
      </ReportSection>

      <ReportSection number="03" title="结果分析">
        {narrative.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        {project.report.customConclusion && <div className="report-callout"><strong>编制结论：</strong>{project.report.customConclusion}</div>}
      </ReportSection>

      <ReportSection number="04" title="数据与方法说明">
        <p>本报告由本地浏览器中的 Carbon Report Studio 根据项目录入数据自动计算生成。所有计算均保留活动数据、因子、单位和公式审计信息。</p>
        <p>“演示”或“未核实”的排放因子、树种参数和方法学配置不得直接作为正式审定、认证或披露依据。</p>
        {evidenceRows(project).length > 0 && <><h3>数据与证据索引</h3><table className="report-table"><thead><tr><th>数据项</th><th>凭证编号</th><th>因子来源</th><th>状态</th></tr></thead><tbody>{evidenceRows(project).map((row) => <tr key={row.id}><td>{row.label}</td><td>{row.evidence}</td><td>{row.source}</td><td>{row.state}</td></tr>)}</tbody></table></>}
      </ReportSection>

      <ReportSection number="05" title="风险与待办清单">
        {warnings.length ? (
          <ul className="report-risk-list">{warnings.map((issue) => <li key={issue.id}><span>{issue.severity === "error" ? "必须处理" : "建议复核"}</span>{issue.message}</li>)}</ul>
        ) : <p>当前必填项完整，未发现阻断性问题。正式出具前仍建议由项目负责人复核原始凭证、边界和参数来源。</p>}
      </ReportSection>

      <footer className="report-footer">Carbon Report Studio · 本地生成 · {project.report.date}</footer>
    </article>
  );
}

function ReportSection({ number, title, children }: { number: string; title: string; children: React.ReactNode }) {
  return <section className="report-section"><header><span>{number}</span><h2>{title}</h2></header>{children}</section>;
}

function ResultBlock({ project }: { project: CarbonProject }) {
  if (project.kind === "forestry") {
    const result = calculateForestry(project.forestry, project.forestrySettings);
    return <>
      <div className="report-kpis">
        <Kpi label="项目面积" value={`${fmt(result.totalAreaHa)} ha`} />
        <Kpi label="累计净碳汇" value={`${fmt(result.netTco2e)} tCO2e`} />
        <Kpi label="年均净碳汇" value={`${fmt(result.annualTco2e)} tCO2e/a`} />
      </div>
      <table className="report-table"><thead><tr><th>树种</th><th>净碳汇量（tCO2e）</th><th>占比</th></tr></thead><tbody>
        {result.bySpecies.map((row) => <tr key={row.name}><td>{row.name}</td><td>{fmt(row.value)}</td><td>{result.netTco2e ? fmt(row.value / result.netTco2e * 100, 1) : "0.0"}%</td></tr>)}
      </tbody></table>
    </>;
  }
  if (project.kind === "product") {
    const product = project.products[0];
    if (!product) return <p>尚未建立产品。</p>;
    const result = calculateProduct(product);
    return <>
      <div className="report-kpis"><Kpi label="生命周期总排放" value={`${fmt(result.total)} tCO2e`} /><Kpi label="单位产品碳足迹" value={result.perUnit === null ? "待补充产量" : `${fmt(result.perUnit, 4)} tCO2e/${product.outputUnit}`} /><Kpi label="功能单位" value={product.functionalUnit} /></div>
      <table className="report-table"><thead><tr><th>生命周期阶段</th><th>排放量（tCO2e）</th></tr></thead><tbody>{result.stages.map((row) => <tr key={row.name}><td>{row.name}</td><td>{fmt(row.value)}</td></tr>)}</tbody></table>
    </>;
  }
  const result = calculateEmissions(project.activities);
  return <>
    <div className="report-kpis"><Kpi label="排放总量" value={`${fmt(result.total)} tCO2e`} /><Kpi label="Scope 1" value={`${fmt(result.byScope[1])} tCO2e`} /><Kpi label="Scope 2 + 3" value={`${fmt(result.byScope[2] + result.byScope[3])} tCO2e`} /></div>
    <table className="report-table"><thead><tr><th>排放范围</th><th>排放量（tCO2e）</th><th>占比</th></tr></thead><tbody>{([1, 2, 3] as const).map((scope) => <tr key={scope}><td>Scope {scope}</td><td>{fmt(result.byScope[scope])}</td><td>{result.total ? fmt(result.byScope[scope] / result.total * 100, 1) : "0.0"}%</td></tr>)}</tbody></table>
  </>;
}

function Kpi({ label, value }: { label: string; value: string }) {
  return <div><span>{label}</span><strong>{value}</strong></div>;
}
