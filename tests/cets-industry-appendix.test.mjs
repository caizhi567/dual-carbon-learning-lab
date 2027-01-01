import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);

function blockOf(source, industry) {
  source = source.replace(/\r\n/g, "\n");
  const marker = `\n  ${industry}: {\n`;
  const start = source.indexOf(marker);
  assert.ok(start >= 0, `缺少行业指南：${industry}`);
  const end = source.indexOf("\n  },", start);
  assert.ok(end > start, `行业指南块未闭合：${industry}`);
  return source.slice(start, end);
}

function quotedArray(block, key) {
  const match = block.match(new RegExp(`${key}:\\s*\\[([\\s\\S]*?)\\]`));
  assert.ok(match, `缺少数组：${key}`);
  return [...match[1].matchAll(/"([^"]*)"/g)].map((item) => item[1]);
}

test("全国碳市场四行业各自对应不同的报告、质控方案和信息公开附录", async () => {
  const factors = await readFile(new URL("workbench/src/cets/factors.ts", root), "utf8");
  const expected = {
    power: { report: "附录 C", quality: "附录 B", disclosure: "附录 D", index: ["A", "B", "C", "D", "E"], tables: ["C.1", "C.2", "C.3", "C.4", "C.5", "C.6"] },
    steel: { report: "附录 C", quality: "附录 B", disclosure: "附录 D", index: ["A", "B", "C", "D", "E", "F", "G"], tables: ["C.1", "C.2", "C.3", "C.4", "C.5", "C.6", "C.7", "C.8"] },
    cement: { report: "附录 E", quality: "附录 D", disclosure: "附录 F", index: ["A", "B", "C", "D", "E", "F"], tables: ["E.1", "E.2", "E.3", "E.4", "E.5", "E.6", "E.7", "E.8", "E.9"] },
    aluminum: { report: "附录 C", quality: "附录 B", disclosure: "附录 D", index: ["A", "B", "C", "D", "E"], tables: ["C.1", "C.2", "C.3", "C.4", "C.5", "C.6", "C.7", "C.8", "C.9", "C.10", "C.11", "C.12", "C.13", "C.14"] },
  };

  for (const [industry, item] of Object.entries(expected)) {
    const block = blockOf(factors, industry);
    assert.ok(block.includes(`reportAppendix: "${item.report}"`), `${industry} 报告附录错误`);
    assert.ok(block.includes(`qualityAppendix: "${item.quality}"`), `${industry} 质控方案附录错误`);
    assert.ok(block.includes(`disclosureAppendix: "${item.disclosure}"`), `${industry} 信息公开附录错误`);

    const indexBlock = block.match(/appendixIndex:\s*\[([\s\S]*?)\]/)?.[1] ?? "";
    const indexCodes = [...indexBlock.matchAll(/code:\s*"([A-Z])"/g)].map((match) => match[1]);
    assert.deepEqual(indexCodes, item.index, `${industry} 附录索引不完整`);

    const tables = quotedArray(block, "reportTables");
    const tableCodes = tables.map((title) => title.match(/附表\s+([A-Z]\.\d+)/)?.[1]).filter(Boolean);
    assert.deepEqual(tableCodes, item.tables, `${industry} 报告附表不完整`);
  }
});

test("报告导出分支覆盖分行业附录文件、质控方案、公开表、附录依据和整套报告包", async () => {
  const [workspace, docx, pkg, report, preview, excel] = await Promise.all([
    readFile(new URL("workbench/src/components/cets-workspace.tsx", root), "utf8"),
    readFile(new URL("workbench/src/cets/docx.ts", root), "utf8"),
    readFile(new URL("workbench/src/cets/package.ts", root), "utf8"),
    readFile(new URL("workbench/src/cets/report.ts", root), "utf8"),
    readFile(new URL("workbench/src/components/cets-report-document.tsx", root), "utf8"),
    readFile(new URL("workbench/src/cets/excel.ts", root), "utf8"),
  ]);

  for (const kind of ["quality", "disclosure", "appendix", "package"]) {
    assert.ok(workspace.includes(`"${kind}"`), `导出分支缺少：${kind}`);
    assert.ok(workspace.includes(`onExport("${kind}")`), `导出按钮缺少：${kind}`);
  }
  for (const label of ["数据质量控制方案", "信息公开表", "指南附录与参数依据", "全套报告包 ZIP"]) {
    assert.ok(workspace.includes(label), `导出面板缺少：${label}`);
  }
  assert.ok(workspace.includes("buildCetsQualityPlanDocxBlob"));
  assert.ok(workspace.includes("buildCetsDisclosureDocxBlob"));
  assert.ok(workspace.includes("buildCetsAppendixIndexDocxBlob"));
  assert.ok(workspace.includes("exportCetsReportPackage"));

  for (const builder of ["buildCetsQualityPlanDocxBlob", "buildCetsDisclosureDocxBlob", "buildCetsAppendixIndexDocxBlob"]) {
    assert.ok(docx.includes(`export async function ${builder}`), `缺少文档生成器：${builder}`);
  }
  for (const file of ["01-年度排放报告.docx", "02-数据质量控制方案.docx", "03-信息公开表.docx", "04-指南附录与参数依据.docx", "05-核算工作簿.xlsx", "06-项目备份.json"]) {
    assert.ok(pkg.includes(file), `报告包缺少文件：${file}`);
  }

  for (const id of ["C.8", "E.6", "E.9", "C.11", "C.12", "C.13"]) {
    assert.ok(report.includes(`附表 ${id}`), `报告附表缺少：${id}`);
  }
  for (const prefix of ["C.7", "E.8", "C.14"]) {
    assert.ok(report.includes(`otherInfoTables("${prefix}")`), `报告“其他信息”附表缺少：${prefix}`);
  }
  assert.ok(preview.includes("guide.reportTables.map") || preview.includes("guide.reportTables.join"), "报告预览未展示行业附表目录");
  assert.ok(preview.includes("guide.reportAppendix"), "报告预览未标明所依据的报告附录");
  assert.ok(preview.includes("cetsQualityNarrative"), "报告预览未使用自动生成的数据质量通用条款");

  assert.ok(report.includes("export function cetsQualityNarrative"), "缺少数据质量通用条款生成器");
  assert.ok(report.includes("建立并执行数据质量控制方案"), "数据质量方案未提供自动生成的通用条款");
  for (const phrase of [
    "机组及生产设施信息",
    "元素碳含量和低位发热量的确定方式",
    "提供煤质分析报告的检验检测机构情况",
    "碳市场减排成效",
    "企业层级二氧化碳排放总量",
    "生产线及排放设施信息",
    "熟料生产核算边界二氧化碳排放总量",
    "铝电解工序生产信息",
    "全部铝电解工序温室气体排放总量",
  ]) {
    assert.ok(docx.includes(phrase), `信息公开表缺少行业分支内容：${phrase}`);
  }

  assert.ok(excel.includes("new Blob([bytes]"), "核算工作簿未触发浏览器下载");
  assert.ok(excel.includes('bookType: "xlsx"'), "核算工作簿未按 XLSX 格式写出");
  assert.ok(excel.includes("replace(/[\\\\/?*[\\]:]/g"), "核算工作簿工作表名称未过滤 Excel 禁用字符");
});
