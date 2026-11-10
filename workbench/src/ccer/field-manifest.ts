export type CcerValueType = "text" | "longText" | "date" | "number" | "boolean" | "enum" | "records";
export type CcerRequired = "required" | "recommended" | "optional";
export type MissingPolicy = "blank" | "placeholder" | "blockFormalExport";

export interface CcerFieldDefinition {
  id: string;
  label: string;
  valueType: CcerValueType;
  required: CcerRequired;
  unit?: string;
  origin: "user" | "excel" | "system" | "example";
  step: number;
  wordSection: string;
  wordTag: string;
  excelRef?: string;
  validation?: string;
  missingPolicy: MissingPolicy;
}

const field = (
  id: string,
  label: string,
  valueType: CcerValueType,
  step: number,
  wordSection: string,
  options: Partial<Omit<CcerFieldDefinition, "id" | "label" | "valueType" | "step" | "wordSection" | "wordTag">> = {},
): CcerFieldDefinition => ({
  id,
  label,
  valueType,
  required: "optional",
  origin: "user",
  step,
  wordSection,
  wordTag: `ccer.${id}`,
  missingPolicy: "placeholder",
  ...options,
});

export const ccerFieldManifest: CcerFieldDefinition[] = [
  field("projectName", "项目名称", "text", 1, "封面、1.1", { required: "required", wordTag: "ccer.project.name", excelRef: "01_项目参数!E5", missingPolicy: "blockFormalExport" }),
  field("projectOwner", "项目业主", "text", 1, "1.2", { required: "required", wordTag: "ccer.project.owner", missingPolicy: "blockFormalExport" }),
  field("background.text", "项目背景", "longText", 1, "1.3"),
  field("activityDescription.text", "项目活动概述", "longText", 1, "1.4", { required: "recommended" }),
  field("participants", "参与方", "records", 1, "1.10", { required: "recommended", wordTag: "ccer.repeat.participants" }),
  field("participants.name", "参与方名称", "text", 1, "1.10", { required: "required", wordTag: "ccer.participant.name", missingPolicy: "blockFormalExport" }),
  field("participants.role", "参与方角色", "text", 1, "1.10", { wordTag: "ccer.participant.role" }),
  field("participants.responsibilities", "参与方职责", "text", 1, "1.10", { wordTag: "ccer.participant.responsibilities" }),
  field("compilation.organization", "编制单位", "text", 1, "封面"),
  field("compilation.compiler", "编制人", "text", 1, "封面"),
  field("compilation.reportDate", "报告日期", "date", 1, "封面"),

  field("methodology.name", "方法学名称", "text", 2, "2", { required: "required", missingPolicy: "blockFormalExport" }),
  field("methodology.version", "方法学版本", "text", 2, "2", { required: "required", missingPolicy: "blockFormalExport" }),
  field("methodology.applicability.text", "方法学适用性", "longText", 2, "2", { required: "recommended" }),
  field("location.description", "项目位置", "text", 2, "3", { required: "required", missingPolicy: "blockFormalExport" }),
  field("location.longitude", "经度", "number", 2, "3", { unit: "°", validation: "-180 至 180" }),
  field("location.latitude", "纬度", "number", 2, "3", { unit: "°", validation: "-90 至 90" }),
  field("location.coordinateSystem", "坐标系", "text", 2, "3"),
  field("location.vectorDataDescription.text", "边界与矢量说明", "longText", 2, "3", { required: "required", missingPolicy: "blockFormalExport" }),

  field("timeline.startDate", "项目开始日期", "date", 3, "4", { required: "required", excelRef: "01_项目参数!E6", missingPolicy: "blockFormalExport" }),
  field("timeline.lifeYears", "项目寿命期", "number", 3, "4", { unit: "年", excelRef: "01_项目参数!E10", validation: "> 0" }),
  field("timeline.creditingStartDate", "计入期开始日期", "date", 3, "4", { required: "required", excelRef: "01_项目参数!E7", missingPolicy: "blockFormalExport" }),
  field("timeline.creditingEndDate", "计入期结束日期", "date", 3, "4", { required: "required", excelRef: "01_项目参数!E8", missingPolicy: "blockFormalExport" }),
  field("timeline.creditingYears", "计入期", "number", 3, "4", { unit: "年", excelRef: "01_项目参数!E9", validation: "> 0" }),
  field("tenure", "土地权属", "records", 3, "19", { required: "required", wordTag: "ccer.repeat.tenureRecords", missingPolicy: "blockFormalExport" }),
  ...["type", "holder", "documentName", "validUntil", "benefitRestriction", "note"].map((id) => field(`tenure.${id}`, { type: "权属类型", holder: "权利人", documentName: "权属文件", validUntil: "有效期", benefitRestriction: "减排权益限制", note: "备注" }[id]!, id === "validUntil" ? "date" : "text", 3, "19", { wordTag: `ccer.tenure.${id}` })),

  field("subcompartments", "碳层与小班", "records", 4, "3.4、8", { required: "required", wordTag: "ccer.repeat.subcompartments", excelRef: "02_碳层数据!A:Y", missingPolicy: "blockFormalExport" }),
  ...["forestUnit", "code", "areaHa", "species", "plantingYear", "preProjectLandUse", "note"].map((id) => field(`subcompartments.${id}`, { forestUnit: "林班", code: "小班编号", areaHa: "面积", species: "树种", plantingYear: "造林年份", preProjectLandUse: "造林前地类", note: "备注" }[id]!, ["areaHa", "plantingYear"].includes(id) ? "number" : "text", 4, "3.4、8", { wordTag: `ccer.subcompartment.${id}`, unit: id === "areaHa" ? "ha" : undefined, validation: id === "areaHa" ? "> 0" : id === "code" ? "项目内唯一" : undefined })),

  field("annualActivities", "年度活动", "records", 5, "9、11.13–11.15", { wordTag: "ccer.repeat.annualActivities", excelRef: "03_年度活动数据!A:J" }),
  ...["year", "layerCode", "clearingRate", "harvestingRate", "sourceDescription"].map((id) => field(`annualActivities.${id}`, { year: "年份", layerCode: "碳层编号", clearingRate: "清理比例", harvestingRate: "采伐比例", sourceDescription: "数据来源" }[id]!, ["year", "clearingRate", "harvestingRate"].includes(id) ? "number" : "text", 5, "9、11", { wordTag: `ccer.annualActivity.${id}`, unit: ["clearingRate", "harvestingRate"].includes(id) ? "%" : undefined, validation: ["clearingRate", "harvestingRate"].includes(id) ? "0 至 1" : undefined })),
  field("plots", "监测样地", "records", 5, "11、12", { wordTag: "ccer.repeat.monitoringPlots", excelRef: "04_样地信息!A:N" }),
  ...["period", "year", "layerCode", "plotCode", "areaM2", "longitude", "latitude"].map((id) => field(`plots.${id}`, { period: "监测期", year: "年份", layerCode: "碳层编号", plotCode: "样地编号", areaM2: "样地面积", longitude: "经度", latitude: "纬度" }[id]!, ["period", "layerCode", "plotCode"].includes(id) ? "text" : "number", 5, "11、12", { wordTag: `ccer.monitoringPlot.${id}`, unit: id === "areaM2" ? "m²" : ["longitude", "latitude"].includes(id) ? "°" : undefined, validation: id === "plotCode" ? "项目内唯一" : undefined })),
  field("trees", "每木检尺", "records", 5, "11.9–11.12", { wordTag: "ccer.repeat.treeMeasurements", excelRef: "05_每木检尺!A:U" }),
  ...["plotCode", "treeCode", "species", "dbhCm", "groundDiameterCm", "heightM", "crownWidthM"].map((id) => field(`trees.${id}`, { plotCode: "样地编号", treeCode: "林木编号", species: "树种", dbhCm: "胸径", groundDiameterCm: "地径", heightM: "树高", crownWidthM: "冠幅" }[id]!, ["plotCode", "treeCode", "species"].includes(id) ? "text" : "number", 5, "11.9–11.12", { wordTag: `ccer.tree.${id}`, unit: id.endsWith("Cm") ? "cm" : id.endsWith("M") ? "m" : undefined, validation: id === "treeCode" ? "同一样地内唯一" : undefined })),

  field("carbonPools", "碳库选择", "records", 6, "5", { excelRef: "01_项目参数!E13:E16" }),
  field("emissionSources", "排放源选择", "records", 6, "5"),
  field("speciesParameters", "树种参数", "records", 6, "9"),
  field("baseline.text", "基准线情景", "longText", 7, "6", { required: "required", missingPolicy: "blockFormalExport" }),
  field("additionality.text", "额外性论证", "longText", 7, "7", { required: "required", missingPolicy: "blockFormalExport" }),

  ...["organization", "responsibilities", "boundaryMonitoring", "activityMonitoring", "qaQc", "archiving"].map((id) => field(`monitoring.${id}.text`, { organization: "监测组织", responsibilities: "监测职责", boundaryMonitoring: "边界监测", activityMonitoring: "活动监测", qaQc: "质量保证与控制", archiving: "数据归档" }[id]!, "longText", 8, "11、16")),
  field("impacts.environmental.text", "环境影响", "longText", 8, "17"),
  field("impacts.social.text", "社会影响", "longText", 8, "18"),
  field("stakeholders", "利益相关方", "records", 8, "18"),
  field("risks.kRisk", "风险扣减率", "number", 8, "14", { unit: "%", origin: "excel", excelRef: "01_项目参数!E17、12_项目减排量!K", validation: "0 至 1" }),
  field("risks.description.text", "风险说明", "longText", 8, "14"),
  field("attachments", "附件", "records", 8, "20", { wordTag: "ccer.repeat.attachments" }),
  ...["name", "obtained", "documentNumber", "date", "relatedParcel", "validUntil", "note"].map((id) => field(`attachments.${id}`, { name: "附件名称", obtained: "已取得", documentNumber: "文件编号", date: "文件日期", relatedParcel: "关联地块", validUntil: "有效期", note: "备注" }[id]!, id === "obtained" ? "boolean" : ["date", "validUntil"].includes(id) ? "date" : "text", 8, "20", { wordTag: `ccer.attachment.${id}` })),

  field("annualResults", "年度核算结果", "records", 9, "1.9、9、10", { origin: "excel", wordTag: "ccer.repeat.annualResults", excelRef: "12_项目减排量、13_年度汇总" }),
  field("excel.checkResults", "Excel 检查结果", "records", 9, "9、10", { origin: "excel" }),
  field("narratives", "PDD 章节文本", "records", 10, "1–20"),
];

export const ccerFieldById = new Map(ccerFieldManifest.map((item) => [item.id, item]));

export function ccerStepForPath(path: string): number | undefined {
  const normalized = path.replace(/^ccer\./, "").replace(/\.\d+(?=\.|$)/g, "");
  let candidate = normalized;
  while (candidate) {
    const direct = ccerFieldById.get(candidate);
    if (direct) return direct.step;
    const cut = candidate.lastIndexOf(".");
    if (cut < 0) break;
    candidate = candidate.slice(0, cut);
  }
  return undefined;
}
