import { test, expect, vi } from "vitest";
import { providers } from "../lib/api/providers";
import { merge, ids, type Query } from "../lib/api/registry";
import { POST } from "../app/api/knowledge/route";
const q: Query = {
  provider: "cross",
  q: "education",
  page: 1,
  lang: "en",
  mode: "",
};
test("registry and adapters match; DOI is case-insensitive without summing citations", () => {
  expect(ids).toHaveLength(22);
  expect(Object.keys(providers).sort()).toEqual([...ids].sort());
  const a = {
    title: "A",
    url: "https://doi.org/10.1/abc",
    key: "a",
    doi: "10.1/ABC",
    cites: 3,
  };
  const b = merge([
    { provider: "cross", at: 1, more: false, rows: [a] },
    {
      provider: "alex",
      at: 2,
      more: false,
      rows: [{ ...a, key: "b", doi: "10.1/abc", cites: 7 }],
    },
  ]);
  expect(b).toHaveLength(1);
  expect(b[0].cites).toBe(3);
});
test("Atom rejects entities and preserves the preprint identifier", async () => {
  const get = async () =>
    "<feed><entry><id>http://arxiv.org/abs/1234.56789v2</id><title>History</title></entry></feed>";
  const [a] = await providers.arxiv(q, get, "");
  expect(a.key).toBe("https://arxiv.org/abs/1234.56789");
  await expect(
    providers.arxiv(q, async () => "<!DOCTYPE feed><feed/>", ""),
  ).rejects.toThrow();
});
test("missing bank observations do not become zero", async () => {
  const [a] = await providers.bank(
    { ...q, q: "USA", mode: "SP.POP.TOTL" },
    async () => [
      {},
      [
        { countryiso3code: "USA", date: "2000", value: null },
        { countryiso3code: "USA", date: "1999", value: 0 },
      ],
    ],
    "",
  );
  expect(a.series).toEqual([["1999", 0]]);
});
test("invalid sources never reach fetch; identical requests coalesce", async () => {
  const f = vi.fn(async () => Response.json([{ word: "test", meanings: [] }]));
  vi.stubGlobal("fetch", f);
  const call = (provider: string) =>
    POST(
      new Request("https://example.org/api/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...q, provider }),
      }),
    );
  try {
    for (const name of ["constructor", "https://example.invalid", "__proto__"])
      expect((await call(name)).status).toBe(400);
    expect(f).not.toHaveBeenCalled();
    const [a, b] = await Promise.all([call("dict"), call("dict")]);
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(f).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("a single search never retries an upstream timeout automatically", async () => {
  const fetchOnce = vi.fn(async () => new Response(null, { status: 504 }));
  vi.stubGlobal("fetch", fetchOnce);
  try {
    const response = await POST(
      new Request("https://example.org/api/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...q, provider: "ol", q: "Пушкин" }),
      }),
    );
    expect(response.status).toBe(504);
    expect(fetchOnce).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllGlobals();
  }
});
