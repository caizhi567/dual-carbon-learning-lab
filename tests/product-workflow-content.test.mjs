import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);

test("产品碳足迹 7 步流程、补充字段、自动报告与 LCA 建模数据交接已接入", async () => {
  const studio = await readFile(new URL("workbench/src/components/studio-app.tsx", root), "utf8");
  const workflow = await readFile(new URL("workbench/src/product/workflow.ts", root), "utf8");
  const guide = await readFile(new URL("workbench/src/components/product-workflow-guide.tsx", root), "utf8");
  const model = await readFile(new URL("workbench/src/product/model.ts", root), "utf8");
  const modelTypes = await readFile(new URL("workbench/src/types/project.ts", root), "utf8");
  const reportData = await readFile(new URL("workbench/src/product/report-data.ts", root), "utf8");
  const productDocx = await readFile(new URL("workbench/src/product/docx.ts", root), "utf8");
  const lcaExport = await readFile(new URL("workbench/src/product/lca-export.ts", root), "utf8");
  const footprint = await readFile(new URL("workbench/src/components/product-footprint.tsx", root), "utf8");

  // 首页开始创建右侧的流程入口与新 guide 页面。
  assert.match(studio, /产品碳足迹流程/);
  assert.match(studio, /setScreen\("product-flow"\)/);
  assert.match(guide, /productWorkflowSteps/);
  assert.match(guide, /7 步核算 \+ 自动报告/);

  // 课程 7 步与关键内容。
  for (const nav of ["明确目的与范围", "功能单位 / 声明单位", "划定系统边界", "确定取舍原则", "数据清单分析", "排放量计算", "生命周期结果解释", "生成报告"]) {
    assert.ok(workflow.includes(nav), `缺少流程步骤：${nav}`);
  }
  for (const text of ["摇篮到摇篮", "单元过程细分", "开环分配", "±10%", "技术代表性", "GB/T 24067"]) {
    assert.ok(workflow.includes(text), `缺少课程要点：${text}`);
  }

  // 补齐的字段与兼容性：旧项目缺省时仍可读取。
  for (const field of ["purpose", "unitType", "referenceFlow", "geographicBoundary", "specialConsiderations", "allocationMethodType", "sensitivityNote", "limitations", "recommendations"]) {
    assert.ok(model.includes(field), `模型缺少字段：${field}`);
  }
  assert.ok(modelTypes.includes("cradle-to-cradle"));
  assert.ok(modelTypes.includes("dataType?: ProductDataType"));
  assert.match(reportData, /autoDataQuality/);
  assert.match(reportData, /autoUncertainty/);
  assert.match(reportData, /sensitivity/);
  assert.match(productDocx, /data\.sensitivityText/);
  assert.match(productDocx, /data\.limitationsText/);

  // LCA 平台交接：按官方过程导入模板生成 Excel，并说明跨站限制。
  assert.match(lcaExport, /过程导入模板/);
  assert.match(lcaExport, /buildLcaProcessWorkbook/);
  assert.match(lcaExport, /handoffToLcaPlatform/);
  assert.match(lcaExport, /跨站自动回填/);
  assert.match(footprint, /导出数据并打开平台/);
});
