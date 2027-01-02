import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const config = JSON.parse(fs.readFileSync(path.join(ROOT, "config", "site.config.json"), "utf8"));
const basePath = (config.basePath || "").replace(/\/+$/, "");

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, out);
    else if (entry.name.endsWith(".html")) out.push(full);
  }
  return out;
}

const errors = [];
if (!fs.existsSync(DIST)) {
  console.error("FAIL: dist/ missing");
  process.exit(1);
}

const htmlFiles = walkHtml(DIST);
if (htmlFiles.length < 68) {
  errors.push(`Expected >= 68 HTML pages, found ${htmlFiles.length}`);
}

for (const file of htmlFiles) {
  const rel = path.relative(DIST, file);
  const html = fs.readFileSync(file, "utf8");

  if (!/<title>[^<]{10,}<\/title>/i.test(html)) errors.push(`${rel}: missing/short <title>`);
  if (!/<meta\s+name="description"\s+content="[^"]{30,}"/i.test(html)) errors.push(`${rel}: missing/short description`);

  const ldRegex = /<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi;
  let m, ldCount = 0;
  while ((m = ldRegex.exec(html)) !== null) {
    ldCount += 1;
    try { JSON.parse(m[1]); } catch (e) { errors.push(`${rel}: invalid JSON-LD: ${e.message}`); }
  }
  if (ldCount === 0) errors.push(`${rel}: missing JSON-LD`);

  const hrefRegex = /href="(\/[^"#?]*)"/gi;
  let h;
  while ((h = hrefRegex.exec(html)) !== null) {
    let target = h[1];
    if (basePath) {
      if (!target.startsWith(basePath + "/") && target !== basePath) {
        errors.push(`${rel}: internal href missing basePath "${basePath}": "${target}"`);
        continue;
      }
      target = target.slice(basePath.length) || "/";
    }
    const clean = target.replace(/^\/+/, "");
    const candidate = clean === "" ? path.join(DIST, "index.html") : path.join(DIST, clean);
    const exists = (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) || fs.existsSync(path.join(candidate, "index.html"));
    if (!exists) errors.push(`${rel}: broken link "${h[1]}"`);
  }
}

const sitemapPath = path.join(DIST, "sitemap.xml");
if (!fs.existsSync(sitemapPath)) errors.push("Missing sitemap.xml");
else {
  const xml = fs.readFileSync(sitemapPath, "utf8");
  const locCount = (xml.match(/<loc>/g) || []).length;
  if (locCount !== htmlFiles.length) errors.push(`sitemap.xml <loc> (${locCount}) != HTML count (${htmlFiles.length})`);
}

if (!fs.existsSync(path.join(DIST, "robots.txt"))) errors.push("Missing robots.txt");
if (!fs.existsSync(path.join(DIST, "llms.txt"))) errors.push("Missing llms.txt");
if (!fs.existsSync(path.join(DIST, "llms-full.txt"))) errors.push("Missing llms-full.txt");
if (!fs.existsSync(path.join(DIST, "downloads", "uk-landlord-2027-deadlines.ics"))) errors.push("Missing .ics calendar");

for (const asset of ["styles.css", "calculator.js", "landlordTaxEngine.mjs"]) {
  if (!fs.existsSync(path.join(DIST, "assets", asset))) errors.push(`Missing dist/assets/${asset}`);
}

if (errors.length) {
  console.error(`FAIL (${errors.length} issues):`);
  errors.slice(0, 25).forEach((e) => console.error(" -", e));
  process.exit(1);
}
console.log(`PASS: Verified ${htmlFiles.length} HTML pages, basePath="${basePath}", sitemap, robots, .ics, JSON-LD & links (0 errors).`);
