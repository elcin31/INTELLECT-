import { t, type Draft } from "./db";
const next: Record<string, number> = {};
export async function lookup(
  service: string,
  query: string,
  signal: AbortSignal,
): Promise<Draft[]> {
  const q = query.trim().slice(0, 200),
    term = encodeURIComponent(q);
  if (!q) return [];
  const lang = t("ru", "en");
  const url =
    service === "wiki"
      ? "https://" +
        lang +
        ".wikipedia.org/w/api.php?" +
        new URLSearchParams({
          action: "query",
          generator: "search",
          gsrsearch: q,
          gsrlimit: "5",
          prop: "extracts|info",
          inprop: "url",
          exintro: "1",
          explaintext: "1",
          exlimit: "5",
          exchars: "850",
          format: "json",
          origin: "*",
        })
      : service === "doi"
        ? "https://api.crossref.org/works/" + term
        : "https://openlibrary.org/search.json?limit=8&fields=key,title,author_name,first_publish_year,isbn,cover_i&" +
          (service === "isbn" ? "isbn=" : "q=") +
          term;
  const host = new URL(url).hostname;
  if (Date.now() < (next[host] || 0))
    throw Error(t("Подождите секунду", "Please wait a second"));
  next[host] = Date.now() + 1100;
  const res = await fetch(url, {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!res.ok) throw Error("HTTP " + res.status);
  const data = await res.json(),
    at = Date.now();
  if (service === "wiki")
    return Object.values(data.query?.pages || {}).map((v) => {
      const p = v as { title: string; extract: string; fullurl: string };
      return {
        kind: "concept",
        title: p.title,
        body: p.extract,
        url: p.fullurl,
        at,
        sub: "Wikipedia",
      };
    });
  if (service === "doi") {
    const d = data.message;
    return [
      {
        kind: "source",
        title: d.title?.[0] || q,
        url: "https://doi.org/" + d.DOI,
        author: d.author
          ?.map((a: { given: string; family: string }) =>
            [a.given, a.family].filter(Boolean).join(" "),
          )
          .join(", "),
        year: String(d.published?.["date-parts"]?.[0]?.[0] || ""),
        isbn: d.DOI,
        at,
        sub: "Crossref",
      },
    ];
  }
  return (data.docs || []).map(
    (b: {
      title: string;
      author_name: string[];
      key: string;
      first_publish_year: number;
      isbn: string[];
      cover_i: number;
    }) => ({
      kind: "source",
      title: b.title,
      author: b.author_name?.join(", "),
      year: String(b.first_publish_year || ""),
      isbn: service === "isbn" ? q : b.isbn?.[0],
      url: "https://openlibrary.org" + b.key,
      sub: "Open Library",
      at,
    }),
  );
}
