export const CCER_TEMPLATE_URL = "/templates/造林碳汇CCER_计算及数据录入模板.xlsx";
export const CCER_TEMPLATE_SHA256 = "7e790d8ed70ec62459d77ab64d8bcdfb973f1aa0751dd2e24e5566bd240a0360";

export const ccerExcelCapacity = {
  subcompartments: 200,
  annualActivities: 200,
  plots: 200,
  trees: 500,
} as const;

export const ccerExcelInputWhitelist = {
  "01_项目参数": ["E5", "E6", "E7", "E8", "E10", "E13", "E14", "E15", "E16"],
  "02_碳层数据": { rows: [4, 203], columns: ["A", "C", "D", "E", "F", "G", "I", "K", "O", "P", "Q", "R", "S", "U", "V", "W", "X", "Y"] },
  "03_年度活动数据": { rows: [4, 203], columns: ["A", "C", "D", "E", "F", "G", "H", "I", "J"] },
  "04_样地信息": { rows: [4, 203], columns: ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"] },
  "05_每木检尺": { rows: [4, 503], columns: ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "R", "U"] },
} as const;

export const ccerExcelResultSheets = ["07_不确定性", "11_抽样设计", "12_项目减排量", "13_年度汇总", "21_检查结果"] as const;
