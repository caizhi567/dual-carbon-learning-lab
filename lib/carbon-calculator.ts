export type SourceKey = "naturalGas" | "diesel" | "refrigerant" | "electricity" | "businessTravel";

export type SourceDefinition = {
  key: SourceKey;
  label: string;
  scope: 1 | 2 | 3;
  category: string;
  unit: string;
  alternateUnit: string;
  factor: number;
  factorUnit: string;
  factorLabel: string;
  factorSource: string;
};

export type SourceInput = { value: string; unit: string; evidence: boolean };
export type InventoryInputs = Record<SourceKey, SourceInput>;

export const sourceDefinitions: SourceDefinition[] = [
  { key: "naturalGas", label: "天然气固定燃烧", scope: 1, category: "固定燃烧", unit: "m3", alternateUnit: "t", factor: 2.162, factorUnit: "kgCO2e/m3", factorLabel: "教学示例因子", factorSource: "正式核算请按适用年度从国家排放因子库选择" },
  { key: "diesel", label: "柴油移动燃烧", scope: 1, category: "移动燃烧", unit: "L", alternateUnit: "t", factor: 2.73, factorUnit: "kgCO2e/L", factorLabel: "教学示例因子", factorSource: "正式核算请按燃料类型和适用口径更新" },
  { key: "refrigerant", label: "R134a 逸散", scope: 1, category: "逸散排放", unit: "kg", alternateUnit: "t", factor: 1530, factorUnit: "kgCO2e/kg", factorLabel: "教学示例 GWP", factorSource: "正式核算必须记录采用的 GWP 版本" },
  { key: "electricity", label: "外购电力", scope: 2, category: "所在地法", unit: "kWh", alternateUnit: "MWh", factor: 0.5703, factorUnit: "kgCO2e/kWh", factorLabel: "教学示例电力因子", factorSource: "正式核算请使用适用年度和地区的官方因子" },
  { key: "businessTravel", label: "商务差旅", scope: 3, category: "类别 6", unit: "人公里", alternateUnit: "km", factor: 0.09, factorUnit: "kgCO2e/人公里", factorLabel: "教学示例因子", factorSource: "正式核算请按交通方式、舱位和数据条件选择方法" },
];

export const defaultInventoryInputs: InventoryInputs = {
  naturalGas: { value: "120000", unit: "m3", evidence: true },
  diesel: { value: "29450.54945", unit: "L", evidence: true },
  refrigerant: { value: "50", unit: "kg", evidence: true },
  electricity: { value: "2120988.95318", unit: "kWh", evidence: true },
  businessTravel: { value: "200000", unit: "人公里", evidence: true },
};

export type CalculationIssue = { key: SourceKey; message: string };

export type InventoryResult = {
  valid: boolean;
  errors: CalculationIssue[];
  warnings: CalculationIssue[];
  emissions: Partial<Record<SourceKey, number>>;
  scope1: number | null;
  scope2: number | null;
  scope3: number | null;
  total: number | null;
};

export function calculateInventory(inputs: InventoryInputs, includeScope3: boolean): InventoryResult {
  const errors: CalculationIssue[] = [];
  const warnings: CalculationIssue[] = [];
  const emissions: Partial<Record<SourceKey, number>> = {};

  for (const source of sourceDefinitions) {
    if (source.scope === 3 && !includeScope3) continue;

    const input = inputs[source.key];
    const raw = input.value.trim();
    if (raw === "") {
      errors.push({ key: source.key, message: `${source.label}缺少活动数据，不能按零处理。` });
      continue;
    }

    const value = Number(raw);
    if (!Number.isFinite(value)) {
      errors.push({ key: source.key, message: `${source.label}必须填写有效数字。` });
      continue;
    }
    if (value < 0) {
      errors.push({ key: source.key, message: `${source.label}不能填写负数。` });
      continue;
    }
    if (input.unit !== source.unit) {
      errors.push({ key: source.key, message: `${source.label}单位应为 ${source.unit}，当前因子不能与 ${input.unit} 直接相乘。` });
      continue;
    }

    emissions[source.key] = (value * source.factor) / 1000;
    if (!input.evidence) {
      warnings.push({ key: source.key, message: `${source.label}尚未关联凭证，结果可试算但发布前必须补齐。` });
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings, emissions, scope1: null, scope2: null, scope3: includeScope3 ? null : null, total: null };
  }

  const scope1 = (emissions.naturalGas ?? 0) + (emissions.diesel ?? 0) + (emissions.refrigerant ?? 0);
  const scope2 = emissions.electricity ?? 0;
  const scope3 = includeScope3 ? emissions.businessTravel ?? 0 : null;
  const total = scope1 + scope2 + (scope3 ?? 0);

  return { valid: true, errors, warnings, emissions, scope1, scope2, scope3, total };
}
