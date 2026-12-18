import { sources, type Batch, type Query, type Hit } from "./registry";
import { providers } from "./providers";
const hosts = new Set(
  "openlibrary.org gutendex.com www.googleapis.com poetrydb.org en.wikipedia.org ru.wikipedia.org www.wikidata.org commons.wikimedia.org export.arxiv.org api.crossref.org api.openalex.org api.semanticscholar.org www.ebi.ac.uk api.dictionaryapi.dev api.datamuse.com api.tatoeba.org en.wiktionary.org ru.wiktionary.org api.worldbank.org api.stlouisfed.org images-api.nasa.gov collectionapi.metmuseum.org api.artic.edu".split(
    " ",
  ),
);
const next = new Map<string, number>(),
  cache = new Map<string, Batch>(),
  pending = new Map<string, Promise<Batch>>();
export class Failure extends Error {
  constructor(public status: number) {
    super(String(status));
  }
}
export async function bounded(r: Request | Response, max: number) {
  const reader = r.body?.getReader();
  if (!reader) throw new Failure(400);
  const decoder = new TextDecoder();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    max -= value.length;
    if (max < 0) {
      await reader.cancel();
      throw new Failure(413);
    }
    text += decoder.decode(value, { stream: true });
  }
}
async function request(
  path: string,
  signal: AbortSignal,
  headers: Record<string, string> = {},
) {
  const u = new URL("https://" + path);
  if (!hosts.has(u.host) || u.username || u.password) throw new Failure(400);
  const gap = u.hostname === "export.arxiv.org" ? 3100 : 1100;
  for (let i = 0; i < 3; i++) {
    if (Date.now() < (next.get(u.host) || 0)) throw new Failure(429);
    next.set(u.host, Date.now() + gap);
    const r = await fetch(u, {
      signal,
      headers: {
        "User-Agent": "INTELLECT/1.1 (https://github.com/elcin31/INTELLECT-)",
        ...headers,
      },
      redirect: "error",
      cache: "no-store",
    });
    if (r.ok) {
      const s = await bounded(r, 3000000);
      return u.hostname === "export.arxiv.org" ? s : (JSON.parse(s) as unknown);
    }
    await r.body?.cancel();
    if (r.status === 429)
      next.set(
        u.host,
        Date.now() +
          Math.min(
            3600,
            Math.max(60, Number(r.headers.get("retry-after")) || 60),
          ) *
            1000,
      );
    if (r.status < 500 || i === 2 || r.headers.has("retry-after"))
      throw new Failure(r.status);
    await new Promise((resolve) => setTimeout(resolve, gap * 2 ** i));
  }
  throw new Failure(502);
}
export type Load = (
  path: string,
  headers?: Record<string, string>,
) => Promise<unknown>;
export type Adapter = (q: Query, get: Load, key: string) => Promise<Hit[]>;
export function search(q: Query) {
  const id = JSON.stringify(q),
    p = q.provider,
    s = sources[p],
    secret = s.auth ? process.env[s.auth] || "" : "";
  if (["google", "fred", "semantic"].includes(p) && !secret)
    throw new Failure(424);
  const old = cache.get(id);
  if (old && Date.now() - old.at < s.ttl * 1000) return Promise.resolve(old);
  const job = pending.get(id);
  if (job) return job;
  if (pending.size >= 10) throw new Failure(429);
  const signal = AbortSignal.timeout(12000);
  const work = providers[p](q, (path, h) => request(path, signal, h), secret)
    .then((rows) => {
      const valid = rows
        .filter((x) => x.title && /^https:\/\/[^/]/.test(x.url))
        .slice(0, 12);
      if (rows.length && !valid.length) throw new Failure(502);
      const batch = {
        provider: p,
        rows: valid,
        at: Date.now(),
        more:
          (p === "met" ? rows.length === 4 : rows.length >= 12) &&
          !["dict", "poetry", "bank", "fred", "tat", "data"].includes(p),
      };
      if (s.ttl) {
        if (cache.size >= 80) cache.delete(cache.keys().next().value!);
        cache.set(id, batch);
      }
      return batch;
    })
    .finally(() => pending.delete(id));
  pending.set(id, work);
  return work;
}
