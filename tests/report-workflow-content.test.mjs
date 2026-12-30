import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);

test("通用 11 步报告流程与课程报告章节已接入工作台", async () => {
  const studio = await readFile(new URL("workbench/src/components/studio-app.tsx", root), "utf8");
  const template = await readFile(new URL("workbench/src/enterprise/template.ts", root), "utf8");
  const reportDocument = await readFile(new URL("workbench/src/components/enterprise-report-document.tsx", root), "utf8");
  const productModel = await readFile(new URL("workbench/src/product/model.ts", root), "utf8");

  // 首页保留可找到的 11 步通用报告流程入口，且与全国碳市场官方填报入口并列。
  assert.match(studio, /emission-report/);
  assert.match(studio, /通用企业碳排放核算/);
  assert.match(studio, /全国碳配额项目核算/);
  assert.match(studio, /企业温室气体核算指南/);

  // 课程资料中的报告章节：已有内容不重复，补齐基准年、不确定性、保证/核查、管理与减排行动。
  for (const chapter of ["基准年与历史数据", "数据质量与不确定性评估", "保证/核查声明（如适用）", "管理与减排行动"]) {
    assert.ok(template.includes(chapter), `缺少报告章节：${chapter}`);
  }
  for (const field of ["intensity", "breakdown", "baselineYear", "uncertaintyResult", "assuranceStatus", "governance", "strategy", "targets"]) {
    assert.ok(template.includes(`"${field}"`), `缺少报告字段：${field}`);
  }
  assert.match(reportDocument, /enterpriseFieldGroup\("baseline"\)/);
  assert.match(reportDocument, /enterpriseFieldGroup\("measures"\)/);

  // 产品碳足迹只补课程资料中尚缺的不确定性说明；取舍原则、初级/次级数据等已有内容不重复添加。
  assert.match(productModel, /uncertaintyNote/);
});
