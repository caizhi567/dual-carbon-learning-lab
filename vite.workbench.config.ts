import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const workbench = fileURLToPath(new URL("./workbench/", import.meta.url));

export default defineConfig({
  root: workbench,
  base: "/workbench-app/",
  publicDir: fileURLToPath(new URL("./workbench/public/", import.meta.url)),
  resolve: { alias: { "@": workbench } },
  plugins: [react()],
  build: {
    outDir: fileURLToPath(new URL("./public/workbench-app/", import.meta.url)),
    emptyOutDir: true,
  },
});
