# 学习双碳独立本机版实施计划

日期：2026-08-25
规格：`docs/superpowers/specs/2026-08-25-dual-carbon-standalone-local-design.md`

## 目标

在不改变公开网站功能和部署配置的前提下，生成可独立运行的 `D:\学习双碳`，并创建桌面启动与关闭快捷方式。

## 实施步骤

1. 增加独立版 Vite 入口，直接复用 `app/page.tsx`、`app/globals.css` 和现有 `lib` 数据与核算逻辑。
2. 增加独立版构建配置，将页面、静态资源和三个模板输出到单独的构建目录。
3. 增加仅绑定 `127.0.0.1:8792` 的 Node.js 静态服务，提供 `/health` 身份标识、首页和文件下载。
4. 增加启动、关闭和快捷方式安装脚本，处理重复启动、端口占用、进程身份核验和中文日志。
5. 增加安装脚本，把静态构建、服务、脚本、说明和便携版 Node.js 复制到 `D:\学习双碳`。
6. 增加独立版结构与服务测试，并运行现有测试，避免影响公开网站。
7. 执行安装、创建桌面快捷方式，验证健康接口、首页、模板、重复启动和安全关闭。

## 修改文件

- `package.json`：增加独立版构建与测试命令。
- `vite.standalone.config.ts`：独立静态构建配置。
- `standalone/index.html`：独立版 HTML 入口。
- `standalone/main.tsx`：挂载现有学习页面。
- `standalone/server.mjs`：本机静态服务与健康接口。
- `standalone/scripts/start.ps1`：后台启动与浏览器打开。
- `standalone/scripts/stop.ps1`：核验并关闭独立版服务。
- `standalone/scripts/install-shortcuts.ps1`：创建桌面快捷方式。
- `standalone/scripts/install.ps1`：组装 `D:\学习双碳`。
- `standalone/独立版使用说明.txt`：本机使用说明。
- `tests/standalone-server.test.mjs`：独立服务自动测试。

## 验证顺序

1. `pnpm test`：现有课程、核算和公开站点构建测试通过。
2. `pnpm run build:standalone`：独立静态构建成功，三个模板存在。
3. `node --test tests/standalone-server.test.mjs`：健康接口、首页、模板和路径保护通过。
4. 执行安装脚本并检查最终目录无 Codex 路径依赖。
5. 启动本机服务并验证 `http://127.0.0.1:8792`。
6. 连续执行两次启动脚本，确认只保留一个服务进程。
7. 执行关闭脚本，确认服务停止且不会影响其他 Node.js 进程。
8. 读取桌面快捷方式，确认目标和参数指向 `D:\学习双碳`。

## 验收边界

自动化验证覆盖文件、服务、HTTP、模板、进程和快捷方式配置。用户在不打开 ChatGPT/Codex 的情况下真实双击桌面快捷方式，作为最终使用体验验收。
