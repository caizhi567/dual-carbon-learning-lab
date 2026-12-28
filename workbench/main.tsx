import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { StudioApp } from "@/src/components/studio-app";
import "./app/globals.css";
import "./app/ccer-flow.css";
import "./app/cets.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing workbench root");

createRoot(root).render(<StrictMode><StudioApp /></StrictMode>);
