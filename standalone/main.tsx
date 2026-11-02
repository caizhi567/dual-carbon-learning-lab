import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Home from "../app/page";
import Learn from "../app/learn/page";
import Practice from "../app/practice/page";
import "../app/globals.css";

const root = document.getElementById("root");

if (!root) {
  throw new Error("Missing application root element");
}

const Page = window.location.pathname === "/learn" ? Learn : window.location.pathname === "/practice" ? Practice : Home;

createRoot(root).render(
  <StrictMode>
    <Page />
  </StrictMode>,
);
