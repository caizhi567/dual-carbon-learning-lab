import { z } from "zod";
import type {
  CcerForestryProject,
  ContentState,
  NarrativeSection,
  SourcedValue,
  ValueOrigin,
  VerificationState,
} from "@/src/types/ccer-project";
import type { CarbonProject, ForestrySubcompartment, ForestrySettings } from "@/src/types/project";

const sourceMetaSchema = z.object({
  source: z.string(),
  sourceYear: z.number().optional(),
  reference: z.string().optional(),
  verified: z.boolean(),
  isDemo: z.boolean(),
  owner: z.enum(["system", "user", "official", "third-party", "project", "example"]),
}).passthrough();

const activitySchema = z.object({
  id: z.string(), scope: z.union([z.literal(1), z.literal(2), z.literal(3)]), category: z.string(), name: z.string(),
  quantity: z.number(), unit: z.string(), factor: z.number(), factorMassUnit: z.enum(["kgCO2e", "tCO2e"]),
  factorActivityUnit: z.string(), evidenceNo: z.string().optional(), quality: z.enum(["high", "medium", "low"]),
  sourceMeta: sourceMetaSchema, note: z.string().optional(),
}).passthrough();

const productActivitySchema = activitySchema.omit({ scope: true }).extend({ stageId: z.string(), materialName: z.string().optional() });
const productSchema = z.object({
  id: z.string(), name: z.string(), output: z.number(), outputUnit: z.string(), functionalUnit: z.string(),
  stages: z.array(z.object({ id: z.string(), name: z.string(), order: z.number(), activities: z.array(productActivitySchema) }).passthrough()),
}).passthrough();

const forestrySchema = z.object({
  id: z.string(), forestUnit: z.string(), code: z.string(), areaHa: z.number(), species: z.string(), plantingYear: z.number(),
  initialAge: z.number(), densityPerHa: z.number(), survivalRate: z.number(), preservationRate: z.number(),
  averageDbhCm: z.number(), averageHeightM: z.number(), stockM3Ha: z.number(), bef: z.number(), rootShootRatio: z.number(),
  woodDensityTPerM3: z.number(), carbonFraction: z.number(), baselineTco2e: z.number(), projectEmissionsTco2e: z.number(),
  leakageTco2e: z.number(), bufferRate: z.number(), sourceMeta: sourceMetaSchema, note: z.string().optional(),
}).passthrough();

const sourcedValueSchema = z.object({
  value: z.unknown().nullable(),
  contentState: z.enum(["empty", "example", "entered", "calculated"]),
  origin: z.enum(["user", "excel", "system", "example"]),
  verification: z.enum(["unverified", "needsReview", "verified", "notRequired"]),
  source: z.object({
    document: z.string().optional(), sheet: z.string().optional(), cell: z.string().optional(),
    year: z.number().optional(), note: z.string().optional(),
  }).optional(),
  updatedAt: z.string().optional(),
}).passthrough();

const narrativeSchema = z.object({ text: sourcedValueSchema }).passthrough();
const identifiedRecordSchema = z.object({ id: z.string() }).passthrough();
const ccerSubcompartmentSchema = z.object({
  id: z.string(), forestUnit: sourcedValueSchema, code: sourcedValueSchema, areaHa: sourcedValueSchema,
  species: sourcedValueSchema, plantingYear: sourcedValueSchema, preProjectLandUse: sourcedValueSchema,
  note: sourcedValueSchema,
}).passthrough();

const ccerProjectSchema = z.object({
  projectName: sourcedValueSchema,
  projectOwner: sourcedValueSchema,
  background: narrativeSchema,
  activityDescription: narrativeSchema,
  participants: z.array(identifiedRecordSchema),
  methodology: z.object({ name: sourcedValueSchema, version: sourcedValueSchema, applicability: narrativeSchema }).passthrough(),
  location: z.object({
    description: sourcedValueSchema, longitude: sourcedValueSchema, latitude: sourcedValueSchema,
    coordinateSystem: sourcedValueSchema, vectorDataDescription: narrativeSchema,
  }).passthrough(),
  timeline: z.object({
    startDate: sourcedValueSchema, lifeYears: sourcedValueSchema, creditingStartDate: sourcedValueSchema,
    creditingEndDate: sourcedValueSchema, creditingYears: sourcedValueSchema,
  }).passthrough(),
  tenure: z.array(identifiedRecordSchema),
  baseline: narrativeSchema,
  additionality: narrativeSchema,
  carbonPools: z.array(identifiedRecordSchema),
  emissionSources: z.array(identifiedRecordSchema),
  subcompartments: z.array(ccerSubcompartmentSchema),
  speciesParameters: z.array(identifiedRecordSchema),
  annualActivities: z.array(identifiedRecordSchema),
  plots: z.array(identifiedRecordSchema),
  trees: z.array(identifiedRecordSchema),
  annualResults: z.array(identifiedRecordSchema),
  monitoring: z.object({
    organization: narrativeSchema, responsibilities: narrativeSchema, boundaryMonitoring: narrativeSchema,
    activityMonitoring: narrativeSchema, qaQc: narrativeSchema, archiving: narrativeSchema,
  }).passthrough(),
  impacts: z.object({ environmental: narrativeSchema, social: narrativeSchema }).passthrough(),
  stakeholders: z.array(identifiedRecordSchema),
  risks: z.object({ kRisk: sourcedValueSchema, description: narrativeSchema }).passthrough(),
  attachments: z.array(identifiedRecordSchema),
  compilation: z.object({
    organization: sourcedValueSchema, compiler: sourcedValueSchema, reportDate: sourcedValueSchema,
  }).passthrough(),
  excel: z.object({
    recalculationConfirmed: z.boolean(),
    resultState: z.enum(["notImported", "needsRecalculation", "imported", "invalid"]),
    annualResults: z.array(identifiedRecordSchema),
    checkResults: z.array(z.unknown()),
    formulaErrors: z.array(z.unknown()),
  }).passthrough(),
  narratives: z.record(z.string(), narrativeSchema),
  migration: z.unknown().optional(),
}).passthrough();

const projectSchema = z.object({
  id: z.string().min(1),
  schemaVersion: z.union([z.literal(1), z.literal(2)]),
  kind: z.enum(["emission", "product", "forestry", "disclosure"]),
  isDemo: z.boolean(),
  status: z.enum(["draft", "calculating", "review", "complete"]),
  info: z.object({
    name: z.string(), client: z.string(), owner: z.string().optional(), year: z.number(), location: z.string(), boundary: z.string(),
    productionSystems: z.array(z.string()).optional(),
    areaHa: z.number().optional(), startDate: z.string().optional(), longitude: z.number().optional(), latitude: z.number().optional(),
  }).passthrough(),
  activities: z.array(activitySchema),
  products: z.array(productSchema),
  forestry: z.array(forestrySchema),
  forestrySettings: z.object({
    methodologyName: z.string(), methodologyVersion: z.string(), creditingYears: z.number(),
    enabledPools: z.array(z.enum(["aboveground", "belowground", "deadwood", "litter", "soil"])),
  }).passthrough(),
  scenarios: z.array(z.object({ id: z.string(), name: z.string(), reductions: z.record(z.string(), z.number()) }).passthrough()),
  report: z.object({
    title: z.string(), client: z.string(), compiler: z.string(), date: z.string(), hiddenSections: z.array(z.string()),
    customConclusion: z.string().optional(),
  }).passthrough(),
  createdAt: z.string(),
  updatedAt: z.string(),
  ccer: z.unknown().optional(),
  cets: z.unknown().optional(),
  disclosure: z.object({ linkedEmissionProjectId: z.string().optional(), boundaryMethod: z.string().optional(), sections: z.record(z.string(), z.string()), evidence: z.string() }).optional(),
  enterpriseReport: z.object({
    fields: z.record(z.string(), z.string()),
    equipment: z.array(z.array(z.string())),
    meters: z.array(z.array(z.string())),
    evidence: z.array(z.object({
      id: z.string(), itemId: z.string(), name: z.string(),
      pages: z.array(z.object({ dataUrl: z.string(), width: z.number(), height: z.number() })),
    })),
  }).optional(),
}).passthrough();

type ParsedProject = z.infer<typeof projectSchema>;

export function parseAndMigrateProject(value: unknown): CarbonProject {
  return migrateProject(projectSchema.parse(value));
}

export function migrateProject(value: unknown): CarbonProject {
  const parsed = projectSchema.parse(value);
  if (parsed.schemaVersion === 2 && parsed.kind === "forestry" && parsed.ccer !== undefined && !hasCcerShape(parsed.ccer)) {
    throw new Error("林业 CCER 项目结构无效");
  }
  if (parsed.schemaVersion === 2 && (parsed.kind !== "forestry" || hasCcerShape(parsed.ccer))) {
    return parsed as CarbonProject;
  }
  const migratedAt = new Date().toISOString();
  const ccer = parsed.kind === "forestry"
    ? buildCcerProject(parsed, migratedAt)
    : undefined;
  return { ...parsed, schemaVersion: 2, ccer } as CarbonProject;
}

function buildCcerProject(project: ParsedProject, migratedAt: string): CcerForestryProject {
  const origin: ValueOrigin = project.isDemo ? "example" : "user";
  const verification: VerificationState = project.isDemo ? "needsReview" : "unverified";
  const text = (value?: string | null, status = verification) => sourced(normalizeLegacyText(value), origin, status);
  const number = (value?: number | null, status = verification) => sourced(value ?? null, origin, value === 0 ? "needsReview" : status);
  const narrative = (value?: string | null): NarrativeSection => ({ text: text(value) });
  const settings = project.forestrySettings as ForestrySettings;
  const rows = project.forestry as ForestrySubcompartment[];
  const enabled = new Set(settings.enabledPools);

  return {
    projectName: text(project.info.name),
    projectOwner: text(project.info.owner || project.info.client),
    background: narrative(),
    activityDescription: narrative(),
    participants: project.info.client ? [{
      id: "legacy-project-owner",
      name: text(project.info.client),
      role: text("项目业主"),
      responsibilities: text(),
    }] : [],
    methodology: {
      name: text(settings.methodologyName),
      version: text(settings.methodologyVersion),
      applicability: narrative(),
    },
    location: {
      description: text(project.info.location),
      longitude: number(project.info.longitude),
      latitude: number(project.info.latitude),
      coordinateSystem: text(),
      vectorDataDescription: narrative(project.info.boundary),
    },
    timeline: {
      startDate: text(project.info.startDate),
      lifeYears: number(),
      creditingStartDate: text(),
      creditingEndDate: text(),
      creditingYears: number(settings.creditingYears),
    },
    tenure: [],
    baseline: narrative(),
    additionality: narrative(),
    carbonPools: ["aboveground", "belowground", "deadwood", "litter", "soil"].map((pool) => ({
      id: pool,
      name: text(pool, "notRequired"),
      included: sourced(enabled.has(pool as ForestrySettings["enabledPools"][number]), "system", "needsReview"),
      justification: narrative(),
    })),
    emissionSources: [],
    subcompartments: rows.map((row) => ({
      id: row.id,
      forestUnit: sourcedFromLegacy(row.forestUnit, row),
      code: sourcedFromLegacy(row.code, row),
      areaHa: sourcedFromLegacy(row.areaHa, row),
      species: sourcedFromLegacy(row.species, row),
      plantingYear: sourcedFromLegacy(row.plantingYear, row),
      preProjectLandUse: text(),
      note: sourcedFromLegacy(row.note ?? null, row),
    })),
    speciesParameters: [],
    annualActivities: [],
    plots: [],
    trees: [],
    annualResults: [],
    monitoring: {
      organization: narrative(), responsibilities: narrative(), boundaryMonitoring: narrative(),
      activityMonitoring: narrative(), qaQc: narrative(), archiving: narrative(),
    },
    impacts: { environmental: narrative(), social: narrative() },
    stakeholders: [],
    risks: {
      kRisk: number(rows[0]?.bufferRate ?? null),
      description: narrative(),
    },
    attachments: [],
    compilation: {
      organization: text(project.report.client),
      compiler: text(project.report.compiler),
      reportDate: text(project.report.date),
    },
    excel: {
      recalculationConfirmed: false,
      resultState: "notImported",
      annualResults: [],
      checkResults: [],
      formulaErrors: [],
    },
    narratives: {},
    migration: {
      fromVersion: project.schemaVersion,
      migratedAt,
      notes: ["保留旧版 forestry 和 forestrySettings 字段供兼容界面使用", "旧版零值和演示参数均标记为待复核"],
      legacyForestry: structuredClone(project.forestry),
      legacyForestrySettings: structuredClone(project.forestrySettings),
    },
  };
}

function sourcedFromLegacy<T>(value: T | null, row: ForestrySubcompartment): SourcedValue<T> {
  return sourced(
    value,
    row.sourceMeta.isDemo ? "example" : "user",
    value === 0 ? "needsReview" : row.sourceMeta.verified ? "verified" : "needsReview",
    { document: row.sourceMeta.source, year: row.sourceMeta.sourceYear, note: row.sourceMeta.reference },
  );
}

function sourced<T>(
  value: T | null,
  origin: ValueOrigin,
  verification: VerificationState,
  source?: SourcedValue<T>["source"],
): SourcedValue<T> {
  const empty = value === null || value === "";
  const contentState: ContentState = empty ? "empty" : origin === "example" ? "example" : "entered";
  return { value, contentState, origin, verification: empty ? "unverified" : verification, source };
}

function hasCcerShape(value: unknown): value is CcerForestryProject {
  return ccerProjectSchema.safeParse(value).success;
}

function normalizeLegacyText(value?: string | null) {
  if (value == null) return null;
  const placeholders = new Set(["待填写", "【待填写】", "待核实", "【待核实】"]);
  return placeholders.has(value.trim()) ? null : value;
}
