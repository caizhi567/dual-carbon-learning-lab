import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Home from "../app/page";
import Learn from "../app/learn/page";
import Practice from "../app/practice/page";
import JumpPlan from "../app/jump-plan/page";
import "../app/globals.css";
import { basePath, installStaticLinks } from "./static-links";

installStaticLinks();

const path = window.location.pathname.replace(/index\.html$/, "/");
const Page = /\/learn\/?$/.test(path)
  ? Learn
  : /\/practice\/?$/.test(path)
    ? Practice
    : /\/jump-plan\/?$/.test(path)
      ? JumpPlan
      : Home;

const legacySections = new Set(["today", "roadmap", "special", "simulator", "templates", "resources", "skills"]);
if (Page === Home && legacySections.has(window.location.hash.slice(1))) {
  // 与整站一致：旧版首页锚点跳到学习中心对应位置（适配子路径部署）。
  window.location.replace(`${basePath}learn/${window.location.hash}`);
} else {
  const root = document.getElementById("root");

  if (!root) {
    throw new Error("Missing application root element");
  }

  createRoot(root).render(
    <StrictMode>
      <Page />
    </StrictMode>,
  );
}