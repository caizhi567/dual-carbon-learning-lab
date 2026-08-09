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

const resourceGroups = [
  {
    category: "官方政策与权威入口",
    links: [
      {
        title: "生态环境部",
        desc: "跟踪应对气候变化、全国碳市场、环境政策和官方通知。",
        url: "https://www.mee.gov.cn/",
      },
      {
        title: "国家发展改革委资源节约和环境保护司",
        desc: "学习双碳、节能降碳、绿色转型等政策口径。",
        url: "https://www.ndrc.gov.cn/xwdt/dt/sjdt/",
      },
      {
        title: "双碳标准计量体系建设行动方案",
        desc: "了解企业、项目、产品碳核算和标准体系建设方向。",
        url: "https://www.ndrc.gov.cn/xxgk/zcfb/tz/202408/t20240808_1392291.html",
      },
    ],
  },
  {
    category: "中文政策解读",
    links: [
      {
        title: "中国双碳行动白皮书",
        desc: "系统理解我国推进碳达峰、碳中和的总体进展、重点路径和政策框架。",
        url: "https://www.mee.gov.cn/ywgz/ydqhbh/qhbhlf/202511/t20251108_1132414.shtml",
      },
      {
        title: "科技支撑碳达峰碳中和政策解读",
        desc: "适合理解低碳技术、产业示范、人才培养和创新体系如何支撑双碳目标。",
        url: "https://www.most.gov.cn/xxgk/xinxifenlei/fdzdgknr/fgzc/zcjd/202208/t20220817_181987.html",
      },
      {
        title: "安永企业碳管理指南针",
        desc: "用咨询视角理解企业如何摸清碳家底、识别高排放环节、规划减排路线。",
        url: "https://www.ey.com/zh_cn/newsroom/2021/11/how-companies-are-moving-towards-carbon-neutrality-under-the-double-carbon-goal",
      },
    ],
  },
  {
    category: "核算报告与方法学",
    links: [
      {
        title: "IPCC 2006 国家温室气体清单指南",
        desc: "系统学习能源、工业过程、农业、土地利用和废弃物排放核算方法。",
        url: "https://www.ipcc-nggip.iges.or.jp/public/2006gl/",
      },
      {
        title: "IPCC 2019 精细化指南",
        desc: "查看对 2006 指南的更新和补充方法。",
        url: "https://www.ipcc-nggip.iges.or.jp/public/2019rf/index.html",
      },
      {
        title: "IPCC 排放因子数据库",
        desc: "查找排放因子及其技术来源，适合做因子比对练习。",
        url: "https://www.ipcc-nggip.iges.or.jp/EFDB/main.php",
      },
    ],
  },
  {
    category: "国内企业实践案例",
    links: [
      {
        title: "阿里巴巴碳中和行动报告",
        desc: "学习平台企业如何设计范围一、范围二、范围三和生态减碳目标。",
        url: "https://sustainability.alibabanews.com/download/Alibaba%20Group%20Carbon%20Neutrality%20Action%20Report_20211217_SC_Final.pdf",
      },
      {
        title: "腾讯 2030 碳中和路线",
        desc: "重点看数据中心、绿电采购、供应链减排和 SBTi 目标设计。",
        url: "https://www.tencent.com/zh-hk/esg/carbon-neutrality.html",
      },
      {
        title: "vivo 低碳行动白皮书",
        desc: "适合学习制造企业在节能增效、光伏、绿电、产品生命周期上的做法。",
        url: "https://wwwresstatic.vivo.com.cn/vivoportal/files/resource/files/1725879702055/vivo%E4%BD%8E%E7%A2%B3%E8%A1%8C%E5%8A%A8%E7%99%BD%E7%9A%AE%E4%B9%A6.pdf",
      },
    ],
  },
  {
    category: "碳市场与行业资料",
    links: [
      {
        title: "碳中和网",
        desc: "浏览碳政策、碳标准、碳市场、碳交易和试点示范信息。",
        url: "https://www.ccn.ac.cn/",
      },
      {
        title: "碳交易网",
        desc: "关注全国碳市场、CCER、自愿减排、企业减排案例和政策文章。",
        url: "https://www.tanjiaoyi.com/",
      },
      {
        title: "GHG Protocol",
        desc: "学习企业温室气体核算、范围三和产品碳足迹的国际通用框架。",
        url: "https://ghgprotocol.org/",
      },
      {
        title: "UNFCCC",
        desc: "了解全球气候治理、国家自主贡献和国际气候政策背景。",
        url: "https://unfccc.int/",
      },
    ],
  },
  {
    category: "工具与学习方法",
    links: [
      {
        title: "阿里云能耗宝",
        desc: "了解数字化碳管理产品如何做碳排放核算、产品碳足迹和能耗优化。",
        url: "https://www.aliyun.com/product/applicationservice/energyexpert",
      },
      {
        title: "清洁发展机制基金：碳管理学",
        desc: "从管理学角度理解政府、企业和个人面对双碳目标的能力要求。",
        url: "https://www.cdmfund.cn/30939.html",
      },
      {
        title: "GHG Management Institute",
        desc: "适合进阶学习温室气体清单、核查、范围三和国际培训资源。",
        url: "https://ghginstitute.org/ipcc-guidelines-series/",
      },
    ],
  },
];

const studyMethods = [
  {
    title: "先学政策口径",
    detail: "先看官方文件和政策解读，记住碳达峰、碳中和、碳市场、碳排放双控、绿电、CCER 等核心词。",
  },
  {
    title: "再拆企业案例",
    detail: "选阿里、腾讯、vivo 这类报告，标出它们的边界、目标、排放源、减排动作和核查方式。",
  },
  {
    title: "最后做报告模拟",
    detail: "回到本站模拟器，把企业案例里的数据结构复刻成自己的数据清单和报告摘要。",
  },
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
    return { scope1, scope2, total };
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
            <a href="#resources">外部资源</a>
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
            <div className="meter">
              <i style={{ width: `${(completed / checklist.length) * 100}%` }} />
            </div>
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
              <p>建议优先复核用能凭证、计量口径和排放因子来源，并围绕高耗能设备、绿电采购、车队油耗管理建立下一年度减排计划。</p>
            </div>
          </article>
        </div>
      </section>

      <section className="resource-section" id="resources">
        <div className="section-heading">
          <p className="eyebrow">Learning Links</p>
          <h2>外部学习资源库</h2>
          <p>这些链接优先选择官方机构、国际方法学和常用行业资料，适合用来补充政策、标准、核算报告和碳市场知识。</p>
        </div>
        <div className="resource-grid">
          {resourceGroups.map((group) => (
            <article className="resource-group" key={group.category}>
              <h3>{group.category}</h3>
              <div className="resource-links">
                {group.links.map((link) => (
                  <a key={link.url} href={link.url} target="_blank" rel="noreferrer">
                    <strong>{link.title}</strong>
                    <span>{link.desc}</span>
                  </a>
                ))}
              </div>
            </article>
          ))}
        </div>
        <div className="method-strip" aria-label="双碳学习方法">
          {studyMethods.map((method, index) => (
            <article key={method.title}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{method.title}</strong>
              <p>{method.detail}</p>
            </article>
          ))}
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
