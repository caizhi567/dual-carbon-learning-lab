import assert from "node:assert/strict";
import test from "node:test";
import { jumpGates, jumpMonths, passedJumpGates } from "../lib/jump-plan.ts";

test("jump plan covers twelve consecutive months with actionable assessments", () => {
  assert.equal(jumpMonths.length, 12);
  assert.equal(jumpMonths[0].id, "2026-11");
  assert.equal(jumpMonths.at(-1).id, "2027-10");
  assert.equal(new Set(jumpMonths.map((month) => month.id)).size, 12);
  for (const month of jumpMonths) {
    assert.equal(month.checks.length, 3);
    assert.ok(month.deliverable && month.checks.every(Boolean));
    assert.match(month.workbench, /^\/workbench/);
    assert.ok(month.course >= 2 && month.course <= 7);
  }
  for (const gate of jumpGates) {
    assert.ok(jumpMonths.some((month) => month.id === gate.month));
    assert.ok(gate.check >= 0 && gate.check < 3);
  }
});

test("readiness gates require a completed check and written evidence", () => {
  const records = Object.fromEntries(jumpMonths.map((month) => [month.id, { scores: [2, 2, 2], evidence: "" }]));
  assert.equal(passedJumpGates(records).length, 0);
  records["2026-12"].evidence = "权属资料已对照，仍需核实一项协议。";
  assert.equal(passedJumpGates(records).length, 1);
  records["2026-12"].scores[1] = 1;
  assert.equal(passedJumpGates(records).length, 0);
});
