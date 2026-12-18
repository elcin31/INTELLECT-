import { bounded, Failure, search } from "../../../lib/api/core";
import { ids, type Provider } from "../../../lib/api/registry";
export const maxDuration = 20;
let until = 0,
  count = 0;
export async function POST(r: Request) {
  const respond = (v: unknown, status = 200) =>
    Response.json(v, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  if (
    r.headers.get("sec-fetch-site") === "cross-site" ||
    r.headers.get("content-type") !== "application/json"
  )
    return respond({}, 403);
  if (Date.now() > until) {
    until = Date.now() + 60000;
    count = 0;
  }
  if (++count > 90) return respond({}, 429);
  let provider: Provider | undefined;
  try {
    const x = JSON.parse(await bounded(r, 2048));
    if (
      !ids.includes(x?.provider) ||
      typeof x.q !== "string" ||
      !x.q.trim() ||
      x.q.length > 160 ||
      !Number.isInteger(x.page) ||
      x.page < 1 ||
      x.page > 30 ||
      typeof x.mode !== "string" ||
      x.mode.length > 40
    )
      return respond({}, 400);
    provider = x.provider as Provider;
    const batch = await search({
      provider,
      q: x.q.trim(),
      page: x.page,
      lang: x.lang === "ru" ? "ru" : "en",
      mode: x.mode,
    });
    return respond(batch);
  } catch (e) {
    const status =
      e instanceof Failure
        ? e.status
        : !provider
          ? 400
          : e instanceof Error && e.name === "TimeoutError"
            ? 504
            : 502;
    console.warn("knowledge", provider, status);
    return respond({}, status >= 400 && status <= 599 ? status : 502);
  }
}
