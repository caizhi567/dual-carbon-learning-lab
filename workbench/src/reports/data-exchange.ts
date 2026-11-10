"use client";

import * as XLSX from "xlsx";
import { parseAndMigrateProject } from "@/src/migrations/project";
import type { ActivityRecord, CarbonProject, ForestrySubcompartment } from "@/src/types/project";

export function exportProjectJson(project: CarbonProject) {
  download(new Blob([JSON.stringify(project, null, 2)], { type: "application/json;charset=utf-8" }), `${safeName(project.info.name)}.carbon.json`);
}

export function exportProjectCsv(project: CarbonProject) {
  const rows = project.kind === "forestry"
    ? project.forestry.map((row) => ({ 林班: row.forestUnit, 小班编号: row.code, 面积ha: row.areaHa, 树种: row.species, 造林年份: row.plantingYear, 蓄积量m3ha: row.stockM3Ha, BEF: row.bef, 根茎比: row.rootShootRatio, 木材密度: row.woodDensityTPerM3, 含碳率: row.carbonFraction, 来源: row.sourceMeta.source, 已核实: row.sourceMeta.verified ? "是" : "否" }))
    : project.kind === "product"
      ? project.products.flatMap((product) => product.stages.flatMap((stage) => stage.activities.map((row) => ({ 产品: product.name, 生命周期阶段: stage.name, 活动名称: row.name, 活动数据: row.quantity, 单位: row.unit, 排放因子: row.factor, 因子质量单位: row.factorMassUnit, 因子活动单位: row.factorActivityUnit, 来源: row.sourceMeta.source, 已核实: row.sourceMeta.verified ? "是" : "否" }))))
      : project.activities.map((row) => ({ 范围: `Scope ${row.scope}`, 类别: row.category, 排放源: row.name, 活动数据: row.quantity, 单位: row.unit, 排放因子: row.factor, 因子质量单位: row.factorMassUnit, 因子活动单位: row.factorActivityUnit, 来源: row.sourceMeta.source, 已核实: row.sourceMeta.verified ? "是" : "否" }));
  const csv = XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(rows));
  download(new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" }), `${safeName(project.info.name)}.csv`);
}

export function exportProjectXlsx(project: CarbonProject) {
  const workbook = XLSX.utils.book_new();
  const info = XLSX.utils.aoa_to_sheet([
    ["Carbon Report Studio 项目数据包"],
    ["项目名称", project.info.name], ["项目类型", project.kind], ["核算年度", project.info.year], ["委托单位", project.info.client], ["项目地点", project.info.location], ["边界", project.info.boundary], ["DEMO", project.isDemo ? "是" : "否"],
  ]);
  XLSX.utils.book_append_sheet(workbook, info, "项目信息");
  if (project.kind === "forestry") {
    const rows = project.forestry.map((row) => ({ 林班: row.forestUnit, 小班编号: row.code, 面积ha: row.areaHa, 树种: row.species, 造林年份: row.plantingYear, 初始年龄: row.initialAge, 密度株ha: row.densityPerHa, 成活率: row.survivalRate, 保存率: row.preservationRate, 平均胸径cm: row.averageDbhCm, 平均树高m: row.averageHeightM, 蓄积量m3ha: row.stockM3Ha, BEF: row.bef, 根茎比: row.rootShootRatio, 木材密度: row.woodDensityTPerM3, 含碳率: row.carbonFraction, 基准线tCO2e: row.baselineTco2e, 项目排放tCO2e: row.projectEmissionsTco2e, 泄漏tCO2e: row.leakageTco2e, 缓冲率: row.bufferRate, 来源: row.sourceMeta.source, 来源年份: row.sourceMeta.sourceYear, 已核实: row.sourceMeta.verified ? "是" : "否", 备注: row.note }));
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), "小班数据");
  } else if (project.kind === "product") {
    const rows = project.products.flatMap((product) => product.stages.flatMap((stage) => stage.activities.map((activity) => ({ 产品: product.name, 产品产量: product.output, 产量单位: product.outputUnit, 功能单位: product.functionalUnit, 生命周期阶段: stage.name, 活动名称: activity.name, 物料: activity.materialName, 数量: activity.quantity, 单位: activity.unit, 排放因子: activity.factor, 因子单位: `${activity.factorMassUnit}/${activity.factorActivityUnit}`, 来源: activity.sourceMeta.source, 已核实: activity.sourceMeta.verified ? "是" : "否" }))));
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), "产品足迹数据");
  } else {
    const rows = project.activities.map((row) => ({ 范围: `Scope ${row.scope}`, 类别: row.category, 排放源: row.name, 活动数据: row.quantity, 单位: row.unit, 排放因子: row.factor, 因子质量单位: row.factorMassUnit, 因子活动单位: row.factorActivityUnit, 凭证编号: row.evidenceNo, 数据质量: row.quality, 来源: row.sourceMeta.source, 来源年份: row.sourceMeta.sourceYear, 已核实: row.sourceMeta.verified ? "是" : "否", 备注: row.note }));
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), "排放活动数据");
  }
  XLSX.writeFile(workbook, `${safeName(project.info.name)}.xlsx`, { compression: true });
}

export async function parseProjectJson(file: File): Promise<CarbonProject> {
  const value: unknown = JSON.parse(await file.text());
  try {
    return parseAndMigrateProject(value);
  } catch {
    throw new Error("不是有效的 Carbon Report Studio 项目文件");
  }
}

export function activityTemplate(): ActivityRecord {
  return { id: crypto.randomUUID(), scope: 1, category: "固定燃烧", name: "新增排放源", quantity: 0, unit: "kWh", factor: 0, factorMassUnit: "kgCO2e", factorActivityUnit: "kWh", quality: "medium", sourceMeta: { source: "待填写", verified: false, isDemo: false, owner: "user" } };
}

export function forestryTemplate(): ForestrySubcompartment {
  return { id: crypto.randomUUID(), forestUnit: "林班 01", code: `XB-${Date.now().toString().slice(-4)}`, areaHa: 0, species: "待填写", plantingYear: new Date().getFullYear(), initialAge: 1, densityPerHa: 0, survivalRate: 0, preservationRate: 0, averageDbhCm: 0, averageHeightM: 0, stockM3Ha: 0, bef: 0, rootShootRatio: 0, woodDensityTPerM3: 0, carbonFraction: 0, baselineTco2e: 0, projectEmissionsTco2e: 0, leakageTco2e: 0, bufferRate: 0.1, sourceMeta: { source: "待填写", verified: false, isDemo: false, owner: "user" } };
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function safeName(name: string) {
  return name.replace(/[\\/:*?"<>|]/g, "_").slice(0, 80) || "carbon-project";
}
