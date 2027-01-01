import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);

test("企业温室气体核算指南新增行业边界与排放源步骤", async () => {
  const guideData = await readFile(new URL("workbench/src/accounting/ghg-guide.ts", root), "utf8");
  const guideComponent = await readFile(new URL("workbench/src/components/org-ghg-guide.tsx", root), "utf8");

  assert.ok(guideData.includes('id: "industry"'));
  assert.ok(guideData.includes("行业边界与排放源"));
  assert.ok(guideComponent.includes('selected.id === "industry"'));
  assert.ok(guideComponent.includes("IndustrySection"));

  for (const industry of ["发电行业", "钢铁行业", "水泥行业", "电解铝行业", "其他暂未纳入碳市场交易的行业", "化工", "有色", "平板玻璃", "石化", "民航", "造纸"]) {
    assert.ok(guideData.includes(industry), `缺少行业：${industry}`);
  }
  for (const phrase of ["企业层级", "工序层级", "阳极效应", "炭阳极", "兰炭", "氧化亚氮", "自备电厂", "二氧化碳回收利用量"]) {
    assert.ok(guideData.includes(phrase), `缺少内容：${phrase}`);
  }
});
