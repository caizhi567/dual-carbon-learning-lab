import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.mjs?url";
import type { MethodologyPage } from "./guide";

export async function readMethodologyPdf(file: File, onProgress?: (text: string) => void): Promise<MethodologyPage[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const pdf = await loadingTask.promise;
  const pages: MethodologyPage[] = [];
  let recognizeOcr: ((image: Blob) => Promise<string>) | null = null;
  let terminateOcr: (() => Promise<unknown>) | null = null;
  try {
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      onProgress?.(`正在读取第 ${number} / ${pdf.numPages} 页`);
      const content = await page.getTextContent();
      const embedded = content.items.map((item) => "str" in item ? item.str : "").join(" ").replace(/\s+/g, " ").trim();
      let text = embedded;
      let extraction: MethodologyPage["extraction"] = embedded ? "text" : "empty";
      if (embedded.length < 80) {
        if (!recognizeOcr) {
          onProgress?.("扫描页正在加载中文 OCR 模型，首次使用可能需要一些时间");
          const { createWorker } = await import("tesseract.js");
          const worker = await createWorker("chi_sim");
          recognizeOcr = async (image) => (await worker.recognize(image)).data.text.trim();
          terminateOcr = () => worker.terminate();
        }
        onProgress?.(`正在识别扫描页 ${number} / ${pdf.numPages}`);
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("浏览器无法创建 PDF 页面画布");
        await page.render({ canvasContext: context, canvas, viewport }).promise;
        const image = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("扫描页转换失败")), "image/png"));
        const recognized = await recognizeOcr(image);
        if (recognized.length > embedded.length) { text = recognized; extraction = "ocr"; }
        canvas.width = 0;
        canvas.height = 0;
      }
      pages.push({ number, text, extraction });
      page.cleanup();
    }
  } finally {
    if (terminateOcr) await terminateOcr();
    await loadingTask.destroy();
  }
  if (pages.every((page) => !page.text.trim())) throw new Error("未能提取方法学文字，请先对 PDF 做 OCR 后重试");
  return pages;
}
