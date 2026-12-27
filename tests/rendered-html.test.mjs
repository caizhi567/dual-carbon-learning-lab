import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import test from "node:test";

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server renders the home dashboard", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<title>双碳学习与实践平台<\/title>/);
  assert.match(html, /学习中心/);
  assert.match(html, /专业工作台/);
  assert.match(html, /最近专项项目/);
  assert.doesNotMatch(html, /Your site is taking shape|Building your site/);
});

test("server renders the preserved learning center", async () => {
  const response = await render("/learn");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /30 天，从核算边界走到完整报告/);
  assert.match(html, /专项咨询与节能实践/);
  assert.match(html, /今日官方文件/);
  assert.match(html, /碳汇项目/);
  assert.match(html, /企业温室气体核算实训/);
  assert.match(html, /模板中心：边学边用同一套成果/);
  assert.match(html, /碳资产管理与核算 · 第二至第七章/);
  assert.match(html, /高校课程/);
  // 学习中心按类型分组，原工作台「第二至第七章实训」卡片迁入高校课程区块
  assert.match(html, /学习内容分类/);
  assert.match(html, /id="courses"/);
  assert.match(html, /id="practice"/);
  assert.match(html, /id="kit"/);
  assert.match(html, /course-chapter-grid/);
  assert.match(html, /第二至第七章实训/);
  const learnText = html.replace(/<!-- -->/g, "");
  assert.match(learnText, /第 2 章/);
  assert.match(learnText, /7 个练习 · 形成一份县域五领域清单的边界、数据来源和缺口台账/);
  assert.match(learnText, /第 7 章/);
  assert.match(learnText, /3 个练习 · 形成碳金融方案的资产、合规、数据和风险初筛表/);
  assert.ok(html.indexOf('id="roadmap"') < html.indexOf('id="mooc-course"'));
  assert.ok(html.indexOf('id="mooc-course"') < html.indexOf('id="special"'));
  assert.ok(html.indexOf('id="skills"') < html.indexOf('id="templates"'));
});

test("server renders the practice center", async () => {
  const response = await render("/practice");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /新建项目/);
  assert.match(html, /CCER 造林碳汇/);
  assert.match(html, /计算工具箱/);
  assert.match(html, /返回工作台/);
});

test("server renders the embedded professional workbench", async () => {
  const response = await render("/workbench");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /专业工作台/);
  assert.match(html, /<iframe[^>]+src="\/workbench-app\/index\.html"/);
  assert.match(html, /项目不会自动同步/);
  const root = new URL("../", import.meta.url);
  await access(new URL("public/workbench-app/index.html", root));
  const workbenchSource = await readFile(new URL("workbench/src/components/studio-app.tsx", root), "utf8");
  // 零碳园区、CBAM 由五大业务界面 04 / 02 的工作台承接
  for (const kind of ["park", "cbam"]) {
    assert.match(workbenchSource, new RegExp(`PracticeModuleBoard kind="${kind}"`));
  }
  // 底部统一为「项目情况」：左侧五大业务目录 + 右侧统一项目清单
  const overviewSource = await readFile(new URL("workbench/src/components/project-overview.tsx", root), "utf8");
  assert.match(workbenchSource, /<ProjectOverview items=\{overviewItems\} onGoDomain=\{goToDomain\} \/>/);
  assert.match(overviewSource, /id="project-overview"/);
  assert.match(overviewSource, /export function ProjectOverview/);
  assert.doesNotMatch(workbenchSource, /原实践项目|专项项目|最近项目/);
  // 高校课程实训入口只在学习中心出现，工作台首页不再重复展示
  assert.doesNotMatch(workbenchSource, /第二至第七章实训|course-track-grid|onOpenCourse/);
  const learnSource = await readFile(new URL("app/learn/page.tsx", root), "utf8");
  assert.match(learnSource, /course-chapter-grid/);
  assert.match(learnSource, /学习内容分类/);
  // 产品碳足迹左侧报告流程：5 大流程为一级标题，组内包含 11 个小步骤
  assert.match(workbenchSource, /productRailGroups/);
  assert.match(workbenchSource, /step-group-title/);
  for (const title of ["确定功能单位", "确定核算边界", "收集与分配数据", "计算 E = ΣQi×Ci", "结果解释与报告"]) {
    assert.ok(workbenchSource.includes(title), `左侧流程缺少一级标题：${title}`);
  }
  for (const step of ["项目概况", "边界设定", "数据录入", "参数与因子", "碳足迹计算", "结果解释", "排放结构", "热点与建议", "报告设置", "报告预览", "导出报告"]) {
    assert.ok(workbenchSource.includes(step), `左侧流程缺少小步骤：${step}`);
  }
  const template = await stat(new URL("public/templates/造林碳汇CCER_计算及数据录入模板.xlsx", root));
  assert.ok(template.size > 40_000);
});

test("server renders the jump plan entry and monthly evaluation", async () => {
  const home = await render();
  assert.match(await home.text(), /跳跃计划/);
  const response = await render("/jump-plan");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /12 个月评估表/);
  assert.match(html, /投递前门槛/);
  assert.match(html, /2027\.10/);
});

test("deployment assets include all three templates and social metadata", async () => {
  const root = new URL("../", import.meta.url);
  const templateFiles = [
    "public/templates/enterprise-ghg-process-and-report-template.docx",
    "public/templates/enterprise-ghg-accounting-workbook.xlsx",
    "public/templates/enterprise-ghg-report-presentation.pptx",
  ];
  for (const file of templateFiles) {
    const fileStat = await stat(new URL(file, root));
    assert.ok(fileStat.size > 40_000);
  }
  await access(new URL("public/og.png", root));
  const layout = await readFile(new URL("app/layout.tsx", root), "utf8");
  assert.match(layout, /metadataBase/);
  assert.match(layout, /openGraph/);
  assert.match(layout, /\/og\.png/);
});
