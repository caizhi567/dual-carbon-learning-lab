"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Check, Copy, Download, Plus, Save, Trash2, Upload } from "lucide-react";
import {
  calculateCbam, calculatePark, calculateRows, moduleNames, newProject, newRow, parseProjects,
  PROJECT_STORAGE_KEY, sumRows,
  type ActivityRow, type PracticeProject,
} from "../../../lib/practice";
import { exportProjectExcel, exportProjectJson, importProjectExcel } from "../../../lib/practice-export";

export type PracticeModuleKind = "park" | "cbam";

const GROUP_OPTIONS: Record<PracticeModuleKind, string[]> = {
  park: [],
  cbam: ["直接排放", "间接排放", "前驱体隐含排放"],
};
const DATA_KIND_NAMES: Record<string, string> = { user: "用户输入", official: "正式依据", example: "示例数据", estimate: "估算数据" };
const CBAM_SECTORS = ["钢铁", "铝", "水泥", "化肥", "电力", "氢", "其他"];

const MODULE_INTRO: Record<PracticeModuleKind, { eyebrow: string; title: string; note: string }> = {
  park: {
    eyebrow: "ZERO-CARBON PARK · WORKBENCH",
    title: "零碳园区测算工作台",
    note: "填园区外购电量、电力因子与「节能改造 / 光伏自用 / 绿电替代」三项措施，自动算出基线排放、方案排放、预计减排和年度节省电费。电量统一用 kWh；三项措施按互不重叠的电量填写，合计不超过基线外购电量。",
  },
  cbam: {
    eyebrow: "CBAM · WORKBENCH",
    title: "CBAM 辅助测算工作台",
    note: "按课程资料区分简单货物与复杂货物：直接排放 + 生产耗电间接排放（+ 复杂货物的 CBAM 前驱体隐含排放），计算单位商品特定隐含排放 SEE；再按进口数量、欧盟同类商品免费排放额度和原产国碳价抵扣，测算应清缴 CBAM 证书数与成本情景。此处为内部辅助测算，不构成欧盟官方申报。",
  },
};

function fmt(value: number | null | undefined, digits = 2) {
  return value === null || value === undefined || !Number.isFinite(value)
    ? "待填"
    : value.toLocaleString("zh-CN", { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  return <label className="pm-field"><span>{label}</span><input value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} /></label>;
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: Array<{ value: string; label: string }> }) {
  return <label className="pm-field"><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
}

function exampleOf(project: PracticeProject): PracticeProject {
  if (project.kind === "park") {
    return {
      ...project,
      name: `${project.name}（教学示例）`,
      fields: {
        ...project.fields,
        electricity: "1000000", factor: "0.5", factorSource: "教学假设，非正式因子", factorYear: project.year,
        retrofit: "100000", solar: "200000", green: "100000", price: "0.7", investment: "500000",
      },
    };
  }
  const exampleRow = (group: string, name: string, amount: string, unit: string, factor: string) => ({
    ...newRow(group), name, amount, unit, factor, factorUnit: unit,
    factorSource: "教学假设，非正式因子", factorYear: project.year, factorRegion: "演示", factorVersion: "示例",
    dataKind: "example" as const, evidence: "演示数据",
  });
  return {
    ...project,
    name: `${project.name}（教学示例）`,
    rows: [
      exampleRow("直接排放", "固定设施燃料燃烧（示例）", "250", "t", "2000"),
      exampleRow("间接排放", "生产耗电（示例）", "300000", "kWh", "0.5"),
      exampleRow("前驱体隐含排放", "外购粗钢前驱体隐含排放（示例）", "600", "t", "500"),
    ],
    fields: {
      ...project.fields,
      product: "示例：钢制紧固件（复杂货物）", sector: "钢铁", goodsType: "复杂货物",
      ruleVersion: "课程口径示例（非正式）", ruleDate: "2027-01-01",
      carbonPrice: "80", priceDate: "教学假设", importQty: "100", activityLevel: "1000",
      freeAllocation: "0.5", originCarbonPrice: "20", originPaidEmission: "80",
    },
  };
}

export function PracticeModuleBoard({ kind, initialProjectId, focusKey = 0, reloadKey = 0, onProjectsChange }: {
  kind: PracticeModuleKind;
  initialProjectId?: string | null;
  focusKey?: number;
  reloadKey?: number;
  onProjectsChange?: () => void;
}) {
  const [projects, setProjects] = useState<PracticeProject[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [step, setStep] = useState(1);
  const excelInput = useRef<HTMLInputElement>(null);
  const jsonInput = useRef<HTMLInputElement>(null);
  const firstPersist = useRef(true);

  // 从「项目情况」点进来时直接选中对应项目；外部删除或切换焦点时重新读取本地库
  useEffect(() => {
    const all = parseProjects(window.localStorage.getItem(PROJECT_STORAGE_KEY));
    const mine = all.filter((item) => item.kind === kind);
    setProjects(mine);
    setSelectedId(mine.some((item) => item.id === initialProjectId) ? initialProjectId! : mine[0]?.id ?? "");
    setReady(true);
  }, [kind, initialProjectId, focusKey, reloadKey]);

  // 与 /practice 共用同一个本地库：只替换当前 kind 的项目，其他类型原样保留
  useEffect(() => {
    if (!ready) return;
    try {
      const all = parseProjects(window.localStorage.getItem(PROJECT_STORAGE_KEY));
      const others = all.filter((item) => item.kind !== kind);
      window.localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify([...projects, ...others]));
    } catch { /* 存储不可用时仍可导出备份 */ }
    if (firstPersist.current) { firstPersist.current = false; return; }
    onProjectsChange?.();
  }, [projects, ready, kind]);

  useEffect(() => { setStep(1); }, [selectedId]);

  const active = projects.find((item) => item.id === selectedId) ?? null;
  const rows = useMemo(() => active && active.kind === "cbam" ? calculateRows(active.rows) : [], [active]);
  const rowTotal = sumRows(rows);
  const cbam = useMemo(() => active?.kind === "cbam" ? calculateCbam(active.fields, rows) : null, [active, rows]);
  // 没有任何该类别的数据行时按 0 显示；有行但未填全/出错时仍为 null（显示待填）
  const groupTotal = (group: string) => rows.some((item) => item.row.group === group) ? sumRows(rows, group) : 0;
  const park = active?.kind === "park" ? calculatePark(active.fields) : null;
  const priceText = active?.fields.carbonPrice?.trim() ?? "";
  const carbonPrice = priceText === "" ? null : Number(priceText);
  const fallbackCost = cbam?.fallbackCost ?? (active?.kind === "cbam" && rowTotal !== null && carbonPrice !== null && Number.isFinite(carbonPrice) ? rowTotal * carbonPrice : null);

  function update(change: Partial<PracticeProject>) {
    if (!active) return;
    setProjects((current) => current.map((item) => item.id === active.id
      ? { ...item, ...change, updatedAt: new Date().toISOString() }
      : item));
  }
  function setField(key: string, value: string) {
    if (!active) return;
    update({ fields: { ...active.fields, [key]: value } });
  }
  function setRow(id: string, change: Partial<ActivityRow>) {
    if (!active) return;
    update({ rows: active.rows.map((row) => row.id === id ? { ...row, ...change } : row) });
  }
  function create(withExample = false) {
    const fresh = newProject(kind);
    const project = withExample ? exampleOf(fresh) : fresh;
    setProjects((current) => [project, ...current]);
    setSelectedId(project.id);
    setMessage(withExample ? "已新建并载入教学示例；示例数值均非正式依据。" : "已新建项目，输入会自动保存在当前浏览器。");
  }
  function loadExample() {
    if (!active || !window.confirm("载入示例会替换当前项目的输入。继续前可先导出 JSON 备份。")) return;
    update(exampleOf(active));
    setMessage("已载入教学示例；所有示例数值均非正式依据");
  }
  function duplicate() {
    if (!active) return;
    const copy: PracticeProject = {
      ...structuredClone(active),
      id: crypto.randomUUID(),
      name: `${active.name}（副本）`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      history: [],
    };
    setProjects((current) => [copy, ...current]);
    setSelectedId(copy.id);
  }
  function remove() {
    if (!active || !window.confirm(`确定删除“${active.name}”？删除后只能从此前导出的备份恢复。`)) return;
    const rest = projects.filter((item) => item.id !== active.id);
    setProjects(rest);
    setSelectedId(rest[0]?.id ?? "");
    setMessage("项目已删除");
  }
  function checkpoint() {
    if (!active) return;
    const value = active.kind === "park" ? park?.reduction : rowTotal;
    update({
      history: [{ at: new Date().toISOString(), summary: `${moduleNames[active.kind]}：试算 ${fmt(value)} tCO₂e` }, ...active.history].slice(0, 20),
    });
    setMessage("已保存一个历史记录");
  }
  async function importJson(file?: File) {
    if (!file) return;
    try {
      const imported = parseProjects(await file.text()).filter((item) => item.kind === kind);
      if (!imported.length) { setMessage(`JSON 中没有「${moduleNames[kind]}」项目`); return; }
      const fresh = imported.map((item) => ({ ...item, id: crypto.randomUUID(), name: `${item.name}（导入）`, updatedAt: new Date().toISOString() }));
      setProjects((current) => [...fresh, ...current]);
      setSelectedId(fresh[0].id);
      setMessage(`已导入 ${fresh.length} 个项目`);
    } catch {
      setMessage("JSON 格式不符合本站项目格式");
    }
  }
  async function importExcel(file?: File) {
    if (!file || !active) return;
    try {
      const next = await importProjectExcel(file, active);
      update({
        name: next.name, organization: next.organization, year: next.year, boundary: next.boundary,
        standard: next.standard, standardVersion: next.standardVersion,
        fields: next.fields, rows: next.rows, plots: next.plots,
      });
      setMessage(`已导入项目参数与 ${next.rows.length} 条数据行`);
    } catch (error) {
      setMessage((error as Error).message);
    }
  }
  function exportExcel() {
    if (!active) return;
    void exportProjectExcel(active, rows, []).catch((error) => setMessage(`Excel 导出失败：${(error as Error).message}`));
  }

  const intro = MODULE_INTRO[kind];
  const cbamRows = rows.filter((item) => item.value !== null);
  const flowSteps = kind === "park"
    ? [
      { id: 1, label: "项目信息", desc: "填写项目名称、主体、年度与核算边界。" },
      { id: 2, label: "园区基线", desc: "填写外购电量与电力因子，确定基线排放。" },
      { id: 3, label: "减排措施", desc: "填写节电、光伏自用、绿电替代与投资。" },
      { id: 4, label: "测算与导出", desc: "查看基线、方案排放与减排量，导出 Excel。" },
    ]
    : [
      { id: 1, label: "项目信息", desc: "填写项目名称、主体、年度与核算边界。" },
      { id: 2, label: "CBAM 适用信息", desc: "填写商品类型、行业、活动水平、进口数量、免费排放额度、碳价与规则版本。" },
      { id: 3, label: "活动数据与因子", desc: "逐行填写直接排放、间接排放和 CBAM 前驱体隐含排放的活动数据、因子与来源。" },
      { id: 4, label: "测算与导出", desc: "查看单位隐含排放 SEE、应清缴 CBAM 证书数、成本情景与公式链，导出 Excel。" },
    ];
  const currentStep = flowSteps[Math.min(step, flowSteps.length) - 1];

  return <div className="pm-board">
    <div className="pm-head">
      <div>
        <span className="eyebrow">{intro.eyebrow}</span>
        <h3>{intro.title}</h3>
        <details className="flow-detail pm-intro-fold">
          <summary>查看本工作台填写说明</summary>
          <p className="pm-intro">{intro.note}</p>
        </details>
      </div>
      <span className="pm-local">浏览器本地保存 · {projects.length} 个项目</span>
    </div>

    <div className="pm-bar">
      <label className="pm-select"><span>当前项目</span>
        <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
          {projects.length
            ? projects.map((p) => <option key={p.id} value={p.id}>{p.name || "未命名项目"} · {p.year || "未填年度"}</option>)
            : <option value="">尚未新建项目</option>}
        </select>
      </label>
      <div className="pm-actions">
        <button className="primary-button small" type="button" onClick={() => create(false)}><Plus size={15} /> 新建项目</button>
        <button className="ghost-button small" type="button" onClick={() => active ? loadExample() : create(true)}><BookOpen size={15} /> 载入示例</button>
        <button className="ghost-button small" type="button" disabled={!active} onClick={() => jsonInput.current?.click()}><Upload size={15} /> 导入 JSON</button>
        <input ref={jsonInput} type="file" accept=".json,application/json" hidden onChange={(event) => { void importJson(event.target.files?.[0]); event.target.value = ""; }} />
        <button className="ghost-button small" type="button" disabled={!active} onClick={duplicate}><Copy size={15} /> 复制</button>
        <button className="ghost-button small" type="button" disabled={!active} onClick={checkpoint}><Save size={15} /> 保存节点</button>
        <button className="ghost-button small danger" type="button" disabled={!active} onClick={remove}><Trash2 size={15} /> 删除</button>
      </div>
    </div>

    {message && <div className="pm-message" role="status"><span>{message}</span><button type="button" onClick={() => setMessage("")} aria-label="关闭提示">×</button></div>}

    {!ready ? null : !active
      ? <div className="pm-empty">
        <span className="eyebrow">{moduleNames[kind]}</span>
        <h3>还没有{moduleNames[kind]}项目</h3>
        <p>新建一个项目，按左侧步骤填入数值就会实时出结果；也可以先载入教学示例，看看每一项该填什么。</p>
        <div className="pm-empty-actions">
          <button className="primary-button small" type="button" onClick={() => create(false)}><Plus size={15} /> 新建{moduleNames[kind]}项目</button>
          <button className="ghost-button small" type="button" onClick={() => create(true)}><BookOpen size={15} /> 载入教学示例</button>
        </div>
      </div>
      : <>
        <div className="pm-flow">
          <aside className="pm-flow-rail" aria-label="流程步骤">
            <span className="pm-flow-label">测算流程</span>
            {flowSteps.map((item) => <button key={item.id} type="button" className={step === item.id ? "active" : ""} aria-current={step === item.id ? "step" : undefined} onClick={() => setStep(item.id)}>
              <span>{step > item.id ? <Check size={13} /> : item.id}</span><b>{item.label}</b>
            </button>)}
            <div className="pm-flow-note"><strong>当前步骤</strong><span>{currentStep.desc}</span></div>
          </aside>
          <div className="pm-flow-main">
            <div className="pm-step-head">
              <span className="eyebrow">STEP {String(step).padStart(2, "0")} / {String(flowSteps.length).padStart(2, "0")}</span>
              <h4>{currentStep.label}</h4>
              <p>{currentStep.desc}</p>
            </div>

            {step === 1 && <section className="pm-section pm-section-first">
              <h4>项目信息</h4>
              <div className="pm-grid">
                <Field label="项目名称" value={active.name} onChange={(value) => update({ name: value })} />
                <Field label="主体 / 项目业主" value={active.organization} onChange={(value) => update({ organization: value })} />
                <Field label="核算或起始年度" value={active.year} onChange={(value) => update({ year: value })} />
                <Field label="核算 / 项目边界" value={active.boundary} onChange={(value) => update({ boundary: value })} />
                <Field label="采用依据" value={active.standard} onChange={(value) => update({ standard: value })} />
                <Field label="依据版本或发布日期" value={active.standardVersion} onChange={(value) => update({ standardVersion: value })} />
              </div>
            </section>}

            {step === 2 && (kind === "park"
              ? <section className="pm-section pm-section-first">
                <h4>园区基线</h4>
                <div className="pm-grid">
                  <Field label="基线外购电量 kWh" value={active.fields.electricity ?? ""} onChange={(value) => setField("electricity", value)} />
                  <Field label="电力因子 kgCO₂e/kWh" value={active.fields.factor ?? ""} onChange={(value) => setField("factor", value)} />
                  <Field label="电力因子来源" value={active.fields.factorSource ?? ""} onChange={(value) => setField("factorSource", value)} />
                  <Field label="因子适用年度" value={active.fields.factorYear ?? ""} onChange={(value) => setField("factorYear", value)} />
                </div>
                <details className="flow-detail"><summary>查看填写说明</summary><p className="pm-note">基线排放 = 基线外购电量 × 电力因子；所有电量统一使用 kWh。</p></details>
              </section>
              : <section className="pm-section pm-section-first">
                <h4>CBAM 适用信息</h4>
                <div className="pm-grid">
                  <Field label="出口产品 / 商品名称" value={active.fields.product ?? ""} onChange={(value) => setField("product", value)} />
                  <SelectField label="CBAM 行业分类" value={active.fields.sector ?? ""} onChange={(value) => setField("sector", value)} options={[{ value: "", label: "请选择" }, ...CBAM_SECTORS.map((item) => ({ value: item, label: item }))]} />
                  <SelectField label="商品类型" value={active.fields.goodsType || "简单货物"} onChange={(value) => setField("goodsType", value)} options={[{ value: "简单货物", label: "简单货物（无前驱体）" }, { value: "复杂货物", label: "复杂货物（含 CBAM 前驱体）" }]} />
                  <Field label="适用欧盟规则版本" value={active.fields.ruleVersion ?? ""} onChange={(value) => setField("ruleVersion", value)} />
                  <Field label="适用日期" value={active.fields.ruleDate ?? ""} onChange={(value) => setField("ruleDate", value)} />
                  <Field label="欧盟 ETS 情景碳价 元/tCO₂e" value={active.fields.carbonPrice ?? ""} onChange={(value) => setField("carbonPrice", value)} />
                  <Field label="价格日期" value={active.fields.priceDate ?? ""} onChange={(value) => setField("priceDate", value)} />
                  <Field label="报告期产量 / 活动水平 AL（单位商品）" value={active.fields.activityLevel ?? ""} onChange={(value) => setField("activityLevel", value)} placeholder="用于计算单位商品隐含排放" />
                  <Field label="商品进口数量（单位商品）" value={active.fields.importQty ?? ""} onChange={(value) => setField("importQty", value)} placeholder="报告期内进口到欧盟的数量" />
                  <Field label="欧盟同类商品免费排放额度 tCO₂e/单位商品" value={active.fields.freeAllocation ?? ""} onChange={(value) => setField("freeAllocation", value)} placeholder="无则填 0" />
                  <Field label="原产国碳价 元/tCO₂e（与欧盟碳价同币种）" value={active.fields.originCarbonPrice ?? ""} onChange={(value) => setField("originCarbonPrice", value)} placeholder="无则填 0" />
                  <Field label="原产国碳价覆盖的排放量 tCO₂e" value={active.fields.originPaidEmission ?? ""} onChange={(value) => setField("originPaidEmission", value)} placeholder="已实际支付原产国碳价对应的排放量" />
                </div>
                <details className="flow-detail"><summary>查看 CBAM 口径与公式说明</summary><div className="product-tips">
                  <p><b>碳泄漏风险：</b>不同国家强制碳市场/碳税导致碳成本不同，可能引发产业迁移；CBAM 是欧盟的碳边境调节机制，课程资料将其归为“碳关税”类工具。</p>
                  <p><b>商品分类：</b>简单货物没有 CBAM 前驱体；复杂货物含有本身属于 CBAM 商品的原材料（如钢材使用粗钢作为前驱体）。课程列举的覆盖行业包括钢铁、铝、水泥、化肥、电力、氢，未来可能扩围，实际以现行规则为准。</p>
                  <p><b>排放构成：</b>直接排放（固定设施排放 + 生产制热/制冷能耗排放）+ 间接排放（生产耗电）+ CBAM 前驱体隐含排放。简单货物：SEE = 归因排放 ÷ 活动水平 AL；复杂货物：SEE =（归因排放 + 前驱体隐含排放）÷ AL。</p>
                  <p><b>证书数：</b>应清缴 CBAM 证书总数 = 商品进口数量 ×（商品实际隐含排放 − 欧盟同类商品免费排放额度）− 原产国碳价折算为减少清缴的证书数量。课程指出其与欧盟碳价、原产国碳价、实际隐含排放量、欧盟同类商品免费排放额度有关。</p>
                  <p><b>提示：</b>本页为课程口径辅助测算，未覆盖全部法规细节、核验、默认值、过渡期/正式期规则差异；欧盟 ETS 情景碳价与原产国碳价须使用同一币种，且不构成官方申报或核查结论。</p>
                </div></details>
              </section>)}

            {step === 3 && (kind === "park"
              ? <section className="pm-section pm-section-first">
                <h4>减排措施</h4>
                <div className="pm-grid">
                  <Field label="节能改造节电量 kWh" value={active.fields.retrofit ?? ""} onChange={(value) => setField("retrofit", value)} />
                  <Field label="光伏自用电量 kWh" value={active.fields.solar ?? ""} onChange={(value) => setField("solar", value)} />
                  <Field label="绿电替代电量 kWh" value={active.fields.green ?? ""} onChange={(value) => setField("green", value)} />
                  <Field label="购电价格 元/kWh" value={active.fields.price ?? ""} onChange={(value) => setField("price", value)} />
                  <Field label="方案投资额 元" value={active.fields.investment ?? ""} onChange={(value) => setField("investment", value)} />
                </div>
                <details className="flow-detail"><summary>查看填写说明</summary><p className="pm-note">三项措施按互不重叠的电量填写，合计不超过基线外购电量；年度节省电费 = 减排电量 × 购电价格。</p></details>
              </section>
              : <section className="pm-section pm-section-first">
                <div className="pm-section-head">
                  <h4>活动数据与排放因子</h4>
                  <div className="pm-actions">
                    {GROUP_OPTIONS.cbam.map((group) => <button key={group} className="ghost-button small" type="button" onClick={() => update({ rows: [...active.rows, newRow(group)] })}><Plus size={15} /> {group}</button>)}
                  </div>
                </div>
                {active.rows.map((row, index) => {
                  const result = rows.find((item) => item.row.id === row.id);
                  return <article className="pm-row" key={row.id}>
                    <div className="pm-row-head"><strong>数据行 {index + 1}</strong><button className="icon-button danger" type="button" title="删除数据行" aria-label="删除数据行" onClick={() => update({ rows: active.rows.filter((item) => item.id !== row.id) })}><Trash2 size={15} /></button></div>
                    <div className="pm-grid">
                      <Field label="活动 / 排放源名称" value={row.name} onChange={(value) => setRow(row.id, { name: value })} />
                      <label className="pm-field"><span>类别</span><select value={row.group} onChange={(event) => setRow(row.id, { group: event.target.value })}>{GROUP_OPTIONS.cbam.map((group) => <option key={group}>{group}</option>)}</select></label>
                      <Field label="活动数据" value={row.amount} onChange={(value) => setRow(row.id, { amount: value })} />
                      <Field label="活动单位" value={row.unit} onChange={(value) => setRow(row.id, { unit: value })} />
                      <Field label="排放因子 kgCO₂e/单位" value={row.factor} onChange={(value) => setRow(row.id, { factor: value })} />
                      <Field label="因子分母单位" value={row.factorUnit} onChange={(value) => setRow(row.id, { factorUnit: value })} />
                      <Field label="因子来源" value={row.factorSource} onChange={(value) => setRow(row.id, { factorSource: value })} />
                      <Field label="因子适用年度" value={row.factorYear} onChange={(value) => setRow(row.id, { factorYear: value })} />
                      <Field label="适用地区" value={row.factorRegion} onChange={(value) => setRow(row.id, { factorRegion: value })} />
                      <Field label="来源版本" value={row.factorVersion} onChange={(value) => setRow(row.id, { factorVersion: value })} />
                      <label className="pm-field"><span>数据性质</span><select value={row.dataKind} onChange={(event) => setRow(row.id, { dataKind: event.target.value as ActivityRow["dataKind"] })}>{Object.entries(DATA_KIND_NAMES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                      <Field label="凭证编号或说明" value={row.evidence} onChange={(value) => setRow(row.id, { evidence: value })} />
                    </div>
                    {result?.error ? <p className="pm-error">{result.error}</p> : result && result.value !== null ? <p className="pm-formula">{result.formula}</p> : null}
                  </article>;
                })}
                {!active.rows.length && <p className="pm-note">按排放构成添加数据行：直接排放、间接排放；复杂货物还要添加“前驱体隐含排放”。</p>}
                <p className="pm-note">直接排放包括商品生产过程中固定设施的排放，以及生产过程中制热和制冷的能耗排放；间接排放为生产过程中消耗电力产生的排放；前驱体隐含排放用于生产复杂 CBAM 商品、本身属于 CBAM 商品的原材料（如钢材所用的粗钢）。</p>
              </section>)}

            {step === 4 && <>
              {kind === "park" && <section className="pm-section pm-section-first pm-results">
                <h4>测算结果</h4>
                <div className="pm-metrics">
                  <div><span>基线排放</span><strong>{fmt(park?.baseline)} tCO₂e</strong></div>
                  <div><span>方案排放</span><strong>{fmt(park?.scenario)} tCO₂e</strong></div>
                  <div><span>预计减排</span><strong>{fmt(park?.reduction)} tCO₂e</strong></div>
                  <div><span>年度节省电费</span><strong>{fmt(park?.annualSaving)} 元</strong></div>
                  <div><span>方案投资额</span><strong>{fmt(park?.investment)} 元</strong></div>
                </div>
                {park?.error ? <p className="pm-error">{park.error}</p> : null}
                {park && park.baseline !== null && park.scenario !== null ? <div className="pm-bars">
                  <div><span>基线</span><i style={{ width: "100%" }} /></div>
                  <div><span>方案</span><i style={{ width: `${park.baseline > 0 ? Math.max(0, park.scenario) / park.baseline * 100 : 0}%` }} /></div>
                </div> : null}
              </section>}

              {kind === "cbam" && <section className="pm-section pm-section-first pm-results">
                <h4>排放与隐含排放</h4>
                <div className="pm-metrics">
                  <div><span>排放汇总</span><strong>{fmt(rowTotal)} tCO₂e</strong></div>
                  <div><span>直接排放</span><strong>{fmt(groupTotal("直接排放"))} tCO₂e</strong></div>
                  <div><span>间接排放</span><strong>{fmt(groupTotal("间接排放"))} tCO₂e</strong></div>
                  <div><span>前驱体隐含排放</span><strong>{fmt(groupTotal("前驱体隐含排放"))} tCO₂e</strong></div>
                  <div><span>排放成本速算（排放 × 碳价）</span><strong>{fmt(fallbackCost)} 元</strong></div>
                </div>
                <h4>CBAM 证书测算（课程口径）</h4>
                <div className="pm-metrics">
                  <div><span>单位商品隐含排放 SEE</span><strong>{fmt(cbam?.see, 4)} tCO₂e/单位</strong></div>
                  <div><span>进口商品隐含排放总量</span><strong>{fmt(cbam?.totalEmbedded)} tCO₂e</strong></div>
                  <div><span>欧盟免费排放额度合计</span><strong>{fmt(cbam?.freeAllocationTotal)} tCO₂e</strong></div>
                  <div><span>原产国碳价抵扣证书数</span><strong>{fmt(cbam?.originCredit)} 张</strong></div>
                  <div><span>应清缴 CBAM 证书总数</span><strong>{fmt(cbam?.certificates)} 张</strong></div>
                  <div><span>证书成本情景（证书 × 欧盟碳价）</span><strong>{fmt(cbam?.cost)} 元</strong></div>
                </div>
                {cbam?.error ? <p className="pm-error">{cbam.error}</p> : null}
                {cbam && !cbam.error ? <>
                  <p className="pm-formula">SEE：{cbam.seeFormula}</p>
                  <p className="pm-formula">证书：{cbam.certificateFormula}</p>
                  {cbam.warnings.map((warning) => <p className="pm-error" key={warning}>{warning}</p>)}
                </> : null}
                {rows.some((item) => item.error) ? <p className="pm-error">{rows.filter((item) => item.error).length} 条数据尚未通过校验，汇总结果不会发布。</p> : null}
                {cbamRows.length ? <div className="pm-breakdown">{cbamRows.map((item) => <div key={item.row.id}><span>{item.row.name || "未命名"} · {item.row.group}</span><strong>{fmt(item.value)} tCO₂e</strong><small>{item.formula}</small></div>)}</div> : null}
              </section>}

              <div className="pm-export">
                <div>
                  <strong>导出报告数据</strong>
                  <p className="pm-foot-note">数据保存在当前浏览器；正式申报、核查或认证前须按适用规则复核。</p>
                </div>
                <div className="pm-foot-actions">
                  <button className="ghost-button small" type="button" onClick={() => excelInput.current?.click()}><Upload size={15} /> 导入 Excel</button>
                  <input ref={excelInput} type="file" accept=".xlsx" hidden onChange={(event) => { void importExcel(event.target.files?.[0]); event.target.value = ""; }} />
                  <button className="primary-button small" type="button" onClick={exportExcel}><Download size={15} /> 导出 Excel 报告</button>
                  <button className="ghost-button small" type="button" onClick={() => exportProjectJson(active)}><Download size={15} /> 备份 JSON</button>
                </div>
              </div>
              {active.history.length ? <details className="pm-history">
                <summary>历史保存记录（{active.history.length}）</summary>
                {active.history.map((item) => <p key={item.at}>{new Date(item.at).toLocaleString("zh-CN")} · {item.summary}</p>)}
              </details> : null}
            </>}

            <div className="pm-step-foot">
              <button className="ghost-button small" type="button" disabled={step === 1} onClick={() => setStep(Math.max(1, step - 1))}>上一步</button>
              <span>第 {step} / {flowSteps.length} 步</span>
              {step < flowSteps.length
                ? <button className="primary-button small" type="button" onClick={() => setStep(Math.min(flowSteps.length, step + 1))}>下一步</button>
                : <button className="primary-button small" type="button" onClick={exportExcel}><Download size={15} /> 导出 Excel 报告</button>}
            </div>
          </div>
        </div>
      </>}
  </div>;
}
