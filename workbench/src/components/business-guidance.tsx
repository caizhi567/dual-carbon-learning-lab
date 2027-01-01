"use client";

import { useEffect, useState } from "react";

type Mode = "cbam" | "park";
type Entry = { status: string; note: string };
type Step = { title: string; action: string; output: string; source: string; url: string };

const cbamSource = "https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism/cbam-definitive-regime_en";
const parkSource = "https://www.ndrc.gov.cn/xwdt/tzgg/202507/t20250708_1399057_ext.html";

const guides: Record<Mode, { intro: string; steps: Step[] }> = {
  cbam: {
    intro: "欧盟 CBAM 自 2026 年进入正式实施阶段。欧盟进口商或间接海关代表承担申报义务；境外生产企业应按适用规则提供设施和产品排放数据。先核对产品及责任主体，再准备数据。",
    steps: [
      { title: "确认产品是否适用", action: "记录出口产品、海关编码、出口目的地与年度；由欧盟进口方核对 CBAM 适用范围和门槛。", output: "产品与交易清单", source: "欧盟委员会 CBAM 正式阶段", url: cbamSource },
      { title: "确认申报人与生产设施", action: "明确欧盟授权申报人、境外生产设施、生产商和数据联系人，保留供应链对应关系。", output: "主体与设施对应表", source: "欧盟委员会 CBAM 正式阶段", url: cbamSource },
      { title: "划定产品与生产过程边界", action: "按适用产品规则区分简单货物与复杂货物，识别生产过程、投入物、直接排放、生产耗电间接排放及 CBAM 前驱体隐含排放；记录排除项及依据。", output: "生产过程与排放源清单", source: "欧盟委员会实施指南", url: "https://taxation-customs.ec.europa.eu/news/european-commission-publishes-series-guidance-documents-support-cbam-implementation-definitive-2026-08-14_en" },
      { title: "收集活动数据与证据", action: "按报告期整理产量、能源、原料、电力、监测记录和采购凭证，注明单位与数据来源。", output: "活动数据及证据台账", source: "欧盟委员会实施指南", url: "https://taxation-customs.ec.europa.eu/news/european-commission-publishes-series-guidance-documents-support-cbam-implementation-definitive-2026-08-14_en" },
      { title: "核对嵌入排放与核验要求", action: "按适用方法计算单位商品特定隐含排放 SEE（复杂货物计入前驱体隐含排放），据进口数量、欧盟同类商品免费排放额度和原产国已支付碳价复核应清缴证书数与成本情景；核对核验、默认值及已支付碳价证明的适用条件。", output: "计算底稿与待核验问题表", source: "欧盟委员会 CBAM 核验说明", url: "https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism/cbam-verification_en" },
      { title: "向欧盟申报人交付资料", action: "整理可追溯的数据包与说明，确认欧盟申报人接收和反馈；申报与证书义务以欧盟主体适用规则为准。", output: "交付清单与反馈记录", source: "欧盟委员会 CBAM 正式阶段", url: cbamSource },
    ],
  },
  park: {
    intro: "以国家发展改革委等部门《关于开展零碳园区建设的通知》及四个附件为国家级工作框架。具体申报条件、时间和指标还须核对园区所在地的现行要求。",
    steps: [
      { title: "确认园区主体与四至边界", action: "核对园区资格、建设主体、管理机构和明确边界；收集规划、用地和企业名单。", output: "园区边界与基础资料包", source: "国家级零碳园区建设基本条件", url: "https://www.ndrc.gov.cn/xxgk/zcfb/tz/202507/P020250708509042889306.pdf" },
      { title: "建立能源与碳排放基准", action: "收集园区及企业能源、工业过程、产值等资料，按国家试行方法核算；国家级申报方案以 2025 年为基准年。", output: "基准年数据与计算底稿", source: "零碳园区碳排放核算方法（试行）", url: parkSource },
      { title: "逐项核对建设指标", action: "填写核心指标与引导性指标现状、目标、计算过程及证明材料；不适用项说明原因。", output: "指标现状与差距表", source: "国家级零碳园区建设指标体系（试行）", url: "https://www.gov.cn/zhengce/zhengceku/202507/P020250708787993950312.pdf" },
      { title: "编制综合供能与减排路径", action: "评估清洁能源、节能降碳、产业调整、资源循环及能碳管理措施的可行性。", output: "建设路线图与供能方案", source: "国家级零碳园区申报书大纲", url: "https://www.ndrc.gov.cn/xxgk/zcfb/tz/202507/P020250708509043084212.pdf" },
      { title: "形成重点项目清单", action: "逐项记录建设主体、建设内容、投资、周期、减碳作用及实施证据。", output: "重点项目与投资计划表", source: "国家级零碳园区申报书大纲", url: "https://www.ndrc.gov.cn/xxgk/zcfb/tz/202507/P020250708509043084212.pdf" },
      { title: "准备申报与后续评估", action: "按国家或省级当期通知编制建设方案、提交材料；建设期内跟踪指标和项目进度。", output: "申报材料目录与年度跟踪表", source: "关于开展零碳园区建设的通知", url: parkSource },
    ],
  },
};

export function BusinessGuidance({ mode }: { mode: Mode }) {
  const guide = guides[mode];
  const [entries, setEntries] = useState<Record<number, Entry>>({});

  useEffect(() => {
    try { setEntries(JSON.parse(localStorage.getItem(`carbon-business-guide:${mode}`) || "{}")); }
    catch { setEntries({}); }
  }, [mode]);

  function update(index: number, patch: Partial<Entry>) {
    const next = { ...entries, [index]: { status: entries[index]?.status || "未开始", note: entries[index]?.note || "", ...patch } };
    setEntries(next);
    localStorage.setItem(`carbon-business-guide:${mode}`, JSON.stringify(next));
  }

  return <div className="business-guide">
    <p className="business-guide-intro">{guide.intro}</p>
    <div className="business-guide-grid">{guide.steps.map((step, index) => <article className="business-guide-step" key={step.title}>
      <div className="business-guide-step-head"><span>{String(index + 1).padStart(2, "0")}</span><h4>{step.title}</h4></div>
      <p>{step.action}</p><p><strong>完成后得到：</strong>{step.output}</p>
      <a href={step.url} target="_blank" rel="noopener noreferrer">查看依据：{step.source} ↗</a>
      <label>进度<select value={entries[index]?.status || "未开始"} onChange={(event) => update(index, { status: event.target.value })}><option>未开始</option><option>资料收集中</option><option>待核实</option><option>已完成</option></select></label>
      <label>我的资料与待办<textarea rows={3} value={entries[index]?.note || ""} onChange={(event) => update(index, { note: event.target.value })} placeholder="记录文件名、数据来源和待核实事项" /></label>
    </article>)}</div>
    <p className="business-guide-footnote">填写内容自动保存在当前浏览器。此清单用于前期准备，不代替正式申报、核算或核验。</p>
  </div>;
}
