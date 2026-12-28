import { createReadStream, promises as fs } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const DISTRIBUTION = "dual-carbon-standalone-local-v1";
export const DEFAULT_HOST = "127.0.0.1";
export const DEFAULT_PORT = 8792;

const defaultWebRoot = fileURLToPath(new URL("./web/", import.meta.url));

const mimeTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".jpeg", "image/jpeg"],
  [".jpg", "image/jpeg"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  [".svg", "image/svg+xml"],
  [".txt", "text/plain; charset=utf-8"],
  [".webp", "image/webp"],
  [".xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
]);

function sendJson(response, statusCode, body) {
  const payload = Buffer.from(JSON.stringify(body));
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": payload.length,
    "Cache-Control": "no-store",
  });
  response.end(payload);
}

function resolveStaticPath(webRoot, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  if (decoded.includes("\0")) return null;
  const relativePath = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
  const root = path.resolve(webRoot);
  const candidate = path.resolve(root, relativePath);
  const rootPrefix = `${root}${path.sep}`;
  return candidate === root || candidate.startsWith(rootPrefix) ? candidate : null;
}

export function createStandaloneServer({ webRoot = defaultWebRoot } = {}) {
  return http.createServer(async (request, response) => {
    const method = request.method ?? "GET";
    if (method !== "GET" && method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" });
      response.end();
      return;
    }

    const requestUrl = new URL(request.url ?? "/", `http://${DEFAULT_HOST}`);
    if (requestUrl.pathname === "/health") {
      sendJson(response, 200, {
        ok: true,
        distribution: DISTRIBUTION,
        pid: process.pid,
      });
      return;
    }

    const normalizedPath = requestUrl.pathname.replace(/\/+$/, "") || "/";
    const pagePath = ["/learn", "/practice", "/jump-plan"].includes(normalizedPath) ? "/" : requestUrl.pathname;
    const filePath = resolveStaticPath(webRoot, pagePath);
    if (!filePath) {
      sendJson(response, 400, { error: "Invalid path" });
      return;
    }

    try {
      const stat = await fs.stat(filePath);
      if (!stat.isFile()) throw new Error("Not a file");

      const headers = {
        "Content-Type": mimeTypes.get(path.extname(filePath).toLowerCase()) ?? "application/octet-stream",
        "Content-Length": stat.size,
        "X-Content-Type-Options": "nosniff",
      };
      response.writeHead(200, headers);
      if (method === "HEAD") {
        response.end();
      } else {
        createReadStream(filePath).pipe(response);
      }
    } catch {
      sendJson(response, 404, { error: "Not found" });
    }
  });
}

export function startStandaloneServer({
  webRoot = defaultWebRoot,
  host = DEFAULT_HOST,
  port = DEFAULT_PORT,
} = {}) {
  const server = createStandaloneServer({ webRoot });
  server.listen(port, host, () => {
    console.log(`Learning Dual Carbon is running at http://${host}:${port}`);
  });
  return server;
}

const isMainModule = process.argv[1]
  ? pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
  : false;

if (isMainModule) {
  startStandaloneServer();
}
