import wordTemplateMap from "./word-template-map.json";
import type {
  AttachmentRecord,
  CcerForestryProject,
  SourcedValue,
} from "@/src/types/ccer-project";
import type { CarbonProject } from "@/src/types/project";

const PLACEHOLDER = "【待填写】";
const EXAMPLE_PREFIX = "【示例填写】";

type ScalarControl = (typeof wordTemplateMap.controls)[number];

export interface PddRenderValue {
  text: string;
  missing: boolean;
  example: boolean;
  verification?: string;
  source?: SourcedValue<unknown>["source"];
}

export interface PddRepeatGroup {
  rows: Array<Record<string, PddRenderValue>>;
}

export interface PddRenderContext {
  values: Record<string, PddRenderValue>;
  repeatGroups: Record<string, PddRepeatGroup>;
  expectedTags: string[];
}

export function buildPddRenderContext(project: CarbonProject): PddRenderContext {
  if (project.kind !== "forestry" || !project.ccer) throw new Error("仅造林碳汇项目可生成 CCER PDD。");
  const ccer = project.ccer;
  const values: Record<string, PddRenderValue> = {};

  for (const control of wordTemplateMap.controls) {
    if (control.category === "repeatField" || control.category === "repeatGroup") continue;
    values[control.tag] = renderScalar(control, ccer);
  }

  const repeatGroups: Record<string, PddRepeatGroup> = {
    "ccer.repeat.participants": {
      rows: ccer.participants.map((row) => rowValues({
        "ccer.participant.name": row.name,
        "ccer.participant.responsibilities": row.responsibilities,
      })),
    },
    "ccer.repeat.subcompartments": {
      rows: ccer.subcompartments.map((row) => rowValues({
        "ccer.subcompartment.code": row.code,
        "ccer.subcompartment.areaHa": row.areaHa,
        "ccer.subcompartment.plantingYear": row.plantingYear,
        "ccer.subcompartment.species": row.species,
        "ccer.subcompartment.preProjectLandUse": row.preProjectLandUse,
        "ccer.subcompartment.note": row.note,
      })),
    },
    "ccer.repeat.subcompartments.stratification": {
      rows: ccer.subcompartments.map((row) => rowValues({
        "ccer.subcompartment.forestUnit.stratification": row.forestUnit,
        "ccer.subcompartment.code.stratification": row.code,
        "ccer.subcompartment.species.stratification": row.species,
        "ccer.subcompartment.plantingYear.stratification": row.plantingYear,
        "ccer.subcompartment.areaHa.stratification": row.areaHa,
        "ccer.subcompartment.preProjectLandUse.stratification": row.preProjectLandUse,
        "ccer.subcompartment.note.stratification": row.note,
      })),
    },
    "ccer.repeat.annualResults": {
      rows: ccer.annualResults.map((row) => rowValues({
        "ccer.annualResult.year": row.year,
        "ccer.annualResult.projectYear": calculatedProjectYear(row.year.value, ccer.timeline.startDate.value),
        "ccer.annualResult.biomass": null,
        "ccer.annualResult.dom": null,
        "ccer.annualResult.soc": null,
        "ccer.annualResult.hwp": null,
        "ccer.annualResult.projectRemoval": row.projectRemoval,
        "ccer.annualResult.baselineRemoval": row.baselineRemoval,
        "ccer.annualResult.leakage": row.leakage,
        "ccer.annualResult.beforeRisk": null,
        "ccer.annualResult.riskRate": row.riskRate,
        "ccer.annualResult.cdr": row.cdr,
        "ccer.annualResult.cumulativeCdr": row.cumulativeCdr,
      })),
    },
    "ccer.repeat.tenureRecords": {
      rows: ccer.tenure.map((row) => rowValues({
        "ccer.tenure.type": row.type,
        "ccer.tenure.holder": row.holder,
        "ccer.tenure.documentName": row.documentName,
        "ccer.tenure.validUntil": row.validUntil,
        "ccer.tenure.benefitRestriction": row.benefitRestriction,
        "ccer.tenure.note": row.note,
      })),
    },
    "ccer.repeat.attachments": {
      rows: ccer.attachments.map((row, index) => attachmentValues(row, index)),
    },
  };

  return {
    values,
    repeatGroups,
    expectedTags: [...Object.keys(values), ...Object.entries(repeatGroups).flatMap(([groupTag, group]) => [
      groupTag,
      ...repeatFieldTags(groupTag, group.rows[0]),
    ])],
  };
}

function renderScalar(control: ScalarControl, ccer: CcerForestryProject): PddRenderValue {
  if (control.sourcePath === "annualResults.summary") return annualSummary(ccer);
  if (control.sourcePath === "participants.summary") {
    const text = ccer.participants.map((row) => [row.name.value, row.responsibilities.value].filter(Boolean).join("：")).filter(Boolean).join("；");
    return plainValue(text || null, ccer.participants.some((row) => row.name.contentState === "example"));
  }
  if (control.sourcePath === "timeline.creditingPeriod") {
    const { creditingStartDate, creditingEndDate, creditingYears } = ccer.timeline;
    const text = creditingStartDate.value && creditingEndDate.value
      ? `${formatDate(String(creditingStartDate.value))}至${formatDate(String(creditingEndDate.value))}`
      : creditingYears.value == null ? null : `${formatNumber(creditingYears.value)} 年`;
    return plainValue(text, [creditingStartDate, creditingEndDate, creditingYears].some((item) => item.contentState === "example"));
  }
  return renderValue(resolvePath(ccer, control.sourcePath), control.sourcePath.endsWith("Date"));
}

function annualSummary(ccer: CcerForestryProject): PddRenderValue {
  if (!ccer.annualResults.length) return plainValue(null);
  const last = ccer.annualResults.at(-1)!;
  const cumulative = renderValue(last.cumulativeCdr);
  return plainValue(`共 ${ccer.annualResults.length} 个年度；累计减排量 ${cumulative.text} tCO₂e。`, cumulative.example);
}

function attachmentValues(row: AttachmentRecord, index: number) {
  return rowValues({
    "ccer.attachment.index": index + 1,
    "ccer.attachment.name": row.name,
    "ccer.attachment.obtained": row.obtained,
    "ccer.attachment.documentNumber": row.documentNumber,
    "ccer.attachment.date": row.date,
    "ccer.attachment.relatedParcel": row.relatedParcel,
    "ccer.attachment.validUntil": row.validUntil,
    "ccer.attachment.note": row.note,
  });
}

function rowValues(values: Record<string, unknown>): Record<string, PddRenderValue> {
  return Object.fromEntries(Object.entries(values).map(([tag, value]) => [tag, renderValue(value, /(?:date|validUntil)$/i.test(tag))]));
}

function repeatFieldTags(groupTag: string, firstRow?: Record<string, PddRenderValue>): string[] {
  if (firstRow) return Object.keys(firstRow);
  return wordTemplateMap.controls
    .filter((control) => control.category === "repeatField" && repeatGroupForTag(control.tag) === groupTag)
    .map((control) => control.tag);
}

function repeatGroupForTag(tag: string): string {
  if (tag.startsWith("ccer.participant.")) return "ccer.repeat.participants";
  if (tag.startsWith("ccer.subcompartment.") && tag.endsWith(".stratification")) return "ccer.repeat.subcompartments.stratification";
  if (tag.startsWith("ccer.subcompartment.")) return "ccer.repeat.subcompartments";
  if (tag.startsWith("ccer.annualResult.")) return "ccer.repeat.annualResults";
  if (tag.startsWith("ccer.tenure.")) return "ccer.repeat.tenureRecords";
  return "ccer.repeat.attachments";
}

function renderValue(value: unknown, date = false): PddRenderValue {
  if (isSourcedValue(value)) {
    const raw = value.value;
    const text = raw == null || raw === "" ? null : date ? formatDate(String(raw)) : formatPrimitive(raw);
    return {
      ...plainValue(text, value.contentState === "example" || value.origin === "example"),
      verification: value.verification,
      source: value.source,
    };
  }
  return plainValue(value == null || value === "" ? null : date ? formatDate(String(value)) : formatPrimitive(value));
}

function plainValue(value: string | null, example = false): PddRenderValue {
  return { text: value == null ? PLACEHOLDER : `${example ? EXAMPLE_PREFIX : ""}${value}`, missing: value == null, example };
}

function isSourcedValue(value: unknown): value is SourcedValue<unknown> {
  return Boolean(value && typeof value === "object" && "contentState" in value && "origin" in value && "verification" in value && "value" in value);
}

function formatPrimitive(value: unknown): string {
  if (typeof value === "boolean") return value ? "是" : "否";
  if (typeof value === "number") return formatNumber(value);
  return String(value);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 6 }).format(value);
}

function formatDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[1]}年${Number(match[2])}月${Number(match[3])}日` : value;
}

function calculatedProjectYear(year: number | null, startDate: string | null): number | null {
  const startYear = startDate ? Number(startDate.slice(0, 4)) : NaN;
  return year == null || !Number.isFinite(startYear) ? null : year - startYear + 1;
}

function resolvePath(source: object, path: string): unknown {
  const parts = path.replace(/\["([^"]+)"\]/g, ".$1").split(".").filter(Boolean);
  return parts.reduce<unknown>((value, key) => value && typeof value === "object" ? (value as Record<string, unknown>)[key] : undefined, source);
}
