import {
  AlignmentType, Document, Footer, HeadingLevel, PageNumber, Packer, Paragraph, Table, TableCell, TableOfContents, TableRow, TextRun, WidthType,
} from "docx";
import type { CarbonProject } from "@/src/types/project";
import { calculateCets, fmt, type CetsCalcResult } from "./calc";
import {
  ALUMINUM_CARBONATES, ALUMINUM_DEFAULTS, CEMENT_ALT_RAW, CEMENT_CLINKER_EF, CETS_GUIDES, cetsGuide,
  fuelDefaults, STEEL_CARBON_PRODUCT, STEEL_CARBON_RAW, STEEL_CARBONATES, STEEL_ELECTRODE_EF,
} from "./factors";
import { cetsProfileRows, cetsQualityNarrative, cetsReportTables, cetsSources, type CetsReportTable } from "./report";
import type { CetsData } from "./types";

type Block = Paragraph | Table | TableOfContents;
const pending = "【待填写】";
const show = (value?: string) => (value && value.trim() ? value.trim() : pending);
const h1 = (text: string) => new Paragraph({ text, heading: HeadingLevel.HEADING_1, pageBreakBefore: true });
const h2 = (text: string) => new Paragraph({ text, heading: HeadingLevel.HEADING_2 });
const body = (text: string, indent = false) => new Paragraph({ text: show(text), spacing: { after: 140 }, indent: indent ? { firstLine: 420 } : undefined });

function table(columns: string[], rows: string[][], compact = false) {
  const data = rows.length ? rows : [columns.map(() => pending)];
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [columns, ...data].map((row, rowIndex) => new TableRow({
      children: row.map((value) => new TableCell({
        children: [new Paragraph({ children: [new TextRun({ text: show(value), bold: rowIndex === 0, size: compact || columns.length > 6 ? 16 : 19 })] })],
      })),
    })),
  });
}

/** 报告题名：企业温室气体排放报告（发电设施 / 钢铁行业 / 水泥行业 / 铝冶炼行业） */
export function cetsReportTitle(data: CetsData) {
  const guide = cetsGuide(data.industry);
  return guide ? `企业温室气体排放报告（${guide.facility}）` : "企业温室气体排放报告";
}

export async function buildCetsDocxBlob(project: CarbonProject, mode: "draft" | "formal" = "draft") {
  const data = project.cets;
  if (project.kind !== "emission" || !data) throw new Error("当前项目不是全国碳市场组织碳排放核算项目");
  const calc = calculateCets(data);
  if (calc.verdict.status !== "in") throw new Error("当前企业未纳入全国碳市场配额履约管理范围，暂不出具本行业排放报告。");
  if (mode === "formal" && !calc.dataComplete) throw new Error("正式版仍有待填写项：请先填写活动数据并完成计算。");
  const guide = cetsGuide(data.industry);
  if (!guide) throw new Error("请先选择企业所属行业");

  const qualityText = cetsQualityNarrative(data);
  const blocks: Block[] = [
    new Paragraph({ text: "企业温室气体排放报告", heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, spacing: { before: 1900, after: 200 } }),
    new Paragraph({ text: `（${guide.facility}）`, alignment: AlignmentType.CENTER, spacing: { after: 700 } }),
    new Paragraph({ text: show(project.info.client || project.info.name), alignment: AlignmentType.CENTER, spacing: { after: 260 } }),
    new Paragraph({ text: `报告年度：${project.info.year || pending} 年`, alignment: AlignmentType.CENTER, spacing: { after: 140 } }),
    new Paragraph({ text: `编制单位／人：${show(project.report.compiler)}`, alignment: AlignmentType.CENTER, spacing: { after: 140 } }),
    new Paragraph({ text: `编制日期：${show(project.report.date)}`, alignment: AlignmentType.CENTER, spacing: { after: 500 } }),
    new Paragraph({ text: `核算依据：${guide.guidelineTitle}（${guide.guidelineCode}）`, alignment: AlignmentType.CENTER, spacing: { after: 100 } }),
    new Paragraph({ text: mode === "draft" ? "草稿 · 未完成内容标记为【待填写】" : "正式版", alignment: AlignmentType.CENTER, spacing: { after: 100 } }),
    new Paragraph({ text: "目录", pageBreakBefore: true, spacing: { after: 250 } }),
    new TableOfContents("目录", { hyperlink: true, headingStyleRange: "1-3" }),

    h1("一、报告主体基本信息"),
    table(["项目", "内容"], cetsProfileRows(project, data)),
    h2("纳入全国碳市场管理范围判定"),
    body(calc.verdict.reason),
    body(`年度直接排放量（纳入判定）：${fmt(data.annualDirectEmission, 2)} tCO₂e；纳入门槛：2.6 万吨二氧化碳当量（26,000 tCO₂e）。`),

    h1("二、核算边界与排放源"),
    body(guide.boundary),
    h2("排放源识别"),
    table(["排放源", "核算内容", "温室气体", "指南依据"], guide.sources.map((source) => [source.name, source.desc, source.gas, source.basis])),
    body(guide.applyNote),

    h1("三、核算方法"),
    body(`主要公式：${guide.formula}`),
    ...guide.steps.flatMap((step, index) => [h2(`${index + 1}. ${step.title}`), ...step.points.map((point) => body(`• ${point}`, true))]),

    h1("四、排放量计算过程"),
    table(["项目", "计算公式", "结果", "单位"], calc.audits.map((line) => [line.label, line.formula, fmt(line.result, 4), line.unit]), true),
    h2("核算结果汇总"),
    table(["指标", "数值"], calc.metrics.map((metric) => [metric.label, metric.value])),
    new Paragraph({ spacing: { before: 160 }, children: [new TextRun({ text: `${calc.totalLabel}：${fmt(calc.total, 2)} tCO₂e`, bold: true, size: 24 })] }),
    ...(calc.warnings.length ? [h2("待复核事项"), ...calc.warnings.map((warning) => body(`• ${warning}`, true))] : []),

    h1("五、数据质量控制"),
    h2("数据质量控制方案"),
    body(qualityText.dqPlan),
    h2("计量与检测说明"),
    body(qualityText.meterNote),
    h2("证据与台账说明"),
    body(qualityText.evidenceNote),
    body(`内部复核人：${show(data.quality.reviewer)}；复核日期：${show(data.quality.reviewDate)}`),

    h1("六、报告附表"),
    body(`本报告按${guide.reportAppendix}格式编制，包含以下附表：`),
    ...guide.reportTables.map((name) => body(`□ ${name}`, true)),
    h2("附表内容"),
  ];

  const tables = cetsReportTables(project, data, calc);
  for (const item of tables) {
    blocks.push(h2(`${item.title}`));
    blocks.push(table(item.columns, item.rows, true));
    if (item.note) blocks.push(body(`注：${item.note}`));
  }

  const conclusion = project.report.customConclusion?.trim();
  const hasConclusion = !!conclusion;
  blocks.push(
    h1("七、声明"),
    body("本单位对本报告的真实性、完整性、准确性负责。如本报告中的信息及支撑材料与实际情况不符，本单位愿承担相应的法律责任，并承担由此产生的一切后果。"),
    body("特此声明。"),
    body(`法定代表人（或授权代表）：${pending}`),
    body(`报告主体（盖章）：${show(project.info.client)}`),
    body(`日期：${show(project.report.date)}`),
  );

  if (conclusion) blocks.push(h1("八、编制结论"), body(conclusion));

  blocks.push(h1(hasConclusion ? "九、编制依据与官方来源" : "八、编制依据与官方来源"));
  for (const source of cetsSources(data)) {
    blocks.push(body(`${source.name}${source.code ? `（${source.code}）` : ""}${source.date ? `，${source.date}` : ""}：${source.url}`));
  }
  blocks.push(body("本报告由 Carbon Report Studio 根据企业录入的活动数据、缺省因子与官方指南自动生成，不构成第三方核查结论；正式报送前应完成数据核实、内部复核与必要的第三方核查。"));

  blocks.push(h1("附录：资料清单"));
  for (const item of guide.checklist) blocks.push(body(`□ ${item}`, true));
  blocks.push(body(`报告主体（盖章）：${show(project.info.client)}`));

  return Packer.toBlob(createCetsDocument(blocks));
}

function createCetsDocument(blocks: Block[]) {
  return new Document({
    styles: {
      default: { document: { run: { font: "Microsoft YaHei", size: 21 }, paragraph: { spacing: { line: 360 } } } },
      paragraphStyles: [
        { id: "Heading1", name: "heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: "Microsoft YaHei", bold: true, size: 32 }, paragraph: { spacing: { before: 280, after: 180 } } },
        { id: "Heading2", name: "heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: "Microsoft YaHei", bold: true, size: 26 }, paragraph: { spacing: { before: 220, after: 120 } } },
      ],
    },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun("第 "), new TextRun({ children: [PageNumber.CURRENT] }), new TextRun(" 页")] })] }) },
      children: blocks,
    }],
  });
}

function cetsCover(title: string, subtitle: string, project: CarbonProject): Block[] {
  return [
    new Paragraph({ text: title, heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, spacing: { before: 1900, after: 200 } }),
    new Paragraph({ text: `（${subtitle}）`, alignment: AlignmentType.CENTER, spacing: { after: 700 } }),
    new Paragraph({ text: show(project.info.client || project.info.name), alignment: AlignmentType.CENTER, spacing: { after: 260 } }),
    new Paragraph({ text: `报告年度：${project.info.year || pending} 年`, alignment: AlignmentType.CENTER, spacing: { after: 140 } }),
    new Paragraph({ text: `编制单位／人：${show(project.report.compiler)}`, alignment: AlignmentType.CENTER, spacing: { after: 140 } }),
    new Paragraph({ text: `编制日期：${show(project.report.date)}`, alignment: AlignmentType.CENTER, spacing: { after: 420 } }),
  ];
}

function cetsFacilityTable(data: CetsData) {
  if (data.industry === "power") return {
    columns: ["机组名称", "燃料类型", "机组类别", "装机容量(MW)", "锅炉 / 燃气轮机", "锅炉类型", "汽轮机排汽冷却方式", "数据来源"],
    rows: data.power.units.map((u) => [show(u.unitName), show(u.fuelType), show(u.unitClass), fmt(u.capacityMw, 2), show(u.boiler), show(u.boilerType), show(u.coolingType), show(u.source)]),
  };
  if (data.industry === "steel") return {
    columns: ["工序名称", "主要产品", "产品产量(t)"],
    rows: data.steel.processProducts.map((p) => [show(p.process), show(p.product), fmt(p.output, 2)]),
  };
  if (data.industry === "cement") return {
    columns: ["生产线名称", "熟料类别", "熟料产量(t)", "数据来源"],
    rows: data.cement.lines.map((l) => [show(l.name), show(l.clinkerType), fmt(l.clinkerOutput, 2), show(l.source)]),
  };
  if (data.industry === "aluminum") return {
    columns: ["铝电解工序", "阳极消耗量(t)", "铝液产量(tAl)", "数据来源"],
    rows: data.aluminum.cells.map((c) => [show(c.name), fmt(c.anodeConsumption, 2), fmt(c.liquidAluminum, 2), show(c.source)]),
  };
  return { columns: ["项目", "内容"], rows: [] };
}

function cetsQualityParameterRows(industry: CetsData["industry"]) {
  if (industry === "power") return [
    ["燃料消耗量", "t 或 10⁴Nm³", "计量器具实测 / 贸易结算凭证", "月度", "按指南规定补测或采用保守取值，并说明原因"],
    ["收到基低位发热量", "GJ/t 或 GJ/10⁴Nm³", "每批次 / 每月检测；不具备条件时采用附录A缺省值", "月度 / 每批次", "采用指南规定的缺省值并说明"],
    ["收到基元素碳含量", "tC/t 或 tC/10⁴Nm³", "按指南规定频次检测；未实测时 Car = NCV × CC", "按指南规定", "采用适用缺省值并说明"],
    ["单位热值含碳量", "tC/GJ", "实测或采用附录A缺省值", "年度确定后保持一致", "采用缺省值"],
    ["碳氧化率", "%", "采用国家温室气体排放因子数据库 / 附录A缺省值", "年度", "采用适用缺省值"],
    ["发电量、供热量、运行小时数", "MW·h、GJ、h", "生产报表 / 结算凭证 / 计量记录", "月度", "按生产台账补齐并说明"],
  ];
  if (industry === "steel") return [
    ["化石燃料消耗量", "t 或 10⁴Nm³", "计量器具实测 / 贸易结算凭证", "月度", "按指南规定补测或采用保守取值，并说明原因"],
    ["化石燃料低位发热量", "GJ/t 或 GJ/10⁴Nm³", "每批次 / 每月检测；焦炭等按指南采用附录A缺省值", "月度 / 每批次", "采用指南规定的缺省值并说明"],
    ["单位热值含碳量", "tC/GJ", "采用附录A附表A.1缺省值", "年度确定后保持一致", "采用缺省值"],
    ["碳氧化率", "%", "采用附录A附表A.1缺省值", "年度", "采用适用缺省值"],
    ["碳酸盐、电极、含碳原料 / 含碳产品", "t", "计量记录 / 财务凭证；排放因子采用附录A附表A.2缺省值", "月度 / 每批次", "按指南规定处理并说明"],
    ["粗钢产量、工序产品产量", "t", "生产报表 / 计量记录", "月度", "按生产台账补齐并说明"],
  ];
  if (industry === "cement") return [
    ["化石燃料消耗量", "t 或 10⁴Nm³", "计量器具实测 / 贸易结算凭证", "月度", "按指南规定补测或采用保守取值，并说明原因"],
    ["收到基低位发热量", "GJ/t 或 GJ/10⁴Nm³", "每批次贸易结算凭证及对应检测报告，或附录A缺省值", "每批次 / 月度", "采用指南规定的缺省值并说明"],
    ["单位热值含碳量", "tC/GJ", "按燃料品种采用附录A缺省值", "年度确定后保持一致", "采用缺省值"],
    ["碳氧化率", "%", "按燃烧设备采用指南规定值（水泥窑 99% 等）", "年度", "采用适用缺省值"],
    ["熟料产量", "t", "盘库和生产统计（盘库方法见附录B）", "月度 / 年度", "按盘库方法和生产台账核实"],
    ["熟料过程排放因子", "tCO₂/t", "按熟料类别采用附录C附表C.1缺省值", "年度", "采用缺省值"],
    ["非碳酸盐替代原料消耗量及扣减系数", "t / tCO₂/t", "计量记录；扣减系数采用附录C附表C.2缺省值", "月度", "无法单独计量时按指南规定处理"],
  ];
  if (industry === "aluminum") return [
    ["化石燃料消耗量", "t 或 10⁴Nm³", "计量器具实测 / 贸易结算凭证", "月度", "按指南规定补测或采用保守取值，并说明原因"],
    ["低位发热量、单位热值含碳量、碳氧化率", "GJ/t、tC/GJ、%", "实测或采用附录A附表A.1缺省值", "月度 / 年度", "采用指南规定的缺省值并说明"],
    ["阳极消耗量", "t", "生产系统出库量 / 计量记录或按阳极块数量 × 单重计算", "月度", "按指南规定核实并说明"],
    ["铝液产量", "tAl", "电子汽车衡 / 电子吊秤计量记录", "月度", "按生产台账核实并说明"],
    ["阳极损失率、平均含硫量、平均灰分含量", "%", "采用附录A缺省值或实测", "年度", "采用缺省值并说明"],
    ["CF₄、C₂F₆ 排放因子及 GWP", "kg/tAl、—", "采用指南附录A缺省值", "年度", "采用缺省值"],
    ["碳酸盐消耗量及排放因子", "t、tCO₂/t", "计量记录；排放因子采用附录A附表A.3缺省值", "月度 / 年度", "至少每年检测或采用缺省值并说明"],
  ];
  return [];
}

/** 数据质量控制方案：按各行业指南附录 B（水泥为附录 D）的结构生成。 */
export async function buildCetsQualityPlanDocxBlob(project: CarbonProject) {
  const data = project.cets;
  if (project.kind !== "emission" || !data) throw new Error("当前项目不是全国碳市场组织碳排放核算项目");
  const guide = cetsGuide(data.industry);
  if (!guide) throw new Error("请先选择企业所属行业");
  const qualityText = cetsQualityNarrative(data);
  const blocks: Block[] = [
    ...cetsCover("数据质量控制方案", guide.facility, project),
    new Paragraph({ text: `依据：${guide.guidelineTitle}（${guide.guidelineCode}）${guide.qualityAppendix}`, alignment: AlignmentType.CENTER, spacing: { after: 450 } }),
    h1("一、数据质量控制方案的版本及修订"),
    table(["版本号", "制定（修订）时间", "首次制定或修订原因", "修订说明"], [["V1.0", show(project.report.date), "首次制定", "依据项目录入数据与指南要求自动生成，正式报送前请复核"]]),
    h1("二、重点排放单位情况"),
    table(["项目", "内容"], cetsProfileRows(project, data)),
    body(`主要产品及生产工艺：${data.profile.mainProduct || "【待填写】"}。`),
    body(`核算边界：${show(data.boundaryNote || guide.boundary)}`),
    h2("主要排放设施"),
    table(cetsFacilityTable(data).columns, cetsFacilityTable(data).rows),
    h1("三、数据的确定方式"),
    body("按指南要求确定各类活动数据、参数和排放因子的获取方式；数据缺失时应说明原因并按指南规定补测、采用缺省值或保守取值。"),
    table(["参数", "单位", "数据确定方式", "数据记录频次", "数据缺失时处理"], cetsQualityParameterRows(data.industry)),
    body(`计量器具与检测说明：${qualityText.meterNote}`),
    h1("四、数据内部质量控制和质量保证相关规定"),
    body(qualityText.dqPlan),
    body(`证据与台账说明：${qualityText.evidenceNote}`),
    body(`内部复核人：${show(data.quality.reviewer)}；复核日期：${show(data.quality.reviewDate)}。`),
    h1("五、采样、制样方案（如适用）"),
    body("煤炭等参数检测的采样、制样按指南和检测标准执行；具体采样点、采样频次、采样方式、缩分方法、制样设施和留样记录以检测报告及原始记录为准。"),
    h1("六、方案的执行、存证与修订"),
    body("关键参数和辅助参数按指南要求开展月度信息化存证（每月结束后 40 个自然日内上传全国碳市场管理平台）；原始记录、台账和凭证按规定期限保存。"),
    body("当核算边界、生产工艺、燃料品种、计量器具或数据来源发生重大变化时，应及时修订本方案并保留修订记录。"),
    body("本方案为工作台根据项目录入数据自动生成的草稿；正式报送时应按指南附录格式完善并履行内部审核程序。"),
    body(`报告主体（盖章）：${show(project.info.client)}`),
  ];
  return Packer.toBlob(createCetsDocument(blocks));
}

/** 信息公开表：按各行业指南附录 D（水泥为附录 F）生成。 */
export async function buildCetsDisclosureDocxBlob(project: CarbonProject) {
  const data = project.cets;
  if (project.kind !== "emission" || !data) throw new Error("当前项目不是全国碳市场组织碳排放核算项目");
  const calc = calculateCets(data);
  const guide = cetsGuide(data.industry);
  if (!guide) throw new Error("请先选择企业所属行业");
  if (calc.verdict.status !== "in") throw new Error("当前企业未纳入全国碳市场配额履约管理范围，暂不出具信息公开表");
  const p = data.profile;
  const address = p.address || project.info.location;
  const sectionTotal = (key: string) => calc.sections.find((item) => item.key === key)?.total ?? 0;
  const blocks: Block[] = [
    ...cetsCover("企业温室气体排放报告信息公开表", guide.facility, project),
    new Paragraph({ text: `依据：${guide.guidelineTitle}（${guide.guidelineCode}）${guide.disclosureAppendix}`, alignment: AlignmentType.CENTER, spacing: { after: 420 } }),
  ];
  const numerals = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
  let sectionIndex = 0;
  const section = (title: string) => {
    blocks.push(h1(`${numerals[sectionIndex++]}、${title}`));
  };
  const reportAgencyRows: string[][] = [
    ["编制报告的技术服务机构名称", show(p.technicalServiceAgency)],
    ["编制报告的技术服务机构统一社会信用代码", show(p.technicalServiceAgencyCode)],
  ];
  const allAgencyRows: string[][] = [
    ...reportAgencyRows,
    ["检验检测和计量器具维护校准服务机构名称", show(p.testingServiceAgency)],
    ["检验检测和计量器具维护校准服务机构统一社会信用代码", show(p.testingServiceAgencyCode)],
  ];
  const addChanges = () => {
    section("生产经营变化情况");
    blocks.push(body(p.productionChanges || "【待填写】企业合并、分立、关停或搬迁、地理边界变化、主要生产系统关停或新增、核算边界或排放源变化等情况。"));
  };
  const addAgencies = (title = "编制温室气体排放报告的技术服务机构情况") => {
    section(title);
    blocks.push(table(["信息项", "内容"], allAgencyRows));
  };

  section("基本信息");
  if (data.industry === "power") {
    blocks.push(table(["信息项", "内容"], [
      ["重点排放单位名称", show(project.info.client)],
      ["统一社会信用代码", show(p.creditCode)],
      ["法定代表人姓名", show(p.legalRep)],
      ["生产经营场所地址及邮政编码", `${show(address)}${p.postalCode?.trim() ? `（邮政编码：${p.postalCode.trim()}）` : ""}`],
      ["行业分类", guide.label],
      ["纳入全国碳排放权交易市场的行业子类", show(p.cetsSubClass || guide.code)],
    ]));
    section("机组及生产设施信息");
    blocks.push(table(
      ["机组名称", "燃料类型", "机组类别", "装机容量（MW）", "锅炉类型", "汽轮机排汽冷却方式"],
      data.power.units.map((unit) => [
        show(unit.unitName), show(unit.fuelType), show(unit.unitClass), fmt(unit.capacityMw, 2), show(unit.boilerType), show(unit.coolingType),
      ]),
    ));
    section("元素碳含量和低位发热量的确定方式");
    const monthHeaders = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
    blocks.push(
      table(
        ["机组", "参数", "确定方式说明", ...monthHeaders, "数据来源"],
        data.power.units.flatMap((unit) => [
          ["元素碳含量", "每批次／每日检测加权平均或每月缩分样检测；未实测时按指南采用 Car = NCV × CC", ...monthHeaders.map(() => "—"), show(unit.source)],
          ["低位发热量", "每批次／每月检测；不具备检测条件时按指南采用附录 A 缺省值", ...monthHeaders.map(() => "—"), show(unit.source)],
        ].map((row) => [show(unit.unitName), ...row])),
        true,
      ),
      body("按机组逐月填写自行检测（检测设备、检测频次、校准频次、测定方法标准）、委托检测（机构名称、报告编号、检测日期、方法标准）或未实测（采用缺省值）等信息；上表“确定方式 / 数据来源”可先填写摘要，正式公开时再补充逐月明细。"),
    );
    section("排放量信息");
    blocks.push(table(["信息项", "内容"], [
      ["全部机组二氧化碳排放总量（tCO₂）", fmt(calc.total, 2)],
      ["报告年度", `${project.info.year || pending} 年`],
    ]));
    addChanges();
    section("编制温室气体排放报告的技术服务机构情况");
    blocks.push(table(["信息项", "内容"], reportAgencyRows));
    section("提供煤质分析报告的检验检测机构情况");
    blocks.push(table(["信息项", "内容"], [
      ["本年度提供煤质分析报告的检验检测机构／实验室名称", show(p.coalTestingAgency)],
      ["本年度提供煤质分析报告的检验检测机构／实验室统一社会信用代码", show(p.coalTestingAgencyCode)],
    ]));
    section("碳市场减排成效");
    blocks.push(table(["信息项", "内容"], [
      ["当年度实施的节能降碳技术措施的名称", show(p.carbonReductionName)],
      ["一次性投资（万元）", show(p.carbonReductionInvestment)],
      ["运维成本（万元/年）", show(p.carbonReductionOpex)],
      ["实施对象（锅炉、汽轮机、发电机、辅机系统等）", show(p.carbonReductionTarget)],
      ["改造增加能耗（吨标煤/年）", show(p.carbonReductionEnergy)],
      ["年度温室气体减排量（万吨二氧化碳）", show(p.carbonReductionReduction)],
    ]));
  } else {
    blocks.push(table(["信息项", "内容"], [
      ["企业名称", show(project.info.client)],
      ["统一社会信用代码", show(p.creditCode)],
      ["法定代表人姓名", show(p.legalRep)],
      ["生产经营场所地址", show(address)],
      ["纳入全国碳排放权交易市场的行业分类及代码", guide.code],
      ["纳入全国碳排放权交易市场的行业子类", show(p.cetsSubClass || guide.facility)],
    ]));
    if (data.industry === "cement") {
      section("生产线及排放设施信息");
      const facility = cetsFacilityTable(data);
      blocks.push(table(facility.columns, facility.rows));
    } else if (data.industry === "aluminum") {
      section("铝电解工序生产信息");
      const facility = cetsFacilityTable(data);
      blocks.push(table(facility.columns, facility.rows));
    }
    section("温室气体排放量信息");
    const emissionRow = data.industry === "cement"
      ? ["熟料生产核算边界二氧化碳排放总量（tCO₂）", fmt(sectionTotal("cement-fuel") + sectionTotal("cement-process"), 2)]
      : data.industry === "aluminum"
        ? ["全部铝电解工序温室气体排放总量（tCO₂e）", fmt(sectionTotal("al-raw") + sectionTotal("al-effect"), 2)]
        : ["企业层级二氧化碳排放总量（tCO₂）", fmt(calc.total, 2)];
    blocks.push(table(["信息项", "内容"], [
      emissionRow,
      ["报告年度", `${project.info.year || pending} 年`],
    ]));
    addChanges();
    addAgencies();
  }

  blocks.push(
    new Paragraph({ text: "说明", heading: HeadingLevel.HEADING_2, spacing: { before: 260, after: 100 } }),
    body("本表由工作台根据项目录入数据自动生成，不构成第三方核查结论；正式报送前应按适用指南完成数据核实、内部复核和盖章确认。"),
    body(`报告主体（盖章）：${show(project.info.client)}`),
    body(`日期：${show(project.report.date)}`),
  );
  return Packer.toBlob(createCetsDocument(blocks));
}

/** 指南附录与参数依据：列出行业指南的附录索引、工具采用的附录A缺省值和辅助参数说明。 */
export async function buildCetsAppendixIndexDocxBlob(project: CarbonProject) {
  const data = project.cets;
  if (project.kind !== "emission" || !data) throw new Error("当前项目不是全国碳市场组织碳排放核算项目");
  const guide = cetsGuide(data.industry);
  if (!guide) throw new Error("请先选择企业所属行业");
  const purpose = (code: string) => {
    const appendix = `附录 ${code}`;
    if (appendix === guide.reportAppendix) return "年度排放报告（单独导出）";
    if (appendix === guide.qualityAppendix) return "数据质量控制方案（单独导出）";
    if (appendix === guide.disclosureAppendix) return "信息公开表（单独导出）";
    if (code === "A") return "参数缺省值（本文件列示工具采用值）";
    if (code === "B" && data.industry === "cement") return "熟料盘库方法";
    if (code === "C" && data.industry === "cement") return "熟料过程排放因子与替代原料扣减系数";
    if (code === "E") return "辅助参数报告项核算方法";
    return "指南参考/示例";
  };
  const blocks: Block[] = [
    ...cetsCover("指南附录与参数依据", guide.facility, project),
    new Paragraph({ text: `依据：${guide.guidelineTitle}（${guide.guidelineCode}）`, alignment: AlignmentType.CENTER, spacing: { after: 420 } }),
    h1("一、指南附录索引"),
    table(["附录", "名称", "本工具对应导出 / 用途"], guide.appendixIndex.map((item) => [`附录${item.code}`, item.title, purpose(item.code)])),
    h1("二、附录A 相关参数缺省值（工具采用值）"),
    body("以下缺省值来自工作台内置的指南附录A参数表，供核对和替换；正式填报时应以现行指南原文、附录表和最新国家温室气体排放因子数据库为准。"),
    h2("常用化石燃料相关参数"),
    table(["燃料品种", "低位发热量", "单位热值含碳量", "碳氧化率(%)", "单位说明"], fuelDefaults(guide.id).map((item) => [
      item.fuel, fmt(item.ncv, 3), fmt(item.cc, 5), fmt(item.of ?? 0, 1),
      item.state === "gas" ? "低位发热量 GJ/10⁴Nm³；单位热值含碳量 tC/GJ" : "低位发热量 GJ/t；单位热值含碳量 tC/GJ",
    ])),
  ];
  if (data.industry === "steel") {
    blocks.push(
      h2("其他排放因子（钢铁附录A附表A.2）"),
      table(["参数", "类型", "缺省值"], [
        ...STEEL_CARBONATES.map(([name, value]) => ["碳酸盐", name, fmt(value, 3)]),
        ["电极", "电极", fmt(STEEL_ELECTRODE_EF, 3)],
        ...STEEL_CARBON_RAW.map(([name, value]) => ["含碳原料", name, fmt(value, 3)]),
        ...STEEL_CARBON_PRODUCT.map(([name, value]) => ["含碳产品", name, fmt(value, 3)]),
      ]),
    );
  }
  if (data.industry === "cement") {
    blocks.push(
      h2("熟料过程排放因子（水泥附录C附表C.1）"),
      table(["熟料名称", "过程排放因子（tCO₂/t）"], CEMENT_CLINKER_EF.map(([name, value]) => [name, fmt(value, 3)])),
      h2("常用非碳酸盐替代原料扣减系数（水泥附录C附表C.2）"),
      table(["原料名称", "扣减系数（tCO₂/t）"], CEMENT_ALT_RAW.map(([name, value]) => [name, fmt(value, 3)])),
    );
  }
  if (data.industry === "aluminum") {
    blocks.push(
      h2("能源作为原材料用途排放因子及过程参数（铝冶炼附录A）"),
      table(["参数", "缺省值", "说明"], [
        ...ALUMINUM_CARBONATES.map(([name, value]) => ["碳酸盐排放因子", fmt(value, 4), `${name}，tCO₂/t`]),
        ["阳极损失率", `${fmt(ALUMINUM_DEFAULTS.lossRate, 2)}%`, "阳极净耗计算参数"],
        ["阳极平均含硫量", `${fmt(ALUMINUM_DEFAULTS.sulfur, 2)}%`, "阳极净耗计算参数"],
        ["阳极平均灰分含量", `${fmt(ALUMINUM_DEFAULTS.ash, 2)}%`, "阳极净耗计算参数"],
        ["CF₄ 排放因子", `${fmt(ALUMINUM_DEFAULTS.efCf4, 4)} kgCF₄/tAl`, "阳极效应计算参数"],
        ["C₂F₆ 排放因子", `${fmt(ALUMINUM_DEFAULTS.efC2f6, 4)} kgC₂F₆/tAl`, "阳极效应计算参数"],
        ["CF₄ GWP", fmt(ALUMINUM_DEFAULTS.gwpCf4, 0), "IPCC AR5 全球增温潜势"],
        ["C₂F₆ GWP", fmt(ALUMINUM_DEFAULTS.gwpC2f6, 0), "IPCC AR5 全球增温潜势"],
      ]),
    );
  }
  const auxNote = data.industry === "cement"
    ? "水泥行业辅助参数报告表见附表 E.6；熟料盘库方法见附录 B；过程排放因子及替代原料扣减系数见附录 C。"
    : data.industry === "power"
      ? "发电设施辅助参数报告项见附表 C.6；辅助参数计算方法按指南附录 E 执行。"
      : data.industry === "steel"
        ? "钢铁行业辅助参数报告项见附表 C.6；工序消耗电量、热量等辅助参数核算方法按指南附录 E 执行。"
        : "铝冶炼行业辅助参数报告项见附表 C.11—C.13；辅助参数核算方法按指南附录 E 执行。";
  blocks.push(
    h1("三、辅助参数与计算方法"),
    body(auxNote),
    body(`主要核算公式：${guide.formula}`),
    h1("四、使用说明"),
    body("本文件为工作台根据内置指南数据和项目录入信息生成的附录依据索引，不是指南原文；正式填报、核查或信息公开前，请以生态环境部现行指南原文、附录表和全国碳市场管理平台要求为准。"),
    body(`报告主体（盖章）：${show(project.info.client)}`),
  );
  return Packer.toBlob(createCetsDocument(blocks));
}

export { CETS_GUIDES };
