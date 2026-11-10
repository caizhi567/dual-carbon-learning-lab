import JSZip from "jszip";
import { js2xml, xml2js, type Element as XmlElement } from "xml-js";
import { download, safeName } from "@/src/reports/data-exchange";
import type { CarbonProject } from "@/src/types/project";
import { buildPddRenderContext, type PddRenderValue } from "./pdd-render-context";
import { CCER_WORD_TEMPLATE_SHA256, CCER_WORD_TEMPLATE_URL } from "./word-template";

const MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const REQUIRED_PARTS = [
  "[Content_Types].xml",
  "_rels/.rels",
  "word/document.xml",
  "word/_rels/document.xml.rels",
  "word/styles.xml",
  "word/numbering.xml",
  "word/header1.xml",
  "word/footer1.xml",
];

export async function exportCcerPddDocx(project: CarbonProject, mode: "draft" | "formal" = "draft") {
  const response = await fetch(CCER_WORD_TEMPLATE_URL);
  if (!response.ok) throw new Error("无法读取 CCER PDD 派生模板。");
  const template = new Uint8Array(await response.arrayBuffer());
  const templateHash = await sha256(template);
  if (templateHash !== CCER_WORD_TEMPLATE_SHA256) throw new Error("CCER PDD 派生模板校验失败，请恢复已验证版本。");
  const bytes = await buildCcerPddDocx(template, project);
  const suffix = mode === "draft" ? "-CCER-PDD-草稿.docx" : "-CCER-PDD.docx";
  download(new Blob([Uint8Array.from(bytes)], { type: MIME }), `${safeName(project.info.name)}${suffix}`);
}

export async function buildCcerPddDocx(template: ArrayBuffer | Uint8Array, project: CarbonProject): Promise<Uint8Array> {
  const context = buildPddRenderContext(project);
  const zip = await JSZip.loadAsync(template);
  assertRequiredParts(zip);
  const documentPart = zip.file("word/document.xml");
  if (!documentPart) throw new Error("CCER PDD 模板缺少 word/document.xml。");

  const document = xml2js(await documentPart.async("string"), { compact: false }) as XmlElement;
  assertTemplateTags(document, context.expectedTags);

  for (const [tag, value] of Object.entries(context.values)) fillControl(document, tag, value);
  for (const [tag, group] of Object.entries(context.repeatGroups)) replaceRepeatGroup(document, tag, group.rows);

  const outputXml = js2xml(document, { compact: false });
  assertOutputStructure(document, outputXml, Object.keys(context.values));
  zip.file("word/document.xml", outputXml);
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 6 } });
}

export async function inspectCcerPddDocx(bytes: ArrayBuffer | Uint8Array) {
  const zip = await JSZip.loadAsync(bytes);
  assertRequiredParts(zip);
  const xml = await zip.file("word/document.xml")!.async("string");
  const document = xml2js(xml, { compact: false }) as XmlElement;
  const tags = collectSdts(document).map(({ node }) => sdtTag(node)).filter((tag): tag is string => Boolean(tag));
  return {
    ommlCount: countElements(document, "m:oMath"),
    sectionCount: countElements(document, "w:sectPr"),
    tocPresent: xml.includes("TOC \\o"),
    tags,
    duplicateTags: tags.filter((tag, index) => tags.indexOf(tag) !== index),
    tableRows: countElements(document, "w:tr"),
  };
}

function assertRequiredParts(zip: JSZip) {
  const missing = REQUIRED_PARTS.filter((part) => !zip.file(part));
  if (missing.length) throw new Error(`CCER PDD 模板结构不完整：缺少 ${missing.join("、")}`);
}

function assertTemplateTags(document: XmlElement, expectedTags: string[]) {
  const tags = collectSdts(document).map(({ node }) => sdtTag(node)).filter((tag): tag is string => Boolean(tag));
  const duplicates = unique(tags.filter((tag, index) => tags.indexOf(tag) !== index));
  const expected = new Set(expectedTags);
  const unknown = unique(tags.filter((tag) => !expected.has(tag)));
  const found = new Set(tags);
  const missing = expectedTags.filter((tag) => !found.has(tag));
  const problems = [
    duplicates.length ? `重复标签：${duplicates.join("、")}` : "",
    unknown.length ? `未知标签：${unknown.join("、")}` : "",
    missing.length ? `缺失标签：${missing.join("、")}` : "",
  ].filter(Boolean);
  if (problems.length) throw new Error(`CCER PDD 模板标签检查失败；${problems.join("；")}`);
}

function fillControl(document: XmlElement, tag: string, value: PddRenderValue) {
  const matches = collectSdts(document).filter(({ node }) => sdtTag(node) === tag);
  if (matches.length !== 1) throw new Error(`内容控件 ${tag} 数量异常：${matches.length}`);
  setControlText(matches[0].node, value.text);
}

function replaceRepeatGroup(document: XmlElement, groupTag: string, rows: Array<Record<string, PddRenderValue>>) {
  const matches = collectSdts(document).filter(({ node }) => sdtTag(node) === groupTag);
  if (matches.length !== 1) throw new Error(`重复组 ${groupTag} 数量异常：${matches.length}`);
  const { node, parent } = matches[0];
  const content = child(node, "w:sdtContent");
  const templateRow = content && child(content, "w:tr");
  if (!content || !templateRow || !parent.elements) throw new Error(`重复组 ${groupTag} 缺少模板行。`);

  const renderedRows = rows.map((row) => {
    const clone = structuredClone(templateRow);
    const rowControls = collectSdts(clone);
    for (const { node: fieldControl } of rowControls) {
      const fieldTag = sdtTag(fieldControl);
      if (!fieldTag || !row[fieldTag]) throw new Error(`重复组 ${groupTag} 无法解析字段 ${fieldTag || "(无标签)"}。`);
      setControlText(fieldControl, row[fieldTag].text);
    }
    unwrapSdts(clone);
    return clone;
  });

  const index = parent.elements.indexOf(node);
  if (index < 0) throw new Error(`重复组 ${groupTag} 不在父节点中。`);
  parent.elements.splice(index, 1, ...renderedRows);
}

function setControlText(control: XmlElement, value: string) {
  const content = child(control, "w:sdtContent");
  if (!content?.elements) throw new Error(`内容控件 ${sdtTag(control) || "(无标签)"} 缺少内容。`);
  const paragraphs = content.elements.filter((element) => element.type === "element" && element.name === "w:p");
  if (!paragraphs.length) throw new Error(`内容控件 ${sdtTag(control) || "(无标签)"} 缺少段落。`);
  const lines = value.replace(/\r\n/g, "\n").split("\n");
  const firstIndex = content.elements.indexOf(paragraphs[0]);
  const replacements = lines.map((line) => {
    const paragraph = structuredClone(paragraphs[0]);
    setParagraphText(paragraph, line);
    return paragraph;
  });
  content.elements.splice(firstIndex, paragraphs.length, ...replacements);
}

function setParagraphText(paragraph: XmlElement, value: string) {
  const textNodes = descendants(paragraph, "w:t");
  if (!textNodes.length) {
    paragraph.elements ??= [];
    const text: XmlElement = { type: "element", name: "w:t" };
    setTextElement(text, value);
    paragraph.elements.push({ type: "element", name: "w:r", elements: [text] });
    return;
  }
  setTextElement(textNodes[0], value);
  for (const textNode of textNodes.slice(1)) setTextElement(textNode, "");
}

function setTextElement(node: XmlElement, value: string) {
  node.elements = [{ type: "text", text: value }];
  node.attributes = { ...node.attributes };
  if (/^\s|\s$/.test(value)) node.attributes["xml:space"] = "preserve";
  else delete node.attributes["xml:space"];
}

function unwrapSdts(root: XmlElement) {
  if (!root.elements) return;
  for (let index = root.elements.length - 1; index >= 0; index -= 1) {
    const node = root.elements[index];
    if (node.type !== "element") continue;
    unwrapSdts(node);
    if (node.name !== "w:sdt") continue;
    const content = child(node, "w:sdtContent");
    root.elements.splice(index, 1, ...(content?.elements ?? []));
  }
}

function assertOutputStructure(document: XmlElement, xml: string, expectedScalarTags: string[]) {
  const tags = collectSdts(document).map(({ node }) => sdtTag(node)).filter((tag): tag is string => Boolean(tag));
  const duplicates = unique(tags.filter((tag, index) => tags.indexOf(tag) !== index));
  const missing = expectedScalarTags.filter((tag) => !tags.includes(tag));
  if (countElements(document, "m:oMath") !== 45) throw new Error("生成的 PDD 未保留全部 45 个 OMML 公式。");
  if (countElements(document, "w:sectPr") !== 3) throw new Error("生成的 PDD 分节数量异常。");
  if (!xml.includes("TOC \\o")) throw new Error("生成的 PDD 未保留目录域。");
  if (duplicates.length || missing.length) throw new Error(`生成的 PDD 内容控件异常：重复 ${duplicates.join("、") || "无"}；缺失 ${missing.join("、") || "无"}。`);
}

function collectSdts(root: XmlElement): Array<{ node: XmlElement; parent: XmlElement }> {
  const result: Array<{ node: XmlElement; parent: XmlElement }> = [];
  const visit = (parent: XmlElement) => {
    for (const node of parent.elements ?? []) {
      if (node.type !== "element") continue;
      if (node.name === "w:sdt") result.push({ node, parent });
      visit(node);
    }
  };
  visit(root);
  return result;
}

function sdtTag(control: XmlElement): string | undefined {
  return child(child(control, "w:sdtPr"), "w:tag")?.attributes?.["w:val"]?.toString();
}

function child(node: XmlElement | undefined, name: string): XmlElement | undefined {
  return node?.elements?.find((element) => element.type === "element" && element.name === name);
}

function descendants(node: XmlElement, name: string): XmlElement[] {
  const result: XmlElement[] = [];
  for (const candidate of node.elements ?? []) {
    if (candidate.type !== "element") continue;
    if (candidate.name === name) result.push(candidate);
    result.push(...descendants(candidate, name));
  }
  return result;
}

function countElements(node: XmlElement, name: string): number {
  return descendants(node, name).length;
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

async function sha256(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", Uint8Array.from(bytes).buffer);
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, "0")).join("");
}
