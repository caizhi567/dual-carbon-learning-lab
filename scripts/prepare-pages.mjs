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
console.log("GitHub Pages artifact ready: standalone-dist/");