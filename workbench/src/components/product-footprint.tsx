"use client";

import { useState, type ReactNode } from "react";
import { BookOpen, Check, CircleAlert, Download, ExternalLink, Plus, Sparkles, Trash2 } from "lucide-react";
import { calculateEmissions, calculateProduct } from "@/src/calculation/emission";
import {
  CRADLE_TO_CRADLE_BOUNDARY, CRADLE_TO_GRAVE_BOUNDARY, LCA_MODELING_URL, PRODUCT_ALLOCATION_LABELS,
  PRODUCT_BOUNDARY_LABELS, PRODUCT_DATA_TYPE_LABELS, PRODUCT_PURPOSE_OPTIONS, PRODUCT_STAGE_PRESETS,
  PRODUCT_STAGE_PRESETS_RECYCLING, PRODUCT_UNIT_TYPE_LABELS, TEXTBOOK_EXAMPLE_BOUNDARY, blankProductActivity,
  blankProductStage, productProfile, textbookExampleProduct, type ProductBoundaryType,
} from "@/src/product/model";
import { buildProductReportData } from "@/src/product/report-data";
import { handoffToLcaPlatform } from "@/src/product/lca-export";
import { useProjectStore } from "@/src/store/project-store";
import { validateProject } from "@/src/validation/project";
import type { CarbonProject, ProductActivity, ProductAllocationType, ProductDataType, ProductModel, ProductUnitType } from "@/src/types/project";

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

function useOpenProductGuide() {
  const setScreen = useProjectStore((state) => state.setScreen);
  return () => setScreen("product-flow");
}

export function ProductLcaBanner({ project }: { project: CarbonProject }) {
  return <div className="product-lca-banner">
    <div>
      <strong>需要生命周期建模？</strong>
      <span>物料和工艺环节较多时，点击“导出数据并打开平台”会下载与 GIS-LCA 平台过程导入模板同格式的 Excel，并打开平台；登录后在“导入导出 → Excel 格式”选择该文件。平台暂不支持跨站自动回填，导入后请复核流类型、单位与背景数据库匹配结果。</span>
    </div>
    <div className="product-lca-actions">
      <button type="button" className="ghost-button small" onClick={() => handoffToLcaPlatform(project)}><Download size={14} /> 导出数据并打开平台</button>
      <a className="ghost-button small" href={LCA_MODELING_URL} target="_blank" rel="noopener noreferrer">仅打开平台 <ExternalLink size={14} /></a>
    </div>
  </div>;
}

export function ProductStartGuide({ project, update }: EditorProps) {
  const [message, setMessage] = useState("");
  const openGuide = useOpenProductGuide();
  const steps = ["明确核算目的和范围", "确定功能单位或声明单位", "划定系统边界", "确定取舍原则", "数据清单分析", "排放量计算", "生命周期结果解释"];
  return <section className="content-card product-guide">
    <header><div><span className="eyebrow">PRODUCT CARBON FOOTPRINT · 7 步核算流程</span><h2>按课程 7 步流程开始，最终自动生成报告</h2><p>按下方 7 步流程填写数据；系统自动计算并生成结果解释、数据质量、敏感性、不确定性与建议，最后导出 Word / PDF 报告。可先载入教材示例走一遍。</p></div></header>
    <div className="product-flow">{steps.map((label, index) => <div key={label}><span>{index + 1}</span><strong>{label}</strong></div>)}</div>
    <div className="product-guide-actions">
      <button type="button" className="primary-button small" onClick={() => { if (loadTextbookExample(project, update)) setMessage("已载入教材示例：电容器用压嵌绝缘套管（数值为教学示例，非教材原始数据，须核实替换）。"); }}><BookOpen size={15} /> 载入教材示例：电容器用压嵌绝缘套管</button>
      <button type="button" className="ghost-button small" onClick={openGuide}>查看产品碳足迹流程与填写说明</button>
      <button type="button" className="ghost-button small" onClick={() => handoffToLcaPlatform(project)}><Download size={15} /> 导出建模数据并打开 LCA 平台</button>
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
  const openGuide = useOpenProductGuide();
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
    if (!project.info.boundary.trim()) setBoundaryText(type === "cradle-to-gate" ? TEXTBOOK_EXAMPLE_BOUNDARY : type === "cradle-to-grave" ? CRADLE_TO_GRAVE_BOUNDARY : CRADLE_TO_CRADLE_BOUNDARY);
  };
  return <div className="stack">
    <ProductLcaBanner project={project} />
    <div className="two-column product-boundary-grid">
      <div className="stack">
        <Card title="核算范围、地理与时间边界" note="课程流程第 1—3 步：范围必须与核算目的保持一致；同时识别地理范围、时间范围和特殊排放/清除。核算目的在产品与功能单位卡片中填写。">
          <div className="form-grid">
            <Field label="地理边界">
              <input value={profile.geographicBoundary} onChange={(event) => setProduct({ geographicBoundary: event.target.value })} placeholder="原材料供应地、生产地、使用地等" />
            </Field>
            <Field label="时间边界 / 核算期">
              <input value={profile.timeBoundary} onChange={(event) => setProduct({ timeBoundary: event.target.value })} placeholder="如：2025 年 1 月—12 月" />
            </Field>
            <Field label="特殊排放 / 清除与特殊产品规则" wide>
              <textarea rows={2} value={profile.specialConsiderations} onChange={(event) => setProduct({ specialConsiderations: event.target.value })} placeholder="如土地利用变化、特定温室气体排放/清除、行业专用核算规则；无则填“不涉及”" />
            </Field>
          </div>
        </Card>
        <Card title="系统边界、取舍原则与分配" note="课程流程第 3—4 步：边界一旦确定不得随意更改；取舍准则应在目的和范围阶段确定。">
          <div className="form-grid">
            <Field label="边界类型">
              <select value={profile.boundaryType} onChange={(event) => changeBoundaryType(event.target.value as ProductBoundaryType)}>
                {(Object.keys(PRODUCT_BOUNDARY_LABELS) as ProductBoundaryType[]).map((key) => <option key={key} value={key}>{PRODUCT_BOUNDARY_LABELS[key]}</option>)}
              </select>
            </Field>
            <Field label="建模工具 / 数据库">
              <input value={profile.modelingTool} onChange={(event) => setProduct({ modelingTool: event.target.value })} placeholder="如：在线 LCA 建模平台 / CLCD / Ecoinvent / 实测计算" />
            </Field>
            <Field label="系统边界说明" wide>
              <textarea rows={4} value={project.info.boundary} onChange={(event) => setBoundaryText(event.target.value)} placeholder="说明纳入的生命周期阶段、单元过程与排除项" />
            </Field>
            <Field label="取舍原则（Cut-off Rules）" wide>
              <textarea rows={3} value={profile.cutOffCriteria} onChange={(event) => setProduct({ cutOffCriteria: event.target.value })} />
            </Field>
            <Field label="分配情形与方法">
              <select value={profile.allocationMethodType} onChange={(event) => setProduct({ allocationMethodType: event.target.value as ProductAllocationType })}>
                {(Object.keys(PRODUCT_ALLOCATION_LABELS) as ProductAllocationType[]).map((key) => <option key={key} value={key}>{PRODUCT_ALLOCATION_LABELS[key]}</option>)}
              </select>
            </Field>
            <Field label="分配方法说明" wide>
              <textarea rows={3} value={profile.allocationMethod} onChange={(event) => setProduct({ allocationMethod: event.target.value })} placeholder="先避免分配（单元过程细分或系统扩展）；无法避免时按物理关系、经济价值分配；涉及回收时说明闭环/开环处理" />
            </Field>
          </div>
        </Card>
        <Card title="数据来源、排除项与假设" note="课程流程第 5 步的数据收集基础：说明数据来源、质量口径、排除项和假设，便于报告复核。">
          <div className="form-grid">
            <Field label="数据来源与清单数据库" wide>
              <textarea rows={3} value={profile.dataSources} onChange={(event) => setProduct({ dataSources: event.target.value })} placeholder="说明初级/现场数据（企业实测、台账）与次级数据（数据库、年份、地域、技术代表性）来源" />
            </Field>
            <Field label="数据质量说明" wide>
              <textarea rows={3} value={profile.dataQualityNote} onChange={(event) => setProduct({ dataQualityNote: event.target.value })} placeholder="建议从技术代表性、地理代表性、时间代表性、数据可靠性与完整性说明；留空时报告按逐条质量等级自动生成" />
            </Field>
            <Field label="排除项">
              <textarea rows={3} value={profile.exclusions} onChange={(event) => setProduct({ exclusions: event.target.value })} placeholder="写明未纳入的生命周期阶段、过程及理由" />
            </Field>
            <Field label="主要假设">
              <textarea rows={3} value={profile.assumptions} onChange={(event) => setProduct({ assumptions: event.target.value })} placeholder="如分配假设、替代数据假设、使用场景、末期处置和产量口径等" />
            </Field>
          </div>
        </Card>
      </div>
      <div className="stack">
        <Card title="边界检查" note="报告出具前建议逐项确认。">
          <div className="check-list">{["核算目的、使用场景与范围一致", "功能单位/声明单位明确且可测量，并已说明基准流", "边界类型与边界说明一致，地理与时间范围明确", "生命周期阶段无重大遗漏，特殊排放/清除已识别", "取舍原则、排除项及理由已记录", "分配情形、分配方法与共生产品情况匹配", "数据来源可追溯，假设与局限性已说明"].map((item) => <div key={item}><span><Check size={15} /></span>{item}</div>)}</div>
        </Card>
        <Card title="课程要点" note="整理自课程资料；标准原文与适用版本以正式发布文本为准">
          <details className="flow-detail">
            <summary>展开查看边界、取舍、分配与数据要点</summary>
            <div className="product-tips">
              <p><b>三种边界：</b>「摇篮到大门」覆盖原材料获取到产品出厂，适用于中间产品/B2B；「摇篮到坟墓」延伸到分销、使用、维护与废弃；「摇篮到摇篮」进一步纳入回收与再利用，强调“废弃物再变成原材料”。</p>
              <p><b>单元过程：</b>系统边界内可单独识别、单独收集数据并独立计算排放的最小活动，具有明确的物质和能量输入输出。</p>
              <p><b>取舍原则：</b>研究应包括系统内所有单元过程和流；个别流不显著且符合事先确定的准则时可排除，但应说明排除原因与影响。既定取舍准则不得中途随意调整。</p>
              <p><b>分配顺序：</b>先通过单元过程细分或系统扩展避免分配；无法避免时优先物理关系（质量、数量、工时、热量等），再不适用时按经济价值；内部循环用闭环分配，进入其他产品系统的回收用开环分配，避免重复计算。</p>
              <p><b>数据：</b>初级数据（含现场数据）优先；次级数据应说明数据库、年份、地域、技术和时间代表性。数据质量可从技术代表性、地理代表性、时间代表性及可靠性与完整性评价。</p>
              <p><b>结果解释：</b>应包含量化结果与热点、完整性/一致性/敏感性分析、不确定性分析、局限性分析，以及结论和减排建议。</p>
            </div>
          </details>
        </Card>
        <Card title="完整产品碳足迹流程" note="7 步核算 + 自动计算 + 报告导出">
          <p className="plain-copy">工作台已把课程 7 步映射到 11 个操作步骤：输入数据后自动计算、识别热点、生成结果解释，并最终导出 Word / PDF 报告。</p>
          <button type="button" className="ghost-button small" onClick={openGuide}>查看产品碳足迹流程与填写说明</button>
        </Card>
      </div>
    </div>
  </div>;
}

export function ProductProfileCard({ project, update }: EditorProps) {
  const [message, setMessage] = useState("");
  const product = project.products[0];
  if (!product) return <Card title="产品与功能单位" note="请先建立产品。"><EmptyRows text="尚未建立产品。" /></Card>;
  const profile = productProfile(product);
  const calc = calculateProduct(product);
  const patchProduct = (mutator: (product: ProductModel) => ProductModel) => update((current) => ({
    ...current,
    products: current.products.map((item, index) => index === 0 ? mutator(item) : item),
  }));
  return <Card title="产品、功能单位 / 声明单位与基准流" note="对应课程第 1—2 步：功能单位用于衡量产品系统性能，声明单位用于产品部分碳足迹的基准；二者都应与核算目的和比较场景一致。" action={<button type="button" className="ghost-button small" onClick={() => { if (loadTextbookExample(project, update)) setMessage("已载入教材示例：电容器用压嵌绝缘套管（数值为教学示例，须核实替换）。"); }}><BookOpen size={15} /> 载入教材示例</button>}>
    <div className="form-grid">
      <Field label="产品名称"><input value={product.name} onChange={(event) => patchProduct((item) => ({ ...item, name: event.target.value }))} placeholder="如：电容器用压嵌绝缘套管" /></Field>
      <Field label="核算目的">
        <select value={profile.purpose} onChange={(event) => patchProduct((item) => ({ ...item, purpose: event.target.value }))}>
          {Array.from(new Set([...PRODUCT_PURPOSE_OPTIONS, profile.purpose])).map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      </Field>
      <Field label="基准单位类型">
        <select value={profile.unitType} onChange={(event) => patchProduct((item) => ({ ...item, unitType: event.target.value as ProductUnitType }))}>
          {(Object.keys(PRODUCT_UNIT_TYPE_LABELS) as ProductUnitType[]).map((key) => <option key={key} value={key}>{PRODUCT_UNIT_TYPE_LABELS[key]}</option>)}
        </select>
      </Field>
      <Field label={`${PRODUCT_UNIT_TYPE_LABELS[profile.unitType]}名称`}><input value={product.functionalUnit} onChange={(event) => patchProduct((item) => ({ ...item, functionalUnit: event.target.value }))} placeholder="如：1 件电容器用压嵌绝缘套管 / 1 吨普通钢" /></Field>
      <Field label="基准流"> <input value={profile.referenceFlow} onChange={(event) => patchProduct((item) => ({ ...item, referenceFlow: event.target.value }))} placeholder="实现该功能单位/声明单位所需的输入或输出量；留空时按基准单位对应数量计" /></Field>
      <Field label="产量"><input type="number" value={product.output} onChange={(event) => patchProduct((item) => ({ ...item, output: Number(event.target.value) }))} /></Field>
      <Field label="产量单位"><input value={product.outputUnit} onChange={(event) => patchProduct((item) => ({ ...item, outputUnit: event.target.value }))} placeholder="如：件、kg、m²" /></Field>
      <Field label="目的与用途说明" wide><textarea rows={2} value={profile.purposeDetail} onChange={(event) => patchProduct((item) => ({ ...item, purposeDetail: event.target.value }))} placeholder="说明用于内部管理、对外披露、政策应对（含 CBAM）、供应链管理还是资质荣誉获取，以及结果使用场景" /></Field>
    </div>
    <div className="product-result-strip">
      <div><span>生命周期总排放</span><strong>{fmt(calc.total)} tCO2e</strong></div>
      <div><span>单位产品碳足迹</span><strong>{calc.perUnitKg === null ? "待补充产量" : `${fmt(calc.perUnitKg, 3)} kgCO2e/${product.outputUnit || "件"}`}</strong></div>
      <div><span>{PRODUCT_UNIT_TYPE_LABELS[profile.unitType]}</span><strong>{product.functionalUnit || "待填写"}</strong></div>
    </div>
    {message && <p className="product-guide-msg" role="status">{message}</p>}
  </Card>;
}

export function ProductDataTable({ project, update }: EditorProps) {
  const product = project.products[0];
  if (!product) return <Card title="生命周期阶段活动数据" note="请先在产品与功能单位卡片中建立产品。"><EmptyRows text="尚未建立产品。" /></Card>;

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
    <ProductLcaBanner project={project} />

    {product.stages.map((stage, stageIndex) => {
      const audits = calculateEmissions(stage.activities.map((row) => ({ ...row, scope: 3 as const }))).audits;
      const subtotal = audits.reduce((sum, audit) => sum + (audit.result ?? 0), 0);
      return <Card key={stage.id} title={stage.name || `阶段 ${stageIndex + 1}`} note={`生命周期阶段 ${stageIndex + 1} · 小计 ${fmt(subtotal)} tCO2e（占 ${pct(calc.total > 0 ? subtotal / calc.total : 0)}）`}
        action={<div className="product-stage-actions"><button type="button" className="ghost-button small" onClick={() => patchStage(stageIndex, (item) => ({ ...item, activities: [...item.activities, blankProductActivity(item.id)] }))}><Plus size={15} /> 添加数据</button><button type="button" className="icon-button danger" title="删除该阶段" onClick={() => removeStage(stageIndex)}><Trash2 size={15} /></button></div>}>
        <div className="product-stage-name"><span>阶段名称</span><input value={stage.name} onChange={(event) => patchStage(stageIndex, (item) => ({ ...item, name: event.target.value }))} placeholder="如：原材料生产 / 原材料运输 / 产品生产" /></div>
        {stage.activities.length > 0 ? <div className="table-scroll"><table className="data-table product-table">
          <thead><tr><th>活动名称</th><th>类型</th><th>数量</th><th>单位</th><th>排放因子</th><th>因子单位</th><th>因子来源</th><th>凭证编号</th><th>数据类型</th><th>质量</th><th>排放量 tCO2e</th><th /></tr></thead>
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
              <td><select value={row.dataType || ""} onChange={(event) => patchActivity(stageIndex, rowIndex, { dataType: (event.target.value || undefined) as ProductDataType | undefined })}><option value="">未标注</option>{(Object.keys(PRODUCT_DATA_TYPE_LABELS) as ProductDataType[]).map((key) => <option key={key} value={key}>{PRODUCT_DATA_TYPE_LABELS[key]}</option>)}</select></td>
              <td><select value={row.quality} onChange={(event) => patchActivity(stageIndex, rowIndex, { quality: event.target.value as ProductActivity["quality"] })}><option value="high">高</option><option value="medium">中</option><option value="low">低</option></select></td>
              <td className="product-result-cell"><strong>{audit?.result === null || audit?.result === undefined ? "—" : fmt(audit.result)}</strong>{audit?.warnings?.length ? <span title={audit.warnings.join("；")}><CircleAlert size={13} /></span> : null}</td>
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
        {[...PRODUCT_STAGE_PRESETS, PRODUCT_STAGE_PRESETS_RECYCLING].filter((name) => !product.stages.some((stage) => stage.name === name)).map((name) => <button key={name} type="button" className="ghost-button small" onClick={() => addStage(name)}>+ {name}</button>)}
      </div>
      <p className="table-hint">每一行活动数据绑定一个排放因子和来源：E = Σ(Qi × Ci)。建议覆盖原辅材料用量及来源、能源消耗、运输距离/方式/载重、废水废气废物等直接排放；按数据类型（初级/现场/次级）、质量、来源与凭证记录，供报告自动生成数据质量与证据索引。</p>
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
  const suggestions = data.recommendations;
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
    <ProductLcaBanner project={project} />
  </div>;
}

export function ProductInterpretation({ project, update }: EditorProps) {
  const data = buildProductReportData(project);
  if (!data) return <Card title="结果解释"><EmptyRows text="尚未建立产品。" /></Card>;
  const { product, profile } = data;
  const patchProduct = (patch: Partial<ProductModel>) => update((current) => ({
    ...current,
    products: current.products.map((item, index) => index === 0 ? { ...item, ...patch } : item),
  }));
  const expectedStages = profile.boundaryType === "cradle-to-gate"
    ? ["原材料生产", "原材料运输", "产品生产"]
    : profile.boundaryType === "cradle-to-grave"
      ? ["原材料生产", "原材料运输", "产品生产", "分销与运输", "使用阶段", "生命末期"]
      : ["原材料生产", "原材料运输", "产品生产", "分销与运输", "使用阶段", "生命末期", PRODUCT_STAGE_PRESETS_RECYCLING];
  const missingStages = expectedStages.filter((name) => !product.stages.some((stage) => stage.name === name && stage.activities.length > 0));
  return <div className="stack">
    <Card title="自动生成的结果解释" note="文字会随活动数据、因子和产量实时更新；可在下方补充人工判断。">
      <div className="narrative"><span className="narrative-tag"><Sparkles size={14} /> 数据驱动生成</span>{data.narrative.map((text) => <p key={text}>{text}</p>)}</div>
    </Card>
    <div className="two-column">
      <Card title="±10% 敏感性测算" note={data.sensitivityText}>
        {data.sensitivity.length ? <div className="table-scroll"><table className="report-table">
          <thead><tr><th>热点活动</th><th>基准排放（tCO2e）</th><th>占比</th><th>±10% 总量影响（tCO2e）</th><th>±10% 单位影响（kgCO2e/{data.outputUnit}）</th></tr></thead>
          <tbody>{data.sensitivity.map((row) => <tr key={row.id}><td>{row.stageName} / {row.name}</td><td>{fmt(row.result)}</td><td>{pct(row.share)}</td><td>±{fmt(row.deltaTotal)}</td><td>{row.deltaPerUnitKg === null ? "待补充产量" : `±${fmt(row.deltaPerUnitKg, 3)}`}</td></tr>)}</tbody>
        </table></div> : <EmptyRows text="录入有效活动数据后，这里会显示敏感性测算。" />}
        <Field label="补充敏感性分析说明" wide>
          <textarea rows={3} value={profile.sensitivityNote} onChange={(event) => patchProduct({ sensitivityNote: event.target.value })} placeholder="留空时报告自动使用上方 ±10% 测算说明；如已开展其他敏感性情景，可在此补充参数、情景与结果" />
        </Field>
      </Card>
      <Card title="不确定性、局限性与建议" note="均会自动进入报告；留空时按当前数据自动生成。">
        <Field label="不确定性说明" wide>
          <textarea rows={3} value={profile.uncertaintyNote} onChange={(event) => patchProduct({ uncertaintyNote: event.target.value })} placeholder="说明参数（活动数据、排放因子）、场景和模型的不确定性来源，给出定量估计或定性判断；留空时自动生成" />
        </Field>
        <Field label="局限性说明" wide>
          <textarea rows={3} value={profile.limitations} onChange={(event) => patchProduct({ limitations: event.target.value })} placeholder="说明数据获取、边界设定、取舍准则、分配假设等局限；留空时自动生成" />
        </Field>
        <Field label="人工建议" wide>
          <textarea rows={3} value={profile.recommendations} onChange={(event) => patchProduct({ recommendations: event.target.value })} placeholder="如无补充，报告将自动采用基于热点数据生成的建议" />
        </Field>
      </Card>
    </div>
    <Card title="数据质量自动评价" note={data.autoDataQuality}>
      <div className="product-quality-grid">
        <div><span>初级 / 现场 / 次级数据</span><strong>{data.quality.primary} / {data.quality.siteSpecific} / {data.quality.secondary}</strong></div>
        <div><span>未标注数据类型</span><strong>{data.quality.unlabeled} 条</strong></div>
        <div><span>数据质量高 / 中 / 低</span><strong>{data.quality.high} / {data.quality.medium} / {data.quality.low}</strong></div>
        <div><span>已标记核实</span><strong>{data.quality.verified} 条</strong></div>
      </div>
    </Card>
    <Card title="阶段完整性提示" note="按所选边界对照课程推荐的生命周期阶段；仅提示，不阻断报告草稿导出。">
      {missingStages.length ? <div className="check-list">{expectedStages.map((name) => <div key={name}><span>{missingStages.includes(name) ? <CircleAlert size={15} /> : <Check size={15} />}</span>{name}{missingStages.includes(name) ? "：尚无活动数据" : "：已录入"}</div>)}</div> : <p className="plain-copy">当前所选边界对应的课程推荐阶段均已录入活动数据。</p>}
    </Card>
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
      <p className="report-subtitle">{product.name || project.info.name} · {product.functionalUnit || `${data.unitLabel}待填写`}</p>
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
        <Kpi label={data.unitLabel} value={product.functionalUnit || "待填写"} />
      </div>
      <table className="report-table"><tbody>
        <tr><th>产品名称</th><td>{product.name || "待填写"}</td><th>核算年度</th><td>{project.info.year || "待填写"}</td></tr>
        <tr><th>委托单位</th><td>{project.info.client || "待填写"}</td><th>产量</th><td>{fmt(data.output, 0)} {data.outputUnit}</td></tr>
        <tr><th>核算目的</th><td colSpan={3}>{data.purposeText}</td></tr>
        <tr><th>{data.unitLabel}</th><td>{product.functionalUnit || "待填写"}</td><th>基准流</th><td>{data.referenceFlow}</td></tr>
        <tr><th>边界类型</th><td colSpan={3}>{data.boundaryLabel}</td></tr>
        <tr><th>时间边界</th><td colSpan={3}>{profile.timeBoundary || "待填写"}</td></tr>
        <tr><th>地理边界</th><td colSpan={3}>{data.geographicBoundary}</td></tr>
        <tr><th>系统边界</th><td colSpan={3}>{project.info.boundary || "待填写"}</td></tr>
        <tr><th>取舍原则</th><td colSpan={3}>{profile.cutOffCriteria}</td></tr>
        <tr><th>分配情形</th><td colSpan={3}>{data.allocationLabel}</td></tr>
        <tr><th>分配方法</th><td colSpan={3}>{profile.allocationMethod}</td></tr>
        <tr><th>特殊排放 / 清除与产品规则</th><td colSpan={3}>{profile.specialConsiderations || "待填写；如不涉及请注明“不涉及”"}</td></tr>
        <tr><th>核算依据</th><td colSpan={3}>{profile.reportStandard}</td></tr>
      </tbody></table>
    </ProductReportSection>

    <ProductReportSection number="02" title="生命周期清单分析">
      <p>数据来源：{profile.dataSources || "待填写"}。数据质量说明：{data.dataQualityText}</p>
      <div className="report-kpis">
        <Kpi label="活动数据" value={`${data.quality.count} 条`} />
        <Kpi label="初级 / 现场 / 次级" value={`${data.quality.primary} / ${data.quality.siteSpecific} / ${data.quality.secondary}`} />
        <Kpi label="已标记核实" value={`${data.quality.verified} 条`} />
        <Kpi label="待核实 / 示例" value={`${data.quality.unverified} 条`} />
      </div>
      {data.stages.length ? data.stages.map((stage) => <div key={stage.id} className="product-report-stage">
        <h3>{stage.name} · {fmt(stage.value)} tCO2e（{pct(stage.share)}）</h3>
        <table className="report-table">
          <thead><tr><th>活动名称</th><th>数据类型</th><th>数量</th><th>排放因子</th><th>来源</th><th>排放量（tCO2e）</th></tr></thead>
          <tbody>{stage.rows.length ? stage.rows.map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.dataTypeLabel}</td><td>{fmt(row.quantity, 2)} {row.unit}</td><td>{row.factorText}</td><td>{row.source || "待填写"}</td><td>{fmt(row.result)}</td></tr>) : <tr><td colSpan={6}>该阶段尚无活动数据</td></tr>}</tbody>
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
      <h3>敏感性分析</h3>
      <p>{data.sensitivityText}</p>
      {data.sensitivity.length > 0 && <table className="report-table">
        <thead><tr><th>热点活动</th><th>基准排放（tCO2e）</th><th>占比</th><th>±10% 对总量影响（tCO2e）</th><th>±10% 对单位碳足迹影响（kgCO2e/{data.outputUnit}）</th></tr></thead>
        <tbody>{data.sensitivity.map((row) => <tr key={row.id}><td>{row.stageName} / {row.name}</td><td>{fmt(row.result)}</td><td>{pct(row.share)}</td><td>±{fmt(row.deltaTotal)}</td><td>{row.deltaPerUnitKg === null ? "待补充产量" : `±${fmt(row.deltaPerUnitKg, 3)}`}</td></tr>)}</tbody>
      </table>}
      <h3>不确定性</h3>
      <p>{data.uncertaintyText}</p>
      <h3>局限性</h3>
      <p>{data.limitationsText}</p>
      <h3>结论与建议</h3>
      <ul className="report-risk-list">{data.recommendations.map((text) => <li key={text}>{text}</li>)}</ul>
      {profile.recommendations && <div className="report-callout"><strong>人工建议：</strong>{profile.recommendations}</div>}
      {project.report.customConclusion && <div className="report-callout"><strong>编制结论：</strong>{project.report.customConclusion}</div>}
    </ProductReportSection>

    <ProductReportSection number="05" title="数据来源与依据">
      <p>核算依据：{profile.reportStandard}；《碳资产管理》第 3 章 3.4 节产品碳足迹核算。</p>
      <p>建模工具 / 数据库：{profile.modelingTool || "未填写外部建模工具，当前结果由工作台按清单数据计算。"}</p>
      <p>如需生命周期建模，可使用在线 LCA 建模平台：{LCA_MODELING_URL}。工作台可导出与 GIS-LCA 平台“过程导入模板”同格式的 Excel；平台暂不支持跨站自动回填，登录后请在平台“导入导出 → Excel 格式”中选择该文件并复核匹配结果。</p>
    </ProductReportSection>

    <ProductReportSection number="06" title="复核与待办">
      {issues.length ? <ul className="report-risk-list">{issues.map((issue) => <li key={issue.id}><span>{issue.severity === "error" ? "必须处理" : "建议复核"}</span>{issue.message}</li>)}</ul> : <p>当前必填项完整，未发现阻断性问题；正式出具前仍应复核原始凭证、边界和参数来源。</p>}
    </ProductReportSection>

    <footer className="report-footer">Carbon Report Studio · 产品碳足迹核算报告 · {project.report.date}</footer>
  </article>;
}
