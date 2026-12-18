import { type Entry } from "./model";
const clean = (s?: string) => s?.replace(/[\r\n]+/g, " ").trim() || "";
function escape(s?: string) {
  return clean(s)
    .replace(/[{}\\]/g, "")
    .replace(/([#$%&_])/g, "\\$1");
}
export function bib(rows: Entry[], ris = false) {
  return (
    rows
      .map((s, i) => {
        const doi = s.isbn?.startsWith("10.");
        if (ris)
          return [
            "TY  - " + (doi ? "JOUR" : s.isbn ? "BOOK" : "GEN"),
            "TI  - " + clean(s.title),
            ...clean(s.author)
              .split(", ")
              .filter(Boolean)
              .map((a) => "AU  - " + a),
            s.year && "PY  - " + clean(s.year),
            s.url && "UR  - " + clean(s.url),
            s.isbn && (doi ? "DO  - " : "SN  - ") + clean(s.isbn),
            "ER  - ",
          ]
            .filter(Boolean)
            .join("\r\n");
        return (
          "@" +
          (doi ? "article" : s.isbn ? "book" : "misc") +
          "{intellect" +
          (i + 1) +
          ",\n" +
          Object.entries({
            title: s.title,
            author: s.author?.replaceAll(", ", " and "),
            year: s.year,
            url: s.url,
            [doi ? "doi" : "isbn"]: s.isbn,
          })
            .filter(([, v]) => v)
            .map(([k, v]) => "  " + k + " = {" + escape(v) + "}")
            .join(",\n") +
          "\n}"
        );
      })
      .join("\r\n\r\n") + "\r\n"
  );
}
