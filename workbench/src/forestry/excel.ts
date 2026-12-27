import * as XLSX from "xlsx";
import { download, safeName } from "@/src/reports/data-exchange";
import {
  A1_COVER, A3_PARAMS, A4_CARBON, B_PARAMS, C1_PARAMS, D1_PRODUCT, RISK_RATE,
} from "./params";
import {
  calculateForestry, formatDate, type ToolkitProject, type ToolkitResult,
} from "./calculate";

function sheet(rows: (string | number | null)[][], cols: number[]) {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = cols.map((wch) => ({ wch }));
  return ws;
}

function round(value: number, digits = 2) {
  const p = 10 ** digits;
  return Math.round((value + Number.EPSILON) * p) / p;
}

export function buildForestryWorkbook(project: ToolkitProject, precomputed?: ToolkitResult): Uint8Array {
  const result = precomputed || calculateForestry(project);
  const wb = XLSX.utils.book_new();
  const area = result.areaRows;

  // 01 面积拆分
  const areaRows: (string | number | null)[][] = [
    ["碳层面积拆分 · 以「合格面积」为计算基数，面积按亩列齐，公顷只在表尾换算"],
    ["说明：合格面积 = 针叶 + 阔叶 + 灌木；计入碳层 = 针叶 + 阔叶 = 合格 − 灌木；1 hm² = 15 亩。"],
    [],
    ["序号", "造林年度", "作业项目名称", "乡镇", "林种", "设计树种", "设计混交比例", "作业面积(亩)参考", "合格面积(亩)", "针叶占比", "阔叶占比", "灌木占比", "针叶面积(亩)", "阔叶面积(亩)", "灌木面积(亩)剔除", "计入碳层面积(亩)", "校核(亩)", "归入碳层", "表A.3树种组", "计入碳层(hm²)", "灌木林(hm²)", "拆分依据 / 备注"],
    ...area.map((row, index) => [
      index + 1, row.year, row.projectName, row.township, row.forestCategory, row.designSpecies, row.mixRatio,
      round(row.operationMu, 2), round(row.qualifiedMu, 2), round(row.coniferRatio, 4), round(row.broadleafRatio, 4), round(row.shrubRatio, 4),
      row.coniferMu, row.broadleafMu, row.shrubMu, row.includedMu, row.checkMu, row.layerLabel, row.group, row.includedHa, row.shrubHa, row.note,
    ]),
    ["合计", "", `${area.length} 个作业项目`, "", "", "", "", result.areaTotals.operationMu, result.areaTotals.qualifiedMu, "", "", "",
      result.areaTotals.coniferMu, result.areaTotals.broadleafMu, result.areaTotals.shrubMu, result.areaTotals.includedMu, result.areaTotals.checkMu,
      `${result.layerGroups.length} 个碳层`, "", result.areaTotals.includedHa, result.areaTotals.shrubHa, ""],
  ];
  XLSX.utils.book_append_sheet(wb, sheet(areaRows, [5, 9, 38, 22, 16, 30, 12, 13, 12, 8, 8, 8, 10, 10, 12, 12, 9, 16, 10, 12, 11, 42]), "01_面积拆分");

  // 02 碳层划分
  const layerRows: (string | number | null)[][] = [
    ["碳层划分：年份 × 树种（以合格面积计，灌木已剔除）"],
    [],
    ["层", "造林年度", "归入碳层", "表A.3树种组", "项目数", "合格面积(亩)", "针叶面积(亩)", "阔叶面积(亩)", "灌木剔除(亩)", "计入碳层(亩)", "计入碳层(hm²)", "灌木林(hm²)"],
    ...result.layerGroups.map((group, index) => [
      index + 1, group.year, group.label, group.group, group.count,
      group.qualifiedMu, group.coniferMu, group.broadleafMu, group.shrubMu, group.includedMu, group.includedHa, group.shrubHa,
    ]),
    ["合计", "", `${result.layerGroups.length} 个碳层`, "", area.length,
      result.areaTotals.qualifiedMu, result.areaTotals.coniferMu, result.areaTotals.broadleafMu, result.areaTotals.shrubMu,
      result.areaTotals.includedMu, result.areaTotals.includedHa, result.areaTotals.shrubHa],
  ];
  XLSX.utils.book_append_sheet(wb, sheet(layerRows, [6, 9, 18, 12, 8, 14, 13, 13, 13, 14, 13, 12]), "02_碳层划分");

  // 03 项目信息与碳层参数
  const infoRows: (string | number | null)[][] = [
    ["项目信息", ""],
    ["项目名称", project.name],
    ["项目所在地", project.location],
    ["A.3 适用地区", project.region],
    ["方法学版本", project.methodology],
    ["项目开工日期", project.startDate],
    ["计入期开始日期", project.creditingStartDate],
    ["计入期长度（年）", project.creditingYears],
    ["计入期结束日期（含当日）", result.endDate],
    ["非持久性风险扣减率", project.riskRate ?? RISK_RATE],
    ["计入面积(hm²)", result.totalAreaHa],
    ["基础信息合计", "已联动 " + result.layers.length + " 个碳层；计入碳层 " + result.areaTotals.includedMu.toFixed(2) + " 亩 = " + result.totalAreaHa.toFixed(2) + " hm²；另剔除灌木 " + result.areaTotals.shrubMu.toFixed(2) + " 亩 = " + result.areaTotals.shrubHa.toFixed(2) + " hm²"],
    [],
    ["层", "碳层名称", "树种", "林分", "表A.3树种组", "造林年份", "面积(hm²)", "盖度", "TBE(t/hm²)", "CF", "碳密度(tC/hm²)", "清除年份", "清除比例", "采伐年份", "采伐比例", "期初碳储量(tC/hm²)", "森林类型", "土壤类型", "首年平均林龄", "树种校验", "苗木年龄", "年固碳速率(表A.3首档)"],
    ...result.layers.map((item) => {
      const l = item.layer;
      return [
        item.layerNo, item.title, l.species, l.stand, item.effectiveGroup, item.year, round(item.areaHa, 4),
        l.cover, l.tbe, l.cf, round(l.tbe * l.cf, 4), l.clearYear || 0, l.clearRatio, l.harvestYear || 0, l.harvestRatio,
        l.initialC, l.forestType, l.soilType, item.age0, item.validation === "ok" ? "✔" : "✘ 查不到表A.3树种组", l.seedlingAge,
        item.annual[0]?.rate ?? "",
      ];
    }),
  ];
  XLSX.utils.book_append_sheet(wb, sheet(infoRows, [8, 26, 26, 12, 12, 10, 12, 8, 12, 8, 12, 10, 10, 10, 10, 15, 12, 10, 11, 16, 9, 14]), "03_项目信息与碳层参数");
  wb.Sheets["03_项目信息与碳层参数"]["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 1 } }];

  // 04 附录A 生物质
  const aRows: (string | number | null)[][] = [
    ["附录A. 生物质碳库碳储量年变化量（公式 A.1—A.10）"],
    [],
    ["层", "碳层名称", "年度序号", "起始年份", "起始日期", "结束日期", "平均林龄", "面积(hm²)", "林分", "盖度", "固碳速率(tC/hm²·a)", "GAIN(tCO₂e)", "LOSS_E(tCO₂e)", "LOSS_P(tCO₂e)", "LOSS(tCO₂e)", "BIOM(tCO₂e)", "44/12"],
  ];
  for (const item of result.layers) {
    for (const row of item.annual) {
      aRows.push([
        item.layerNo, item.title, row.seq, row.year, row.startDate, row.endDate, row.age, round(row.areaHa, 4), item.layer.stand,
        row.cover, row.rate ?? "", round(row.gain, 4), round(row.lossE, 4), round(row.lossP, 4), round(row.lossE + row.lossP, 4), round(row.biom, 4), round(44 / 12, 6),
      ]);
    }
  }
  XLSX.utils.book_append_sheet(wb, sheet(aRows, [5, 24, 8, 10, 11, 11, 9, 11, 10, 7, 13, 14, 14, 14, 14, 14, 9]), "04_附录A_生物质");

  // 05 附录B 死有机质
  const bRows: (string | number | null)[][] = [
    ["附录B. 死有机质碳库年变化量（公式 B.1—B.2）"],
    [],
    ["层", "碳层名称", "年度序号", "起始年份", "平均林龄", "面积(hm²)", "森林类型", "盖度", "固碳速率", "ΔC_BIOM(tC/a)", "枯落物比例", "枯死木比例", "DOM(tCO₂e)"],
  ];
  for (const item of result.layers) {
    for (const row of item.annual) {
      const l = item.layer;
      const ageIdx = Math.min(5, Math.max(1, Math.ceil(row.age / 10))) - 1;
      const b = B_PARAMS[l.forestType];
      const deltaBiomass = row.areaHa * (1 - row.cover) * (row.rate ?? 0);
      bRows.push([
        item.layerNo, item.title, row.seq, row.year, row.age, round(row.areaHa, 4), l.forestType, row.cover, row.rate ?? "",
        round(deltaBiomass, 4), b ? b.litter[ageIdx] / 100 : 0, b ? b.dead[ageIdx] / 100 : 0, round(row.dom, 4),
      ]);
    }
  }
  XLSX.utils.book_append_sheet(wb, sheet(bRows, [5, 24, 8, 10, 9, 11, 12, 7, 11, 12, 11, 11, 13]), "05_附录B_死有机质");

  // 06 附录C 土壤有机质
  const cRows: (string | number | null)[][] = [
    ["附录C. 土壤有机碳储量年变化量（公式 C.1）"],
    [],
    ["层", "碳层名称", "年度序号", "起始年份", "平均林龄", "面积(hm²)", "土壤类型", "δSOC(tC/hm²·a)", "SOC(tCO₂e)"],
  ];
  for (const item of result.layers) {
    for (const row of item.annual) {
      const idx = row.age <= 5 ? 0 : row.age <= 20 ? 1 : row.age <= 40 ? 2 : 3;
      const soil = C1_PARAMS[item.layer.soilType];
      cRows.push([
        item.layerNo, item.title, row.seq, row.year, row.age, round(row.areaHa, 4), item.layer.soilType,
        soil ? soil[idx] : 0, round(row.soc, 4),
      ]);
    }
  }
  XLSX.utils.book_append_sheet(wb, sheet(cRows, [5, 24, 8, 10, 9, 11, 10, 14, 14]), "06_附录C_土壤有机质");

  // 07 年度汇总
  const annualRows: (string | number | null)[][] = [
    ["计入期逐年减排量汇总（PDD B.6.4 口径）"],
    [],
    ["序号", "年份", "期间开始", "期间结束", "生物质 BIOM(tCO₂e)", "死有机质 DOM(tCO₂e)", "土壤 SOC(tCO₂e)", "项目清除量(tCO₂e)", "基准线清除量(tCO₂e)", "泄漏(tCO₂e)", "非持久性风险扣减(tCO₂e)", "项目减排量(tCO₂e)", "单位强度(tCO₂e/hm²·a)"],
    ...result.annual.map((row) => [
      row.seq, row.year, row.startDate, row.endDate, round(row.biom, 2), round(row.dom, 2), round(row.soc, 2),
      round(row.removal, 2), round(row.baseline, 2), round(row.leakage, 2), round(row.riskDeduction, 2), round(row.net, 2), round(row.intensity, 2),
    ]),
    ["合计", "", "", "", round(result.totals.biom, 2), round(result.totals.dom, 2), round(result.totals.soc, 2),
      round(result.totals.removal, 2), 0, 0, round(result.totals.riskDeduction, 2), round(result.totals.net, 2), round(result.totals.intensity, 2)],
    ["年均", "", "", "", "", "", "", "", "", "", "", round(result.totals.average, 2), ""],
  ];
  XLSX.utils.book_append_sheet(wb, sheet(annualRows, [5, 8, 12, 12, 15, 15, 15, 15, 15, 11, 17, 16, 18]), "07_年度减排量汇总");

  // 08 分碳层明细
  const detailRows: (string | number | null)[][] = [
    ["分碳层逐年明细（附录 A/B/C 汇总）"],
    [],
    ["层", "碳层名称", "年度序号", "年份", "平均林龄", "面积(hm²)", "固碳速率", "BIOM(tCO₂e)", "DOM(tCO₂e)", "SOC(tCO₂e)", "项目清除量(tCO₂e)"],
  ];
  for (const item of result.layers) {
    for (const row of item.annual) {
      detailRows.push([
        item.layerNo, item.title, row.seq, row.year, row.age, round(row.areaHa, 4), row.rate ?? "",
        round(row.biom, 2), round(row.dom, 2), round(row.soc, 2), round(row.removal, 2),
      ]);
    }
  }
  XLSX.utils.book_append_sheet(wb, sheet(detailRows, [5, 24, 8, 8, 9, 11, 10, 14, 14, 14, 15]), "08_分碳层逐年明细");

  // 09 参数与口径
  const paramRows: (string | number | null)[][] = [
    ["方法学参数与口径（CCER—14—001—V02）"],
    [],
    ["一、关键参数"],
    ["参数", "取值", "依据"],
    ["非持久性风险扣减率", project.riskRate ?? RISK_RATE, "表3、公式(4)：按乘法扣减"],
    ["44/12", round(44 / 12, 6), "C 与 CO₂ 相对分子质量比"],
    ["表A.3 适用地区", project.region, "按 地区 × 树种组 × 林龄档 查表"],
    ["单位", "1 hm² = 15 亩", "面积拆分表 T 列 = 计入碳层亩数 ÷ 15"],
    [],
    ["二、表 A.3 单位面积全林生物质固碳速率（当前地区：" + project.region + "）", "", "", "", "", "", "", "", "", ""],
    ["树种组", "0–10", "11–20", "21–30", "31–40", "41–50", "51–60", "61–70", "71–80"],
    ...Object.entries(A3_PARAMS[project.region] || {}).map(([species, values]) => [species, ...values]),
    [],
    ["三、表 B.1 枯落物 / 表 B.2 枯死木占比（%）"],
    ["森林类型", "枯落物1–10", "11–20", "21–30", "31–40", ">40", "枯死木1–10", "11–20", "21–30", "31–40", ">40"],
    ...Object.entries(B_PARAMS).map(([name, value]) => [name, ...value.litter, ...value.dead]),
    [],
    ["四、表 C.1 土壤有机碳密度年变化量 δSOC（tC/(hm²·a)）"],
    ["土壤类型", "≤5年", "6–20年", "21–40年", "≥41年"],
    ...Object.entries(C1_PARAMS).map(([name, values]) => [name, ...values]),
    [],
    ["五、表 A.1 造林前原有植被冠层盖度缺省值"],
    ["造林前地类", "造林类型", "冠层盖度"],
    ...A1_COVER.map((row) => [row.landUse, row.afforestationType, row.cover]),
    [],
    ["六、表 A.4 全林生物质含碳率 CFTotal（tC/t 干物质）"],
    ["森林类型", "全林 CFTotal"],
    ...Object.entries(A4_CARBON).map(([name, value]) => [name, value]),
    [],
    ["七、表 D.1 木竹产品 30 年后剩余碳储量占比"],
    ["产品来源", "采伐径级 DBH", "剩余碳储量占比"],
    ...D1_PRODUCT.map((row) => [row.source, row.dbh, row.ratio]),
    [],
    ["口径说明：设计阶段（损益法）；基准线清除量与泄漏取 0；木竹产品一般取 0，附录 D（07）与附录 A/B/C 并列，不叠加；计入期长度 20—40 年。"],
  ];
  XLSX.utils.book_append_sheet(wb, sheet(paramRows, [26, 14, 12, 12, 12, 12, 12, 12, 12, 12, 12]), "09_参数与口径");

  // 10 划分依据
  const basisRows: (string | number | null)[][] = [
    ["碳层划分依据与假设（合格面积口径 + 灌木剔除）"],
    [],
    ["一、本次改动：面积基数换成合格面积"],
    ["为什么改", "上一版用设计/作业面积，与验收合格面积差异较大。本次全部改用「合格面积」，作业面积只作参考列，不参与任何公式。"],
    ["总量", "合格面积合计 251,858.79 亩，作业面积 272,060.00 亩，差 -20,201.21 亩（-7.4%）。"],
    ["差异最大的项目", "2017 年岚县退耕还林：作业 40000 亩，合格仅 21933.63 亩（−18066 亩，占全部差额的 89%）；2016 年巩固退耕还林薪炭林 6000→4872.99；2017 双百灌木林改造 6000→4938.30。"],
    ["个别项目合格＞作业", "如 2014 石桥林场 310→353.69、2015 三北 3000→3547.69、2017 三北 30000→31884.66，属矢量核算后增加，按合格面积原样采用。"],
    [],
    ["二、方法学要求"],
    ["6.3.2 原条款", "可综合考虑立地条件（土壤类型、坡度坡向、海拔）以及造林时间、造林树种、造林密度等因素划分碳层，将无显著差别的地块划为同一碳层。"],
    ["7.3.4 实施阶段", "a) 造林时间、树种、密度变化时可调整碳层；d) 参数相近的碳层可以合并。"],
    ["判定原则", "只有会改变公式取值（表A.3 速率、表B.1/B.2 比例、表C.1 ΔSOC、表A.1 盖度）的因子才值得分层。"],
    [],
    ["三、为什么按「造林年度 × 树种」分层"],
    ["造林年度必分", "2022 年各层林龄 9—3 年，都落在表A.3 的 0–10 档；但跨入 11–20 档的年份是 2025—2031 年，各不相同。不分年度会同时跨档，油松 0.63→1.20、针阔混 1.03→2.08。"],
    ["树种必分", "表A.3「京津晋冀鲁」只有 10 个树种。设计里的杨树、榆树、桦树、白桦、辽东栎、五角枫、山桃、山杏、核桃、文冠果均无单列行，只能归「针阔混」1.03 或按主导树种取「油松」0.63。"],
    ["树种分两列填", "02 表 C 列填具体树种，D 列选「纯林 / 针阔混交」，E 列自动折成表A.3 树种组。纯林时 C 列必须与表A.3 原名一致。"],
    ["盖度统一 0.10", "按「灌木林地 + 乔木造林」取表A.1 缺省值。"],
    [],
    ["四、灌木剔除"],
    ["依据", "方法学 4.2 的「森林」只含乔木林、竹林和国家特别规定的灌木林。岚县年降水约 500 mm，不满足「400 mm 以下」这一通行认定，沙棘等灌木不属国家特别规定灌木林。"],
    ["处理", "灌木按混交比例从合格面积中拆出，单列于拆分表 O 列（亩）与 U 列（hm²），不计入碳层。合计 14129.61 亩 ＝ 941.97 hm²。"],
    ["不并进乔木层", "并进去等于给非森林植被记乔木固碳量，属高估；且表B.1「灌木」9.65%、表C.1「灌木」−0.20/0.10 只对应灌木林这一森林类型。"],
    [],
    ["五、面积拆分规则"],
    ["6:3:1", "针叶 60% / 阔叶 30% / 灌木 10%。"],
    ["7:3", "针叶 70% / 阔叶 30%，无灌木。"],
    ["6:4", "针叶 60% / 阔叶 40%。仅 2014 年补植工程，已并入同年纯林层。"],
    ["8:2（针:阔）", "针叶 80% / 阔叶 20%，阔叶＜30% 按油松纯林取 0.63。"],
    ["8:2（针:灌）/ 9:1（乔:灌）", "针叶 80%/90%，灌木 20%/10%，无阔叶；灌木剔除后余额全计针叶。"],
    ["比例填「1」", "100% 单一树种，全计针叶。"],
    [],
    ["六、参数取值与已确认口径见「填表说明与方法学核对」页签，或原 HTML 说明书。"],
  ];
  XLSX.utils.book_append_sheet(wb, sheet(basisRows, [24, 120]), "10_划分依据与说明");

  return new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx", compression: true }));
}

export function exportForestryWorkbook(project: ToolkitProject, precomputed?: ToolkitResult) {
  const bytes = buildForestryWorkbook(project, precomputed);
  const stamp = formatDate(new Date());
  download(
    new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    `${safeName(project.name || "CCER造林碳汇")}_40年减排量计算表_${stamp}.xlsx`,
  );
}

export function exportAreaWorkbook(project: ToolkitProject, precomputed?: ToolkitResult) {
  const result = precomputed || calculateForestry(project);
  const wb = XLSX.utils.book_new();
  const area = result.areaRows;
  const areaRows: (string | number | null)[][] = [
    ["碳层面积拆分 · 以「合格面积」为计算基数，面积按亩列齐，公顷只在表尾换算"],
    [],
    ["序号", "造林年度", "作业项目名称", "乡镇", "林种", "设计树种", "设计混交比例", "作业面积(亩)参考", "合格面积(亩)", "针叶占比", "阔叶占比", "灌木占比", "针叶面积(亩)", "阔叶面积(亩)", "灌木面积(亩)剔除", "计入碳层面积(亩)", "校核(亩)", "归入碳层", "表A.3树种组", "计入碳层(hm²)", "灌木林(hm²)", "拆分依据 / 备注"],
    ...area.map((row, index) => [
      index + 1, row.year, row.projectName, row.township, row.forestCategory, row.designSpecies, row.mixRatio,
      row.operationMu, row.qualifiedMu, row.coniferRatio, row.broadleafRatio, row.shrubRatio,
      row.coniferMu, row.broadleafMu, row.shrubMu, row.includedMu, row.checkMu, row.layerLabel, row.group, row.includedHa, row.shrubHa, row.note,
    ]),
    ["合计", "", `${area.length} 个作业项目`, "", "", "", "", result.areaTotals.operationMu, result.areaTotals.qualifiedMu, "", "", "",
      result.areaTotals.coniferMu, result.areaTotals.broadleafMu, result.areaTotals.shrubMu, result.areaTotals.includedMu, result.areaTotals.checkMu,
      `${result.layerGroups.length} 个碳层`, "", result.areaTotals.includedHa, result.areaTotals.shrubHa, ""],
  ];
  XLSX.utils.book_append_sheet(wb, sheet(areaRows, [5, 9, 38, 22, 16, 30, 12, 13, 12, 8, 8, 8, 10, 10, 12, 12, 9, 16, 10, 12, 11, 42]), "1_面积拆分");
  const layerRows: (string | number | null)[][] = [
    ["碳层划分：年份 × 树种（以合格面积计，灌木已剔除）"],
    [],
    ["层", "造林年度", "归入碳层", "表A.3树种组", "项目数", "合格面积(亩)", "针叶面积(亩)", "阔叶面积(亩)", "灌木剔除(亩)", "计入碳层(亩)", "计入碳层(hm²)", "灌木林(hm²)"],
    ...result.layerGroups.map((group, index) => [
      index + 1, group.year, group.label, group.group, group.count,
      group.qualifiedMu, group.coniferMu, group.broadleafMu, group.shrubMu, group.includedMu, group.includedHa, group.shrubHa,
    ]),
    ["合计", "", `${result.layerGroups.length} 个碳层`, "", area.length,
      result.areaTotals.qualifiedMu, result.areaTotals.coniferMu, result.areaTotals.broadleafMu, result.areaTotals.shrubMu,
      result.areaTotals.includedMu, result.areaTotals.includedHa, result.areaTotals.shrubHa],
  ];
  XLSX.utils.book_append_sheet(wb, sheet(layerRows, [6, 9, 18, 12, 8, 14, 13, 13, 13, 14, 13, 12]), "2_碳层划分");
  const bytes = new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx", compression: true }));
  download(
    new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    `${safeName(project.name || "CCER造林碳汇")}_碳层划分方案.xlsx`,
  );
}
