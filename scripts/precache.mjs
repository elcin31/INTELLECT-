import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const assets = [
  "/",
  ...readdirSync("public")
    .filter((x) => !["sw.js", "precache.json"].includes(x))
    .map((x) => "/" + x),
  ...readdirSync(".next/static", { recursive: true })
    .filter((x) => /\.(js|css|woff2)$/.test(x))
    .map((x) => "/_next/static/" + x),
];
writeFileSync(
  "public/sw.js",
  readFileSync("scripts/worker.js", "utf8")
    .replace("__LIST__", JSON.stringify(assets))
    .replace("__ID__", readFileSync(".next/BUILD_ID", "utf8").trim()),
);
