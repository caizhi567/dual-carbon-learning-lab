"use client";

import { useRef, useState } from "react";
import { CircleAlert, Database, Plus, Sparkles, Trash2 } from "lucide-react";
import { ccerStepForPath } from "@/src/ccer/field-manifest";
import { assertCcerWorkbookCapacity, exportCcerCalculationWorkbook, importCcerCalculationWorkbook } from "@/src/ccer/excel";
import { booleanInput, displayValue, enteredValue, exampleValue, numberInput, textInput } from "@/src/ccer/values";
import type {
  AnnualActivity, AttachmentRecord, CcerForestryProject, CcerSubcompartment, MonitoringPlot,
  NarrativeSection, Participant, SourcedValue, TenureRecord, TreeMeasurement,
} from "@/src/types/ccer-project";
import type { CarbonProject, ForestrySubcompartment, ValidationIssue } from "@/src/types/project";

type Props = {
  project: CarbonProject;
  step: number;
  issues: ValidationIssue[];
  update: (fn: (project: CarbonProject) => CarbonProject) => void;
};

const narrativeExamples = {
  background: "本项目拟在符合适用方法学条件的土地上实施造林活动，通过项目设计、监测和质量控制形成可核查的温室气体净清除量。本段为示例，需结合项目事实改写。",
  activityDescription: "项目活动包括整地、苗木准备、栽植、抚育、补植和监测等环节。具体作业方式、时间和责任主体应按实施方案填写。",
  applicability: "项目应逐条对照所选方法学的适用条件、土地合格性和排除情形，并在此记录证据与判断。",
  boundary: "项目边界以小班矢量数据为基础确定；坐标系、数据来源、边界核对方式及与小班清单的一致性应在此说明。",
  baseline: "基准线情景应依据适用方法学识别，并用土地利用历史、政策约束和经济可行性证据支持。",
  additionality: "额外性论证应按适用方法学完成障碍、投资、普遍实践或其他规定测试，并引用可核查证据。",
} as const;

export function ForestryPddForm({ project, step, issues, update }: Props) {
  if (!project.ccer) return <Card title="林业项目数据不可用"><p className="plain-copy">当前项目缺少 CCER 数据结构，请返回项目中心后重新导入或创建。</p></Card>;
  const ccer = project.ccer;
  const mutate = (recipe: (draft: CcerForestryProject) => void) => update((current) => updateCcer(current, recipe));
  const stepIssues = issues.filter((issue) => ccerStepForPath(issue.path) === step);

  return <div className="stack">
    <IssueSummary issues={stepIssues} />
    {step === 1 && <OverviewStep ccer={ccer} mutate={mutate} />}
    {step === 2 && <MethodologyStep ccer={ccer} mutate={mutate} />}
    {step === 3 && <TimelineStep ccer={ccer} mutate={mutate} />}
    {step === 4 && <SubcompartmentStep ccer={ccer} mutate={mutate} />}
    {step === 5 && <MonitoringDataStep ccer={ccer} mutate={mutate} />}
    {step === 6 && <CalculationInterfaceStep project={project} ccer={ccer} mutate={mutate} />}
    {step === 7 && <BaselineStep ccer={ccer} mutate={mutate} />}
    {step === 8 && <MonitoringRiskStep ccer={ccer} mutate={mutate} />}
    {step === 9 && <ResultsCheckStep ccer={ccer} />}
    {step === 10 && <NarrativesStep ccer={ccer} mutate={mutate} />}
  </div>;
}

function OverviewStep({ ccer, mutate }: StepProps) {
  return <>
    <Card title="项目识别与编制信息" note="输入值会记录为正式录入；示例文字只有点击“采用示例”后才进入项目。"><div className="form-grid">
      <ValueField label="项目名称" field={ccer.projectName} wide><input id="ccer.projectName" value={displayValue(ccer.projectName)} onChange={(event) => mutate((draft) => { draft.projectName = textInput(event.target.value); })} /></ValueField>
      <ValueField label="项目业主" field={ccer.projectOwner}><input id="ccer.projectOwner" value={displayValue(ccer.projectOwner)} onChange={(event) => mutate((draft) => { draft.projectOwner = textInput(event.target.value); })} /></ValueField>
      <ValueField label="编制单位" field={ccer.compilation.organization}><input id="ccer.compilation.organization" value={displayValue(ccer.compilation.organization)} onChange={(event) => mutate((draft) => { draft.compilation.organization = textInput(event.target.value); })} /></ValueField>
      <ValueField label="编制人" field={ccer.compilation.compiler}><input id="ccer.compilation.compiler" value={displayValue(ccer.compilation.compiler)} onChange={(event) => mutate((draft) => { draft.compilation.compiler = textInput(event.target.value); })} /></ValueField>
      <ValueField label="报告日期" field={ccer.compilation.reportDate}><input id="ccer.compilation.reportDate" type="date" value={displayValue(ccer.compilation.reportDate)} onChange={(event) => mutate((draft) => { draft.compilation.reportDate = textInput(event.target.value); })} /></ValueField>
    </div></Card>
    <NarrativeEditor id="ccer.background.text" label="项目背景" section={ccer.background} example={narrativeExamples.background} onChange={(value) => mutate((draft) => { draft.background.text = value; })} />
    <NarrativeEditor id="ccer.activityDescription.text" label="项目活动概述" section={ccer.activityDescription} example={narrativeExamples.activityDescription} onChange={(value) => mutate((draft) => { draft.activityDescription.text = value; })} />
    <ParticipantsTable rows={ccer.participants} mutate={mutate} />
  </>;
}

function ParticipantsTable({ rows, mutate }: { rows: Participant[]; mutate: Mutate }) {
  return <RecordsCard title="项目参与方" note="可记录项目业主、实施方、技术支持方等。" addLabel="添加参与方" onAdd={() => mutate((draft) => { draft.participants.push(blankParticipant()); })} empty={!rows.length}>
    <table className="data-table"><thead><tr><th>名称</th><th>角色</th><th>职责</th><th /></tr></thead><tbody>{rows.map((row, index) => <tr key={row.id}>
      <td><input id={`ccer.participants.${index}.name`} value={displayValue(row.name)} onChange={(event) => mutate((draft) => { draft.participants[index].name = textInput(event.target.value); })} /></td>
      <td><input value={displayValue(row.role)} onChange={(event) => mutate((draft) => { draft.participants[index].role = textInput(event.target.value); })} /></td>
      <td><input value={displayValue(row.responsibilities)} onChange={(event) => mutate((draft) => { draft.participants[index].responsibilities = textInput(event.target.value); })} /></td>
      <DeleteCell onClick={() => mutate((draft) => { draft.participants.splice(index, 1); })} />
    </tr>)}</tbody></table>
  </RecordsCard>;
}

function MethodologyStep({ ccer, mutate }: StepProps) {
  return <>
    <p className="accounting-source-note">造林碳汇 V02 已发布；<a href="https://www.mee.gov.cn/xxgk2018/xxgk/xxgk06/202610/t20261010_1175960.html" target="_blank" rel="noopener noreferrer">发布通知</a>规定自印发之日起 30 天后施行，施行前已按原方法学在注册登记系统及平台注册登记的项目继续适用原方法学。请按项目登记状态和申报时间核对版本。</p>
    <Card title="方法学信息"><div className="form-grid">
      <ValueField label="方法学名称" field={ccer.methodology.name} wide><input id="ccer.methodology.name" value={displayValue(ccer.methodology.name)} onChange={(event) => mutate((draft) => { draft.methodology.name = textInput(event.target.value); })} /></ValueField>
      <ValueField label="方法学版本" field={ccer.methodology.version}><input id="ccer.methodology.version" value={displayValue(ccer.methodology.version)} onChange={(event) => mutate((draft) => { draft.methodology.version = textInput(event.target.value); })} /></ValueField>
      <ValueField label="项目位置" field={ccer.location.description}><input id="ccer.location.description" value={displayValue(ccer.location.description)} onChange={(event) => mutate((draft) => { draft.location.description = textInput(event.target.value); })} /></ValueField>
      <ValueField label="经度" field={ccer.location.longitude}><input id="ccer.location.longitude" type="number" step="any" value={displayValue(ccer.location.longitude)} onChange={(event) => mutate((draft) => { draft.location.longitude = numberInput(event.target.value); })} /></ValueField>
      <ValueField label="纬度" field={ccer.location.latitude}><input id="ccer.location.latitude" type="number" step="any" value={displayValue(ccer.location.latitude)} onChange={(event) => mutate((draft) => { draft.location.latitude = numberInput(event.target.value); })} /></ValueField>
      <ValueField label="坐标系" field={ccer.location.coordinateSystem}><input value={displayValue(ccer.location.coordinateSystem)} onChange={(event) => mutate((draft) => { draft.location.coordinateSystem = textInput(event.target.value); })} placeholder="例如：CGCS2000" /></ValueField>
    </div></Card>
    <NarrativeEditor id="ccer.methodology.applicability.text" label="方法学适用性" section={ccer.methodology.applicability} example={narrativeExamples.applicability} onChange={(value) => mutate((draft) => { draft.methodology.applicability.text = value; })} />
    <NarrativeEditor id="ccer.location.vectorDataDescription.text" label="边界与矢量说明" section={ccer.location.vectorDataDescription} example={narrativeExamples.boundary} onChange={(value) => mutate((draft) => { draft.location.vectorDataDescription.text = value; })} />
  </>;
}

function TimelineStep({ ccer, mutate }: StepProps) {
  return <>
    <Card title="项目时间轴" note="空值与 0 分开保存；日期检查以实际日期先后为准。"><div className="form-grid">
      <ValueField label="项目开始日期" field={ccer.timeline.startDate}><input id="ccer.timeline.startDate" type="date" value={displayValue(ccer.timeline.startDate)} onChange={(event) => mutate((draft) => { draft.timeline.startDate = textInput(event.target.value); })} /></ValueField>
      <ValueField label="项目寿命期（年）" field={ccer.timeline.lifeYears}><input id="ccer.timeline.lifeYears" type="number" value={displayValue(ccer.timeline.lifeYears)} onChange={(event) => mutate((draft) => { draft.timeline.lifeYears = numberInput(event.target.value); })} /></ValueField>
      <ValueField label="计入期开始日期" field={ccer.timeline.creditingStartDate}><input id="ccer.timeline.creditingStartDate" type="date" value={displayValue(ccer.timeline.creditingStartDate)} onChange={(event) => mutate((draft) => { draft.timeline.creditingStartDate = textInput(event.target.value); })} /></ValueField>
      <ValueField label="计入期结束日期" field={ccer.timeline.creditingEndDate}><input id="ccer.timeline.creditingEndDate" type="date" value={displayValue(ccer.timeline.creditingEndDate)} onChange={(event) => mutate((draft) => { draft.timeline.creditingEndDate = textInput(event.target.value); })} /></ValueField>
      <ValueField label="计入期年数" field={ccer.timeline.creditingYears}><input id="ccer.timeline.creditingYears" type="number" value={displayValue(ccer.timeline.creditingYears)} onChange={(event) => mutate((draft) => { draft.timeline.creditingYears = numberInput(event.target.value); })} /></ValueField>
    </div></Card>
    <TenureTable rows={ccer.tenure} mutate={mutate} />
  </>;
}

function TenureTable({ rows, mutate }: { rows: TenureRecord[]; mutate: Mutate }) {
  return <RecordsCard title="土地权属与减排权益" addLabel="添加权属记录" onAdd={() => mutate((draft) => { draft.tenure.push(blankTenure()); })} empty={!rows.length} wide>
    <table className="data-table forest-table"><thead><tr><th>权属类型</th><th>权利人</th><th>权属文件</th><th>有效期</th><th>减排权益限制</th><th>备注</th><th /></tr></thead><tbody>{rows.map((row, index) => <tr key={row.id}>
      <td><input id={`ccer.tenure.${index}.type`} value={displayValue(row.type)} onChange={(event) => mutate((draft) => { draft.tenure[index].type = textInput(event.target.value); })} /></td>
      <td><input id={`ccer.tenure.${index}.holder`} value={displayValue(row.holder)} onChange={(event) => mutate((draft) => { draft.tenure[index].holder = textInput(event.target.value); })} /></td>
      <td><input id={`ccer.tenure.${index}.documentName`} value={displayValue(row.documentName)} onChange={(event) => mutate((draft) => { draft.tenure[index].documentName = textInput(event.target.value); })} /></td>
      <td><input type="date" value={displayValue(row.validUntil)} onChange={(event) => mutate((draft) => { draft.tenure[index].validUntil = textInput(event.target.value); })} /></td>
      <td><input value={displayValue(row.benefitRestriction)} onChange={(event) => mutate((draft) => { draft.tenure[index].benefitRestriction = textInput(event.target.value); })} /></td>
      <td><input value={displayValue(row.note)} onChange={(event) => mutate((draft) => { draft.tenure[index].note = textInput(event.target.value); })} /></td>
      <DeleteCell onClick={() => mutate((draft) => { draft.tenure.splice(index, 1); })} />
    </tr>)}</tbody></table>
  </RecordsCard>;
}

function SubcompartmentStep({ ccer, mutate }: StepProps) {
  return <RecordsCard title="碳层与小班" note="小班编号在项目内必须唯一；面积 0 会保留为 0，但不能通过正式校验。" addLabel="添加小班" onAdd={() => mutate((draft) => { draft.subcompartments.push(blankSubcompartment()); })} empty={!ccer.subcompartments.length} wide>
    <table className="data-table forest-table"><thead><tr><th>林班</th><th>小班编号</th><th>面积 ha</th><th>树种</th><th>造林年份</th><th>造林前地类</th><th>备注</th><th /></tr></thead><tbody>{ccer.subcompartments.map((row, index) => <tr key={row.id}>
      <td><input value={displayValue(row.forestUnit)} onChange={(event) => mutate((draft) => { draft.subcompartments[index].forestUnit = textInput(event.target.value); })} /></td>
      <td><input id={`ccer.subcompartments.${index}.code`} value={displayValue(row.code)} onChange={(event) => mutate((draft) => { draft.subcompartments[index].code = textInput(event.target.value); })} /></td>
      <td><input id={`ccer.subcompartments.${index}.areaHa`} type="number" step="any" value={displayValue(row.areaHa)} onChange={(event) => mutate((draft) => { draft.subcompartments[index].areaHa = numberInput(event.target.value); })} /></td>
      <td><input id={`ccer.subcompartments.${index}.species`} value={displayValue(row.species)} onChange={(event) => mutate((draft) => { draft.subcompartments[index].species = textInput(event.target.value); })} /></td>
      <td><input type="number" value={displayValue(row.plantingYear)} onChange={(event) => mutate((draft) => { draft.subcompartments[index].plantingYear = numberInput(event.target.value); })} /></td>
      <td><input value={displayValue(row.preProjectLandUse)} onChange={(event) => mutate((draft) => { draft.subcompartments[index].preProjectLandUse = textInput(event.target.value); })} /></td>
      <td><input value={displayValue(row.note)} onChange={(event) => mutate((draft) => { draft.subcompartments[index].note = textInput(event.target.value); })} /></td>
      <DeleteCell onClick={() => mutate((draft) => { draft.subcompartments.splice(index, 1); })} />
    </tr>)}</tbody></table>
  </RecordsCard>;
}

function MonitoringDataStep({ ccer, mutate }: StepProps) {
  return <>
    <AnnualActivitiesTable rows={ccer.annualActivities} mutate={mutate} />
    <PlotsTable rows={ccer.plots} mutate={mutate} />
    <TreesTable rows={ccer.trees} mutate={mutate} />
  </>;
}

function AnnualActivitiesTable({ rows, mutate }: { rows: AnnualActivity[]; mutate: Mutate }) {
  return <RecordsCard title="年度活动数据" addLabel="添加年度活动" onAdd={() => mutate((draft) => { draft.annualActivities.push(blankAnnualActivity()); })} empty={!rows.length}>
    <table className="data-table"><thead><tr><th>年份</th><th>碳层编号</th><th>清理比例 0–1</th><th>采伐比例 0–1</th><th>来源说明</th><th /></tr></thead><tbody>{rows.map((row, index) => <tr key={row.id}>
      <td><input type="number" value={displayValue(row.year)} onChange={(event) => mutate((draft) => { draft.annualActivities[index].year = numberInput(event.target.value); })} /></td>
      <td><input value={displayValue(row.layerCode)} onChange={(event) => mutate((draft) => { draft.annualActivities[index].layerCode = textInput(event.target.value); })} /></td>
      <td><input id={`ccer.annualActivities.${index}.clearingRate`} type="number" step="any" value={displayValue(row.clearingRate)} onChange={(event) => mutate((draft) => { draft.annualActivities[index].clearingRate = numberInput(event.target.value); })} /></td>
      <td><input id={`ccer.annualActivities.${index}.harvestingRate`} type="number" step="any" value={displayValue(row.harvestingRate)} onChange={(event) => mutate((draft) => { draft.annualActivities[index].harvestingRate = numberInput(event.target.value); })} /></td>
      <td><input value={displayValue(row.sourceDescription)} onChange={(event) => mutate((draft) => { draft.annualActivities[index].sourceDescription = textInput(event.target.value); })} /></td>
      <DeleteCell onClick={() => mutate((draft) => { draft.annualActivities.splice(index, 1); })} />
    </tr>)}</tbody></table>
  </RecordsCard>;
}

function PlotsTable({ rows, mutate }: { rows: MonitoringPlot[]; mutate: Mutate }) {
  return <RecordsCard title="监测样地" addLabel="添加样地" onAdd={() => mutate((draft) => { draft.plots.push(blankPlot()); })} empty={!rows.length}>
    <table className="data-table"><thead><tr><th>监测期</th><th>年份</th><th>碳层编号</th><th>样地编号</th><th>面积 m²</th><th>经度</th><th>纬度</th><th /></tr></thead><tbody>{rows.map((row, index) => <tr key={row.id}>
      <td><input value={displayValue(row.period)} onChange={(event) => mutate((draft) => { draft.plots[index].period = textInput(event.target.value); })} /></td>
      <td><input type="number" value={displayValue(row.year)} onChange={(event) => mutate((draft) => { draft.plots[index].year = numberInput(event.target.value); })} /></td>
      <td><input value={displayValue(row.layerCode)} onChange={(event) => mutate((draft) => { draft.plots[index].layerCode = textInput(event.target.value); })} /></td>
      <td><input id={`ccer.plots.${index}.plotCode`} value={displayValue(row.plotCode)} onChange={(event) => mutate((draft) => { draft.plots[index].plotCode = textInput(event.target.value); })} /></td>
      <td><input id={`ccer.plots.${index}.areaM2`} type="number" step="any" value={displayValue(row.areaM2)} onChange={(event) => mutate((draft) => { draft.plots[index].areaM2 = numberInput(event.target.value); })} /></td>
      <td><input id={`ccer.plots.${index}.longitude`} type="number" step="any" value={displayValue(row.longitude)} onChange={(event) => mutate((draft) => { draft.plots[index].longitude = numberInput(event.target.value); })} /></td>
      <td><input id={`ccer.plots.${index}.latitude`} type="number" step="any" value={displayValue(row.latitude)} onChange={(event) => mutate((draft) => { draft.plots[index].latitude = numberInput(event.target.value); })} /></td>
      <DeleteCell onClick={() => mutate((draft) => { draft.plots.splice(index, 1); })} />
    </tr>)}</tbody></table>
  </RecordsCard>;
}

function TreesTable({ rows, mutate }: { rows: TreeMeasurement[]; mutate: Mutate }) {
  return <RecordsCard title="每木检尺" addLabel="添加林木" onAdd={() => mutate((draft) => { draft.trees.push(blankTree()); })} empty={!rows.length} wide>
    <table className="data-table forest-table"><thead><tr><th>样地编号</th><th>林木编号</th><th>树种</th><th>胸径 cm</th><th>地径 cm</th><th>树高 m</th><th>冠幅 m</th><th /></tr></thead><tbody>{rows.map((row, index) => <tr key={row.id}>
      <td><input id={`ccer.trees.${index}.plotCode`} value={displayValue(row.plotCode)} onChange={(event) => mutate((draft) => { draft.trees[index].plotCode = textInput(event.target.value); })} /></td>
      <td><input id={`ccer.trees.${index}.treeCode`} value={displayValue(row.treeCode)} onChange={(event) => mutate((draft) => { draft.trees[index].treeCode = textInput(event.target.value); })} /></td>
      <td><input value={displayValue(row.species)} onChange={(event) => mutate((draft) => { draft.trees[index].species = textInput(event.target.value); })} /></td>
      {(["dbhCm", "groundDiameterCm", "heightM", "crownWidthM"] as const).map((key) => <td key={key}><input id={`ccer.trees.${index}.${key}`} type="number" step="any" value={displayValue(row[key])} onChange={(event) => mutate((draft) => { draft.trees[index][key] = numberInput(event.target.value); })} /></td>)}
      <DeleteCell onClick={() => mutate((draft) => { draft.trees.splice(index, 1); })} />
    </tr>)}</tbody></table>
  </RecordsCard>;
}

function CalculationInterfaceStep({ project, ccer, mutate }: StepProps & { project: CarbonProject }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState<"export" | "import" | null>(null);
  const [message, setMessage] = useState("");
  const exportWorkbook = async () => {
    try { setBusy("export"); setMessage(""); assertCcerWorkbookCapacity(ccer); await exportCcerCalculationWorkbook(project); setMessage("计算数据包已生成，请在 Excel/WPS 中打开并完成重算后再导入。"); }
    catch (error) { setMessage(error instanceof Error ? error.message : "导出失败"); }
    finally { setBusy(null); }
  };
  const importWorkbook = async (file?: File) => {
    if (!file) return;
    if (!confirmed) { setMessage("请先确认工作簿已在 Excel/WPS 中打开并保存。"); return; }
    try {
      setBusy("import"); setMessage("");
      const snapshot = await importCcerCalculationWorkbook(file, true);
      mutate((draft) => { draft.excel = snapshot; draft.annualResults = snapshot.annualResults; });
      setMessage(snapshot.resultState === "imported" ? `已导入 ${snapshot.annualResults.length} 条年度结果。` : `导入完成，但结果状态为 ${snapshot.resultState}，请查看公式错误和检查项。`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "导入失败"); }
    finally { setBusy(null); if (fileRef.current) fileRef.current.value = ""; }
  };
  return <>
    <Card title="碳库选择" note="选择结果保留来源与核实状态；正式选择应与方法学一致。"><div className="selection-list">{ccer.carbonPools.map((row, index) => <label key={row.id}><input type="checkbox" checked={row.included.value === true} onChange={(event) => mutate((draft) => { draft.carbonPools[index].included = booleanInput(event.target.checked); })} /><span><strong>{poolLabel(row.id)}</strong><small>{row.included.verification === "verified" ? "已核实" : "待复核"}</small></span></label>)}</div></Card>
    <Card title="Excel 计算接口" note="导出只写黄色输入白名单。导入前必须在 Excel/WPS 中打开、重算并保存。"><div className="excel-interface">
      <div className="interface-state"><Database /><div><strong>{ccer.excel.resultState === "notImported" ? "尚未导入计算结果" : `结果状态：${ccer.excel.resultState}`}</strong><span>重算确认：{ccer.excel.recalculationConfirmed ? "已确认" : "未确认"} · 年度结果 {ccer.excel.annualResults.length} 条 · 公式错误 {ccer.excel.formulaErrors.length} 条</span></div></div>
      <div className="excel-actions"><button className="primary-button" disabled={busy !== null} onClick={() => void exportWorkbook()}>{busy === "export" ? "正在生成…" : "导出 CCER 计算数据包"}</button><label className="risk-confirm"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /><span>我确认该文件已在 Excel/WPS 中打开、完成重算并保存。</span></label><button className="ghost-button" disabled={busy !== null} onClick={() => fileRef.current?.click()}>{busy === "import" ? "正在读取…" : "导入已重算工作簿"}</button><input ref={fileRef} hidden type="file" accept=".xlsx" onChange={(event) => void importWorkbook(event.target.files?.[0])} /></div>
      {message && <p className="excel-message">{message}</p>}
      <small className="excel-limits">模板容量：小班 200、年度活动 200、样地 200、每木检尺 500。超出时停止导出，不截断。</small>
    </div></Card>
  </>;
}

function BaselineStep({ ccer, mutate }: StepProps) {
  return <>
    <NarrativeEditor id="ccer.baseline.text" label="基准线情景" section={ccer.baseline} example={narrativeExamples.baseline} onChange={(value) => mutate((draft) => { draft.baseline.text = value; })} />
    <NarrativeEditor id="ccer.additionality.text" label="额外性论证" section={ccer.additionality} example={narrativeExamples.additionality} onChange={(value) => mutate((draft) => { draft.additionality.text = value; })} />
  </>;
}

function MonitoringRiskStep({ ccer, mutate }: StepProps) {
  const monitoringFields = [
    ["organization", "监测组织"], ["responsibilities", "监测职责"], ["boundaryMonitoring", "边界监测"],
    ["activityMonitoring", "活动监测"], ["qaQc", "QA/QC"], ["archiving", "数据归档"],
  ] as const;
  return <>
    <Card title="监测计划与质量控制"><div className="form-grid">{monitoringFields.map(([key, label]) => <ValueField key={key} label={label} field={ccer.monitoring[key].text} wide><textarea rows={4} value={displayValue(ccer.monitoring[key].text)} onChange={(event) => mutate((draft) => { draft.monitoring[key].text = textInput(event.target.value); })} /></ValueField>)}</div></Card>
    <Card title="影响与风险"><div className="form-grid">
      <ValueField label="环境影响" field={ccer.impacts.environmental.text} wide><textarea rows={4} value={displayValue(ccer.impacts.environmental.text)} onChange={(event) => mutate((draft) => { draft.impacts.environmental.text = textInput(event.target.value); })} /></ValueField>
      <ValueField label="社会影响" field={ccer.impacts.social.text} wide><textarea rows={4} value={displayValue(ccer.impacts.social.text)} onChange={(event) => mutate((draft) => { draft.impacts.social.text = textInput(event.target.value); })} /></ValueField>
      <ValueField label="风险扣减率（0–1）" field={ccer.risks.kRisk}><input id="ccer.risks.kRisk" type="number" step="any" value={displayValue(ccer.risks.kRisk)} onChange={(event) => mutate((draft) => { draft.risks.kRisk = numberInput(event.target.value); })} /></ValueField>
      <ValueField label="风险说明" field={ccer.risks.description.text} wide><textarea rows={4} value={displayValue(ccer.risks.description.text)} onChange={(event) => mutate((draft) => { draft.risks.description.text = textInput(event.target.value); })} /></ValueField>
    </div></Card>
    <AttachmentsTable rows={ccer.attachments} mutate={mutate} />
  </>;
}

function AttachmentsTable({ rows, mutate }: { rows: AttachmentRecord[]; mutate: Mutate }) {
  return <RecordsCard title="附件清单" addLabel="添加附件" onAdd={() => mutate((draft) => { draft.attachments.push(blankAttachment()); })} empty={!rows.length} wide>
    <table className="data-table forest-table"><thead><tr><th>附件名称</th><th>已取得</th><th>文件编号</th><th>文件日期</th><th>关联地块</th><th>有效期</th><th>备注</th><th /></tr></thead><tbody>{rows.map((row, index) => <tr key={row.id}>
      <td><input id={`ccer.attachments.${index}.name`} value={displayValue(row.name)} onChange={(event) => mutate((draft) => { draft.attachments[index].name = textInput(event.target.value); })} /></td>
      <td><input type="checkbox" checked={row.obtained.value === true} onChange={(event) => mutate((draft) => { draft.attachments[index].obtained = booleanInput(event.target.checked); })} /></td>
      <td><input value={displayValue(row.documentNumber)} onChange={(event) => mutate((draft) => { draft.attachments[index].documentNumber = textInput(event.target.value); })} /></td>
      <td><input type="date" value={displayValue(row.date)} onChange={(event) => mutate((draft) => { draft.attachments[index].date = textInput(event.target.value); })} /></td>
      <td><input value={displayValue(row.relatedParcel)} onChange={(event) => mutate((draft) => { draft.attachments[index].relatedParcel = textInput(event.target.value); })} /></td>
      <td><input type="date" value={displayValue(row.validUntil)} onChange={(event) => mutate((draft) => { draft.attachments[index].validUntil = textInput(event.target.value); })} /></td>
      <td><input value={displayValue(row.note)} onChange={(event) => mutate((draft) => { draft.attachments[index].note = textInput(event.target.value); })} /></td>
      <DeleteCell onClick={() => mutate((draft) => { draft.attachments.splice(index, 1); })} />
    </tr>)}</tbody></table>
  </RecordsCard>;
}

function ResultsCheckStep({ ccer }: { ccer: CcerForestryProject }) {
  return <>
    <div className="metric-grid"><Metric label="年度结果" value={`${ccer.annualResults.length} 条`} note="Excel 导入或人工复核结果" /><Metric label="检查项" value={`${ccer.excel.checkResults.length} 条`} note="来自计算工作簿" /><Metric label="公式错误" value={`${ccer.excel.formulaErrors.length} 条`} note="关键错误将阻止正式导出" /></div>
    <Card title="计算结果状态" note="网站不猜测 Excel/WPS 是否已重算。"><div className="interface-state"><CircleAlert /><div><strong>{ccer.excel.resultState === "notImported" ? "等待导入已重算工作簿" : ccer.excel.resultState}</strong><span>{ccer.excel.sourceFileName || "尚无来源文件"}{ccer.excel.sourceSha256 ? ` · SHA-256 ${ccer.excel.sourceSha256.slice(0, 12)}…` : ""}</span></div></div></Card>
    {ccer.annualResults.length > 0 && <Card title="年度结果" note="每个值保留工作表和单元格来源。"><div className="table-scroll"><table className="data-table"><thead><tr><th>年份</th><th>项目清除量</th><th>基准线</th><th>泄漏</th><th>风险率</th><th>CDR</th><th>累计 CDR</th><th>来源</th></tr></thead><tbody>{ccer.annualResults.map((row) => <tr key={row.id}><td>{row.year.value}</td><td>{row.projectRemoval.value}</td><td>{row.baselineRemoval.value}</td><td>{row.leakage.value}</td><td>{row.riskRate.value}</td><td>{row.cdr.value}</td><td>{row.cumulativeCdr.value}</td><td>{row.cdr.source?.sheet}!{row.cdr.source?.cell}</td></tr>)}</tbody></table></div></Card>}
    {ccer.excel.formulaErrors.length > 0 && <Card title="公式错误" note="已知空白模板缓存问题保留记录；关键结果错误会使导入状态变为 invalid。"><div className="formula-error-list">{ccer.excel.formulaErrors.slice(0, 30).map((error) => <div key={`${error.sheet}-${error.cell}`}><strong>{error.sheet}!{error.cell}</strong><span>{error.error}</span><b className={error.critical ? "critical" : ""}>{error.category === "knownTemplate" ? "已知模板问题" : error.critical ? "关键结果" : "项目输入相关"}</b></div>)}</div></Card>}
  </>;
}

function NarrativesStep({ ccer, mutate }: StepProps) {
  return <Card title="PDD 章节编辑" note="按 20 章独立保存长文本；空章节在正式导出时保留“【待填写】”。"><div className="chapter-editor-list">{Array.from({ length: 20 }, (_, index) => {
    const key = `chapter-${index + 1}`;
    const section = ccer.narratives[key];
    return <details key={key} open={index === 0}><summary>第 {index + 1} 章</summary><textarea rows={7} value={section?.text.value ?? ""} onChange={(event) => mutate((draft) => { draft.narratives[key] = { text: textInput(event.target.value) }; })} placeholder="【待填写】" /></details>;
  })}</div></Card>;
}

function NarrativeEditor({ id, label, section, example, onChange }: { id: string; label: string; section: NarrativeSection; example: string; onChange: (value: SourcedValue<string>) => void }) {
  return <Card title={label} action={<button className="ghost-button small" onClick={() => onChange(exampleValue(example))}><Sparkles size={15} />采用示例</button>} note="示例仅作为写作起点，采用后保持“示例 / 待复核”状态。"><ValueField label={label} field={section.text} wide><textarea id={id} rows={7} value={displayValue(section.text)} onChange={(event) => onChange(textInput(event.target.value))} /></ValueField></Card>;
}

function IssueSummary({ issues }: { issues: ValidationIssue[] }) {
  if (!issues.length) return null;
  const focus = (path: string) => {
    const element = document.getElementById(path);
    element?.scrollIntoView({ behavior: "smooth", block: "center" });
    element?.focus();
  };
  return <section className="ccer-issue-summary"><CircleAlert /><div><strong>本步骤有 {issues.length} 项待处理</strong><div>{issues.slice(0, 6).map((issue) => <button key={issue.id} onClick={() => focus(issue.path)}>{issue.message}</button>)}</div></div></section>;
}

function ValueField<T>({ label, field, wide, children }: { label: string; field: SourcedValue<T>; wide?: boolean; children: React.ReactNode }) {
  const state = field.contentState === "empty" ? "缺失" : field.contentState === "example" ? "示例" : field.contentState === "calculated" ? "计算" : "录入";
  return <label className={wide ? "field wide sourced-field" : "field sourced-field"}><span>{label}<i className={`value-state ${field.contentState}`}>{state}</i></span>{children}</label>;
}

function Card({ title, note, action, children }: { title: string; note?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return <section className="content-card"><header><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{action}</header>{children}</section>;
}

function RecordsCard({ title, note, addLabel, onAdd, empty, wide, children }: { title: string; note?: string; addLabel: string; onAdd: () => void; empty: boolean; wide?: boolean; children: React.ReactNode }) {
  return <Card title={title} note={note} action={<button className="primary-button small" onClick={onAdd}><Plus size={15} />{addLabel}</button>}><div className="table-scroll">{children}{empty && <div className="empty-rows"><Database size={21} /><span>尚无记录，点击“{addLabel}”开始录入。</span></div>}</div>{wide && <p className="table-hint">表格可横向滚动查看全部字段。</p>}</Card>;
}

function DeleteCell({ onClick }: { onClick: () => void }) {
  return <td><button className="icon-button danger" title="删除" onClick={onClick}><Trash2 size={15} /></button></td>;
}

function Metric({ label, value, note }: { label: string; value: string; note: string }) {
  return <div className="metric-card"><span>{label}</span><strong>{value}</strong><small>{note}</small></div>;
}

type Mutate = (recipe: (draft: CcerForestryProject) => void) => void;
type StepProps = { ccer: CcerForestryProject; mutate: Mutate };
const empty = <T,>(): SourcedValue<T> => enteredValue<T>(null);

function blankParticipant(): Participant { return { id: crypto.randomUUID(), name: empty<string>(), role: empty<string>(), responsibilities: empty<string>() }; }
function blankTenure(): TenureRecord { return { id: crypto.randomUUID(), type: empty<string>(), holder: empty<string>(), documentName: empty<string>(), validUntil: empty<string>(), benefitRestriction: empty<string>(), note: empty<string>() }; }
function blankSubcompartment(): CcerSubcompartment { return { id: crypto.randomUUID(), forestUnit: empty<string>(), code: empty<string>(), areaHa: empty<number>(), species: empty<string>(), plantingYear: empty<number>(), preProjectLandUse: empty<string>(), note: empty<string>() }; }
function blankAnnualActivity(): AnnualActivity { return { id: crypto.randomUUID(), year: empty<number>(), layerCode: empty<string>(), clearingRate: empty<number>(), harvestingRate: empty<number>(), sourceDescription: empty<string>() }; }
function blankPlot(): MonitoringPlot { return { id: crypto.randomUUID(), period: empty<string>(), year: empty<number>(), layerCode: empty<string>(), plotCode: empty<string>(), areaM2: empty<number>(), longitude: empty<number>(), latitude: empty<number>() }; }
function blankTree(): TreeMeasurement { return { id: crypto.randomUUID(), plotCode: empty<string>(), treeCode: empty<string>(), species: empty<string>(), dbhCm: empty<number>(), groundDiameterCm: empty<number>(), heightM: empty<number>(), crownWidthM: empty<number>() }; }
function blankAttachment(): AttachmentRecord { return { id: crypto.randomUUID(), name: empty<string>(), obtained: enteredValue(false), documentNumber: empty<string>(), date: empty<string>(), relatedParcel: empty<string>(), validUntil: empty<string>(), note: empty<string>() }; }

function updateCcer(project: CarbonProject, recipe: (draft: CcerForestryProject) => void): CarbonProject {
  if (!project.ccer) return project;
  const ccer = structuredClone(project.ccer);
  recipe(ccer);
  return syncLegacy({ ...project, ccer });
}

function syncLegacy(project: CarbonProject): CarbonProject {
  const ccer = project.ccer!;
  const startYear = ccer.timeline.startDate.value ? Number(ccer.timeline.startDate.value.slice(0, 4)) : project.info.year;
  const forestry = ccer.subcompartments.map((row) => legacyRow(row, project.forestry.find((item) => item.id === row.id)));
  return {
    ...project,
    info: {
      ...project.info,
      name: ccer.projectName.value ?? "",
      client: ccer.compilation.organization.value ?? project.info.client,
      owner: ccer.projectOwner.value ?? "",
      year: Number.isFinite(startYear) ? startYear : project.info.year,
      location: ccer.location.description.value ?? "",
      boundary: ccer.location.vectorDataDescription.text.value ?? "",
      areaHa: ccer.subcompartments.reduce((sum, row) => sum + (row.areaHa.value ?? 0), 0),
      startDate: ccer.timeline.startDate.value ?? undefined,
      longitude: ccer.location.longitude.value ?? undefined,
      latitude: ccer.location.latitude.value ?? undefined,
    },
    forestry,
    forestrySettings: {
      ...project.forestrySettings,
      methodologyName: ccer.methodology.name.value ?? "",
      methodologyVersion: ccer.methodology.version.value ?? "",
      creditingYears: ccer.timeline.creditingYears.value ?? 0,
      enabledPools: ccer.carbonPools.filter((row) => row.included.value).map((row) => row.id).filter(isLegacyPool),
    },
    report: {
      ...project.report,
      client: ccer.compilation.organization.value ?? "",
      compiler: ccer.compilation.compiler.value ?? "",
      date: ccer.compilation.reportDate.value ?? project.report.date,
    },
  };
}

function legacyRow(row: CcerSubcompartment, existing?: ForestrySubcompartment): ForestrySubcompartment {
  return {
    ...(existing ?? {
      id: row.id, initialAge: 0, densityPerHa: 0, survivalRate: 0, preservationRate: 0,
      averageDbhCm: 0, averageHeightM: 0, stockM3Ha: 0, bef: 0, rootShootRatio: 0,
      woodDensityTPerM3: 0, carbonFraction: 0, baselineTco2e: 0, projectEmissionsTco2e: 0,
      leakageTco2e: 0, bufferRate: 0, sourceMeta: { source: "网站 CCER 表单", verified: false, isDemo: false, owner: "user" as const },
    }),
    id: row.id,
    forestUnit: row.forestUnit.value ?? "",
    code: row.code.value ?? "",
    areaHa: row.areaHa.value ?? 0,
    species: row.species.value ?? "",
    plantingYear: row.plantingYear.value ?? 0,
    note: row.note.value ?? undefined,
  };
}

function isLegacyPool(value: string): value is CarbonProject["forestrySettings"]["enabledPools"][number] {
  return ["aboveground", "belowground", "deadwood", "litter", "soil"].includes(value);
}

function poolLabel(id: string) {
  return ({ aboveground: "地上生物量", belowground: "地下生物量", deadwood: "枯死木", litter: "枯落物", soil: "土壤有机碳" } as Record<string, string>)[id] ?? id;
}
