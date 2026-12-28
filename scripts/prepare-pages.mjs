// 生成 GitHub Pages 静态产物：为每个页面路由复制一份入口 HTML，
// 使 /learn/、/practice/、/jump-plan/ 在纯静态托管下也能直接访问。
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../standalone-dist/", import.meta.url));
const index = await fs.readFile(path.join(dist, "index.html"), "utf8");

for (const page of ["learn", "practice", "jump-plan"]) {
  await fs.mkdir(path.join(dist, page), { recursive: true });
  await fs.writeFile(path.join(dist, page, "index.html"), index);
}

await fs.writeFile(path.join(dist, ".nojekyll"), "");

// GitHub Pages 的 404 兜底：把旧路径（如 /workbench）或拼错的地址自动纠正到正确页面。
const base = "/dual-carbon-learning-lab/";
const fallback = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<title>正在跳转…</title>
<script>
(function () {
  var base = ${JSON.stringify(base)};
  var p = window.location.pathname;
  var rest = p.indexOf(base) === 0 ? p.slice(base.length) : "";
  var target = base;
  if (/^workbench/.test(rest)) target = base + "workbench-app/index.html";
  else { var m = rest.match(/^(learn|practice|jump-plan)/); if (m) target = base + m[1] + "/"; }
  window.location.replace(target + window.location.search + window.location.hash);
})();
</script>
</head>
<body>
<p>地址已更新，正在跳转到正确页面… 若未自动跳转，请点击 <a href="${base}">双碳学习与实践平台首页</a>。</p>
</body>
</html>
`;
await fs.writeFile(path.join(dist, "404.html"), fallback);
console.log("GitHub Pages artifact ready: standalone-dist/");