import { it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
it("limits cache to public navigation and static files, activates updates on demand", async () => {
  const handlers = new Map<string, (event: unknown) => void>();
  const skipWaiting = vi.fn(),
    claim = vi.fn(),
    remove = vi.fn(),
    addAll = vi.fn(),
    match = vi.fn(async () => new Response("cached"));
  const cache = { match, addAll };
  const script = readFileSync("scripts/worker.js", "utf8")
    .replace("__ID__", "current")
    .replace("__LIST__", JSON.stringify(["/", "/mark.svg"]));
  runInNewContext(script, {
    self: {
      addEventListener: (name: string, handler: (e: unknown) => void) =>
        handlers.set(name, handler),
      skipWaiting,
    },
    URL,
    location: { origin: "https://fixture.invalid" },
    clients: { claim },
    caches: {
      open: async () => cache,
      keys: async () => ["foreign", "intellect-current", "intellect-old"],
      delete: remove,
    },
  });
  let work: Promise<unknown> = Promise.resolve();
  const waitUntil = (p: Promise<unknown>) => {
    work = p;
  };
  handlers.get("install")!({ waitUntil });
  await work;
  expect(addAll).toHaveBeenCalledWith(["/", "/mark.svg"]);
  expect(skipWaiting).not.toHaveBeenCalled();
  handlers.get("message")!({ data: "update" });
  expect(skipWaiting).toHaveBeenCalledOnce();
  handlers.get("activate")!({ waitUntil });
  await work;
  expect(remove).toHaveBeenCalledExactlyOnceWith("intellect-old");
  expect(claim).toHaveBeenCalledOnce();
  const respondWith = vi.fn(waitUntil);
  for (const path of [
    "/",
    "/api/notes",
    "https://fixture.supabase.co/mark.svg",
    "/mark.svg",
  ]) {
    const request = new Request(new URL(path, "https://fixture.invalid"));
    if (path === "/mark.svg") request.headers.set("RSC", "1");
    handlers.get("fetch")!({ request, respondWith });
  }
  expect(respondWith).not.toHaveBeenCalled();
  handlers.get("fetch")!({
    request: new Request("https://fixture.invalid/mark.svg"),
    respondWith,
  });
  await work;
  expect(respondWith).toHaveBeenCalledOnce();
  expect(match).toHaveBeenCalledWith("/mark.svg");
});
