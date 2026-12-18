import { DOMParser } from "@xmldom/xmldom";
import type { Adapter } from "./core";
import { indicators, type Provider, type Hit } from "./registry";
type Row = Record<string, unknown>;
const obj = (x: unknown): Row =>
  x && typeof x === "object" && !Array.isArray(x) ? (x as Row) : {};
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
function rows(x: unknown) {
  if (!Array.isArray(x)) throw Error("schema");
  return x.map(obj);
}
const str = (v: unknown) =>
  typeof v === "string"
    ? v
        .replace(/<[^>]{1,500}>/g, "")
        .trim()
        .slice(0, 3000)
    : typeof v === "number"
      ? String(v)
      : "";
const join = (...v: unknown[]) =>
  v.flat().map(str).filter(Boolean).join(" · ").slice(0, 3500);
const first = (v: unknown) => str(list(v)[0]);
const enc = encodeURIComponent;
const hit = (title: unknown, url: string, extra: Partial<Hit> = {}): Hit => ({
  title: str(title).slice(0, 400),
  url,
  key: url,
  ...extra,
});
const https = (x: unknown) =>
  str(x).startsWith("https://") ? str(x) : undefined;
const count = (n: unknown) => (typeof n === "number" ? n : undefined);
const gut: Adapter = async ({ q, page, mode }, get) =>
  rows(
    obj(
      await get(
        "gutendex.com/books/?page=" +
          page +
          (q === "*" ? "" : "&search=" + enc(q)) +
          (mode === "ru" || mode === "en" ? "&languages=" + mode : ""),
      ),
    ).results,
  ).map((b) =>
    hit(b.title, "https://www.gutenberg.org/ebooks/" + str(b.id), {
      author: join(list(b.authors).map((a) => obj(a).name)),
      body: join(b.languages, b.subjects, Object.keys(obj(b.formats))),
      license: b.copyright === false ? "Public domain in USA" : undefined,
    }),
  );
const wiki: Adapter = async ({ q, page, lang, provider }, get) => {
  const commons = provider === "commons",
    host = commons
      ? "commons.wikimedia.org"
      : lang +
        "." +
        (provider === "wikt" ? "wiktionary" : "wikipedia") +
        ".org";
  const data = obj(
    await get(
      host +
        "/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrlimit=12&gsroffset=" +
        (page - 1) * 12 +
        "&gsrsearch=" +
        enc(q) +
        (commons
          ? "&gsrnamespace=6&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=700"
          : "&prop=extracts&explaintext=1&exlimit=12&exchars=1500" +
            (provider === "wiki" ? "&exintro=1" : "")),
    ),
  );
  if (data.error) throw Error("wiki");
  return rows(obj(data.query).pages ?? []).map((x) => {
    const info = obj(list(x.imageinfo)[0]),
      meta = obj(info.extmetadata),
      license = str(obj(meta.LicenseShortName).value);
    return hit(x.title, "https://" + host + "/?curid=" + str(x.pageid), {
      body: str(x.extract),
      author: str(obj(meta.Artist).value),
      license: license || undefined,
      image:
        /^(CC0|Public domain|CC BY(-SA)? [1-4]\.0)$/i.test(license) &&
        str(info.thumburl).startsWith("https://upload.wikimedia.org/")
          ? str(info.thumburl)
          : undefined,
    });
  });
};
export const providers: Record<Provider, Adapter> = {
  gut,
  pg: gut,
  wiki,
  commons: wiki,
  wikt: wiki,
  ol: async ({ q, page, mode }, get) => {
    const authors = mode === "authors";
    const d = obj(
      await get(
        "openlibrary.org/search" +
          (authors ? "/authors" : "") +
          ".json?limit=12&page=" +
          page +
          "&" +
          (["isbn", "author", "title"].includes(mode) ? mode : "q") +
          "=" +
          enc(q) +
          (authors
            ? ""
            : "&fields=key,title,author_name,isbn,first_publish_year,publisher,language,subject,edition_count,cover_i"),
      ),
    );
    return rows(d.docs).map((b) =>
      hit(
        b.title || b.name,
        "https://openlibrary.org" + (authors ? "/authors/" : "") + str(b.key),
        {
          author: join(b.author_name),
          year: str(b.first_publish_year),
          kind: authors ? "author" : "book",
          body: join(
            b.top_work,
            b.birth_date,
            first(b.isbn),
            first(b.publisher),
            list(b.language).slice(0, 5),
            list(b.subject).slice(0, 6),
          ),
          image:
            typeof b.cover_i === "number"
              ? "https://covers.openlibrary.org/b/id/" + b.cover_i + "-M.jpg"
              : undefined,
        },
      ),
    );
  },
  google: async ({ q, page, mode }, get, key) =>
    rows(
      obj(
        await get(
          "www.googleapis.com/books/v1/volumes?maxResults=12&startIndex=" +
            (page - 1) * 12 +
            "&q=" +
            enc(
              (mode === "author"
                ? "inauthor:"
                : mode === "title"
                  ? "intitle:"
                  : mode === "isbn"
                    ? "isbn:"
                    : "") + q,
            ) +
            "&key=" +
            enc(key),
        ),
      ).items ?? [],
    ).map((x) => {
      const b = obj(x.volumeInfo);
      return hit(
        b.title,
        "https://books.google.com/books?id=" + enc(str(x.id)),
        {
          author: join(b.authors),
          year: str(b.publishedDate),
          body: join(b.publisher, b.categories, b.description),
        },
      );
    }),
  poetry: async ({ q, mode }, get) =>
    rows(
      await get(
        "poetrydb.org/" +
          (mode === "author" ? "author" : "title") +
          "/" +
          enc(q) +
          "/title,author,linecount",
      ),
    ).map((x) =>
      hit(x.title, "https://poetrydb.org/title/" + enc(str(x.title)), {
        author: str(x.author),
      }),
    ),
  data: async ({ q, lang }, get) =>
    rows(
      obj(
        await get(
          "www.wikidata.org/w/api.php?action=wbsearchentities&format=json&limit=12&language=" +
            lang +
            "&search=" +
            enc(q),
        ),
      ).search,
    ).map((x) =>
      hit(x.label, "https://www.wikidata.org/wiki/" + str(x.id), {
        body: join(x.id, x.description),
      }),
    ),
  cross: async ({ q, page, mode }, get) => {
    const doi = /^10\.\d{4,9}\//.test(q);
    const d = obj(
      obj(
        await get(
          "api.crossref.org/works" +
            (doi
              ? "/" + enc(q)
              : "?rows=12&offset=" +
                (page - 1) * 12 +
                "&query" +
                (mode === "author" ? ".author" : "") +
                "=" +
                enc(q)),
        ),
      ).message,
    );
    return (doi ? [d] : rows(d.items)).map((x) =>
      hit(first(x.title), "https://doi.org/" + str(x.DOI), {
        doi: str(x.DOI),
        kind: str(x.type),
        year: first(list(obj(x.published)["date-parts"])[0]),
        body: join(x["container-title"], x.publisher, x.abstract),
        author: list(x.author)
          .map((a) => [str(obj(a).given), str(obj(a).family)].join(" "))
          .join(", "),
        cites: count(x["is-referenced-by-count"]),
      }),
    );
  },
  arxiv: async ({ q, page, mode }, get) => {
    const xml = await get(
      "export.arxiv.org/api/query?search_query=" +
        (mode === "author" ? "au" : mode === "category" ? "cat" : "all") +
        ":" +
        enc(q) +
        "&start=" +
        (page - 1) * 12 +
        "&max_results=12",
    );
    if (typeof xml !== "string" || /<!DOCTYPE|<!ENTITY/i.test(xml))
      throw Error("Atom");
    const feed = new DOMParser().parseFromString(xml, "application/xml");
    if (feed.documentElement?.localName !== "feed") throw Error("Atom");
    return Array.from(feed.getElementsByTagName("entry")).map((x) => {
      const value = (k: string) =>
        str(x.getElementsByTagName(k)[0]?.textContent);
      const url = value("id").replace("http://", "https://");
      return hit(value("title"), url, {
        author: Array.from(x.getElementsByTagName("name"))
          .map((n) => n.textContent)
          .join(", "),
        year: value("published").slice(0, 10),
        kind: "Preprint",
        doi: value("arxiv:doi"),
        key: url.replace(/v\d+$/, ""),
        body: value("summary"),
        pdf: url.startsWith("https://arxiv.org/abs/")
          ? url.replace("/abs/", "/pdf/")
          : undefined,
      });
    });
  },
  alex: async ({ q, page, mode }, get, key) =>
    rows(
      obj(
        await get(
          "api.openalex.org/" +
            (["authors", "institutions"].includes(mode) ? mode : "works") +
            "?per_page=12&page=" +
            page +
            "&search=" +
            enc(q) +
            (key ? "&api_key=" + enc(key) : ""),
        ),
      ).results,
    ).map((x) =>
      hit(x.display_name, str(x.id), {
        doi: str(x.doi).replace("https://doi.org/", ""),
        cites: count(x.cited_by_count),
        year: str(x.publication_year),
        kind: str(x.type),
        author: join(
          list(x.authorships).map((a) => obj(obj(a).author).display_name),
        ),
        body: join(obj(x.primary_topic).display_name, x.country_code),
        oa: obj(x.open_access).is_oa === true,
        pdf: https(obj(x.best_oa_location).pdf_url),
      }),
    ),
  semantic: async ({ q, page }, get, key) =>
    rows(
      obj(
        await get(
          "api.semanticscholar.org/graph/v1/paper/search?limit=12&offset=" +
            (page - 1) * 12 +
            "&fields=title,authors,year,abstract,citationCount,externalIds,openAccessPdf&query=" +
            enc(q),
          { "x-api-key": key },
        ),
      ).data,
    ).map((x) =>
      hit(x.title, "https://www.semanticscholar.org/paper/" + str(x.paperId), {
        doi: str(obj(x.externalIds).DOI),
        author: join(list(x.authors).map((a) => obj(a).name)),
        year: str(x.year),
        body: str(x.abstract),
        cites: count(x.citationCount),
        pdf: https(obj(x.openAccessPdf).url),
      }),
    ),
  pmc: async ({ q, page }, get) =>
    rows(
      obj(
        obj(
          await get(
            "www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&resultType=core&pageSize=12&page=" +
              page +
              "&query=" +
              enc(q),
          ),
        ).resultList,
      ).result,
    ).map((x) =>
      hit(
        x.title,
        "https://europepmc.org/article/" + str(x.source) + "/" + str(x.id),
        {
          author: str(x.authorString),
          doi: str(x.doi),
          year: str(x.pubYear),
          body: join(x.journalTitle, x.abstractText),
          oa: x.isOpenAccess === "Y",
          cites: count(x.citedByCount),
          license: str(x.license),
          kind: first(obj(x.pubTypeList).pubType),
        },
      ),
    ),
  dict: async ({ q }, get) =>
    rows(await get("api.dictionaryapi.dev/api/v2/entries/en/" + enc(q))).map(
      (x) =>
        hit(x.word, "https://en.wiktionary.org/wiki/" + enc(q), {
          license: str(obj(x.license).name),
          audio: list(x.phonetics)
            .map((p) => https(obj(p).audio))
            .find((a) => a?.startsWith("https://api.dictionaryapi.dev/")),
          body: join(
            x.phonetic,
            list(x.meanings).map((m) => {
              const a = obj(m),
                d = obj(list(a.definitions)[0]);
              return join(
                a.partOfSpeech,
                d.definition,
                d.example,
                list(a.synonyms).slice(0, 6),
                list(a.antonyms).map((w) => "≠ " + str(w)),
              );
            }),
          ),
        }),
    ),
  datamuse: async ({ q, page, mode }, get, key) =>
    rows(
      await get(
        "api.datamuse.com/words?" +
          (["rel_syn", "rel_rhy", "sp", "sl"].includes(mode) ? mode : "ml") +
          "=" +
          enc(q) +
          "&max=" +
          page * 12 +
          (key ? "&key=" + enc(key) : ""),
      ),
    )
      .slice((page - 1) * 12)
      .map((x) =>
        hit(x.word, "https://www.datamuse.com/api/", {
          key: "word:" + str(x.word),
        }),
      ),
  tat: async ({ q }, get) =>
    rows(
      obj(
        await get(
          "api.tatoeba.org/v1/sentences?lang=eng&q=" +
            enc(q) +
            "&sort=words&trans:lang=rus&limit=5",
        ),
      ).data,
    ).map((x) =>
      hit(x.text, "https://tatoeba.org/en/sentences/show/" + str(x.id), {
        license: str(x.license),
        author: str(x.owner),
        body: join(
          list(x.translations)
            .filter((a) => obj(a).is_direct)
            .slice(0, 4)
            .map((a) => {
              const y = obj(a);
              return join(
                y.text,
                y.owner,
                y.license,
                "https://tatoeba.org/en/sentences/show/" + str(y.id),
              );
            }),
        ),
      }),
    ),
  bank: async ({ q, mode }, get) => {
    if (
      !/^[a-z]{2,3}(;[a-z]{2,3})?$/i.test(q) ||
      !Object.hasOwn(indicators, mode)
    )
      throw Error("country");
    const data = rows(
      list(
        await get(
          "api.worldbank.org/v2/country/" +
            q +
            "/indicator/" +
            mode +
            "?format=json&per_page=200",
        ),
      )[1],
    );
    return [...new Set(data.map((x) => str(x.countryiso3code)))].map((c) => {
      const group = data.filter((x) => x.countryiso3code === c);
      return hit(
        join(obj(group[0].country).value, obj(group[0].indicator).value),
        "https://data.worldbank.org/indicator/" + mode + "?locations=" + c,
        {
          series: group
            .reverse()
            .flatMap((x) =>
              typeof x.value === "number" ? [[str(x.date), x.value]] : [],
            ),
        },
      );
    });
  },
  fred: async ({ q }, get, key) => [
    hit(q, "https://fred.stlouisfed.org/series/" + enc(q), {
      series: rows(
        obj(
          await get(
            "api.stlouisfed.org/fred/series/observations?file_type=json&sort_order=desc&limit=500&series_id=" +
              enc(q) +
              "&api_key=" +
              enc(key),
          ),
        ).observations,
      )
        .reverse()
        .flatMap((x) =>
          typeof x.value === "string" &&
          x.value.trim() &&
          Number.isFinite(Number(x.value))
            ? [[str(x.date), Number(x.value)]]
            : [],
        ),
    }),
  ],
  nasa: async ({ q, page }, get) =>
    rows(
      obj(
        obj(
          await get(
            "images-api.nasa.gov/search?media_type=image&page_size=12&page=" +
              page +
              "&q=" +
              enc(q),
          ),
        ).collection,
      ).items,
    ).map((x) => {
      const a = obj(list(x.data)[0]);
      return hit(
        a.title,
        "https://images.nasa.gov/details/" + enc(str(a.nasa_id)),
        {
          body: str(a.description),
          author: join(a.center, a.photographer, a.secondary_creator),
          year: str(a.date_created).slice(0, 10),
          image:
            !a.secondary_creator &&
            !a.photographer &&
            str(obj(list(x.links)[0]).href).startsWith(
              "https://images-assets.nasa.gov/",
            )
              ? str(obj(list(x.links)[0]).href)
              : undefined,
        },
      );
    }),
  met: async ({ q, page }, get) => {
    const root = "collectionapi.metmuseum.org/public/collection/v1/";
    const ids = list(
      obj(
        await get(
          "collectionapi.metmuseum.org/public/collection/v1.1/search?hasImages=true&q=" +
            enc(q) +
            "&offset=" +
            (page - 1) * 4 +
            "&limit=4",
        ),
      ).objectIDs,
    ).slice(0, 4);
    const out: Hit[] = [];
    for (const id of ids) {
      if (typeof id !== "number") continue;
      await new Promise((r) => setTimeout(r, 1150));
      const a = obj(await get(root + "objects/" + id));
      if (a.objectID === id)
        out.push(
          hit(a.title, str(a.objectURL), {
            image:
              a.isPublicDomain === true
                ? https(a.primaryImageSmall)
                : undefined,
            license:
              a.isPublicDomain === true
                ? "The Met · Open Access CC0"
                : "The Met · Metadata only",
            author: str(a.artistDisplayName),
            year: str(a.objectDate),
            body: join(a.medium, a.culture, a.department, a.creditLine),
          }),
        );
    }
    return out;
  },
  chicago: async ({ q, page }, get) =>
    rows(
      obj(
        await get(
          "api.artic.edu/api/v1/artworks/search?limit=12&page=" +
            page +
            "&fields=id,title,artist_title,image_id,date_display,medium_display,is_public_domain&q=" +
            enc(q),
        ),
      ).data,
    )
      .filter((a) => a.is_public_domain)
      .map((a) =>
        hit(a.title, "https://www.artic.edu/artworks/" + str(a.id), {
          author: str(a.artist_title),
          body: str(a.medium_display),
          year: str(a.date_display),
          image: a.image_id
            ? "https://www.artic.edu/iiif/2/" +
              enc(str(a.image_id)) +
              "/full/843,/0/default.jpg"
            : undefined,
        }),
      ),
};
