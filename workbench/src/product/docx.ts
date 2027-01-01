import {
  AlignmentType, Document, Footer, Header, HeadingLevel, Packer, PageNumber, Paragraph,
  ShadingType, Table, TableCell, TableOfContents, TableRow, TextRun, WidthType,
} from "docx";
import { PRODUCT_BOUNDARY_LABELS, PRODUCT_LCA_REFERENCES, LCA_MODELING_URL } from "./model";
import { buildProductReportData } from "./report-data";
import { validateProject } from "@/src/validation/project";
import type { CarbonProject } from "@/src/types/project";

type Block = Paragraph | Table | TableOfContents;

const pending = "【待填写】";
const show = (value?: string | number | null) => {
  if (value === undefined || value === null) return pending;
  const text = String(value).trim();
  return text || pending;
};
const num = (value: number, digits = 2) => new Intl.NumberFormat("zh-CN", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
const pct = (value: number) => `${num(value * 100, 1)}%`;

const h1 = (text: string) => new Paragraph({ text, heading: HeadingLevel.HEADING_1, pageBreakBefore: true });
const h2 = (text: string) => new Paragraph({ text, heading: HeadingLevel.HEADING_2 });
const h3 = (text: string) => new Paragraph({ text, heading: HeadingLevel.HEADING_3 });
const body = (text: string) => new Paragraph({ text, spacing: { after: 160 }, alignment: AlignmentType.JUSTIFIED });
const bullet = (text: string) => new Paragraph({ text, bullet: { level: 0 }, spacing: { after: 100 } });

function table(columns: string[], rows: Array<Array<string | number>>) {
  const size = columns.length > 7 ? 15 : columns.length > 5 ? 16 : 18;
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [columns, ...rows].map((row, rowIndex) => new TableRow({
      tableHeader: rowIndex === 0,
      children: row.map((value) => new TableCell({
        shading: rowIndex === 0 ? { type: ShadingType.CLEAR, fill: "EDF5F1", color: "auto" } : undefined,
        margins: { top: 70, bottom: 70, left: 100, right: 100 },
        children: [new Paragraph({
          spacing: { after: 0 },
          children: [new TextRun({ text: show(value), bold: rowIndex === 0, size, color: rowIndex === 0 ? "174F46" : "1C2A27" })],
        })],
      })),
    })),
  });
}

export async function buildProductDocxBlob(project: CarbonProject, mode: "draft" | "formal" = "draft") {
  if (project.kind !== "product") throw new Error("仅产品碳足迹核算项目可使用此模板");
  const data = buildProductReportData(project);
  if (!data) throw new Error("尚未建立产品，无法生成产品碳足迹报告");
  const issues = validateProject(project).filter((issue) => issue.severity !== "info");
  if (mode === "formal") {
    const errors = issues.filter((issue) => issue.severity === "error");
    if (errors.length) throw new Error(`正式版仍有 ${errors.length} 项待处理：${errors.slice(0, 3).map((issue) => issue.message).join("；")}`);
  }
  const { product, profile } = data;
  const boundaryName = PRODUCT_BOUNDARY_LABELS[profile.boundaryType];
  const topStage = [...data.stages].sort((a, b) => b.value - a.value)[0];
  const blocks: Block[] = [];

  // 封面
  blocks.push(
    new Paragraph({ text: project.report.title || "产品碳足迹核算报告", heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, spacing: { before: 2100, after: 360 } }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 180 }, children: [new TextRun({ text: show(product.name || project.info.name), size: 32, bold: true, color: "174F46" })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 900 }, children: [new TextRun({ text: `${data.unitLabel}：${show(product.functionalUnit)} · 边界：${boundaryName}`, size: 22, color: "557166" })] }),
    table(["报告信息", "内容"], [
      ["项目名称", show(project.info.name)],
      ["产品名称", show(product.name)],
      [data.unitLabel, show(product.functionalUnit)],
      ["委托单位", show(project.report.client || project.info.client)],
      ["编制单位 / 人", show(project.report.compiler)],
      ["报告日期", show(project.report.date)],
      ["报告状态", mode === "draft" ? "草稿（待填写、待核实及教学示例内容已标记）" : "正式版"],
    ]),
  );
  if (mode === "draft") {
    blocks.push(new Paragraph({
      spacing: { before: 240 },
      children: [new TextRun({ text: "说明：本文件为工作台自动生成的产品碳足迹核算报告草稿；标注为【待填写】【待核实】或教学示例的内容，不得直接用于对外声明、认证或监管申报。", italics: true, color: "8A5A16", size: 18 })],
    }));
  }

  // 目录
  blocks.push(
    new Paragraph({ text: "目录", heading: HeadingLevel.HEADING_1, pageBreakBefore: true, spacing: { after: 200 } }),
    new TableOfContents("目录", { hyperlink: true, headingStyleRange: "1-3" }),
  );

  // 摘要
  blocks.push(
    h1("摘要"),
    table(["核心指标", "结果"], [
      ["生命周期总排放", `${num(data.total)} tCO2e`],
      ["单位产品碳足迹", data.perUnitKg === null ? "待补充产量" : `${num(data.perUnitKg, 3)} kgCO2e/${data.outputUnit}`],
      ["核算目的", show(data.purposeText)],
      [data.unitLabel, show(product.functionalUnit)],
      ["基准流", show(data.referenceFlow)],
      ["产量", `${num(data.output, 0)} ${data.outputUnit}`],
      ["主要贡献阶段", topStage && topStage.value > 0 ? `${topStage.name}（${num(topStage.value)} tCO2e，占 ${pct(topStage.share)}）` : "待录入有效数据"],
    ]),
    ...data.narrative.slice(0, 4).map(body),
  );

  // 1 核算目标与范围
  blocks.push(
    h1("1 核算目标与范围"),
    h2("1.1 核算目标与用途"),
    body(`本报告依据${profile.reportStandard}及课程产品碳足迹核算流程，对${show(product.name)}在核算期内的生命周期温室气体排放进行量化。核算目的为：${data.purposeText.replace(/[。；;]+$/, "")}。`),
    body("本报告未开展第三方独立核查，不构成认证、审定或对外符合性声明。正式对外使用前，应由项目负责人对数据、因子、边界和结论进行复核。"),
    h2("1.2 产品、功能单位或声明单位与基准流"),
    table(["项目", "内容"], [
      ["产品名称", show(product.name)],
      ["基准单位类型", data.unitLabel],
      [data.unitLabel, show(product.functionalUnit)],
      ["基准流", show(data.referenceFlow)],
      ["产量", `${num(data.output, 0)} ${data.outputUnit}`],
      ["核算年度", show(project.info.year)],
      ["委托单位", show(project.info.client)],
      ["项目地点", show(project.info.location)],
    ]),
    h2("1.3 系统边界"),
    body(`边界类型：${boundaryName}。`),
    body(`系统边界说明：${show(project.info.boundary)}`),
    table(["边界要素", "说明"], [
      ["边界类型", boundaryName],
      ["时间边界", show(profile.timeBoundary)],
      ["地理边界", show(data.geographicBoundary)],
      ["取舍原则", show(profile.cutOffCriteria)],
      ["排除项", profile.exclusions || "未填写（如无排除项请说明）"],
      ["分配情形", data.allocationLabel],
      ["分配方法", show(profile.allocationMethod)],
      ["特殊排放 / 清除与产品规则", profile.specialConsiderations || "未填写（如不涉及请注明“不涉及”）"],
    ]),
    h2("1.4 核算原则"),
    bullet("相关性、准确性：选择适合被评估产品的数据和方法，保证产品碳足迹量化准确、可验证、相关且不误导，并尽量减少偏差和不确定性。"),
    bullet("完整性、一致性：核算过程覆盖对产品温室气体排放和清除有实质贡献的所有过程，并保持边界、数据与统计期一致，便于进行有意义的比较。"),
    bullet("避免重复计算：核算与分配方式应避免产品系统内温室气体排放量和清除量的重复计算，直接表达产品本身的碳排放情况。"),
    h2("1.5 核算依据"),
    bullet(`核算标准：${profile.reportStandard}。`),
    bullet(`生命周期评价参考：${PRODUCT_LCA_REFERENCES}。`),
    bullet("教材依据：《碳资产管理》第 3 章 3.4 节产品碳足迹核算（含 3.4.3 案例分析及表 3-40 汇总口径）。"),
  );

  // 2 生命周期清单分析
  blocks.push(
    h1("2 生命周期清单分析"),
    h2("2.1 数据收集与数据质量"),
    body("清单数据收集范围包括产品生命周期内各单元过程的物料输入与输出、能源使用、运输及废弃物处理等。应尽量采用来自组织实际拥有、运行或控制过程的初级数据；无法获取初级数据时，采用次级数据库数据，并说明数据库来源、年份以及地域、技术代表性。"),
    body(`数据来源与清单数据库：${show(profile.dataSources)}`),
    body(`数据质量说明：${show(data.dataQualityText)}`),
    table(["数据统计项", "数量 / 说明"], [
      ["活动数据条数", `${data.quality.count} 条`],
      ["数据类型（初级 / 现场 / 次级 / 未标注）", `${data.quality.primary} / ${data.quality.siteSpecific} / ${data.quality.secondary} / ${data.quality.unlabeled}`],
      ["数据质量（高 / 中 / 低）", `${data.quality.high} / ${data.quality.medium} / ${data.quality.low}`],
      ["已标记核实", `${data.quality.verified} 条`],
      ["待核实或教学示例", `${data.quality.unverified} 条`],
      ["时间边界", show(profile.timeBoundary)],
    ]),
    h2("2.2 生命周期阶段活动数据"),
  );
  if (data.stages.length) {
    data.stages.forEach((stage, index) => {
      blocks.push(h3(`${index + 1}. ${stage.name}`));
      blocks.push(table(
        ["活动名称", "类型", "数据类型", "数量", "单位", "排放因子", "因子来源", "凭证编号", "质量", "排放量（tCO2e）"],
        stage.rows.length
          ? stage.rows.map((row) => [row.name, row.category, row.dataTypeLabel, row.quantity, row.unit, row.factorText, row.source || pending, row.evidence || pending, row.qualityLabel, num(row.result, 4)])
          : [["尚无活动数据", "—", "—", "—", "—", "—", "—", "—", "—", "—"]],
      ));
      blocks.push(body(`阶段小计：${num(stage.value)} tCO2e，占生命周期总排放的 ${pct(stage.share)}。`));
    });
  } else {
    blocks.push(body("尚未建立生命周期阶段。"));
  }
  blocks.push(
    h2("2.3 建模工具与数据库"),
    body(`建模工具 / 数据库：${profile.modelingTool || "未填写外部建模工具，当前结果由工作台按清单数据人工计算汇总。"}`),
    body("教材列出的常用 LCA 软件包括 GaBi、SimaPro、OpenLCA、eFootprint 等，常用数据库包括 Ecoinvent、ELCD、U.S. LCI、CLCD 等；实际采用时须说明软件或数据库名称、版本与年份，并评估其地域、技术和时间代表性。"),
    body(`如需开展生命周期建模，可使用在线 LCA 建模平台：${LCA_MODELING_URL}。工作台可按 GIS-LCA 平台“过程导入模板”生成 Excel 建模数据文件并打开平台；平台暂不支持跨站自动回填，登录后请在“导入导出 → Excel 格式”中选择该文件，建模或匹配结果需复核后再回填本工作台。`),
  );

  // 3 碳足迹计算
  blocks.push(
    h1("3 碳足迹计算"),
    h2("3.1 计算公式"),
    body("E = Σ(Qi × Ci)　（式 3-54）"),
    body("式中：E 为产品碳足迹；Qi 为第 i 项活动水平数据，单位为吨、立方米、千瓦时、吨公里等；Ci 为单位活动碳排放因子，单位为二氧化碳当量/单位。计算时将活动数据换算至因子对应的活动单位，并将 kgCO2e 因子乘以 0.001 换算为 tCO2e 后求和。"),
    h2("3.2 生命周期阶段排放汇总"),
    table(
      ["生命周期阶段", "排放量（tCO2e）", "占比"],
      data.stages.length
        ? [...data.stages.map((stage) => [stage.name, num(stage.value), pct(stage.share)]), ["合计", num(data.total), "100.0%"]]
        : [["尚无生命周期阶段", "0.00", "0.0%"]],
    ),
    h2("3.3 产品碳足迹排放量汇总（教材表 3-40 口径）"),
    table(["项目", "数量"], [
      ...data.stages.map((stage, index) => [`${index + 1}. ${stage.name}排放（tCO2e）`, num(stage.value)]),
      ["总排放量（tCO2e）", num(data.total)],
      [`${product.name || "产品"}（${data.outputUnit}）`, `产量 ${num(data.output, 0)}`],
      [`单位产品碳排放量（kgCO2e/${data.outputUnit}）`, `${data.perUnitKg === null ? "待补充产量" : num(data.perUnitKg, 3)}（= 总排放量 × 1000 ÷ 产量）`],
    ]),
    h2("3.4 活动数据热点"),
  );
  if (data.hotspots.length) {
    blocks.push(table(
      ["排名", "生命周期阶段", "活动名称", "排放量（tCO2e）", "占生命周期总排放"],
      data.hotspots.slice(0, 8).map((row, index) => [String(index + 1), row.stageName, row.name, num(row.result), pct(row.share)]),
    ));
  } else {
    blocks.push(body("尚无有效活动数据热点。"));
  }

  // 4 结果解释
  blocks.push(
    h1("4 结果解释"),
    h2("4.1 结果说明"),
    ...data.narrative.slice(1, 4).map(body),
    h2("4.2 数据质量与不确定性"),
    body(`本次清单共录入 ${data.quality.count} 条活动数据，其中数据质量高/中/低分别为 ${data.quality.high}/${data.quality.medium}/${data.quality.low} 条；已标记核实 ${data.quality.verified} 条，待核实或教学示例 ${data.quality.unverified} 条（其中示例标记 ${data.quality.demo} 条）。`),
    body(`不确定性说明：${data.uncertaintyText}`),
    h2("4.3 敏感性分析"),
    body(data.sensitivityText),
    ...(data.sensitivity.length ? [table(
      ["热点活动", "基准排放（tCO2e）", "占比", "±10% 对总量影响（tCO2e）", `±10% 对单位碳足迹影响（kgCO2e/${data.outputUnit}）`],
      data.sensitivity.map((row) => [row.name, num(row.result), pct(row.share), `±${num(row.deltaTotal)}`, row.deltaPerUnitKg === null ? "待补充产量" : `±${num(row.deltaPerUnitKg, 3)}`]),
    )] : []),
    h2("4.4 局限性"),
    body(data.limitationsText),
    body(`主要假设：${(profile.assumptions || "未填写").replace(/[。；;]+$/, "")}。`),
    body(`排除项：${(profile.exclusions || "未填写").replace(/[。；;]+$/, "")}。`),
  );

  // 5 结论与建议
  const conclusion = data.total > 0 && data.perUnitKg !== null
    ? `${product.name || "本产品"}按“${product.functionalUnit || `${data.unitLabel}待填写`}”核算，生命周期总排放为 ${num(data.total)} tCO2e，单位产品碳足迹为 ${num(data.perUnitKg, 3)} kgCO2e/${data.outputUnit}。${topStage && topStage.value > 0 ? `主要贡献阶段为${topStage.name}，占生命周期总排放的 ${pct(topStage.share)}。` : ""}`
    : "当前活动数据或产量不足，尚未形成有效的产品碳足迹核算结论。";
  blocks.push(
    h1("5 结论与建议"),
    h2("5.1 核算结论"),
    body(conclusion),
    ...(project.report.customConclusion?.trim() ? [body(`人工结论：${project.report.customConclusion.trim()}`)] : []),
    h2("5.2 改进建议"),
    ...data.recommendations.map(bullet),
    ...(profile.recommendations?.trim() ? [body(`人工建议：${profile.recommendations.trim()}`)] : []),
  );

  // 6 参考依据
  blocks.push(
    h1("6 参考依据与说明"),
    bullet(`核算标准：${profile.reportStandard}。`),
    bullet(`生命周期评价参考：${PRODUCT_LCA_REFERENCES}。`),
    bullet("教材依据：《碳资产管理》第 3 章 3.4 节产品碳足迹核算，含 3.4.2 核算原则、3.4.3 案例分析（电容器用压嵌绝缘套管）与表 3-40 汇总口径。"),
    bullet(`建模与数据库：如采用外部 LCA 软件或数据库，应在 2.3 节列明名称、版本和年份；在线 LCA 建模工具：${LCA_MODELING_URL}。`),
    bullet("本报告由本地工作台根据项目录入数据自动生成；所有结果均应结合原始凭证、适用标准和参数来源复核。"),
  );

  // 附录
  blocks.push(
    h1("附录 A 活动数据与证据索引"),
    table(
      ["序号", "生命周期阶段", "活动名称", "排放因子", "因子来源", "凭证编号", "状态"],
      data.rows.length
        ? data.rows.map((row, index) => [
          String(index + 1), row.stageName, row.name, row.factorText, row.source || pending,
          row.evidence || "待填写", row.verified && !row.isDemo ? "已标记核实" : "待核实 / 示例",
        ])
        : [["—", "—", "尚无活动数据", "—", "—", "—", "—"]],
    ),
    h1("附录 B 复核清单"),
  );
  if (issues.length) {
    blocks.push(...issues.map((issue) => bullet(`[${issue.severity === "error" ? "必须处理" : "建议复核"}] ${issue.message}`)));
  } else {
    blocks.push(body("当前必填项完整，未发现阻断性问题。正式出具前仍应复核原始凭证、功能单位或声明单位、系统边界和参数来源。"));
  }
  blocks.push(body("说明：本报告为核算主体自行编制或内部复核用报告，未开展第三方核查，不构成认证或审定结论。"));

  const document = new Document({
    styles: {
      default: { document: { run: { font: "Microsoft YaHei", size: 21 }, paragraph: { spacing: { line: 340 } } } },
      paragraphStyles: [
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: "Microsoft YaHei", bold: true, size: 30, color: "174F46" }, paragraph: { spacing: { before: 260, after: 160 } } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: "Microsoft YaHei", bold: true, size: 24, color: "1F5B50" }, paragraph: { spacing: { before: 220, after: 110 } } },
        { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: "Microsoft YaHei", bold: true, size: 22, color: "2D665A" }, paragraph: { spacing: { before: 150, after: 90 } } },
      ],
    },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `产品碳足迹核算报告 · ${product.name || project.info.name}`, color: "6B7F78", size: 16 })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun("第 "), new TextRun({ children: [PageNumber.CURRENT] }), new TextRun(" 页")] })] }) },
      children: blocks,
    }],
  });
  return Packer.toBlob(document);
}
