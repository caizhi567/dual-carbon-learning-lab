import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server renders the carbon learning workspace", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<title>双碳每日学习工作台<\/title>/);
  assert.match(html, /30 天，从核算边界走到完整报告/);
  assert.match(html, /专项咨询与节能实践/);
  assert.match(html, /今日官方文件/);
  assert.match(html, /碳汇项目/);
  assert.match(html, /企业温室气体核算实训/);
  assert.match(html, /模板中心：边学边用同一套成果/);
  assert.doesNotMatch(html, /Your site is taking shape|Building your site/);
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
