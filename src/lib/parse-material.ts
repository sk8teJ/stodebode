const MAX_BYTES = 12 * 1024 * 1024;
const MAX_TEXT = 120_000;

export async function parseMaterial(file: File): Promise<{ title: string; content: string; format: string }> {
  if (file.size > MAX_BYTES) throw new Error("Файл слишком большой. Максимум — 12 МБ.");
  const extension = file.name.split(".").pop()?.toLowerCase() || "";
  let content = "";
  if (["txt", "md", "markdown", "csv"].includes(extension)) {
    content = await file.text();
  } else if (extension === "pdf") {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    const document = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      const page = await document.getPage(pageNumber);
      const text = await page.getTextContent();
      pages.push(text.items.map(item => "str" in item ? item.str : "").join(" "));
      if (pages.join("\n").length > MAX_TEXT) break;
    }
    content = pages.join("\n\n");
  } else if (extension === "docx") {
    const mammoth = await import("mammoth/mammoth.browser");
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    content = result.value;
  } else {
    throw new Error("Поддерживаются PDF, DOCX, TXT, MD и CSV.");
  }
  content = content.trim().slice(0, MAX_TEXT);
  if (!content) throw new Error("В файле не найден текст. Сканированные PDF пока не поддерживаются.");
  return { title: file.name.replace(/\.[^.]+$/, ""), content, format: extension.toUpperCase() };
}
