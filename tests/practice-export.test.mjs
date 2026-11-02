import assert from "node:assert/strict";
import test from "node:test";
import { buildProjectExcel, importProjectExcel } from "../lib/practice-export.ts";
import { calculateCcer, calculateRows, newProject } from "../lib/practice.ts";

test("CCER Excel export and import restore project fields and plots", async () => {
  const project = newProject("ccer");
  project.name = "造林教学项目";
  project.standard = "CCER—14—001—V02";
  project.fields = { area: "100", uptake: "4", baseline: "0", emissions: "5", leakage: "0", period: "40", start: "2027" };
  project.plots = [{ id: crypto.randomUUID(), code: "01", design: "10", actual: "9", accepted: "8", source: "教学示例", ownership: "待核实" }];
  const buffer = await buildProjectExcel(project, [], calculateCcer(project.fields).years);
  const restored = await importProjectExcel(new File([buffer], "ccer.xlsx"), newProject("ccer"));
  assert.equal(restored.name, project.name);
  assert.equal(restored.standard, project.standard);
  assert.deepEqual(restored.fields, project.fields);
  assert.equal(restored.plots[0].accepted, "8");
  await assert.rejects(importProjectExcel(new File([buffer], "ccer.xlsx"), newProject("park")), /项目类型/);
});

test("enterprise Excel round trip keeps factor provenance", async () => {
  const project = newProject("enterprise");
  Object.assign(project.rows[0], { name: "外购电", group: "范围二", amount: "1000", unit: "kWh", factor: "0.5", factorUnit: "kWh", factorSource: "教学假设", factorYear: "2026", dataKind: "example" });
  const buffer = await buildProjectExcel(project, calculateRows(project.rows), []);
  const restored = await importProjectExcel(new File([buffer], "enterprise.xlsx"), newProject("enterprise"));
  assert.equal(restored.rows[0].factorSource, "教学假设");
  assert.equal(restored.rows[0].group, "范围二");
});
