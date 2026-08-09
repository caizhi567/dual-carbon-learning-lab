"use client";

import { useMemo, useState } from "react";

const dailyLessons = [
  {
    theme: "组织边界与运营边界",
    signal: "重点判断哪些排放源应纳入企业年度盘查。",
    task: "画出一家企业的组织架构，并标记自有设施、租赁设施和外包活动。",
    term: "范围一、范围二、范围三",
  },
  {
    theme: "活动数据收集",
    signal: "电力、燃气、燃油、蒸汽、制冷剂是初学者最先要会收集的数据。",
    task: "列一张数据清单：数据项、来源部门、凭证类型、负责人、频率。",
    term: "活动水平数据",
  },
  {
    theme: "排放因子选择",
    signal: "因子要记录来源、年份、适用地区和单位，避免混用。",
    task: "检查一条电力数据能否和排放因子单位匹配。",
    term: "排放因子",
  },
  {
    theme: "碳排放报告结构",
    signal: "报告不是只有结果，还要说明边界、方法、数据质量和不确定性。",
    task: "用今天的数据补齐一段报告摘要。",
    term: "核算方法学",
  },
  {
    theme: "减排机会识别",
    signal: "从能耗强度、设备效率、绿电替代和管理流程四类入口找机会。",
    task: "给模拟企业写出三条可执行减排动作。",
    term: "减排潜力",
  },
];

const processSteps = [
  "确认报告主体和核算年度",
  "划定组织边界与运营边界",
  "识别范围一、范围二和重要范围三排放源",
  "设计数据收集表并追溯凭证",
  "匹配排放因子并统一单位",
  "计算排放量并复核异常值",
  "形成报告章节、附录和证据清单",
  "提出减排路径和下一年度改进计划",
];

const checklist = [
  "是否说明企业基本信息和核算期间",
  "是否列明边界、排放源和排除项",
  "活动数据是否有来源和凭证",
  "排放因子是否标注来源与年份",
  "计算公式、单位换算和结果是否可复核",
  "是否包含数据质量说明和改进建议",
];

const factors = {
  electricity: 0.5703,
  gas: 2.1622,
  diesel: 2.73,
  vehicle: 2.32,
};

function numberValue(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export default function Home() {
  const [industry, setIndustry] = useState("制造业");
  const [electricity, setElectricity] = useState("120000");
  const [gas, setGas] = useState("35000");
  const [diesel, setDiesel] = useState("4200");
  const [vehicle, setVehicle] = useState("18000");
  const [done, setDone] = useState<Record<string, boolean>>({});

  const today = useMemo(() => {
    const index = new Date().getDay() % dailyLessons.length;
    return dailyLessons[index];
  }, []);

  const result = useMemo(() => {
    const scope2 = (numberValue(electricity) * factors.electricity) / 1000;
    const gasEmission = (numberValue(gas) * factors.gas) / 1000;
    const dieselEmission = (numberValue(diesel) * factors.diesel) / 1000;
    const vehicleEmission = (numberValue(vehicle) * factors.vehicle) / 1000;
    const scope1 = gasEmission + dieselEmission + vehicleEmission;
    const total = scope1 + scope2;
    return { scope1, scope2, total, gasEmission, dieselEmission, vehicleEmission };
  }, [diesel, electricity, gas, vehicle]);

  const completed = Object.values(done).filter(Boolean).length;

  return (
    <main className="site-shell">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">双碳每日训练营</p>
          <h1>从每天学习到独立编制碳排放报告</h1>
          <p className="hero-text">
            一个面向初学者和企业实操人员的双碳学习工作台：每天掌握一个知识点，跟着流程练习数据收集、排放核算、报告编写和减排分析。
          </p>
          <div className="hero-actions" aria-label="核心功能">
            <a href="#daily">今日学习</a>
            <a href="#simulator">报告模拟</a>
          </div>
        </div>
        <div className="hero-panel" aria-label="今日学习概览">
          <span>今日主题</span>
          <strong>{today.theme}</strong>
          <p>{today.signal}</p>
        </div>
      </section>

      <section className="dashboard-band" id="daily">
        <div className="section-heading">
          <p className="eyebrow">Daily Carbon Brief</p>
          <h2>每天一页，学完就能做一步</h2>
        </div>
        <div className="daily-grid">
          <article className="learning-card">
            <span>关键术语</span>
            <h3>{today.term}</h3>
            <p>{today.signal}</p>
          </article>
          <article className="learning-card">
            <span>5分钟实操</span>
            <h3>{today.task}</h3>
            <p>完成后在右侧技能清单勾选对应能力，形成可追踪的学习节奏。</p>
          </article>
          <article className="learning-card progress-card">
            <span>学习进度</span>
            <h3>{completed} / {checklist.length}</h3>
            <p>报告编制能力清单已完成项</p>
            <div className="meter"><i style={{ width: `${(completed / checklist.length) * 100}%` }} /></div>
          </article>
        </div>
      </section>

      <section className="workflow" id="process">
        <div className="section-heading">
          <p className="eyebrow">Operating Process</p>
          <h2>企业双碳实操流程</h2>
        </div>
        <ol className="process-list">
          {processSteps.map((step, index) => (
            <li key={step}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <p>{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="simulator" id="simulator">
        <div className="section-heading">
          <p className="eyebrow">Report Simulator</p>
          <h2>碳排放报告编制模拟</h2>
        </div>
        <div className="simulator-grid">
          <form className="input-panel">
            <label>
              行业类型
              <select value={industry} onChange={(event) => setIndustry(event.target.value)}>
                <option>制造业</option>
                <option>商业楼宇</option>
                <option>物流运输</option>
                <option>数据中心</option>
              </select>
            </label>
            <label>
              外购电力 kWh
              <input value={electricity} onChange={(event) => setElectricity(event.target.value)} inputMode="decimal" />
            </label>
            <label>
              天然气 m3
              <input value={gas} onChange={(event) => setGas(event.target.value)} inputMode="decimal" />
            </label>
            <label>
              柴油 L
              <input value={diesel} onChange={(event) => setDiesel(event.target.value)} inputMode="decimal" />
            </label>
            <label>
              车辆汽油 L
              <input value={vehicle} onChange={(event) => setVehicle(event.target.value)} inputMode="decimal" />
            </label>
          </form>

          <article className="report-panel">
            <div className="result-row">
              <span>范围一排放</span>
              <strong>{result.scope1.toFixed(2)} tCO2e</strong>
            </div>
            <div className="result-row">
              <span>范围二排放</span>
              <strong>{result.scope2.toFixed(2)} tCO2e</strong>
            </div>
            <div className="total">
              <span>年度合计</span>
              <strong>{result.total.toFixed(2)} tCO2e</strong>
            </div>
            <div className="draft">
              <h3>自动生成报告摘要</h3>
              <p>
                本模拟主体属于{industry}，核算年度内识别的主要排放源包括外购电力、天然气燃烧、柴油消耗和车辆汽油消耗。按当前输入数据估算，年度温室气体排放总量为
                {result.total.toFixed(2)} tCO2e，其中范围一为 {result.scope1.toFixed(2)} tCO2e，范围二为 {result.scope2.toFixed(2)} tCO2e。
              </p>
              <p>
                建议优先复核用能凭证、计量口径和排放因子来源，并围绕高耗能设备、绿电采购、车队油耗管理建立下一年度减排计划。
              </p>
            </div>
          </article>
        </div>
      </section>

      <section className="check-section">
        <div className="section-heading">
          <p className="eyebrow">Practice Checklist</p>
          <h2>上手前必须会的报告检查项</h2>
        </div>
        <div className="checklist">
          {checklist.map((item) => (
            <label key={item} className={done[item] ? "checked" : ""}>
              <input
                type="checkbox"
                checked={Boolean(done[item])}
                onChange={(event) => setDone((current) => ({ ...current, [item]: event.target.checked }))}
              />
              <span>{item}</span>
            </label>
          ))}
        </div>
      </section>
    </main>
  );
}
