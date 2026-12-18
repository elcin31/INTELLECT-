import { db, fresh, t, type Entry } from "./db";
import { splitText } from "./books";
import { inflateSync } from "fflate";
import type { PDFDocumentProxy } from "pdfjs-dist";
export type DocumentSource = {
  titles: string[];
  read: (i: number) => Promise<string>;
  pdf?: PDFDocumentProxy;
  close: () => void;
  meta: Partial<Entry>;
  cfi?: (i: number) => string;
};
const invalid = () =>
  new Error(
    t(
      "Файл повреждён, защищён или имеет неверный формат",
      "Invalid, protected or damaged file",
    ),
  );
const bytes = async (f: Blob, a = 0, b = f.size) =>
  new Uint8Array(await f.slice(a, b).arrayBuffer());
function xml(text: string) {
  if (/<!ENTITY/i.test(text)) throw invalid();
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.querySelector("parsererror")) throw invalid();
  return doc;
}
function thumbnail(canvas: HTMLCanvasElement) {
  const out = document.createElement("canvas");
  out.width = 300;
  out.height = Math.min(560, Math.round((canvas.height * 300) / canvas.width));
  out.getContext("2d")!.drawImage(canvas, 0, 0, out.width, out.height);
  return out.toDataURL("image/jpeg", 0.84);
}
export async function imageCover(blob: Blob) {
  if (blob.size > 8e6 || !/^image\/(png|jpeg|webp)$/.test(blob.type))
    throw invalid();
  const img = await createImageBitmap(blob, { resizeWidth: 300 });
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = Math.min(img.height, 600);
  c.getContext("2d")!.drawImage(img, 0, 0);
  img.close();
  return thumbnail(c);
}
async function epub(file: Blob): Promise<DocumentSource> {
  const end = await bytes(file, Math.max(0, file.size - 65557)),
    v = new DataView(end.buffer);
  let p = end.length - 22;
  while (p >= 0 && v.getUint32(p, true) !== 0x06054b50) p--;
  if (p < 0) throw invalid();
  const n = v.getUint16(p + 10, true),
    start = v.getUint32(p + 16, true),
    size = v.getUint32(p + 12, true);
  if (n > 12000 || size > 4e6) throw invalid();
  const cd = await bytes(file, start, start + size),
    d = new DataView(cd.buffer),
    decoder = new TextDecoder();
  const entries = new Map<string, () => Promise<Uint8Array<ArrayBuffer>>>();
  for (let at = 0, k = 0; k < n; k++) {
    if (d.getUint32(at, true) !== 0x02014b50) throw invalid();
    const len = d.getUint16(at + 28, true),
      path = decoder.decode(cd.slice(at + 46, at + 46 + len)),
      off = d.getUint32(at + 42, true),
      compressed = d.getUint32(at + 20, true),
      length = d.getUint32(at + 24, true),
      method = d.getUint16(at + 10, true);
    entries.set(path, async () => {
      if (length > 12e6 || compressed > 12e6 || ![0, 8].includes(method))
        throw invalid();
      const h = new DataView((await bytes(file, off, off + 30)).buffer);
      const a = off + 30 + h.getUint16(26, true) + h.getUint16(28, true),
        data = await bytes(file, a, a + compressed);
      const out =
        method === 0
          ? data
          : inflateSync(data, { out: new Uint8Array(length) });
      if (out.length !== length) throw invalid();
      return new Uint8Array(out);
    });
    at += 46 + len + d.getUint16(at + 30, true) + d.getUint16(at + 32, true);
  }
  const get = async (path: string) => {
    const entry = entries.get(path);
    if (!entry) throw invalid();
    return entry();
  };
  const doc = async (path: string) => xml(decoder.decode(await get(path)));
  const root = (await doc("META-INF/container.xml"))
    .querySelector("rootfile")
    ?.getAttribute("full-path");
  if (!root) throw invalid();
  const opf = await doc(root),
    items = Array.from(opf.querySelectorAll("manifest item")),
    resolve = (el: Element) =>
      decodeURIComponent(
        new URL(
          el.getAttribute("href") || "",
          "https://book.invalid/" + root,
        ).pathname.slice(1),
      );
  const spine = Array.from(opf.querySelectorAll("spine itemref"))
    .map((r) => items.find((x) => x.id === r.getAttribute("idref")))
    .filter((x): x is Element => !!x);
  if (!spine.length || spine.some((x) => !entries.has(resolve(x))))
    throw invalid();
  const titles = spine.map((_, i) => t("Раздел ", "Section ") + (i + 1));
  const read = async (i: number) => {
    const page = await doc(resolve(spine[i]));
    page
      .querySelectorAll("script,style,svg,iframe,object,head,form,noscript")
      .forEach((x) => x.remove());
    const title = page.querySelector("h1,h2,h3")?.textContent?.trim();
    if (title) titles[i] = title.slice(0, 125);
    page
      .querySelectorAll("p,br,li,div,h1,h2,h3,blockquote,tr")
      .forEach((el) => el.after("\n\n"));
    return (
      (page.querySelector("body") || page.documentElement).textContent
        ?.replace(/[ \t]+/g, " ")
        .replace(/\s*\n\s*/g, "\n\n")
        .trim() || ""
    );
  };
  const tag = (s: string) =>
    opf.getElementsByTagNameNS("*", s)[0]?.textContent?.trim() || "";
  const meta: Partial<Entry> = {
    title: tag("title"),
    author: tag("creator"),
    language: tag("language"),
    publisher: tag("publisher"),
    year: tag("date").slice(0, 4),
    isbn: tag("identifier").match(/(?:97[89])\d{10}/)?.[0],
    body: tag("description"),
  };
  const cover = items.find(
    (x) =>
      x.getAttribute("properties")?.includes("cover-image") ||
      x.id === opf.querySelector("meta[name=cover]")?.getAttribute("content") ||
      x.id === "cover-image",
  );
  if (cover)
    try {
      meta.cover = await imageCover(
        new Blob([await get(resolve(cover))], {
          type: cover.getAttribute("media-type") || "",
        }),
      );
    } catch {}
  const nav = items.find(
    (x) =>
      x.getAttribute("properties")?.includes("nav") ||
      x.getAttribute("media-type") === "application/x-dtbncx+xml",
  );
  if (nav)
    try {
      const ncx = await doc(resolve(nav));
      for (const el of ncx.querySelectorAll("a,content")) {
        const url = el.getAttribute("href") || el.getAttribute("src");
        if (!url) continue;
        const ix = spine.findIndex(
          (x) =>
            resolve(x) ===
            decodeURIComponent(
              new URL(
                url,
                "https://book.invalid/" + resolve(nav),
              ).pathname.slice(1),
            ),
        );
        if (ix >= 0)
          titles[ix] = (
            el.textContent ||
            el.parentElement?.querySelector("text")?.textContent ||
            titles[ix]
          )
            .trim()
            .slice(0, 125);
      }
    } catch {}
  await read(0);
  const EpubCFI = (await import("epubjs/lib/epubcfi")).default;
  const spineIndex = Array.from(opf.documentElement.children).findIndex(
    (n) => n.localName === "spine",
  );
  const cfi = (i: number) =>
    new EpubCFI(
      "epubcfi(/" + (spineIndex + 1) * 2 + "/" + (i + 1) * 2 + "!/4)",
    ).toString();
  return { titles, read, meta, cfi, close: () => entries.clear() };
}
export async function source(
  file: Blob,
  format: string,
): Promise<DocumentSource> {
  if (format === "EPUB") return epub(file);
  if (format === "PDF") {
    if (!new TextDecoder().decode(await bytes(file, 0, 1024)).includes("%PDF-"))
      throw invalid();
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const range = new pdfjs.PDFDataRangeTransport(
      file.size,
      await bytes(file, 0, 65536),
    );
    range.requestDataRange = (a, b) => {
      void bytes(file, a, b).then((buf) => range.onDataRange(a, buf));
    };
    const task = pdfjs.getDocument({
      range,
      disableAutoFetch: true,
      disableStream: true,
      maxImageSize: 24000000,
      useSystemFonts: true,
      enableXfa: false,
    });
    try {
      const pdf = await task.promise;
      const { info } = (await pdf.getMetadata()) as {
        info: Record<string, string>;
      };
      const meta = {
        pages: pdf.numPages,
        title: info.Title,
        author: info.Author,
      };
      const read = async (i: number) => {
        const page = await pdf.getPage(i + 1);
        const text = (await page.getTextContent()).items
          .map((v) => ("str" in v ? v.str : ""))
          .join("");
        page.cleanup();
        return text;
      };
      return {
        titles: Array.from(
          { length: pdf.numPages },
          (_, i) => t("Страница ", "Page ") + (i + 1),
        ),
        pdf,
        meta,
        read,
        close: () => void task.destroy(),
      };
    } catch (e) {
      await task.destroy();
      throw e;
    }
  }
  if (file.size > 16e6) throw invalid();
  const text = new TextDecoder("utf-8", { fatal: true }).decode(
    await file.arrayBuffer(),
  );
  if (!text.trim() || text.includes("\0")) throw invalid();
  const parts = splitText(text);
  if (!parts.length) throw invalid();
  return {
    titles: parts.map((x) => x.title),
    meta: {},
    read: async (i) => parts[i].text,
    close: () => {},
  };
}
export async function importBook(file: File, extra: Partial<Entry> = {}) {
  const storage = db,
    format = file.name.split(".").pop()!.toUpperCase();
  if (!file.size || file.size > 150 * 1024 ** 2)
    throw Error(t("Допустимый размер до 150 МБ", "Maximum size is 150 MB"));
  if (
    !["TXT", "PDF", "EPUB", "MD"].includes(format) ||
    (file.type &&
      ![
        "application/octet-stream",
        "application/zip",
        "application/epub+zip",
        "application/pdf",
        "text/plain",
        "text/markdown",
        "text/x-markdown",
        "application/x-zip-compressed",
      ].includes(file.type))
  )
    throw invalid();
  const hash = Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", await file.arrayBuffer()),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
  const doc = await source(file, format);
  try {
    if (doc.pdf) {
      const page = await doc.pdf.getPage(1),
        c = document.createElement("canvas"),
        viewport = page.getViewport({
          scale: 300 / page.getViewport({ scale: 1 }).width,
        });
      if (viewport.height > 0 && viewport.height < 2400) {
        c.width = 300;
        c.height = viewport.height;
        await page.render({ canvas: c, viewport }).promise;
        doc.meta.cover = thumbnail(c);
      }
    }
    const x = fresh({
      ...doc.meta,
      ...extra,
      title: extra.title || doc.meta.title || file.name.replace(/\.[^.]+$/, ""),
      format,
      hash,
      kind: "book",
      progress: 0,
      status: "0",
    });
    await storage.transaction("rw", storage.items, storage.files, async () => {
      const existing = await storage.items
        .where("hash")
        .equals(hash)
        .and((b) => !b.deleted)
        .first();
      if (existing) {
        if (await storage.files.get(existing.id))
          throw Error(t("Уже есть в библиотеке", "Already in library"));
        Object.assign(x, existing);
      }
      await storage.files.put({ id: x.id, data: file, name: file.name });
      await storage.items.put(x);
    });
    return x;
  } finally {
    doc.close();
  }
}
