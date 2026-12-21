import { readFile } from "node:fs/promises";
import { strToU8, unzipSync, zipSync } from "fflate";
import { type Page } from "@playwright/test";

export const quote = "Зелёный маяк на мысе";
export async function fixture() {
  const files = unzipSync(await readFile("tests/fixtures/text3.epub"));
  // Short and long paragraphs reflow at different rates.
  files["c1.xhtml"] = strToU8(`<html xmlns="http://www.w3.org/1999/xhtml"><body>
    <h1>Глава 2</h1>
    ${"<p>Штиль.</p>".repeat(100)}
    <p>${quote}</p>
    <p>${"Над бухтой медленно рассеивался туман. ".repeat(380)}</p>
  </body></html>`);
  return {
    name: "passage.epub",
    mimeType: "application/epub+zip",
    buffer: Buffer.from(zipSync(files)),
  };
}

export const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
export const ready = (p: Page) => p.locator(".readscroll[data-ready]");

export async function measure(page: Page, select = false) {
  return ready(page).evaluate(
    (viewport, { phrase, select }) => {
      const node = viewport.querySelector("article > div")!.firstChild!;
      const text = node.textContent!;
      const at = text.indexOf(phrase);
      if (at < 0 || at !== text.lastIndexOf(phrase))
        throw Error("Expected one unique phrase");
      const range = document.createRange();
      range.setStart(node, at);
      range.setEnd(node, at + phrase.length);
      const box = viewport.getBoundingClientRect();
      if (select) {
        viewport.scrollTop += range.getBoundingClientRect().top - box.top - 210;
        const selection = getSelection()!;
        selection.removeAllRanges();
        selection.addRange(range);
      }
      const lines = Array.from(range.getClientRects()).filter(
        (r) => r.width > 0,
      );
      return {
        lines: lines.map((r) => [
          Math.round(r.top - box.top),
          Math.round(r.bottom - box.top),
        ]),
        height: box.height,
        visible:
          lines.length > 0 &&
          lines.every(
            (r) =>
              r.top >= box.top &&
              r.bottom <= box.bottom &&
              r.left >= box.left &&
              r.right <= box.right,
          ),
        scroll: viewport.scrollTop,
      };
    },
    { phrase: quote, select },
  );
}
