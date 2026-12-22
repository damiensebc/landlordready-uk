import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const config = JSON.parse(fs.readFileSync(path.join(ROOT, "config", "site.config.json"), "utf8"));
const sitemapPath = path.join(ROOT, "dist", "sitemap.xml");

if (!config.indexNowKey || !fs.existsSync(sitemapPath)) {
  console.error("Missing indexNowKey or dist/sitemap.xml");
  process.exit(1);
}

const xml = fs.readFileSync(sitemapPath, "utf8");
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const host = new URL(config.siteUrl).host;
const keyLocation = `${config.siteUrl.replace(/\/+$/, "")}/${config.indexNowKey}.txt`;

console.log(`Submitting ${urlList.length} URLs for ${host} to IndexNow...`);
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key: config.indexNowKey, keyLocation, urlList }),
});
console.log(`IndexNow response: HTTP ${res.status} ${res.statusText}`);
if (!res.ok && res.status !== 202) {
  console.log("Body:", (await res.text()).slice(0, 500));
}
