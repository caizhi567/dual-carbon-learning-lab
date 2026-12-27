import * as XLSX from "xlsx";
import { download, safeName } from "@/src/reports/data-exchange";
import { calculateInventory, rowFormulaText, type InventoryResult } from "./calculate";
import { gasLabels, type InventorySheet, type RegionalProject } from "./model";
import { officialSources } from "./reference";

function sheetName(title: string, index: number): string {
  const clean = title.replace(/[\\/?*[\]:]/g, "·");
  return `${String(index).padStart(2, "0")}_${clean}`.slice(0, 31);
}

function build(rows: Array<Array<string | number>>, widths: number[]): XLSX.WorkSheet {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = widths.map((wch) => ({ wch }));
  return ws;
}

export function buildRegionalWorkbook(project: RegionalProject): Uint8Array {
  const result = calculateInventory(project);
  const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(wb, build([
    ["区域级别温室气体清单 · 项目信息"],
    ["项目名称", project.name],
    ["行政区域", project.region],
    ["清单年度", project.year],
    ["编制单位", project.organization],
    ["清单边界与口径", project.boundary],
    ["纳入气体", project.gases.map((g) => gasLabels[g]).join("、")],
    ["清单总排放（tCO₂e）", Number(result.totalCo2e.toFixed(2))],
    ["已填排放源 / 全部排放源", `${result.filledRows} / ${result.totalRows}`],
    ["导出时间", new Date().toLocaleString("zh-CN")],
    ["说明", "本工作簿由碳咨询报告工作台生成。填入数值与结果列均为当前项目数据；正式上报前须按现行指南核对活动水平、因子、GWP 与单位换算。"],
  ], [26, 100]), "00_项目信息");

  project.sheets.forEach((sheet, index) => {
    XLSX.utils.book_append_sheet(wb, buildSheet(sheet, result), sheetName(sheet.title, index + 1));
  });

  const gasKeys = ["CO2", "CH4", "N2O", "HFCs", "PFCs", "SF6"] as const;
  const summary: Array<Array<string | number>> = [
    ["部门", ...gasKeys.map((g) => `${gasLabels[g]}（t）`), "合计 CO₂e（t）", "占比（%）"],
    ...result.domains.map((d) => [
      d.name, ...gasKeys.map((g) => Number(d.gases[g].toFixed(2))),
      Number(d.co2e.toFixed(2)), Number((d.share * 100).toFixed(2)),
    ]),
    ["总计", ...gasKeys.map((g) => Number(result.gasTotals[g].toFixed(2))), Number(result.totalCo2e.toFixed(2)), 100],
    [],
    ["折算说明", "部门 CO₂e = Σ（气体量 × GWP）；GWP 取 AR5 百年值：CH₄ 28、N₂O 265、SF₆ 23500、CF₄ 6630，其余含氟气体以指南附表为准"],
    ["口径提示", "土地利用、土地利用变化和林业可为负值（净吸收）；生物质燃烧 CO₂ 记零；电力按净调入口径列示"],
  ];
  XLSX.utils.book_append_sheet(wb, build(summary, [34, 18, 18, 18, 18, 18, 18, 20, 14]), "90_五部门汇总");

  XLSX.utils.book_append_sheet(wb, build([
    ["排序", "排放源", "所属部门", "工作表", "气体", "CO₂e（t）", "占比（%）", "累计（%）", "关键类别"],
    ...result.keyCategories.map((k, i) => [
      i + 1, k.label, result.domains.find((d) => d.key === k.domain)?.name ?? "", k.sheetTitle,
      gasLabels[k.gas], Number(k.co2e.toFixed(2)), Number((k.share * 100).toFixed(2)),
      Number((k.cumulative * 100).toFixed(2)), k.key ? "是" : "否",
    ]),
    [],
    ["判据", "按 |CO₂e| 从大到小排序，累计占比首次达到 80% 的那一行（含）之前的类别为关键类别"],
  ], [8, 32, 30, 26, 18, 18, 14, 14, 12]), "91_关键类别");

  XLSX.utils.book_append_sheet(wb, build([
    ["排放源（关键类别）", "估算方法", "活动水平不确定度（%）", "排放因子不确定度（%）", "合成不确定度（%）", "关联排放源 CO₂e（t）", "对总量贡献（%）"],
    ...result.uncertainty.map((u) => [
      u.label, u.method, u.activityU, u.factorU, Number(u.combined.toFixed(2)),
      Number(u.linkedCo2e.toFixed(2)), Number(u.contribution.toFixed(2)),
    ]),
    [],
    ["合成公式", "③ = √(①² + ②²)；总量按各源排放量加权后开方，或直接做蒙特卡洛模拟"],
    ["填报口径", "填 ±% 的相对值，不填绝对值；同一源多年沿用同一方法才有可比性"],
  ], [30, 26, 24, 24, 20, 22, 18]), "92_不确定度");

  XLSX.utils.book_append_sheet(wb, build([
    ["类别", "名称", "版本 / 页码", "用途说明", "链接"],
    ...officialSources.map((s) => [s.kind, s.title, s.version, s.use, s.url]),
    [],
    ["工作表", "对应依据"],
    ...project.sheets.map((s) => [s.title, s.source]),
  ], [16, 46, 34, 60, 90]), "99_依据与口径");

  return new Uint8Array(XLSX.write(wb, { bookType: "xlsx", type: "array", compression: true }));
}

function buildSheet(sheet: InventorySheet, result: InventoryResult): XLSX.WorkSheet {
  const c = sheet.columns;
  const header = ["排放源 / 类别", "气体", c[0].label, c[1].label, c[2].label, c[3].label,
    "GWP", "气体量（t）", "CO₂e（t）", "复核公式", "来源与口径"];
  const rows: Array<Array<string | number>> = [
    [`${sheet.eyebrow} · ${sheet.title}`],
    ["计算式", sheet.formula],
    ["依据", sheet.source],
    [],
    header,
  ];
  let gasSum = 0;
  let co2eSum = 0;
  for (const r of sheet.rows) {
    const res = result.rows.find((x) => x.id === r.id && x.sheetId === sheet.id);
    gasSum += res?.gasTons ?? 0;
    co2eSum += res?.co2e ?? 0;
    rows.push([
      r.label, gasLabels[r.gas], r.values.a, r.values.b, r.values.c, r.values.d, r.gwp,
      Number((res?.gasTons ?? 0).toFixed(2)), Number((res?.co2e ?? 0).toFixed(2)),
      rowFormulaText(sheet, r), r.note,
    ]);
  }
  rows.push(["合计", "", "", "", "", "", "", Number(gasSum.toFixed(2)), Number(co2eSum.toFixed(2)), "", ""]);
  rows.push([], ["列口径", c.map((x) => `${x.label}（${x.unit}）${x.hint ? "：" + x.hint : ""}`).join("；")]);
  return build(rows, [30, 18, 20, 20, 20, 20, 12, 18, 18, 56, 70]);
}

export function exportRegionalWorkbook(project: RegionalProject) {
  const bytes = buildRegionalWorkbook(project);
  download(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    `${safeName(project.name || "区域温室气体清单")}_${project.year || "清单"}_区域温室气体清单.xlsx`);
}

export function exportRegionalJson(project: RegionalProject) {
  download(new Blob([JSON.stringify(project, null, 2)], { type: "application/json" }),
    `${safeName(project.name || "区域温室气体清单")}.json`);
}
