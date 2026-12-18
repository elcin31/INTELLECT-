// Run against a local production build only. Sends synthetic public queries.
const origin = "http://127.0.0.1:3113";
const samples = {
  ol: "tolstoy",
  gut: "austen",
  google: "Emma",
  poetry: "Hope",
  pg: "dickens",
  wiki: "Earth",
  data: "Einstein",
  commons: "Earth",
  arxiv: "electron",
  cross: "10.1038/nature12373",
  alex: "climate",
  semantic: "graph",
  pmc: "malaria",
  dict: "hello",
  datamuse: "hello",
  tat: "hello",
  wikt: "hello",
  bank: "USA",
  fred: "GDP",
  nasa: "moon",
  met: "Monet",
  chicago: "Monet",
};
for (const [provider, q] of Object.entries(samples)) {
  try {
    const r = await fetch(origin + "/api/knowledge", {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(21000),
      body: JSON.stringify({
        provider,
        q,
        page: 1,
        lang: "en",
        mode: provider === "bank" ? "NY.GDP.MKTP.CD" : "",
      }),
    });
    const data = await r.json();
    console.log(provider, r.status, data.rows?.length ?? "-");
  } catch {
    console.log(provider, "transport error");
  }
}
