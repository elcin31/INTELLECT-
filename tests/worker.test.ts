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
    clients: { claim, matchAll: async () => [] },
    caches: {
      open: async () => cache,
      keys: async () => ["foreign", "intellect-old", "intellect-current"],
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

it("retains only missing hashed chunks of the previous build with open tabs", async () => {
  const old = "/_next/static/chunks/123.0123456789abcdef.js";
  const shared = "/_next/static/chunks/124.0123456789abcdef.js";
  const origin = "https://fixture.invalid";
  const urls = ["/", shared, "/api/private", old];
  const remove = vi.fn();
  const drop = vi.fn();
  const match = vi.fn(async () => new Response("old script"));
  const handlers = new Map<string, (event: unknown) => void>();
  runInNewContext(
    readFileSync("scripts/worker.js", "utf8")
      .replace("__ID__", "current")
      .replace("__LIST__", JSON.stringify(["/", shared])),
    {
      self: {
        addEventListener: (name: string, handler: (event: unknown) => void) =>
          handlers.set(name, handler),
      },
      clients: { matchAll: async () => [{}, {}], claim: vi.fn() },
      location: { origin },
      URL,
      caches: {
        keys: async () => [
          "foreign",
          "intellect-ancient",
          "intellect-old",
          "intellect-current",
          "intellect-installing",
        ],
        delete: remove,
        match,
        open: async (key: string) => {
          expect(key).toBe("intellect-old");
          return {
            keys: async () => urls.map((path) => new Request(origin + path)),
            delete: (req: Request) => drop(req.url),
          };
        },
      },
    },
  );
  let work: Promise<unknown> = Promise.resolve();
  const waitUntil = (p: Promise<unknown>) => {
    work = p;
  };
  handlers.get("activate")!({ waitUntil });
  await work;
  expect(remove).toHaveBeenCalledExactlyOnceWith("intellect-ancient");
  expect(drop.mock.calls.flat()).toEqual(
    urls.slice(0, 3).map((path) => origin + path),
  );
  const respondWith = vi.fn(waitUntil);
  for (const path of [
    "/api/private",
    "/_next/static/chunks/unhashed.js",
    "https://other.invalid" + old,
  ]) {
    handlers.get("fetch")!({
      request: new Request(new URL(path, origin)),
      respondWith,
    });
  }
  expect(respondWith).not.toHaveBeenCalled();
  handlers.get("fetch")!({ request: new Request(origin + old), respondWith });
  await work;
  expect(match).toHaveBeenCalledExactlyOnceWith(old, {
    cacheName: "intellect-old",
  });
});
