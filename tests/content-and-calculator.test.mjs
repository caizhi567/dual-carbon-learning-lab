import assert from "node:assert/strict";
import test from "node:test";
import { lessons, officialDocuments, resourceGroups, specialTopics, templates } from "../lib/learning-content.ts";
import { calculateInventory, defaultInventoryInputs, sourceDefinitions } from "../lib/carbon-calculator.ts";

test("30-day curriculum is complete and ordered", () => {
  assert.equal(lessons.length, 30);
  assert.deepEqual(lessons.map((lesson) => lesson.day), Array.from({ length: 30 }, (_, index) => index + 1));
  for (const lesson of lessons) {
    assert.ok(lesson.title && lesson.concept && lesson.practice && lesson.selfCheck && lesson.answer);
    assert.match(lesson.resource.url, /^https:\/\//);
  }
});

test("resources and template downloads have complete metadata", () => {
  const resources = resourceGroups.flatMap((group) => group.links);
  assert.ok(resources.length >= 15);
  for (const resource of resources) {
    assert.match(resource.url, /^https:\/\//);
    assert.match(resource.verifiedOn, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(resource.source && resource.summary && resource.read);
  }
  assert.deepEqual(templates.map((template) => template.kind), ["Word", "Excel", "PPT"]);
});

test("special learning tracks and official downloads are complete", () => {
  assert.deepEqual(specialTopics.map((topic) => topic.id), [
    "carbon-sink",
    "inventory-consulting",
    "zero-carbon-park",
    "energy-retrofit",
  ]);
  const specialLessons = specialTopics.flatMap((topic) => topic.lessons);
  assert.equal(specialLessons.length, 12);
  assert.equal(new Set(specialLessons.map((lesson) => lesson.id)).size, 12);
  for (const topic of specialTopics) {
    assert.equal(topic.lessons.length, 3);
    assert.deepEqual(topic.lessons.map((lesson) => lesson.step), [1, 2, 3]);
    for (const lesson of topic.lessons) {
      assert.ok(lesson.concept && lesson.practice && lesson.deliverable && lesson.selfCheck && lesson.workbook);
      assert.match(lesson.resource.url, /^https:\/\//);
    }
  }
  assert.ok(officialDocuments.length >= 8);
  for (const document of officialDocuments) {
    assert.match(document.url, /^https:\/\//);
    assert.match(document.verifiedOn, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(document.title && document.source && document.learn);
  }
});

test("teaching case reproduces the template totals", () => {
  const result = calculateInventory(structuredClone(defaultInventoryInputs), true);
  assert.equal(result.valid, true);
  assert.ok(Math.abs(result.scope1 - 416.34) < 0.001);
  assert.ok(Math.abs(result.scope2 - 1209.6) < 0.001);
  assert.ok(Math.abs(result.scope3 - 18) < 0.001);
  assert.ok(Math.abs(result.total - 1643.94) < 0.001);
});

test("zero is valid, while blank, negative, and mismatched units are blocked", () => {
  const zeroInputs = structuredClone(defaultInventoryInputs);
  for (const source of sourceDefinitions) zeroInputs[source.key].value = "0";
  const zeroResult = calculateInventory(zeroInputs, true);
  assert.equal(zeroResult.valid, true);
  assert.equal(zeroResult.total, 0);

  const blankInputs = structuredClone(defaultInventoryInputs);
  blankInputs.naturalGas.value = "";
  assert.equal(calculateInventory(blankInputs, true).valid, false);

  const negativeInputs = structuredClone(defaultInventoryInputs);
  negativeInputs.diesel.value = "-1";
  assert.equal(calculateInventory(negativeInputs, true).valid, false);

  const unitInputs = structuredClone(defaultInventoryInputs);
  unitInputs.electricity.unit = "MWh";
  assert.equal(calculateInventory(unitInputs, true).valid, false);
});

test("disabled Scope 3 is not treated as zero and does not block the inventory", () => {
  const inputs = structuredClone(defaultInventoryInputs);
  inputs.businessTravel.value = "";
  inputs.businessTravel.unit = "km";
  const result = calculateInventory(inputs, false);
  assert.equal(result.valid, true);
  assert.equal(result.scope3, null);
  assert.ok(Math.abs(result.total - 1625.94) < 0.001);
});

test("missing evidence creates a warning without changing the calculation", () => {
  const inputs = structuredClone(defaultInventoryInputs);
  inputs.electricity.evidence = false;
  const result = calculateInventory(inputs, true);
  assert.equal(result.valid, true);
  assert.equal(result.warnings.length, 1);
  assert.ok(Math.abs(result.total - 1643.94) < 0.001);
});
