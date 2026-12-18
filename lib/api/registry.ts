export const sources = {
  ol: {
    group: "books",
    name: "Open Library",
    terms: "1 req/s · метаданные, права на обложки отдельно",
    docs: "https://openlibrary.org/developers/api",
    auth: "",
    probe: "200",
    checked: "2026-12-18",
    ttl: 300,
  },
  gut: {
    group: "books",
    name: "Gutendex",
    terms: "Индекс Gutenberg · copyright относится к США",
    docs: "https://gutendex.com/",
    auth: "",
    probe: "000",
    checked: "2026-12-18",
    ttl: 300,
  },
  google: {
    group: "books",
    name: "Google Books",
    terms: "Google Books Terms · только ссылки и метаданные",
    docs: "https://developers.google.com/books/docs/v1/using",
    auth: "GOOGLE_BOOKS_API_KEY",
    probe: "429",
    checked: "2026-12-18",
    ttl: 0,
  },
  poetry: {
    group: "books",
    name: "PoetryDB",
    terms: "Только указатель, права на текст зависят от издания",
    docs: "https://github.com/thundercomb/poetrydb",
    auth: "",
    probe: "200",
    checked: "2026-12-18",
    ttl: 300,
  },
  pg: {
    group: "books",
    name: "Project Gutenberg",
    terms: "Индекс Gutendex · загрузка вручную с учётом местного права",
    docs: "https://www.gutenberg.org/ebooks/offline_catalogs.html",
    auth: "",
    probe: "200",
    checked: "2026-12-18",
    ttl: 300,
  },
  wiki: {
    group: "wiki",
    name: "Wikipedia",
    terms: "CC BY-SA 4.0 · авторы в истории страницы",
    docs: "https://www.mediawiki.org/wiki/API:Main_page",
    auth: "",
    probe: "200",
    checked: "2026-12-18",
    ttl: 300,
  },
  data: {
    group: "wiki",
    name: "Wikidata",
    terms: "CC0 · структурированные данные",
    docs: "https://www.wikidata.org/wiki/Wikidata:Data_access",
    auth: "",
    probe: "200",
    checked: "2026-12-18",
    ttl: 300,
  },
  commons: {
    group: "wiki",
    name: "Wikimedia Commons",
    terms: "Индивидуальные лицензии файлов",
    docs: "https://commons.wikimedia.org/wiki/Commons:API",
    auth: "",
    probe: "200",
    checked: "2026-12-18",
    ttl: 300,
  },
  arxiv: {
    group: "science",
    name: "arXiv",
    terms: "1 запрос за 3 с · лицензия каждой статьи отдельно",
    docs: "https://info.arxiv.org/help/api/user-manual.html",
    auth: "",
    probe: "200",
    checked: "2026-12-18",
    ttl: 0,
  },
  cross: {
    group: "science",
    name: "Crossref",
    terms: "Библиографические факты · права на аннотации у издателей",
    docs: "https://www.crossref.org/documentation/retrieve-metadata/rest-api/",
    auth: "",
    probe: "200",
    checked: "2026-12-18",
    ttl: 0,
  },
  alex: {
    group: "science",
    name: "OpenAlex",
    terms: "CC0 · дневной бюджет зависит от ключа",
    docs: "https://docs.openalex.org/",
    auth: "OPENALEX_API_KEY",
    probe: "429",
    checked: "2026-12-18",
    ttl: 300,
  },
  semantic: {
    group: "science",
    name: "Semantic Scholar",
    terms: "Коммерческая лицензия требует согласования",
    docs: "https://www.semanticscholar.org/product/api",
    auth: "SEMANTIC_SCHOLAR_API_KEY",
    probe: "429",
    checked: "2026-12-18",
    ttl: 0,
  },
  pmc: {
    group: "science",
    name: "Europe PMC",
    terms: "Условия издателя · не медицинская рекомендация",
    docs: "https://europepmc.org/RestfulWebService",
    auth: "",
    probe: "200",
    checked: "2026-12-18",
    ttl: 0,
  },
  dict: {
    group: "language",
    name: "Free Dictionary API",
    terms: "Лицензия из ответа, аудио отдельно",
    docs: "https://dictionaryapi.dev/",
    auth: "",
    probe: "200",
    checked: "2026-12-18",
    ttl: 300,
  },
  datamuse: {
    group: "language",
    name: "Datamuse",
    terms: "Datamuse API · 100 000 в сутки",
    docs: "https://www.datamuse.com/api/",
    auth: "DATAMUSE_API_KEY",
    probe: "200",
    checked: "2026-12-18",
    ttl: 0,
  },
  tat: {
    group: "language",
    name: "Tatoeba",
    terms: "Атрибуция и лицензия каждого предложения",
    docs: "https://api.tatoeba.org/",
    auth: "",
    probe: "200",
    checked: "2026-12-18",
    ttl: 300,
  },
  wikt: {
    group: "language",
    name: "Wiktionary",
    terms: "CC BY-SA 4.0 · авторы в истории страницы",
    docs: "https://www.mediawiki.org/wiki/API:Parsing_wikitext",
    auth: "",
    probe: "200",
    checked: "2026-12-18",
    ttl: 300,
  },
  bank: {
    group: "economy",
    name: "World Bank",
    terms: "World Development Indicators · CC BY 4.0 с исключениями",
    docs: "https://datahelpdesk.worldbank.org/knowledgebase/topics/125589-developer-information",
    auth: "",
    probe: "200",
    checked: "2026-12-18",
    ttl: 300,
  },
  fred: {
    group: "economy",
    name: "FRED",
    terms: "Federal Reserve Bank of St. Louis · условия каждого ряда",
    docs: "https://fred.stlouisfed.org/docs/api/fred/",
    auth: "FRED_API_KEY",
    probe: "400",
    checked: "2026-12-18",
    ttl: 0,
  },
  nasa: {
    group: "space",
    name: "NASA",
    terms: "NASA Image and Video Library · проверяйте права третьих лиц",
    docs: "https://api.nasa.gov/",
    auth: "",
    probe: "200",
    checked: "2026-12-18",
    ttl: 0,
  },
  met: {
    group: "art",
    name: "The Met",
    terms: "Open Access · только Public Domain / CC0",
    docs: "https://metmuseum.github.io/",
    auth: "",
    probe: "200",
    checked: "2026-12-18",
    ttl: 300,
  },
  chicago: {
    group: "art",
    name: "Art Institute of Chicago",
    terms: "Только открытые изображения Public Domain",
    docs: "https://api.artic.edu/docs/",
    auth: "",
    probe: "403",
    checked: "2026-12-18",
    ttl: 300,
  },
} as const;
export type Provider = keyof typeof sources;
export const ids = Object.keys(sources) as Provider[];
export type Query = {
  provider: Provider;
  q: string;
  lang: "en" | "ru";
  page: number;
  mode: string;
};
export type Hit = {
  title: string;
  url: string;
  key: string;
  author?: string;
  year?: string;
  body?: string;
  doi?: string;
  kind?: string;
  license?: string;
  image?: string;
  pdf?: string;
  oa?: boolean;
  cites?: number;
  series?: [string, number][];
  audio?: string;
};
export type Batch = {
  provider: Provider;
  at: number;
  rows: Hit[];
  more: boolean;
};
export function merge(batches: Batch[]) {
  const seen = new Set<string>();
  return batches
    .flatMap((b) =>
      b.rows.map((row) => ({ ...row, provider: b.provider, at: b.at })),
    )
    .filter((x) => {
      const key = x.doi?.toLowerCase() || x.key;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}
export const indicators = {
  "NY.GDP.MKTP.CD": "ВВП · USD",
  "NY.GDP.PCAP.CD": "ВВП на человека · USD",
  "FP.CPI.TOTL.ZG": "Инфляция · %",
  "SL.UEM.TOTL.ZS": "Безработица · %",
  "SP.POP.TOTL": "Население",
  "GC.DOD.TOTL.GD.ZS": "Госдолг · % ВВП",
  "NE.TRD.GNFS.ZS": "Торговля · % ВВП",
  "NY.GDP.MKTP.KD.ZG": "Рост ВВП · %",
};
