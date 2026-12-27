// 区域级别温室气体清单：可填项目的数据模型
// 结构依据《省级温室气体清单编制指南（2025 年版）》五大领域，
// 表式参考《碳资产管理》第 3 章表 3-8～3-26 与《碳配额一本通》第 43～49 页「六张可填表」。
// 预设因子仅在教材/指南明确给出数值时填入，并逐行标注来源；未给出的留空由编制人核对后填写。

export type GasKey = "CO2" | "CH4" | "N2O" | "HFCs" | "PFCs" | "SF6" | "NF3";
export type DomainKey = "energy" | "industry" | "agriculture" | "lulucf" | "waste";

export const gasLabels: Record<GasKey, string> = {
  CO2: "二氧化碳 CO₂", CH4: "甲烷 CH₄", N2O: "氧化亚氮 N₂O",
  HFCs: "氢氟烃 HFCs", PFCs: "全氟化碳 PFCs", SF6: "六氟化硫 SF₆", NF3: "三氟化氮 NF₃",
};

// 《碳配额一本通》第 48 页：IPCC 第五次评估报告（AR5）百年 GWP，2025 年版指南已同步采用
export const defaultGwp: Record<GasKey, number> = {
  CO2: 1, CH4: 28, N2O: 265, HFCs: 0, PFCs: 6630, SF6: 23500, NF3: 0,
};

export const domains: Array<{ key: DomainKey; name: string; short: string; color: string; note: string }> = [
  { key: "energy", name: "能源活动", short: "能源", color: "#176b5b", note: "化石燃料燃烧、生物质燃烧、逸散排放、电力调入调出" },
  { key: "industry", name: "工业生产过程和产品使用", short: "工业过程", color: "#2f6f9f", note: "2025 年版指南由 12 个行业扩至 24 个，按本地实际有生产的填" },
  { key: "agriculture", name: "农业活动", short: "农业", color: "#d5a73b", note: "稻田、动物肠道发酵、粪便管理、农用地、秸秆焚烧；不报 CO₂" },
  { key: "lulucf", name: "土地利用、土地利用变化和林业", short: "林草与土地利用", color: "#5fae9b", note: "碳储量变化与森林转化；净吸收用负值，可为负排放" },
  { key: "waste", name: "废弃物处理", short: "废弃物", color: "#8a6d9e", note: "填埋、生物处理、焚烧、生活污水、工业废水、废水 N₂O" },
];

export interface SheetColumn {
  key: "a" | "b" | "c" | "d";
  label: string;
  unit: string;
  hint?: string;
  preset?: number;
}

export interface RegionalRow {
  id: string;
  label: string;
  gas: GasKey;
  values: { a: number; b: number; c: number; d: number };
  gwp: number;
  note: string;
}

export interface InventorySheet {
  id: string;
  domain: DomainKey;
  title: string;
  eyebrow: string;
  columns: [SheetColumn, SheetColumn, SheetColumn, SheetColumn];
  formula: string;
  source: string;
  rows: RegionalRow[];
}

export interface RegionalProject {
  id: string;
  name: string;
  region: string;
  year: string;
  organization: string;
  boundary: string;
  gases: GasKey[];
  sheets: InventorySheet[];
  createdAt: string;
  updatedAt: string;
}

const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const row = (id: string, label: string, gas: GasKey, note: string, v: Partial<RegionalRow["values"]> = {}, gwp?: number): RegionalRow => ({
  id, label, gas,
  values: { a: num(v.a), b: num(v.b), c: num(v.c), d: num(v.d) },
  gwp: gwp ?? defaultGwp[gas],
  note,
});
const col = (key: SheetColumn["key"], label: string, unit: string, preset?: number, hint?: string): SheetColumn => ({ key, label, unit, preset, hint });
export const sheetTemplates: InventorySheet[] = [
  {
    id: "energy-fuel", domain: "energy", title: "化石燃料燃烧", eyebrow: "工作簿 ① · 能源活动",
    columns: [
      col("a", "消费量 ①", "t 或 10⁴m³", undefined, "固体燃料用 t，气体燃料用 10⁴m³；分部门、分燃料品种、分设备填"),
      col("b", "低位热值 ②", "GJ/t 或 GJ/10⁴m³", undefined, "查指南附录 A 分燃料品种表"),
      col("c", "单位热值含碳量 ③", "tC/GJ", undefined, "查指南附录 A；有条件时优先用本地实测"),
      col("d", "碳氧化率 ④", "比例", 0.99, "化石燃料缺省 99%"),
    ],
    formula: "气体量(t CO₂) = ① × ② × ③ × ④ × 44/12；44/12 ≈ 3.667 把碳折成二氧化碳",
    source: "《碳配额一本通》第 44 页工作簿①；《碳资产管理》表 3-8、3-9、3-10、3-18；指南第二章第二节、附录 A",
    rows: [
      row("fuel-power", "公用电力与热力生产", "CO2", "发电锅炉、工业锅炉等静止源；活动水平取能源平衡表"),
      row("fuel-oilgas", "石油和天然气开采与加工业", "CO2", "能源生产与加工转换"),
      row("fuel-solid", "固体燃料和其他能源工业", "CO2", "能源生产与加工转换"),
      row("fuel-steel", "钢铁", "CO2", "工业和建筑业；发电锅炉、工业锅炉、高炉"),
      row("fuel-nonferrous", "有色金属", "CO2", "工业和建筑业；氧化铝回转窑"),
      row("fuel-chem", "化工", "CO2", "工业和建筑业；合成氨造气炉"),
      row("fuel-building", "建材", "CO2", "工业和建筑业；水泥回转窑、水泥立窑"),
      row("fuel-other-ind", "其他工业部门", "CO2", "工业和建筑业"),
      row("fuel-construction", "建筑业", "CO2", "工业和建筑业"),
      row("fuel-road", "交通运输 · 公路", "CO2", "移动源；汽油、柴油消费量取统计与交通部门数据"),
      row("fuel-rail", "交通运输 · 铁路", "CO2", "移动源"),
      row("fuel-water", "交通运输 · 水运", "CO2", "移动源"),
      row("fuel-air", "交通运输 · 航空", "CO2", "移动源；喷气煤油、航空煤油"),
      row("fuel-service", "服务业及其他", "CO2", "静止源"),
      row("fuel-resident", "居民生活", "CO2", "静止源；户用炉灶"),
      row("fuel-agri", "农、林、牧、渔业", "CO2", "静止源；农用机械"),
    ],
  },
  {
    id: "energy-power", domain: "energy", title: "电力调入调出（间接排放）", eyebrow: "工作簿 ② 表 A · 能源活动",
    columns: [
      col("a", "电量 ①", "MWh", undefined, "调入记正数，调出在「系数」列记 −1"),
      col("b", "电网排放因子 ②", "tCO₂/MWh", undefined, "按区域电网、核算年度核对现行因子"),
      col("c", "方向系数", "+1 / −1", 1, "调入 +1，调出 −1；净调入 = 调入 − 调出"),
      col("d", "修正系数", "比例", 1, "一般取 1；需要调整口径时填写"),
    ],
    formula: "间接排放(t CO₂) = 净调入电量 ① × 电网排放因子 ② × 方向系数 × 修正系数；本项按信息项口径单列，避免与发电地重复",
    source: "《碳配额一本通》第 45 页表 A、第 38 页；指南第二章第六节",
    rows: [
      row("power-in", "调入电量（+）", "CO2", "按净调入口径；排放发生在发电地，本区只报间接排放", { c: 1 }),
      row("power-out", "调出电量（−）", "CO2", "填正数电量，方向系数取 −1，避免两地重复计算", { c: -1 }),
      row("power-other", "其他调入口径调整", "CO2", "需要分电网、分年度拆分时增行", { c: 1 }),
    ],
  },
  {
    id: "energy-fugitive", domain: "energy", title: "逸散排放（煤炭与油气）", eyebrow: "工作簿 ② 表 B · 能源活动",
    columns: [
      col("a", "活动水平 ①", "t 原煤 / 台数 / 产量", undefined, "煤炭按产量、油气按设备台数或处理量"),
      col("b", "排放因子 ②", "m³/t 或 t/台·年", undefined, "因子须分矿井类型、分设备类型取，不能一刀切"),
      col("c", "气体量换算", "t 气体/因子单位", 0.00067, "m³ CH₄ → t 取 0.00067（约 0.67 kg/m³）；因子本身为 t/台·年时取 1"),
      col("d", "扣减（回收利用）", "t CH₄", 0, "抽采利用、回收量在总排放中扣掉"),
    ],
    formula: "气体量(t CH₄) = ① × ② × 换算系数 − 扣减量；CO₂e = 气体量 × GWP(CH₄)=28",
    source: "《碳配额一本通》第 36～37、45 页；《碳资产管理》式 3-5～3-17；指南第二章第四节",
    rows: [
      row("fug-underground-key", "井工开采 · 国有重点煤矿", "CH4", "教材/指南因子 8.37 m³/t 煤", { b: 8.37 }),
      row("fug-underground-local", "井工开采 · 国有地方煤矿", "CH4", "教材/指南因子 8.35 m³/t 煤", { b: 8.35 }),
      row("fug-underground-town", "井工开采 · 乡镇煤矿", "CH4", "教材/指南因子 6.93 m³/t 煤", { b: 6.93 }),
      row("fug-surface", "露天开采", "CH4", "教材/指南因子 0.5 m³/t 煤", { b: 0.5 }),
      row("fug-post-local", "矿后活动 · 地方煤矿", "CH4", "教材/指南因子 3 m³/t 煤", { b: 3 }),
      row("fug-post-town", "矿后活动 · 乡镇煤矿", "CH4", "教材/指南因子 2 m³/t 煤", { b: 2 }),
      row("fug-post-key", "矿后活动 · 国有重点", "CH4", "教材/指南因子 0.9 m³/t 煤", { b: 0.9 }),
      row("fug-post-surface", "矿后活动 · 露天矿", "CH4", "教材/指南因子 0.5 m³/t 煤", { b: 0.5 }),
      row("fug-abandoned", "废弃矿井", "CH4", "废弃矿井数量 × 废弃矿井排放因子", { c: 1 }),
      row("fug-oil", "石油系统（井口、储运、炼制）", "CH4", "分设备统计；因子出自油气公司统计报表与指南", { c: 1 }),
      row("fug-gas", "天然气系统（开采、处理、输送、消费）", "CH4", "按设备类型逐项统计后加总", { c: 1 }),
    ],
  },
  {
    id: "energy-biomass", domain: "energy", title: "生物质燃料燃烧（信息项）", eyebrow: "工作簿 ② 补充 · 能源活动",
    columns: [
      col("a", "燃烧量 ①", "t", undefined, "秸秆、薪柴、木炭、动物粪便、城市生活垃圾"),
      col("b", "排放因子 ②", "kg 气体/t", undefined, "生物质 CO₂ 记零，只报 CH₄ 与 N₂O 因子"),
      col("c", "换算系数", "t/kg", 0.001, "kg → t 取 0.001"),
      col("d", "修正系数", "比例", 1, "一般取 1"),
    ],
    formula: "气体量(t) = ① × ② × 0.001 × 修正系数；生物质燃烧的 CO₂ 不重复计入清单总量",
    source: "《碳配额一本通》第 38 页；《碳资产管理》3.1.2.3；指南第二章第三节",
    rows: [
      row("bio-straw-ch4", "秸秆及薪柴 · CH₄", "CH4", "农业废弃物、薪柴、木炭；活动水平取统计年鉴与问卷调查"),
      row("bio-straw-n2o", "秸秆及薪柴 · N₂O", "N2O", "同上"),
      row("bio-dung-ch4", "动物粪便燃烧 · CH₄", "CH4", "牧区（青海、西藏、新疆、甘肃、内蒙古、宁夏）动物粪便燃烧量"),
      row("bio-waste-ch4", "城市生活垃圾燃烧 · CH₄", "CH4", "城镇生活垃圾作为生物质燃料部分"),
    ],
  },
  {
    id: "industry", domain: "industry", title: "工业生产过程和产品使用", eyebrow: "工作簿 ③ · 工业过程",
    columns: [
      col("a", "产量 / 活动水平 ①", "t 或按设备", undefined, "按本地区实际有生产的行业填；2025 年版扩至 24 个行业"),
      col("b", "排放因子 ②", "t 气体/t 产品", undefined, "查指南第三章分行业表；有条件地区用实测值"),
      col("c", "换算系数", "比例", 1, "单位不一致时换算；一般取 1"),
      col("d", "修正系数", "比例", 1, "工艺差别、技术类型修正"),
    ],
    formula: "气体量(t) = ① × ② × ③ × ④；CO₂e = 气体量 × GWP（含氟气体按指南附表核对后填写 GWP）",
    source: "《碳配额一本通》第 39、46 页；《碳资产管理》表 3-2、3-4、3-11、3-20；指南第三章",
    rows: [
      row("ind-cement", "水泥（熟料）", "CO2", "石灰石碳酸钙分解；活动水平为水泥熟料产量"),
      row("ind-lime", "石灰", "CO2", "碳酸钙、碳酸镁高温分解"),
      row("ind-steel", "钢铁（粗钢）", "CO2", "炼铁溶剂分解与炼钢降碳；也可用物料平衡法"),
      row("ind-carbide", "电石", "CO2", "碳素原料生产电石过程"),
      row("ind-adipic", "己二酸", "N2O", "硝酸氧化生成己二酸的副反应"),
      row("ind-nitric", "硝酸", "N2O", "氨催化氧化过程"),
      row("ind-hcfc22", "一氯二氟甲烷（HCFC-22）", "HFCs", "副产 HFC-23；GWP 需按指南附表核实后填写", {}),
      row("ind-aluminium", "电解铝", "PFCs", "阳极效应排放 CF₄、C₂F₆；GWP 参考 CF₄=6630"),
      row("ind-magnesium", "镁冶炼", "SF6", "粗镁精炼用 SF₆ 作保护气"),
      row("ind-semiconductor", "半导体", "PFCs", "刻蚀清洗环节含氟气体；GWP 按实际气体核实"),
      row("ind-equipment", "电力设备（SF₆）", "SF6", "高压开关绝缘气体泄漏"),
      row("ind-hfc", "氢氟烃生产", "HFCs", "HFCs 排放；GWP 需按指南附表核实"),
      row("ind-nonenergy", "非能源产品使用", "CO2", "润滑剂、石蜡等非能源产品使用（信息项）"),
      row("ind-other", "其他工业过程（信息项）", "CO2", "《指南》以外工业过程排放作为信息项报告"),
    ],
  },
  {
    id: "agriculture", domain: "agriculture", title: "农业活动", eyebrow: "工作簿 ④ 表 A · 农业",
    columns: [
      col("a", "活动水平 ①", "千公顷 / 头 / tN / t", undefined, "稻田播种面积、存栏头数、施氮量、焚烧量"),
      col("b", "排放因子 ②", "见各行说明", undefined, "分区、分畜种、分饲养方式取值；本地实测优先"),
      col("c", "换算系数", "见公式", 0.001, "kg→t 取 0.001；N₂O-N→N₂O 乘 44/28；万吨→t 乘 10⁴"),
      col("d", "修正系数", "比例", 1, "一般取 1；分区或管理方式修正"),
    ],
    formula: "气体量(t) = ① × ② × 换算系数 × 修正系数；农业部门不报 CO₂。稻田 E=ΣEFᵢ×ADᵢ；肠道发酵与粪便管理 E=Σ(EFᵢ×APᵢ×10⁻⁷)；农用地 E=Σ(N输入×EF)，N₂O-N 需乘 44/28",
    source: "《碳配额一本通》第 55～65、47 页；《碳资产管理》式 3-18～3-21、表 3-14、3-22；指南第四章",
    rows: [
      row("agr-rice-single", "稻田 · 单季稻 CH₄", "CH4", "播种面积千公顷 × 分区因子 kg/公顷，kg/公顷×千公顷=吨；华东推荐 215.5、华北 234.0、东北 168.0、西南 156.2、西北 231.2", { b: 215.5, c: 1 }),
      row("agr-rice-early", "稻田 · 双季早稻 CH₄", "CH4", "华东 211.4、中南华南 241.0、西南 156.2 kg/公顷（分区推荐值）", { c: 1 }),
      row("agr-rice-late", "稻田 · 双季晚稻 CH₄", "CH4", "华东 224.0、中南华南 273.2、西南 171.7 kg/公顷（分区推荐值）", { c: 1 }),
      row("agr-rice-winter", "稻田 · 冬水田 CH₄", "CH4", "按本地稻田类型与生长期取因子", { c: 1 }),
      row("agr-enteric", "动物肠道发酵 CH₄", "CH4", "存栏头数 × kg/头·年；规模化奶牛 88.1、非奶牛 52.9、水牛 70.5、绵羊 8.2、山羊 8.9、猪 1", { c: 0.001 }),
      row("agr-manure-ch4", "动物粪便管理 CH₄", "CH4", "存栏头数 × kg/头·年，按六区、分畜种取因子（教材/PPT 第 64 页表 A）", { c: 0.001 }),
      row("agr-manure-n2o", "动物粪便管理 N₂O", "N2O", "存栏头数 × kg N₂O/头·年，按六区、分畜种取因子（表 B）", { c: 0.001 }),
      row("agr-land-direct", "农用地 N₂O · 直接", "N2O", "施氮量 × 分区 EF直接（如 Ⅰ区 0.0056、Ⅳ区 0.0109）；算出 N₂O-N 后乘 44/28", { c: 44 / 28 }),
      row("agr-land-deposit", "农用地 N₂O · 大气沉降间接", "N2O", "(畜禽排泄氮×20% + 农田输入氮×10%) × 0.01；再乘 44/28", { c: 44 / 28 }),
      row("agr-land-leach", "农用地 N₂O · 淋溶径流间接", "N2O", "农田输入氮 × 20% × 0.0075；再乘 44/28", { c: 44 / 28 }),
      row("agr-burn-ch4", "秸秆田间焚烧 CH₄", "CH4", "焚烧量 × kg CH₄/t", { c: 0.001 }),
      row("agr-burn-n2o", "秸秆田间焚烧 N₂O", "N2O", "焚烧量 × kg N₂O/t", { c: 0.001 }),
    ],
  },
  {
    id: "lulucf", domain: "lulucf", title: "土地利用、土地利用变化和林业", eyebrow: "工作簿 ④ 补充 · LULUCF",
    columns: [
      col("a", "活动水平 ①", "m³ 蓄积 / 公顷面积变化", undefined, "乔木林与散四疏用蓄积量，竹/经/灌用面积年变化"),
      col("b", "因子 ②", "GR/CR 或 t/hm²", undefined, "生长率 GR、消耗率 CR（填小数，如 3% 填 0.03）或平均单位面积生物量"),
      col("c", "换算系数", "含 0.5×44/12", 44 / 24, "含碳率 0.5 与 44/12 折算；用面积法时按 B×0.5×44/12 合并填写"),
      col("d", "符号 / 修正", "+1 吸收 / −1 排放", 1, "净吸收记 +1（结果为负排放），消耗与转化记 −1"),
    ],
    formula: "ΔC(吨碳)=V×GR×SVD×BEF×0.5 或 ΔA×B×0.5；CO₂(吨)=ΔC×44/12×符号。乔木林 ΔC乔=V乔×GR×SVD×BEF×0.5；消耗 ΔC消耗=V活立木×CR×SVD×BEF×0.5；合计=生长吸收−活立木消耗",
    source: "《碳配额一本通》第 68～75 页；《碳资产管理》式 3-22～3-30、表 3-15、3-24；指南第五章",
    rows: [
      row("luc-arbor", "乔木林生长碳吸收（＋）", "CO2", "V乔 × GR × SVD × BEF × 0.5；SVD、BEF 分树种（组）取", { d: -1 }),
      row("luc-scattered", "散生木、四旁树、疏林生长（＋）", "CO2", "V散四疏 × GR × SVD × BEF × 0.5", { d: -1 }),
      row("luc-bamboo", "竹林 / 经济林 / 灌木林（＋）", "CO2", "ΔA × B × 0.5；全林缺省 竹林 68.48、经济林 35.21、灌木林 17.99 t干物质/hm²", { c: 0.5 * 44 / 12, d: -1 }),
      row("luc-consumption", "活立木消耗（−）", "CO2", "V活立木 × CR × SVD × BEF × 0.5", { d: 1 }),
      row("luc-conversion-burn", "森林转化 · 现地/异地燃烧", "CO2", "年转化面积 × 单位面积地上生物量损失 × 燃烧比例 × 氧化系数 × 含碳率；避免与活立木消耗重复", { d: 1 }),
      row("luc-conversion-decay", "森林转化 · 氧化分解", "CO2", "10 年平均年转化面积 × 损失生物量 × 分解比例 × 含碳率", { d: 1 }),
      row("luc-fire", "森林火灾与病虫害（信息项）", "CO2", "按当年受灾面积与生物量损失估算", { d: 1 }),
    ],
  },
  {
    id: "waste", domain: "waste", title: "废弃物处理", eyebrow: "工作簿 ④ 表 B / 工作簿 ⑥ · 废弃物",
    columns: [
      col("a", "活动水平 ①", "万吨 / kg BOD / kg COD / kg N", undefined, "填埋量、焚烧量、TOW、N_E 等，按各行口径填"),
      col("b", "因子 ②", "见各行说明", undefined, "L₀、EF、CCW×FCF×EF、0.6×MCF、0.005 等"),
      col("c", "系数 / 换算", "见公式", 1, "万吨→t 乘 10⁴；kg→t 乘 0.001；焚烧乘 44/12；N₂O 乘 44/28；填埋乘 (1−OX)"),
      col("d", "扣减（回收量 R）", "同气体量单位", 0, "甲烷回收、污泥清除等按实际记录扣减；没有填 0"),
    ],
    formula: "气体量(t) = ① × ② × 系数/换算 − 扣减量。填埋 E_CH₄=(MSW_T×MSW_F×L₀−R)×(1−OX)，L₀=MCF×DOC×DOC_f×F×16/12；焚烧 E_CO₂=Σ(IW×CCW×FCF×EF×44/12)；生活污水 E_CH₄=TOW×(0.6×MCF)−R；工业废水 E_CH₄=Σ[(TOW−S)×EF−R]；废水 N₂O=N_E×0.005×44/28",
    source: "《碳配额一本通》第 77～88 页；《碳资产管理》式 3-31～3-36、表 3-7、3-16、3-26；指南第六章",
    rows: [
      row("wst-landfill", "固体废弃物填埋 · CH₄", "CH4", "MSW_T×MSW_F（万吨）× L₀；DOC_f=0.5、F=0.5、OX=0.1、MCF 按管理/深/浅/未分类 1.0/0.8/0.4/0.4", { c: 10000 }),
      row("wst-biological", "生物处理 · CH₄ / N₂O", "CH4", "堆肥等生物处理量 × kg 气体/t", { c: 0.001 }),
      row("wst-incineration", "焚烧处理 · 化石碳 CO₂", "CO2", "只算矿物碳；城市生活垃圾 CCW 20%、FCF 39%、EF 95%；生物质碳 CO₂ 记零（信息项）", { c: 44 / 12 * 10000 }),
      row("wst-domestic", "生活污水处理 · CH₄", "CH4", "TOW(kg BOD) × EF(=0.6×MCF)；MCF 缺省 0.165；只有 COD 时按分区 BOD/COD 换算", { c: 0.001 }),
      row("wst-industrial", "工业废水处理 · CH₄", "CH4", "(TOW−S)(kg COD) × EF(=0.25×MCF)；分为入环境与处理系统两段，避免与生活污水重复", { c: 0.001 }),
      row("wst-n2o", "废水处理 · N₂O", "N2O", "N_E(kg N) × 0.005 × 44/28；N_E 由人口×人均蛋白×含氮率等推算，参考值 45.6 kg/人·年", { c: 44 / 28 * 0.001 }),
    ],
  },
];

export interface UncertaintyRow { id: string; label: string; method: string; activityU: number; factorU: number; linkId: string; }

export const uncertaintyRows: UncertaintyRow[] = [
  { id: "u-fuel", label: "化石燃料燃烧", method: "部门法（排放因子法）", activityU: 0, factorU: 0, linkId: "fuel-power" },
  { id: "u-industry", label: "工业过程 · 水泥/钢铁", method: "排放因子法", activityU: 0, factorU: 0, linkId: "ind-cement" },
  { id: "u-agri", label: "农业 · 稻田/畜禽", method: "排放因子法", activityU: 0, factorU: 0, linkId: "agr-rice-single" },
  { id: "u-landfill", label: "废弃物 · 填埋", method: "一阶衰减模型", activityU: 0, factorU: 0, linkId: "wst-landfill" },
  { id: "u-fugitive", label: "逸散排放", method: "排放因子法", activityU: 0, factorU: 0, linkId: "fug-underground-key" },
];

export function blankProject(): RegionalProject {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(), name: "", region: "", year: "", organization: "", boundary: "",
    gases: ["CO2", "CH4", "N2O", "HFCs", "PFCs", "SF6"],
    sheets: structuredClone(sheetTemplates),
    createdAt: now, updatedAt: now,
  };
}

// 演示项目：只用于展示填写与计算流程，参数非权威依据，正式编制须逐项核实
export function demoProject(): RegionalProject {
  const p = blankProject();
  p.name = "示例 · 某地区年度温室气体清单（演示）";
  p.region = "示例地区（非正式数据）";
  p.year = "2025";
  p.organization = "示例编制单位";
  p.boundary = "行政区边界 + 自然年；七种气体（NF₃ 暂不纳入）；五大领域；数值均为演示参数，须核实替换";
  const set = (sheetId: string, rowId: string, v: Partial<RegionalRow["values"]>) => {
    const s = p.sheets.find((x) => x.id === sheetId);
    const r = s?.rows.find((x) => x.id === rowId);
    if (r) Object.assign(r.values, v);
  };
  set("energy-fuel", "fuel-power", { a: 120000, b: 20.0, c: 0.026, d: 0.99 });
  set("energy-fuel", "fuel-steel", { a: 80000, b: 25.0, c: 0.027, d: 0.99 });
  set("energy-power", "power-in", { a: 150000, b: 0.55, c: 1, d: 1 });
  set("energy-fugitive", "fug-underground-key", { a: 500000, b: 8.37, c: 0.00067, d: 0 });
  set("industry", "ind-cement", { a: 300000, b: 0.52, c: 1, d: 1 });
  set("agriculture", "agr-rice-single", { a: 800, b: 215.5, c: 1, d: 1 });
  set("agriculture", "agr-enteric", { a: 50000, b: 52.9, c: 0.001, d: 1 });
  set("lulucf", "luc-arbor", { a: 2000000, b: 0.03, c: 44 / 24, d: -1 });
  set("waste", "wst-landfill", { a: 20, b: 0.066, c: 10000, d: 0 });
  return p;
}

export const STORAGE_KEY = "regional-inventory-projects:v1";

export function loadProjects(): RegionalProject[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.map((item) => normalizeProject(item)).filter((p): p is RegionalProject => !!p);
  } catch { return []; }
}

export function saveProjects(projects: RegionalProject[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

// 兼容已有记录：按模板补齐新增的工作表与列，不覆盖用户已填数值
export function normalizeProject(raw: unknown): RegionalProject | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== "string") return null;
  const sheets: InventorySheet[] = structuredClone(sheetTemplates);
  const savedSheets = Array.isArray(r.sheets) ? r.sheets as Array<Record<string, unknown>> : [];
  for (const sheet of sheets) {
    const saved = savedSheets.find((s) => s.id === sheet.id);
    if (!saved || !Array.isArray(saved.rows)) continue;
    const rows = saved.rows as Array<Record<string, unknown>>;
    for (const templateRow of sheet.rows) {
      const sr = rows.find((x) => x.id === templateRow.id);
      if (!sr) continue;
      const v = (sr.values && typeof sr.values === "object" ? sr.values : {}) as Record<string, unknown>;
      for (const key of ["a", "b", "c", "d"] as const) templateRow.values[key] = num(v[key]);
      if (typeof sr.gwp === "number") templateRow.gwp = sr.gwp;
      if (typeof sr.note === "string" && sr.note) templateRow.note = sr.note;
    }
    sheet.rows.push(...rows.filter((x) => x && typeof x.id === "string" && !sheet.rows.some((t) => t.id === x.id)).map((x) => {
      const v = (x.values && typeof x.values === "object" ? x.values : {}) as Record<string, unknown>;
      const gas = (typeof x.gas === "string" && x.gas in defaultGwp ? x.gas : "CO2") as GasKey;
      return row(String(x.id), String(x.label ?? "自定义排放源"), gas, String(x.note ?? "自定义行，请核对方法与因子来源"),
        { a: num(v.a), b: num(v.b), c: num(v.c), d: num(v.d) }, typeof x.gwp === "number" ? x.gwp : undefined);
    }));
  }
  return {
    id: r.id, name: String(r.name ?? ""), region: String(r.region ?? ""), year: String(r.year ?? ""),
    organization: String(r.organization ?? ""), boundary: String(r.boundary ?? ""),
    gases: Array.isArray(r.gases) ? r.gases.filter((g): g is GasKey => typeof g === "string" && g in defaultGwp) : ["CO2", "CH4", "N2O"],
    sheets, createdAt: String(r.createdAt ?? ""), updatedAt: String(r.updatedAt ?? ""),
  };
}
