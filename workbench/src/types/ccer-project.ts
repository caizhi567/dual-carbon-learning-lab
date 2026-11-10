export type ContentState = "empty" | "example" | "entered" | "calculated";
export type ValueOrigin = "user" | "excel" | "system" | "example";
export type VerificationState = "unverified" | "needsReview" | "verified" | "notRequired";

export interface ValueSource {
  document?: string;
  sheet?: string;
  cell?: string;
  year?: number;
  note?: string;
}

export interface SourcedValue<T> {
  value: T | null;
  contentState: ContentState;
  origin: ValueOrigin;
  verification: VerificationState;
  source?: ValueSource;
  updatedAt?: string;
}

export interface Participant {
  id: string;
  name: SourcedValue<string>;
  role: SourcedValue<string>;
  responsibilities: SourcedValue<string>;
}

export interface NarrativeSection {
  text: SourcedValue<string>;
}

export interface MethodologyProfile {
  name: SourcedValue<string>;
  version: SourcedValue<string>;
  applicability: NarrativeSection;
}

export interface LocationBoundary {
  description: SourcedValue<string>;
  longitude: SourcedValue<number>;
  latitude: SourcedValue<number>;
  coordinateSystem: SourcedValue<string>;
  vectorDataDescription: NarrativeSection;
}

export interface ProjectTimeline {
  startDate: SourcedValue<string>;
  lifeYears: SourcedValue<number>;
  creditingStartDate: SourcedValue<string>;
  creditingEndDate: SourcedValue<string>;
  creditingYears: SourcedValue<number>;
}

export interface TenureRecord {
  id: string;
  type: SourcedValue<string>;
  holder: SourcedValue<string>;
  documentName: SourcedValue<string>;
  validUntil: SourcedValue<string>;
  benefitRestriction: SourcedValue<string>;
  note: SourcedValue<string>;
}

export interface SelectionRecord {
  id: string;
  name: SourcedValue<string>;
  included: SourcedValue<boolean>;
  justification: NarrativeSection;
}

export interface CcerSubcompartment {
  id: string;
  forestUnit: SourcedValue<string>;
  code: SourcedValue<string>;
  areaHa: SourcedValue<number>;
  species: SourcedValue<string>;
  plantingYear: SourcedValue<number>;
  preProjectLandUse: SourcedValue<string>;
  note: SourcedValue<string>;
}

export interface SpeciesParameter {
  id: string;
  species: SourcedValue<string>;
  parameter: SourcedValue<string>;
  value: SourcedValue<number>;
  unit: SourcedValue<string>;
  applicableRange: SourcedValue<string>;
}

export interface AnnualActivity {
  id: string;
  year: SourcedValue<number>;
  layerCode: SourcedValue<string>;
  clearingRate: SourcedValue<number>;
  harvestingRate: SourcedValue<number>;
  sourceDescription: SourcedValue<string>;
}

export interface MonitoringPlot {
  id: string;
  period: SourcedValue<string>;
  year: SourcedValue<number>;
  layerCode: SourcedValue<string>;
  plotCode: SourcedValue<string>;
  areaM2: SourcedValue<number>;
  longitude: SourcedValue<number>;
  latitude: SourcedValue<number>;
}

export interface TreeMeasurement {
  id: string;
  plotCode: SourcedValue<string>;
  treeCode: SourcedValue<string>;
  species: SourcedValue<string>;
  dbhCm: SourcedValue<number>;
  groundDiameterCm: SourcedValue<number>;
  heightM: SourcedValue<number>;
  crownWidthM: SourcedValue<number>;
}

export interface AnnualResult {
  id: string;
  year: SourcedValue<number>;
  projectRemoval: SourcedValue<number>;
  baselineRemoval: SourcedValue<number>;
  leakage: SourcedValue<number>;
  riskRate: SourcedValue<number>;
  cdr: SourcedValue<number>;
  cumulativeCdr: SourcedValue<number>;
}

export interface MonitoringPlan {
  organization: NarrativeSection;
  responsibilities: NarrativeSection;
  boundaryMonitoring: NarrativeSection;
  activityMonitoring: NarrativeSection;
  qaQc: NarrativeSection;
  archiving: NarrativeSection;
}

export interface ImpactAssessment {
  environmental: NarrativeSection;
  social: NarrativeSection;
}

export interface StakeholderRecord {
  id: string;
  name: SourcedValue<string>;
  concern: SourcedValue<string>;
  response: SourcedValue<string>;
}

export interface RiskAssessment {
  kRisk: SourcedValue<number>;
  description: NarrativeSection;
}

export interface AttachmentRecord {
  id: string;
  name: SourcedValue<string>;
  obtained: SourcedValue<boolean>;
  documentNumber: SourcedValue<string>;
  date: SourcedValue<string>;
  relatedParcel: SourcedValue<string>;
  validUntil: SourcedValue<string>;
  note: SourcedValue<string>;
}

export interface CompilationInfo {
  organization: SourcedValue<string>;
  compiler: SourcedValue<string>;
  reportDate: SourcedValue<string>;
}

export interface ExcelCheckResult {
  index: number;
  item: string;
  result: string;
  status: "OK" | "warning" | "error" | "needsReview";
  advice?: string;
}

export interface ExcelFormulaError {
  sheet: string;
  cell: string;
  error: string;
  critical: boolean;
  category?: "knownTemplate" | "projectInput" | "criticalResult";
}

export interface ExcelCalculationSnapshot {
  sourceFileName?: string;
  sourceSha256?: string;
  importedAt?: string;
  recalculationConfirmed: boolean;
  workbookVersion?: string;
  resultState: "notImported" | "needsRecalculation" | "imported" | "invalid";
  annualResults: AnnualResult[];
  checkResults: ExcelCheckResult[];
  formulaErrors: ExcelFormulaError[];
}

export interface MigrationRecord {
  fromVersion: number;
  migratedAt: string;
  notes: string[];
  legacyForestry?: unknown;
  legacyForestrySettings?: unknown;
}

export interface CcerForestryProject {
  sourcePdd?: {
    sections: Record<string, string>;
    tables: Record<string, string[][]>;
    scans: Array<{ id: string; annex: string; name: string; pages: Array<{ dataUrl: string; width: number; height: number }> }>;
  };
  projectName: SourcedValue<string>;
  projectOwner: SourcedValue<string>;
  background: NarrativeSection;
  activityDescription: NarrativeSection;
  participants: Participant[];
  methodology: MethodologyProfile;
  location: LocationBoundary;
  timeline: ProjectTimeline;
  tenure: TenureRecord[];
  baseline: NarrativeSection;
  additionality: NarrativeSection;
  carbonPools: SelectionRecord[];
  emissionSources: SelectionRecord[];
  subcompartments: CcerSubcompartment[];
  speciesParameters: SpeciesParameter[];
  annualActivities: AnnualActivity[];
  plots: MonitoringPlot[];
  trees: TreeMeasurement[];
  annualResults: AnnualResult[];
  monitoring: MonitoringPlan;
  impacts: ImpactAssessment;
  stakeholders: StakeholderRecord[];
  risks: RiskAssessment;
  attachments: AttachmentRecord[];
  compilation: CompilationInfo;
  excel: ExcelCalculationSnapshot;
  narratives: Record<string, NarrativeSection>;
  migration?: MigrationRecord;
}
