export type JumpMonth = {
  id: string;
  label: string;
  title: string;
  focus: string;
  course: number;
  workbench: string;
  checks: [string, string, string];
  deliverable: string;
};

export type JumpRecord = { scores: [number, number, number]; evidence: string };
export type JumpRecords = Record<string, JumpRecord>;

export const jumpMonths: JumpMonth[] = [
  { id: "2026-11", label: "2026.11", title: "把现有项目摸清", focus: "造林 CCER 项目", course: 4, workbench: "/workbench?course=4", checks: ["列清本人职责、项目阶段与下一交付节点", "建立 V02 方法学条款、版本与来源清单", "形成脱敏项目概况和资料缺口表"], deliverable: "项目概况卡、方法学来源表、缺口表" },
  { id: "2026-12", label: "2026.12", title: "做实地块适用性", focus: "权属与空间边界", course: 4, workbench: "/workbench?course=4", checks: ["梳理地块历史、现状与造林活动证据", "核对林木权属、减排量权属及需要的协议", "用 GIS/表格核对地块编号、面积与边界一致性"], deliverable: "地块—权属—证据对照表" },
  { id: "2027-01", label: "2027.01", title: "说清项目能否开发", focus: "基准线与风险", course: 4, workbench: "/workbench?course=4", checks: ["逐项核对适用条件与不能确认的条款", "写出基准线、额外性和可能的泄漏问题", "形成符合/不符合/待核实的风险清单"], deliverable: "方法学适用性与风险初筛" },
  { id: "2027-02", label: "2027.02", title: "把监测链建起来", focus: "监测与质控", course: 4, workbench: "/workbench?course=4", checks: ["列出碳层、样地与监测参数的对应关系", "为关键参数注明责任人、来源和频次", "完成一轮数据异常与缺项检查"], deliverable: "监测资料清单和质控记录" },
  { id: "2027-03", label: "2027.03", title: "形成可复核初稿", focus: "PDD 与计算底稿", course: 4, workbench: "/workbench", checks: ["独立编写本人负责的 PDD 章节", "让公式、单位、参数版本与原始凭证可追溯", "请同事复算一组结果并保留差异记录"], deliverable: "脱敏 PDD 章节与计算复核记录" },
  { id: "2027-04", label: "2027.04", title: "经历一次审核闭环", focus: "项目交付", course: 4, workbench: "/workbench", checks: ["整理甲方或内部审核意见，不虚构外部审定", "逐条记录问题、修改、证据与关闭状态", "向负责人汇报项目风险、待决策项和下一步"], deliverable: "审核意见闭环表和汇报摘要" },
  { id: "2027-05", label: "2027.05", title: "进入县域核算", focus: "清单框架", course: 2, workbench: "/workbench?course=2", checks: ["确认县域边界、年份、气体和项目口径", "按五大领域建立活动数据与责任单位目录", "争取负责一个领域或一组可独立核算的源"], deliverable: "县域清单目录和分工表" },
  { id: "2027-06", label: "2027.06", title: "把县域数据收准", focus: "数据与因子", course: 2, workbench: "/workbench?course=2", checks: ["为所负责领域收集数据及来源凭证", "标注因子版本、适用年份、单位和缺失项", "做重复计算、跨年口径与异常值检查"], deliverable: "数据来源表和质量检查记录" },
  { id: "2027-07", label: "2027.07", title: "独立算通一个领域", focus: "县域成果", course: 2, workbench: "/workbench?course=2", checks: ["独立完成一个领域或完整子类别计算", "让另一人按底稿复算并记录差异", "写出结果解释、限制条件与待核实项"], deliverable: "可复算计算底稿与结果说明" },
  { id: "2027-08", label: "2027.08", title: "补强山西岗位能力", focus: "重点行业与履约", course: 3, workbench: "/workbench?course=3", checks: ["选发电、钢铁、水泥或铝冶炼一个行业", "用现行官方指南梳理边界、数据质量与核查要点", "说明企业盘查、全国碳市场履约和 CCER 的区别"], deliverable: "一页行业核算与履约对照表" },
  { id: "2027-09", label: "2027.09", title: "把经历变成作品", focus: "求职案例", course: 6, workbench: "/workbench?course=6", checks: ["写一页脱敏 CCER 案例：职责、问题、措施、结果", "写一页脱敏县域核算案例并注明真实参与边界", "用岗位描述自测技术、沟通和交付能力缺口"], deliverable: "两份脱敏案例和岗位能力差距表" },
  { id: "2027-10", label: "2027.10", title: "完成投递前复核", focus: "能力验证", course: 5, workbench: "/workbench", checks: ["让同事或导师复核两个案例中的技术表述", "完成一次 CCER 与县域核算模拟面试", "整理修订后的简历、作品和薪酬底线"], deliverable: "复核意见、模拟面试记录、脱敏简历" },
];

export const jumpGates = [
  { month: "2026-12", check: 1, label: "权属与适用性证据能追溯" },
  { month: "2027-03", check: 2, label: "PDD 和计算底稿经过复算" },
  { month: "2027-04", check: 1, label: "至少完成一轮真实或内部审核闭环" },
  { month: "2027-07", check: 1, label: "独立核算领域经过他人复算" },
  { month: "2027-08", check: 2, label: "能区分三类业务的适用规则" },
  { month: "2027-09", check: 1, label: "两份脱敏案例真实反映本人贡献" },
  { month: "2027-10", check: 1, label: "通过一次模拟面试并完成改进" },
] as const;

export function passedJumpGates(records: JumpRecords) {
  return jumpGates.filter((gate) => records[gate.month]?.scores[gate.check] === 2 && Boolean(records[gate.month].evidence.trim()));
}
