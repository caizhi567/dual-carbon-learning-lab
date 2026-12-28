import { useEffect, useState } from "react";
import { ArrowLeft, Download, ExternalLink } from "lucide-react";
import { courseChapters, courseUrl } from "../../../lib/mooc-course";

const PROGRESS_KEY = "dual-carbon-course-progress-v1";
const NOTES_KEY = "dual-carbon-course-notes-v1";
const toolLabels: Record<number, string> = {
  2: "区域清单步骤", 3: "组织核算步骤", 4: "方法学分析", 5: "碳管理诊断",
  6: "新建披露草稿", 7: "新建碳资产项目",
};

function readStored<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback; }
  catch { return fallback; }
}

export function CoursePracticeBoard({ chapterNumber, onBack, onOpenTool }: {
  chapterNumber: number;
  onBack: () => void;
  onOpenTool: () => void;
}) {
  const chapter = courseChapters.find((item) => item.number === chapterNumber) ?? courseChapters[0];
  const [completed, setCompleted] = useState<string[]>(() => readStored(PROGRESS_KEY, []));
  const [notes, setNotes] = useState<Record<string, string>>(() => readStored(NOTES_KEY, {}));
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(completed));
      localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
    } catch { const timer = window.setTimeout(() => setSaveError(true), 0); return () => window.clearTimeout(timer); }
  }, [completed, notes]);

  function exportNotes() {
    const payload = {
      chapter: `${chapter.number} ${chapter.title}`,
      course: courseUrl,
      exportedAt: new Date().toISOString(),
      topics: chapter.topics.map((topic) => ({ id: topic.id, title: topic.title, completed: completed.includes(topic.id), note: notes[topic.id] ?? "" })),
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `双碳课程第${chapter.number}章实训记录.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <main className="course-practice-shell">
    <header className="course-practice-header"><button className="ghost-button" type="button" onClick={onBack}><ArrowLeft size={16} /> 返回工作台</button><div><span className="eyebrow">COURSE PRACTICE</span><h1>第 {chapter.number} 章 · {chapter.title}</h1><p>{chapter.outcome}</p></div><button className="ghost-button" type="button" onClick={exportNotes}><Download size={16} /> 导出记录</button></header>
    {saveError && <p className="course-practice-warning" role="status">浏览器未能保存记录，请及时导出。</p>}
    <div className="course-practice-toolbar"><a href={courseUrl} target="_blank" rel="noreferrer"><ExternalLink size={15} /> 课程大纲</a><a href={chapter.source.url} target="_blank" rel="noreferrer"><ExternalLink size={15} /> {chapter.source.title}</a>{chapter.number === 7 ? <a className="primary-button" href="../practice/?module=assets&new=1" target="_top">{toolLabels[chapter.number]}</a> : <button className="primary-button" type="button" onClick={onOpenTool}>{toolLabels[chapter.number]}</button>}</div>
    <p className="course-practice-caution">{chapter.caution} 本页是依据公开大纲编写的原创实训记录，不是课程原讲义或正式审定结论。记录仅保存在当前浏览器；请用脱敏摘要，不要填写客户名称、地块坐标或未公开原始数据，并定期导出备份。</p>
    <div className="course-practice-list">{chapter.topics.map((topic) => <section key={topic.id}><div><span>{topic.id}</span><h2>{topic.title}</h2><label><input type="checkbox" checked={completed.includes(topic.id)} onChange={() => setCompleted((current) => current.includes(topic.id) ? current.filter((id) => id !== topic.id) : [...current, topic.id])} /> 已完成</label></div><p>{topic.point}</p><strong>{topic.task}</strong><label className="course-practice-note">资料、判断与待核实问题<textarea value={notes[topic.id] ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [topic.id]: event.target.value }))} rows={3} placeholder="记录资料来源、负责人和待复核事项" /></label></section>)}</div>
  </main>;
}
