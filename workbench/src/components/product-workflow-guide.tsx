"use client";

import { useState } from "react";
import { ArrowLeft, Check, ChevronRight, FileText } from "lucide-react";
import { createBlankProject } from "@/src/data/demo-projects";
import { useProjectStore } from "@/src/store/project-store";
import { productWorkflowOutput, productWorkflowSourceNote, productWorkflowSteps } from "@/src/product/workflow";

const qualityRows = [
  ["技术代表性", "研究企业的工艺过程和材料", "相同工艺、不同企业", "相同过程/材料、不同技术", "相同技术、相关过程/材料", "相关过程/材料、不同技术"],
  ["时间代表性", "数据间隔小于 3 年", "小于 6 年", "小于 10 年", "小于 15 年", "大于 15 年或未知"],
  ["地理代表性", "研究区域的数据", "包含研究区域的较大区域", "类似生产条件的区域", "稍微类似生产条件的区域", "未知或生产条件完全不同的区域"],
];

const allocationRows = [
  ["1 避免分配", "单元过程细分；系统扩展", "把共享过程拆成独立子过程，或将系统扩展到包含被替代产品的功能"],
  ["2 物理关系", "质量、数量、工时、热量、元素含量等", "物理关系能反映产品间潜在关联时优先使用"],
  ["3 经济价值", "产值、利润、市场价值等", "物理关系不适用或不充分时使用，注意价格波动和基准年份"],
  ["4 再利用/回收", "闭环分配 / 开环分配", "内部循环不重复计算；回收材料进入其他产品系统时，按物理属性、经济价值、回收次数等处理"],
];

export function ProductWorkflowGuide() {
  const current = useProjectStore((state) => state.current);
  const setScreen = useProjectStore((state) => state.setScreen);
  const addProject = useProjectStore((state) => state.addProject);
  const [selectedId, setSelectedId] = useState(productWorkflowSteps[0].id);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const items = [...productWorkflowSteps, productWorkflowOutput];
  const selectedIndex = Math.max(0, items.findIndex((item) => item.id === selectedId));
  const selected = items[selectedIndex];
  const currentProduct = current?.kind === "product" ? current : null;

  async function startNew() {
    const trimmed = name.trim();
    if (!trimmed) { setMessage("请先填写产品/项目名称。"); return; }
    const project = createBlankProject("product", trimmed);
    await addProject(project);
  }

  return <main className="library-shell">
    <header className="dashboard-header">
      <strong>产品碳足迹流程</strong>
      <nav>
        <button className="ghost-button" onClick={() => setScreen(currentProduct ? "workspace" : "dashboard")}><ArrowLeft size={16} /> 返回工作台</button>
        <button className="ghost-button" onClick={() => setScreen("dashboard")}>返回项目中心</button>
      </nav>
    </header>
    <div className="library-content ghg-guide product-workflow-guide">
      <span className="eyebrow">STEP-BY-STEP · PRODUCT CARBON FOOTPRINT</span>
      <h1>产品碳足迹：7 步核算 + 自动报告</h1>
      <p className="ghg-route">按课程资料梳理：<strong>定目的与范围 → 定功能/声明单位 → 划边界 → 定取舍 → 收集与分配数据 → 计算 → 结果解释 → 生成报告</strong>。左侧每一步都对应工作台里的操作步骤和报告章节。</p>
      <div className="ghg-flow">
        <nav className="ghg-rail" aria-label="产品碳足迹流程步骤">
          <span className="ghg-rail-label">核算流程 · 7 步</span>
          {items.map((item, index) => <button key={item.id} type="button" aria-current={selected.id === item.id ? "step" : undefined} className={selected.id === item.id ? "active" : ""} onClick={() => setSelectedId(item.id)}>
            <span>{item.id === productWorkflowOutput.id ? "报" : String(index + 1).padStart(2, "0")}</span>
            <span><strong>{item.nav}</strong><small>{item.navHint}</small></span>
          </button>)}
          <p className="ghg-rail-note">内容整理自课程截图；标准原文、阈值和适用 PCR 以现行有效文本为准。</p>
        </nav>
        <section className="ghg-main" aria-live="polite">
          <div className="ghg-step-head">
            <span className="eyebrow">{selected.id === productWorkflowOutput.id ? "成果输出" : `第 ${selectedIndex + 1} / ${productWorkflowSteps.length} 步`}</span>
            <h2>{selected.title}</h2>
            <p>{selected.lead}</p>
            <p className="plain-copy"><strong>对应工作台：</strong>{selected.workbench}</p>
          </div>
          <h3>这一步做什么</h3>
          <ul className="accounting-worklist">{selected.actions.map((item) => <li key={item}>{item}</li>)}</ul>
          {selected.id === "unit" && <div className="table-scroll"><table className="report-table">
            <thead><tr><th>基准</th><th>用途</th><th>示例</th></tr></thead>
            <tbody>
              <tr><td>功能单位</td><td>量化产品系统性能，用于实现特定功能的比较</td><td>粉刷 80 m² 墙面；电池在使用寿命内提供 1 kWh 能量</td></tr>
              <tr><td>声明单位</td><td>产品部分碳足迹的基准单位</td><td>1 吨普通钢；1 kg 某材料</td></tr>
              <tr><td>基准流</td><td>实现功能单位或声明单位所需的输入/输出量</td><td>粉刷 80 m²：涂料 A 需 16 L；涂料 B 需 15 L</td></tr>
            </tbody>
          </table></div>}
          {selected.id === "inventory" && <>
            <h3>数据质量评价参考（非常好 → 非常差）</h3>
            <div className="table-scroll"><table className="report-table">
              <thead><tr><th>维度</th><th>非常好</th><th>好</th><th>一般</th><th>差</th><th>非常差</th></tr></thead>
              <tbody>{qualityRows.map((row) => <tr key={row[0]}>{row.map((cell) => <td key={cell}>{cell}</td>)}</tr>)}</tbody>
            </table></div>
            <h3>分配方法的选择顺序</h3>
            <div className="table-scroll"><table className="report-table">
              <thead><tr><th>层级</th><th>方法</th><th>说明</th></tr></thead>
              <tbody>{allocationRows.map((row) => <tr key={row[0]}>{row.map((cell) => <td key={cell}>{cell}</td>)}</tr>)}</tbody>
            </table></div>
          </>}
          {selected.id === "interpretation" && <div className="product-tips">
            <p><b>敏感性分析：</b>课程资料列出的方法性来源包括取舍准则、多产品系统的分配模型、特征化模型选择；实际项目中还应测试关键活动数据和排放因子的变化。工作台自动给出 ±10% 线性测算。</p>
            <p><b>不确定性来源：</b>次级数据、假设条件、数据误差；可分为参数不确定性（活动数据、排放因子等）、场景不确定性（使用阶段、生命末期）和模型不确定性。</p>
          </div>}
          <h3>核对清单</h3>
          <div className="check-list">{selected.checks.map((item) => <div key={item}><span><Check size={15} /></span>{item}</div>)}</div>
          <h3>报告去向</h3>
          <p>{selected.report}</p>
          <div className="ghg-step-foot">
            <button type="button" className="ghost-button small" disabled={selectedIndex === 0} onClick={() => setSelectedId(items[selectedIndex - 1].id)}>上一步</button>
            <span>{selectedIndex + 1} / {items.length}</span>
            <button type="button" className="primary-button small" disabled={selectedIndex === items.length - 1} onClick={() => setSelectedId(items[selectedIndex + 1].id)}>下一步 <ChevronRight size={14} /></button>
          </div>
        </section>
      </div>
      <section className="content-card product-guide-start">
        <header><div><span className="eyebrow">START</span><h2>开始产品碳足迹核算</h2><p>工作台会按 11 个操作步骤完成上述 7 步核算，并在最后自动生成 Word / PDF 报告。已有产品项目可直接继续。</p></div></header>
        <div className="product-guide-start-body">
          <label className="field"><span>产品 / 项目名称</span><input value={name} onChange={(event) => setName(event.target.value)} placeholder="例如：某型号锂离子电池碳足迹核算" /></label>
          <div className="product-guide-actions">
            <button type="button" className="primary-button small" disabled={!name.trim()} onClick={() => void startNew()}>开始创建 <ChevronRight size={15} /></button>
            {currentProduct && <button type="button" className="ghost-button small" onClick={() => setScreen("workspace")}><FileText size={15} /> 继续当前项目：{currentProduct.info.name}</button>}
          </div>
          {message && <p className="product-guide-msg" role="status">{message}</p>}
        </div>
      </section>
      <p className="accounting-source-note">{productWorkflowSourceNote}</p>
    </div>
  </main>;
}
