"use client";

import { useState, type ReactNode } from "react";
import { BookOpen, Check, CircleAlert, ExternalLink, Plus, Trash2 } from "lucide-react";
import { calculateEmissions, calculateProduct } from "@/src/calculation/emission";
import {
  CRADLE_TO_GRAVE_BOUNDARY, LCA_MODELING_URL, PRODUCT_BOUNDARY_LABELS,
  PRODUCT_STAGE_PRESETS, TEXTBOOK_EXAMPLE_BOUNDARY, blankProductActivity, blankProductStage,
  productProfile, textbookExampleProduct, type ProductBoundaryType,
} from "@/src/product/model";
import { buildProductReportData } from "@/src/product/report-data";
import { validateProject } from "@/src/validation/project";
import type { CarbonProject, ProductActivity, ProductModel } from "@/src/types/project";

type EditorProps = { project: CarbonProject; update: (fn: (p: CarbonProject) => CarbonProject) => void };

const fmt = (value: number, digits = 2) => new Intl.NumberFormat("zh-CN", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
const pct = (value: number) => `${fmt(value * 100, 1)}%`;

function Card({ title, note, action, children }: { title: string; note?: string; action?: ReactNode; children: ReactNode }) {
  return <section className="content-card"><header><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{action}</header>{children}</section>;
}
function Field({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return <label className={wide ? "field wide" : "field"}><span>{label}</span>{children}</label>;
}
function EmptyRows({ text }: { text: string }) {
  return <div className="empty-rows"><CircleAlert size={22} /><span>{text}</span></div>;
}

function hasProductData(product?: ProductModel) {
  return !!product && product.stages.some((stage) => stage.activities.some((row) => row.quantity > 0 || row.factor > 0 || (row.name.trim() !== "" && row.name !== "新活动")));
}

function loadTextbookExample(project: CarbonProject, update: EditorProps["update"]) {
  const product = project.products[0];
  if (hasProductData(product) && !window.confirm("载入教材示例会替换当前产品、生命周期阶段与活动数据。继续前可先导出 JSON 备份。")) return false;
  const example = textbookExampleProduct();
  update((current) => ({
    ...current,
    info: { ...current.info, boundary: TEXTBOOK_EXAMPLE_BOUNDARY },
    products: [example, ...current.products.slice(1)],
  }));
  return true;
}

export function ProductLcaBanner() {
  return <div className="product-lca-banner">
    <div>
      <strong>需要生命周期建模？</strong>
      <span>物料和工艺环节较多时，可先在在线 LCA 建模平台建立产品生命周期模型，再把各阶段活动数据与因子回填到本工作台。外部工具不会自动同步数据。</span>
    </div>
    <a className="ghost-button small" href={LCA_MODELING_URL} target="_blank" rel="noopener noreferrer">打开在线 LCA 建模平台 <ExternalLink size={14} /></a>
  </div>;
}

export function ProductStartGuide({ project, update }: EditorProps) {
  const [message, setMessage] = useState("");
  const steps = ["确定功能单位", "确定核算边界", "收集与分配数据", "计算 E = ΣQi×Ci", "结果解释与报告"];
  return <section className="content-card product-guide">
    <header><div><span className="eyebrow">PRODUCT CARBON FOOTPRINT · 教材流程</span><h2>按《碳资产管理》3.4 节流程开始</h2><p>按下方 5 步流程填写数值；可先载入教材示例走一遍，再替换为实际数据。</p></div></header>
    <div className="product-flow">{steps.map((label, index) => <div key={label}><span>{index + 1}</span><strong>{label}</strong></div>)}</div>
    <div className="product-guide-actions">
      <button type="button" className="primary-button small" onClick={() => { if (loadTextbookExample(project, update)) setMessage("已载入教材示例：电容器用压嵌绝缘套管（数值为教学示例，非教材原始数据，须核实替换）。"); }}><BookOpen size={15} /> 载入教材示例：电容器用压嵌绝缘套管</button>
      <a className="ghost-button small" href={LCA_MODELING_URL} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} /> 打开在线 LCA 建模平台</a>
    </div>
    {message && <p className="product-guide-msg" role="status">{message}</p>}
    <details className="flow-detail">
      <summary>查看教材案例与填写说明</summary>
      <p>教材案例为某企业生产的「电容器用压嵌绝缘套管」：功能单位 1 件，边界为摇篮到大门（原材料生产 → 原材料运输 → 产品生产）。</p>
      <p>教材表 3-40 只给出了汇总表结构（1 原材料生产 + 2 原材料运输 + 3 产品生产 = 总排放，单位产品碳排放 = 总排放 ÷ 产量），未给出具体数值；示例中的数值均为教学演示值，仅用于展示流程、公式与报告结构。</p>
    </details>
  </section>;
}

export function ProductBoundaryForm({ project, update }: EditorProps) {
  const product = project.products[0];
  if (!product) return <Card title="系统边界" note="请先在产品信息中创建产品。"><EmptyRows text="尚未建立产品。" /></Card>;
  const profile = productProfile(product);
  const setProduct = (patch: Partial<ProductModel>) => update((current) => ({
    ...current,
    products: current.products.map((item, index) => index === 0 ? { ...item, ...patch } : item),
  }));
  const setBoundaryText = (boundary: string) => update((current) => ({ ...current, info: { ...current.info, boundary } }));
  const changeBoundaryType = (type: ProductBoundaryType) => {
    setProduct({ boundaryType: type });
    if (!project.info.boundary.trim()) setBoundaryText(type === "cradle-to-gate" ? TEXTBOOK_EXAMPLE_BOUNDARY : CRADLE_TO_GRAVE_BOUNDARY);
  };
  return <div className="stack">
    <ProductLcaBanner />
    <div className="two-column product-boundary-grid">
      <Card title="系统边界与核算范围" note="对应教材流程第 2 步：确定边界（系统边界与时间边界）、取舍原则和分配方法。">
        <div className="form-grid">
          <Field label="边界类型">
            <select value={profile.boundaryType} onChange={(event) => changeBoundaryType(event.target.value as ProductBoundaryType)}>
              {(Object.keys(PRODUCT_BOUNDARY_LABELS) as ProductBoundaryType[]).map((key) => <option key={key} value={key}>{PRODUCT_BOUNDARY_LABELS[key]}</option>)}
            </select>
          </Field>
          <Field label="时间边界 / 核算期">
            <input value={profile.timeBoundary} onChange={(event) => setProduct({ timeBoundary: event.target.value })} placeholder="如：2025 年 1 月—12 月" />
          </Field>
          <Field label="系统边界说明" wide>
            <textarea rows={4} value={project.info.boundary} onChange={(event) => setBoundaryText(event.target.value)} placeholder="说明纳入的生命周期阶段、过程与排除项" />
          </Field>
          <Field label="取舍原则（Cut-off Rules）" wide>
            <textarea rows={3} value={profile.cutOffCriteria} onChange={(event) => setProduct({ cutOffCriteria: event.target.value })} />
          </Field>
          <Field label="分配方法">
            <input value={profile.allocationMethod} onChange={(event) => setProduct({ allocationMethod: event.target.value })} placeholder="优先避免分配；无法避免时按物理关系、经济价值或产量分配" />
          </Field>
          <Field label="建模工具 / 数据库">
            <input value={profile.modelingTool} onChange={(event) => setProduct({ modelingTool: event.target.value })} placeholder="如：在线 LCA 建模平台 / CLCD / Ecoinvent / 实测计算" />
          </Field>
          <Field label="数据来源与清单数据库" wide>
            <textarea rows={3} value={profile.dataSources} onChange={(event) => setProduct({ dataSources: event.target.value })} placeholder="说明初级数据（企业实测/台账）与次级数据（数据库、年份、地域、技术代表性）来源" />
          </Field>
          <Field label="排除项">
            <textarea rows={3} value={profile.exclusions} onChange={(event) => setProduct({ exclusions: event.target.value })} placeholder="写明未纳入的生命周期阶段、过程及理由" />
          </Field>
          <Field label="主要假设">
            <textarea rows={3} value={profile.assumptions} onChange={(event) => setProduct({ assumptions: event.target.value })} placeholder="如分配假设、替代数据假设、产量口径等" />
          </Field>
          <Field label="数据质量说明" wide>
            <textarea rows={2} value={profile.dataQualityNote} onChange={(event) => setProduct({ dataQualityNote: event.target.value })} placeholder="说明数据的代表性、完整性、准确性与一致性" />
          </Field>
          <Field label="不确定性说明" wide>
            <textarea rows={2} value={profile.uncertaintyNote} onChange={(event) => setProduct({ uncertaintyNote: event.target.value })} placeholder="说明参数（活动数据、排放因子）、场景和模型的不确定性来源，给出定量估计或定性判断；无法量化时说明原因" />
          </Field>
        </div>
      </Card>
      <div className="stack">
        <Card title="边界检查" note="报告出具前建议逐项确认。">
          <div className="check-list">{["边界类型与边界说明一致", "功能单位明确且可测量", "生命周期阶段无重大遗漏", "取舍原则、排除项及理由已记录", "分配方法与共生产品情况匹配"].map((item) => <div key={item}><span><Check size={15} /></span>{item}</div>)}</div>
        </Card>
        <Card title="教材要点" note="《碳资产管理》3.4.2、3.4.3">
          <details className="flow-detail">
            <summary>展开查看边界、取舍、分配与数据要点</summary>
            <div className="product-tips">
              <p><b>系统边界：</b>「摇篮到大门」（B2B）覆盖原材料提取、生产加工、包装到出厂；「摇篮到坟墓」还包含分销、使用、维护、回收与废弃处置。</p>
              <p><b>取舍原则：</b>单个材料或能量流不重要时可排除，但不得遗漏对总体结论有实质影响的排放，并说明排除原因与可能影响。</p>
              <p><b>分配：</b>优先避免分配；无法避免时按物理关系、经济价值或产量分配；再利用和再循环区分闭环与开环分配。</p>
              <p><b>数据：</b>尽量使用企业实测的初级数据；次级数据应说明数据库、年份、地域和技术代表性。</p>
              <p><b>不确定性：</b>与量化结果相关的参数可反映数值离散程度；应说明排放因子与活动数据等参数不确定性、使用与末期场景不确定性及模型不确定性，并说明可能离散的原因。</p>
            </div>
          </details>
        </Card>
      </div>
    </div>
  </div>;
}

export function ProductDataTable({ project, update }: EditorProps) {
  const [message, setMessage] = useState("");
  const product = project.products[0];
  if (!product) return <Card title="产品与功能单位" note="对应教材第 1 步：确定功能单位。"><EmptyRows text="尚未建立产品。" /></Card>;

  const calc = calculateProduct(product);
  const patchProduct = (mutator: (product: ProductModel) => ProductModel) => update((current) => ({
    ...current,
    products: current.products.map((item, index) => index === 0 ? mutator(item) : item),
  }));
  const patchStage = (stageIndex: number, patch: (stage: ProductModel["stages"][number]) => ProductModel["stages"][number]) => patchProduct((item) => ({
    ...item,
    stages: item.stages.map((stage, index) => index === stageIndex ? patch(stage) : stage),
  }));
  const patchActivity = (stageIndex: number, rowIndex: number, patch: Partial<ProductActivity>) => patchStage(stageIndex, (stage) => ({
    ...stage,
    activities: stage.activities.map((row, index) => index === rowIndex ? { ...row, ...patch } : row),
  }));
  const addStage = (name?: string) => {
    const stageName = name || `阶段 ${product.stages.length + 1}`;
    if (name && product.stages.some((stage) => stage.name === name)) return;
    patchProduct((item) => ({ ...item, stages: [...item.stages, blankProductStage(stageName, item.stages.length + 1)] }));
  };
  const removeStage = (stageIndex: number) => {
    const stage = product.stages[stageIndex];
    if (stage.activities.some((row) => row.quantity > 0 || row.factor > 0) && !window.confirm(`删除阶段「${stage.name}」及其 ${stage.activities.length} 条活动数据？`)) return;
    patchProduct((item) => ({ ...item, stages: item.stages.filter((_, index) => index !== stageIndex).map((s, index) => ({ ...s, order: index + 1 })) }));
  };

  return <div className="stack">
    <ProductLcaBanner />
    <Card title="产品与功能单位" note="对应教材第 1 步：确定功能单位。功能单位是基于产品系统性能划分的量化基准，应与核算目标一致。" action={<button type="button" className="ghost-button small" onClick={() => { if (loadTextbookExample(project, update)) setMessage("已载入教材示例：电容器用压嵌绝缘套管（数值为教学示例，须核实替换）。"); }}><BookOpen size={15} /> 载入教材示例</button>}>
      <div className="form-grid">
        <Field label="产品名称"><input value={product.name} onChange={(event) => patchProduct((item) => ({ ...item, name: event.target.value }))} placeholder="如：电容器用压嵌绝缘套管" /></Field>
        <Field label="功能单位"><input value={product.functionalUnit} onChange={(event) => patchProduct((item) => ({ ...item, functionalUnit: event.target.value }))} placeholder="如：1 件电容器用压嵌绝缘套管" /></Field>
        <Field label="产量"><input type="number" value={product.output} onChange={(event) => patchProduct((item) => ({ ...item, output: Number(event.target.value) }))} /></Field>
        <Field label="产量单位"><input value={product.outputUnit} onChange={(event) => patchProduct((item) => ({ ...item, outputUnit: event.target.value }))} placeholder="如：件、kg、m²" /></Field>
      </div>
      <div className="product-result-strip">
        <div><span>生命周期总排放</span><strong>{fmt(calc.total)} tCO2e</strong></div>
        <div><span>单位产品碳足迹</span><strong>{calc.perUnitKg === null ? "待补充产量" : `${fmt(calc.perUnitKg, 3)} kgCO2e/${product.outputUnit || "件"}`}</strong></div>
        <div><span>功能单位</span><strong>{product.functionalUnit || "待填写"}</strong></div>
      </div>
      {message && <p className="product-guide-msg" role="status">{message}</p>}
    </Card>

    {product.stages.map((stage, stageIndex) => {
      const audits = calculateEmissions(stage.activities.map((row) => ({ ...row, scope: 3 as const }))).audits;
      const subtotal = audits.reduce((sum, audit) => sum + (audit.result ?? 0), 0);
      return <Card key={stage.id} title={stage.name || `阶段 ${stageIndex + 1}`} note={`生命周期阶段 ${stageIndex + 1} · 小计 ${fmt(subtotal)} tCO2e（占 ${pct(calc.total > 0 ? subtotal / calc.total : 0)}）`}
        action={<div className="product-stage-actions"><button type="button" className="ghost-button small" onClick={() => patchStage(stageIndex, (item) => ({ ...item, activities: [...item.activities, blankProductActivity(item.id)] }))}><Plus size={15} /> 添加数据</button><button type="button" className="icon-button danger" title="删除该阶段" onClick={() => removeStage(stageIndex)}><Trash2 size={15} /></button></div>}>
        <div className="product-stage-name"><span>阶段名称</span><input value={stage.name} onChange={(event) => patchStage(stageIndex, (item) => ({ ...item, name: event.target.value }))} placeholder="如：原材料生产 / 原材料运输 / 产品生产" /></div>
        {stage.activities.length > 0 ? <div className="table-scroll"><table className="data-table product-table">
          <thead><tr><th>活动名称</th><th>类型</th><th>数量</th><th>单位</th><th>排放因子</th><th>因子单位</th><th>因子来源</th><th>凭证编号</th><th>质量</th><th>排放量 tCO2e</th><th /></tr></thead>
          <tbody>{stage.activities.map((row, rowIndex) => {
            const audit = audits[rowIndex];
            return <tr key={row.id}>
              <td><input value={row.name} onChange={(event) => patchActivity(stageIndex, rowIndex, { name: event.target.value })} placeholder="如：天然气燃烧" /></td>
              <td><input value={row.category} onChange={(event) => patchActivity(stageIndex, rowIndex, { category: event.target.value })} placeholder="材料/能源/运输" /></td>
              <td><input type="number" step="any" value={row.quantity} onChange={(event) => patchActivity(stageIndex, rowIndex, { quantity: Number(event.target.value) })} /></td>
              <td><input value={row.unit} onChange={(event) => patchActivity(stageIndex, rowIndex, { unit: event.target.value })} placeholder="t / kWh" /></td>
              <td><input type="number" step="any" value={row.factor} onChange={(event) => patchActivity(stageIndex, rowIndex, { factor: Number(event.target.value) })} /></td>
              <td><span className="unit-pair"><select value={row.factorMassUnit} onChange={(event) => patchActivity(stageIndex, rowIndex, { factorMassUnit: event.target.value as ProductActivity["factorMassUnit"] })}><option value="kgCO2e">kgCO2e</option><option value="tCO2e">tCO2e</option></select>/<input value={row.factorActivityUnit} onChange={(event) => patchActivity(stageIndex, rowIndex, { factorActivityUnit: event.target.value })} placeholder="t" /></span></td>
              <td><input value={row.sourceMeta.source} onChange={(event) => patchActivity(stageIndex, rowIndex, { sourceMeta: { ...row.sourceMeta, source: event.target.value, verified: false } })} placeholder="CLCD / 实测 / 教材示例" /></td>
              <td><input value={row.evidenceNo || ""} onChange={(event) => patchActivity(stageIndex, rowIndex, { evidenceNo: event.target.value })} placeholder="凭证编号" /></td>
              <td><select value={row.quality} onChange={(event) => patchActivity(stageIndex, rowIndex, { quality: event.target.value as ProductActivity["quality"] })}><option value="high">高</option><option value="medium">中</option><option value="low">低</option></select></td>
              <td className="product-result-cell"><strong>{audit?.result === null || audit?.result === undefined ? "—" : fmt(audit.result)}</strong>{audit?.warnings?.length ? <CircleAlert size={13} title={audit.warnings.join("；")} /> : null}</td>
              <td><button type="button" className="icon-button danger" title="删除活动数据" onClick={() => patchStage(stageIndex, (item) => ({ ...item, activities: item.activities.filter((_, index) => index !== rowIndex) }))}><Trash2 size={15} /></button></td>
            </tr>;
          })}</tbody>
        </table></div> : <EmptyRows text="该阶段尚无活动数据，点击右上角“添加数据”，或先载入教材示例参考填写格式。" />}
      </Card>;
    })}

    <div className="product-add-stage">
      <button type="button" className="add-stage" onClick={() => addStage()}><Plus size={17} /> 添加生命周期阶段</button>
      <div className="product-stage-chips">
        <span>按教材阶段快速添加：</span>
        {PRODUCT_STAGE_PRESETS.filter((name) => !product.stages.some((stage) => stage.name === name)).map((name) => <button key={name} type="button" className="ghost-button small" onClick={() => addStage(name)}>+ {name}</button>)}
      </div>
      <p className="table-hint">每一行活动数据绑定一个排放因子和来源：E = Σ(Qi × Ci)。因子统一换算为 tCO2e 计算；活动单位需与因子活动单位可换算。质量/来源/凭证会写入报告的数据质量与证据索引。</p>
    </div>
  </div>;
}

function ProductReportSection({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return <section className="report-section"><header><span>{number}</span><h2>{title}</h2></header>{children}</section>;
}
function Kpi({ label, value }: { label: string; value: string }) {
  return <div><span>{label}</span><strong>{value}</strong></div>;
}

export function ProductHotspots({ project }: { project: CarbonProject }) {
  const data = buildProductReportData(project);
  if (!data) return <Card title="热点与建议"><EmptyRows text="尚未建立产品。" /></Card>;
  const topStage = [...data.stages].sort((a, b) => b.value - a.value)[0];
  const suggestions = [
    topStage && topStage.value > 0 ? `优先针对最大贡献阶段「${topStage.name}」（${fmt(topStage.value)} tCO2e，占 ${pct(topStage.share)}）识别减排与替代材料机会。` : "先按生命周期阶段补齐主要原材料、能源、运输和废弃物数据。",
    data.quality.unverified > 0 ? `仍有 ${data.quality.unverified} 条活动数据/因子未核实或为教学示例，请用实测凭证或适用数据库因子替换，并在“参数与因子”中勾选已核实。` : "当前活动数据均已标记核实，仍建议保留凭证并复核因子适用年度、地域与技术代表性。",
    data.rows.length > 3 ? "工艺与供应链环节较多时，可先用在线 LCA 建模平台建立模型，再把各阶段活动数据与因子回填本工作台。" : "随工艺或供应商变化及时更新活动数据与因子，并按相同功能单位与边界保留年度可比性。",
  ];
  return <div className="stack">
    <div className="two-column">
      <Card title="活动数据热点排序" note="按单条活动数据排放量排序，优先识别主要贡献环节。">
        {data.hotspots.length ? <div className="product-hotspot-list">{data.hotspots.slice(0, 8).map((row, index) => <div key={row.id}><span className="product-rank">{index + 1}</span><div><strong>{row.name}</strong><small>{row.stageName} · {row.category} · 因子 {row.factorText}</small><i><b style={{ width: `${Math.max(2, row.share * 100)}%` }} /></i></div><em>{fmt(row.result)} tCO2e<small>{pct(row.share)}</small></em></div>)}</div> : <EmptyRows text="录入有效活动数据后，这里会显示热点排序。" />}
      </Card>
      <div className="stack">
        <Card title="数据质量概览" note="统计活动数据数量、质量等级和核实状态。">
          <div className="product-quality-grid">
            <div><span>活动数据</span><strong>{data.quality.count} 条</strong></div>
            <div><span>质量高 / 中 / 低</span><strong>{data.quality.high} / {data.quality.medium} / {data.quality.low}</strong></div>
            <div><span>已标记核实</span><strong>{data.quality.verified} 条</strong></div>
            <div><span>待核实 / 示例</span><strong>{data.quality.unverified} 条</strong></div>
          </div>
        </Card>
        <Card title="改进建议" note="根据当前数据自动生成，需结合实际情况判断。">
          <ul className="product-reco-list">{suggestions.map((text) => <li key={text}>{text}</li>)}</ul>
        </Card>
      </div>
    </div>
    <ProductLcaBanner />
  </div>;
}

export function ProductReportDocument({ project }: { project: CarbonProject }) {
  const data = buildProductReportData(project);
  const issues = validateProject(project).filter((issue) => issue.severity !== "info");
  if (!data) return <article id="report-document" className="report-paper product-report-paper"><p>尚未建立产品。</p></article>;
  const { product, profile } = data;
  return <article id="report-document" className="report-paper product-report-paper">
    <section className="report-cover">
      <div className="report-brand">PRODUCT CARBON FOOTPRINT</div>
      <div className="report-rule" />
      <h1>{project.report.title || "产品碳足迹核算报告"}</h1>
      <p className="report-subtitle">{product.name || project.info.name} · {product.functionalUnit || "功能单位待填写"}</p>
      <dl className="report-meta">
        <div><dt>委托单位</dt><dd>{project.report.client || project.info.client || "待填写"}</dd></div>
        <div><dt>编制单位 / 人</dt><dd>{project.report.compiler || "待填写"}</dd></div>
        <div><dt>报告日期</dt><dd>{project.report.date || "待填写"}</dd></div>
        <div><dt>报告状态</dt><dd>{project.isDemo ? "教学示例报告 · 参数待核实" : "项目报告"}</dd></div>
      </dl>
    </section>

    <ProductReportSection number="01" title="核算目标与范围">
      <div className="report-kpis">
        <Kpi label="生命周期总排放" value={`${fmt(data.total)} tCO2e`} />
        <Kpi label="单位产品碳足迹" value={data.perUnitKg === null ? "待补充产量" : `${fmt(data.perUnitKg, 3)} kgCO2e/${data.outputUnit}`} />
        <Kpi label="功能单位" value={product.functionalUnit || "待填写"} />
      </div>
      <table className="report-table"><tbody>
        <tr><th>产品名称</th><td>{product.name || "待填写"}</td><th>核算年度</th><td>{project.info.year || "待填写"}</td></tr>
        <tr><th>委托单位</th><td>{project.info.client || "待填写"}</td><th>产量</th><td>{fmt(data.output, 0)} {data.outputUnit}</td></tr>
        <tr><th>边界类型</th><td colSpan={3}>{data.boundaryLabel}</td></tr>
        <tr><th>时间边界</th><td colSpan={3}>{profile.timeBoundary || "待填写"}</td></tr>
        <tr><th>系统边界</th><td colSpan={3}>{project.info.boundary || "待填写"}</td></tr>
        <tr><th>取舍原则</th><td colSpan={3}>{profile.cutOffCriteria}</td></tr>
        <tr><th>分配方法</th><td colSpan={3}>{profile.allocationMethod}</td></tr>
        <tr><th>核算依据</th><td colSpan={3}>{profile.reportStandard}</td></tr>
      </tbody></table>
    </ProductReportSection>

    <ProductReportSection number="02" title="生命周期清单分析">
      <p>数据来源：{profile.dataSources || "待填写"}。数据质量说明：{profile.dataQualityNote || "待填写"}。</p>
      <p>不确定性说明：{profile.uncertaintyNote || "待填写"}。</p>
      <div className="report-kpis">
        <Kpi label="活动数据" value={`${data.quality.count} 条`} />
        <Kpi label="已标记核实" value={`${data.quality.verified} 条`} />
        <Kpi label="待核实 / 示例" value={`${data.quality.unverified} 条`} />
      </div>
      {data.stages.length ? data.stages.map((stage) => <div key={stage.id} className="product-report-stage">
        <h3>{stage.name} · {fmt(stage.value)} tCO2e（{pct(stage.share)}）</h3>
        <table className="report-table">
          <thead><tr><th>活动名称</th><th>数量</th><th>排放因子</th><th>来源</th><th>排放量（tCO2e）</th></tr></thead>
          <tbody>{stage.rows.length ? stage.rows.map((row) => <tr key={row.id}><td>{row.name}</td><td>{fmt(row.quantity, 2)} {row.unit}</td><td>{row.factorText}</td><td>{row.source || "待填写"}</td><td>{fmt(row.result)}</td></tr>) : <tr><td colSpan={5}>该阶段尚无活动数据</td></tr>}</tbody>
        </table>
      </div>) : <p>尚未建立生命周期阶段。</p>}
    </ProductReportSection>

    <ProductReportSection number="03" title="碳足迹计算">
      <p className="report-formula">E = Σ(Qi × Ci)　（式 3-54）</p>
      <table className="report-table">
        <thead><tr><th>项目</th><th>数量</th></tr></thead>
        <tbody>
          {data.stages.map((stage) => <tr key={stage.id}><td>{stage.name}排放（tCO2e）</td><td>{fmt(stage.value)}</td></tr>)}
          <tr><td><strong>总排放量（tCO2e）</strong></td><td><strong>{fmt(data.total)}</strong></td></tr>
          <tr><td>{product.name || "产品"}（{data.outputUnit}）</td><td>{fmt(data.output, 0)}</td></tr>
          <tr><td><strong>单位产品碳排放量（kgCO2e/{data.outputUnit}）</strong></td><td><strong>{data.perUnitKg === null ? "待补充产量" : fmt(data.perUnitKg, 3)}</strong></td></tr>
        </tbody>
      </table>
    </ProductReportSection>

    <ProductReportSection number="04" title="结果解释与结论">
      {data.narrative.map((text) => <p key={text}>{text}</p>)}
      {project.report.customConclusion && <div className="report-callout"><strong>编制结论：</strong>{project.report.customConclusion}</div>}
    </ProductReportSection>

    <ProductReportSection number="05" title="数据来源与依据">
      <p>核算依据：{profile.reportStandard}；《碳资产管理》第 3 章 3.4 节产品碳足迹核算。</p>
      <p>建模工具 / 数据库：{profile.modelingTool || "未填写外部建模工具，当前结果由工作台按清单数据计算。"}</p>
      <p>如需生命周期建模，可使用在线 LCA 建模平台：{LCA_MODELING_URL}</p>
    </ProductReportSection>

    <ProductReportSection number="06" title="复核与待办">
      {issues.length ? <ul className="report-risk-list">{issues.map((issue) => <li key={issue.id}><span>{issue.severity === "error" ? "必须处理" : "建议复核"}</span>{issue.message}</li>)}</ul> : <p>当前必填项完整，未发现阻断性问题；正式出具前仍应复核原始凭证、边界和参数来源。</p>}
    </ProductReportSection>

    <footer className="report-footer">Carbon Report Studio · 产品碳足迹核算报告 · {project.report.date}</footer>
  </article>;
}
