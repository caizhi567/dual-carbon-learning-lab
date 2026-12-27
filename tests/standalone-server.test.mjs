import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createStandaloneServer, DISTRIBUTION } from "../standalone/server.mjs";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const webRoot = path.join(projectRoot, "standalone-dist");

async function withServer(run) {
  const server = createStandaloneServer({ webRoot });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
}

test("standalone build contains the learning page and all templates", async () => {
  const html = await stat(path.join(webRoot, "index.html"));
  assert.ok(html.size > 0);

  for (const fileName of [
    "enterprise-ghg-process-and-report-template.docx",
    "enterprise-ghg-accounting-workbook.xlsx",
    "enterprise-ghg-report-presentation.pptx",
  ]) {
    const file = await stat(path.join(webRoot, "templates", fileName));
    assert.ok(file.size > 50_000, `${fileName} should be a real template file`);
  }
});

test("standalone server exposes health, page, and template downloads", async () => {
  await withServer(async (baseUrl) => {
    const healthResponse = await fetch(`${baseUrl}/health`);
    assert.equal(healthResponse.status, 200);
    const health = await healthResponse.json();
    assert.equal(health.distribution, DISTRIBUTION);

    const pageResponse = await fetch(`${baseUrl}/`);
    assert.equal(pageResponse.status, 200);
    const page = await pageResponse.text();
    assert.match(page, /<title>学习双碳<\/title>/);
    assert.match(page, /30 天，从核算边界走到完整报告/);

    for (const route of ["/learn", "/practice"]) {
      const routeResponse = await fetch(`${baseUrl}${route}`);
      assert.equal(routeResponse.status, 200);
      assert.match(await routeResponse.text(), /<div id="root">/);
    }

    const templateResponse = await fetch(
      `${baseUrl}/templates/enterprise-ghg-accounting-workbook.xlsx`,
    );
    assert.equal(templateResponse.status, 200);
    assert.ok(Number(templateResponse.headers.get("content-length")) > 50_000);

    const missingResponse = await fetch(`${baseUrl}/missing-file`);
    assert.equal(missingResponse.status, 404);

    const traversalResponse = await fetch(`${baseUrl}/%2e%2e%2fpackage.json`);
    assert.equal(traversalResponse.status, 400);

    const postResponse = await fetch(`${baseUrl}/`, { method: "POST" });
    assert.equal(postResponse.status, 405);
  });
});
