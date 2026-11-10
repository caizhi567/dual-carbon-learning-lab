import { calculateEmissions, calculateProduct } from "@/src/calculation/emission";
import { calculateForestry } from "@/src/calculation/forestry";
import type { CarbonProject } from "@/src/types/project";

const number = (value: number, digits = 2) => new Intl.NumberFormat("zh-CN", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
const percent = (value: number) => `${number(value * 100, 1)}%`;

export function buildNarrative(project: CarbonProject): string[] {
  if (project.kind === "forestry") {
    const result = calculateForestry(project.forestry, project.forestrySettings);
    const topSpecies = result.bySpecies[0];
    return [
      `项目纳入计算的小班总面积为 ${number(result.totalAreaHa)} ha。按照当前方法学配置，项目计入期内预计累计产生净碳汇量 ${number(result.netTco2e)} tCO2e，年均净碳汇量约为 ${number(result.annualTco2e)} tCO2e/a。`,
      topSpecies ? `${topSpecies.name}的净碳汇贡献为 ${number(topSpecies.value)} tCO2e，占项目净碳汇量的 ${percent(result.netTco2e > 0 ? topSpecies.value / result.netTco2e : 0)}。` : "尚无足够数据分析树种贡献。",
      `当前结果使用的树种参数和方法学配置应结合项目适用文件与实测数据复核；未核实项已列入报告风险清单。`,
    ];
  }
  if (project.kind === "product") {
    const product = project.products[0];
    if (!product) return ["尚未建立产品，无法生成生命周期分析。"];
    const result = calculateProduct(product);
    const top = [...result.stages].sort((a, b) => b.value - a.value)[0];
    return [
      `${product.name}生命周期总排放为 ${number(result.total)} tCO2e。${result.perUnit === null ? "产品产量缺失，暂不能计算单位产品碳足迹。" : `按功能单位“${product.functionalUnit}”计算，单位产品碳足迹为 ${number(result.perUnit, 4)} tCO2e/${product.outputUnit}。`}`,
      top ? `${top.name}阶段排放为 ${number(top.value)} tCO2e，占生命周期总排放的 ${percent(result.total > 0 ? top.value / result.total : 0)}，是当前主要贡献阶段。` : "尚无足够数据分析生命周期阶段贡献。",
    ];
  }
  const result = calculateEmissions(project.activities);
  const top = result.bySource[0];
  return [
    `本项目核算期内温室气体排放总量为 ${number(result.total)} tCO2e。其中，Scope 1 为 ${number(result.byScope[1])} tCO2e，Scope 2 为 ${number(result.byScope[2])} tCO2e，Scope 3 为 ${number(result.byScope[3])} tCO2e。`,
    top ? `${top.name}产生的排放为 ${number(top.value)} tCO2e，占总排放量的 ${percent(result.total > 0 ? top.value / result.total : 0)}，为当前主要排放来源。` : "尚无足够数据识别主要排放源。",
  ];
}
