import assert from "node:assert/strict";
import test from "node:test";
import { calculateAssets, calculateCbam, calculateCcer, calculateEnergy, calculatePark, calculateRows, newProject, newRow, parseProjects, sumRows } from "../lib/practice.ts";

test("activity rows require matching units and traceable factors", () => {
  const row = { ...newRow(), name: "外购电", amount: "1000", unit: "kWh", factor: "0.5", factorUnit: "kWh", factorSource: "教学假设", factorYear: "2026" };
  assert.equal(sumRows(calculateRows([row])), 0.5);
  assert.match(calculateRows([{ ...row, factorUnit: "MWh" }])[0].error, /单位/);
  assert.match(calculateRows([{ ...row, factorSource: "" }])[0].error, /来源/);
  assert.match(calculateRows([{ ...row, amount: "-1" }])[0].error, /非负/);
  assert.equal(sumRows(calculateRows([row, { ...row, factorSource: "" }])), null);
});

test("CCER scenario spans forty years but rejects invalid terms", () => {
  const fields = { area: "100", uptake: "4", baseline: "0", emissions: "5", leakage: "0", growth: "0", period: "40", start: "2027" };
  const result = calculateCcer(fields);
  assert.equal(result.years.length, 40);
  assert.equal(result.years.at(-1).cumulative, 15800);
  assert.match(calculateCcer({ ...fields, period: "41" }).error, /计入期/);
});

test("park scenario prevents overlapping electricity claims and requires source", () => {
  const fields = { electricity: "1000", factor: "0.5", factorSource: "教学假设", factorYear: "2026", retrofit: "100", solar: "200", green: "100" };
  assert.equal(calculatePark(fields).reduction, 0.2);
  assert.match(calculatePark({ ...fields, solar: "1000" }).error, /不得超过/);
  assert.match(calculatePark({ ...fields, factorSource: "" }).error, /来源/);
});

test("CBAM complex goods compute SEE and certificates with precursor and carbon-price credit", () => {
  const row = (group, name, amount, unit, factor) => ({
    ...newRow(group), name, amount, unit, factor, factorUnit: unit,
    factorSource: "教学假设", factorYear: "2027",
  });
  const results = calculateRows([
    row("直接排放", "固定设施燃烧", "250", "t", "2000"),
    row("间接排放", "生产耗电", "300000", "kWh", "0.5"),
    row("前驱体隐含排放", "粗钢前驱体", "600", "t", "500"),
  ]);
  const fields = {
    goodsType: "复杂货物", activityLevel: "1000", importQty: "100", freeAllocation: "0.5",
    originCarbonPrice: "20", originPaidEmission: "100", carbonPrice: "80",
  };
  const result = calculateCbam(fields, results);
  assert.equal(result.error, null);
  assert.equal(result.attrEm, 650);
  assert.equal(result.precursor, 300);
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
  close(result.see, 0.95);
  close(result.totalEmbedded, 95);
  close(result.certificatesBeforeCredit, 45);
  close(result.originCredit, 25);
  close(result.certificates, 20);
  close(result.cost, 1600);
  close(result.fallbackCost, 76000);
  assert.ok(calculateCbam({ ...fields, goodsType: "简单货物" }, results).warnings.some((warning) => warning.includes("简单货物")));
});

test("assets and energy require user-entered assumptions", () => {
  assert.match(calculateAssets({ allowance: "900", emissions: "1000", credit: "50", price: "80" }).error, /抵销比例/);
  assert.equal(calculateAssets({ allowance: "900", emissions: "1000", credit: "50", creditLimit: "5", price: "80" }).gap, 50);
  const row = { ...newRow("电力"), name: "外购电", amount: "1000", unit: "kWh", factor: "0.5", factorUnit: "kWh", factorSource: "教学假设", factorYear: "2026", coalFactor: "0.001" };
  assert.equal(calculateEnergy([row], "100").intensity, 0.01);
});

test("project import keeps valid local work and rejects malformed rows", () => {
  const project = newProject("enterprise");
  assert.equal(parseProjects(JSON.stringify([project])).length, 1);
  assert.equal(parseProjects(JSON.stringify([{ ...project, rows: [{}] }])).length, 0);
});
