/* eslint-disable @next/next/no-html-link-for-pages */
import { ExternalLink } from "lucide-react";
import "./workbench.css";

export default function WorkbenchPage() {
  return <main className="site-shell embedded-workbench-shell">
    <header className="topbar">
      <a className="brand" href="/"><span>DC</span><strong>双碳学习与实践平台</strong></a>
      <nav aria-label="主要功能"><a href="/">首页</a><a href="/learn">学习中心</a><a href="/workbench" aria-current="page">专业工作台</a><a href="/jump-plan">跳跃计划</a></nav>
      <a className="embedded-open" href="/workbench-app/index.html" target="_blank" rel="noopener noreferrer" title="在独立页面打开工作台"><ExternalLink size={16} /> 独立打开</a>
    </header>
    <div className="embedded-workbench-note">原本机工作台的项目不会自动同步。在原工作台导出项目 JSON 后，可在这里导入；项目数据仍保存在当前浏览器。</div>
    <iframe title="碳咨询报告工作台" src="/workbench-app/index.html" className="embedded-workbench" />
  </main>;
}
