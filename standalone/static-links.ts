/**
 * 静态托管适配（GitHub Pages 等子路径部署）。
 * 页面里沿用整站的绝对链接（/learn、/workbench 等），
 * 这里在运行时把它们改写成“当前部署基路径 + 目标”，
 * 使同一份构建在根路径（本机独立版）和子路径（Pages）下都能跳转。
 */

function computeBase(): string {
  let p = window.location.pathname.replace(/index\.html$/, "");
  const m = p.match(/^(.*\/)(?:learn|practice|jump-plan)\/?$/);
  if (m) return m[1];
  return p.endsWith("/") ? p : p.slice(0, p.lastIndexOf("/") + 1);
}

export const basePath = computeBase();

function rewriteAnchor(a: Element) {
  if (!(a instanceof HTMLAnchorElement)) return;
  if (a.dataset.staticLink === "1") return;
  const href = a.getAttribute("href") || "";
  if (!href.startsWith("/") || href.startsWith("//")) return;
  const url = new URL(href, "https://static-links.invalid");
  let target: string;
  if (url.pathname === "/workbench" || url.pathname === "/workbench/") {
    target = `${basePath}workbench-app/index.html${url.search}${url.hash}`;
  } else {
    let rel = url.pathname.replace(/^\/+/, "");
    if (rel && !rel.endsWith("/") && !rel.includes(".")) rel += "/";
    target = `${basePath}${rel}${url.search}${url.hash}`;
  }
  a.setAttribute("href", target);
  a.dataset.staticLink = "1";
}

function scan(root: ParentNode) {
  root.querySelectorAll("a[href]").forEach(rewriteAnchor);
}

export function installStaticLinks() {
  scan(document);
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "childList") {
        mutation.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return;
          if (node.matches("a[href]")) rewriteAnchor(node);
          scan(node);
        });
      } else if (mutation.target instanceof Element) {
        rewriteAnchor(mutation.target);
      }
    }
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["href"],
  });
}