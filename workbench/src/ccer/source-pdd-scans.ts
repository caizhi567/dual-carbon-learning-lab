import type { CcerForestryProject } from "@/src/types/ccer-project";

type Scan = NonNullable<CcerForestryProject["sourcePdd"]>["scans"][number];

export async function readPddScan(file: File, annex: Scan["annex"]): Promise<Scan> {
  const pages: Scan["pages"] = [];
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.mjs";
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const original = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(2, 1600 / original.width) });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("浏览器无法渲染 PDF 页面");
      await page.render({ canvas, canvasContext: context, viewport }).promise;
      pages.push({ dataUrl: canvas.toDataURL("image/jpeg", 0.84), width: canvas.width, height: canvas.height });
      page.cleanup();
    }
  } else if (file.type.startsWith("image/")) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / bitmap.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("浏览器无法处理图片");
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    pages.push({ dataUrl: canvas.toDataURL("image/jpeg", 0.88), width: canvas.width, height: canvas.height });
  } else {
    throw new Error("仅支持图片或 PDF 扫描件");
  }
  return { id: crypto.randomUUID(), annex, name: file.name, pages };
}
