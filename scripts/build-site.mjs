import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { calculateLandlordComparison, PRS_DB_FEE_PER_PROPERTY } from "../src/lib/landlordTaxEngine.mjs";
import {
  buildDatasetJsonLd,
  buildGeoFiles,
  isTrackedAffiliateUrl,
  partnerLinkAttrs,
  renderPartnerCaptureModal,
  sortAffiliatesTrackedFirst,
} from "./geoAffiliateHelper.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");

const config = JSON.parse(fs.readFileSync(path.join(ROOT, "config", "site.config.json"), "utf8"));
const councils = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "councils.json"), "utf8"));

const siteUrl = config.siteUrl.replace(/\/+$/, "");
const basePath = (config.basePath || "").replace(/\/+$/, "");
const url = (p) => {
  const norm = p === "/" ? "/" : `/${p.replace(/^\/+|\/+$/g, "")}/`;
  return `${basePath}${norm}`;
};
const asset = (p) => `${basePath}/${p.replace(/^\/+/, "")}`;

const esc = (s) =>
  String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const fmtGbp = (n) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(Number(n) || 0);

const ensureDir = (d) => fs.mkdirSync(d, { recursive: true });
const writeOut = (rel, content) => {
  const full = path.join(DIST, rel);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, content, "utf8");
};

// Clean dist
if (fs.existsSync(DIST)) fs.rmSync(DIST, { recursive: true, force: true });
ensureDir(DIST);

// Copy assets
const copyFile = (srcRel, dstRel) => {
  const fullDst = path.join(DIST, dstRel);
  ensureDir(path.dirname(fullDst));
  fs.copyFileSync(path.join(ROOT, srcRel), fullDst);
};
copyFile("src/assets/styles.css", "assets/styles.css");
copyFile("src/assets/og-product.png", "assets/og-product.png");

const buildDigitalOffer = ({ name, price, url, sku, currency = "GBP", country = "GB" }) => ({
  "@type": "Offer",
  name,
  sku,
  price: String(price),
  priceCurrency: currency,
  availability: "https://schema.org/InStock",
  url,
  shippingDetails: {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: "0", currency },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: country },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 0, unitCode: "DAY" },
      transitTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 0, unitCode: "DAY" },
    },
  },
  hasMerchantReturnPolicy: {
    "@type": "MerchantReturnPolicy",
    applicableCountry: country,
    returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
  },
});
copyFile("src/assets/calculator.js", "assets/calculator.js");
copyFile("src/assets/audit.js", "assets/audit.js");
copyFile("src/lib/landlordTaxEngine.mjs", "assets/landlordTaxEngine.mjs");

// Generate free downloadable .ics calendar
const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//LandlordReady UK//2027 Compliance Calendar//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
X-WR-CALNAME:UK Landlord 2027 Compliance Deadlines
BEGIN:VEVENT
UID:sa-2025-26@landlordready-uk
DTSTAMP:20261222T000000Z
DTSTART;VALUE=DATE:20270131
SUMMARY:HMRC Self Assessment 2025/26 & 1st Payment on Account
DESCRIPTION:File online 2025/26 Self Assessment return and pay balancing tax + first 2026/27 payment on account.
END:VEVENT
BEGIN:VEVENT
UID:prs-wave1@landlordready-uk
DTSTAMP:20261222T000000Z
DTSTART;VALUE=DATE:20270314
SUMMARY:England PRS Landlord Database Deadline — West Midlands
DESCRIPTION:Wave 1 deadline (£65/property). Penalties up to £7,000 locally / £40,000 severe.
END:VEVENT
BEGIN:VEVENT
UID:prs-wave2@landlordready-uk
DTSTAMP:20261222T000000Z
DTSTART;VALUE=DATE:20270414
SUMMARY:England PRS Landlord Database Deadline — North East
DESCRIPTION:Wave 2 registration deadline (£65/property).
END:VEVENT
BEGIN:VEVENT
UID:prop-tax-2027@landlordready-uk
DTSTAMP:20261222T000000Z
DTSTART;VALUE=DATE:20270406
SUMMARY:24%/44%/49% Property Tax & MTD £30k Start Date
DESCRIPTION:New England/Wales/NI property income tax rates and MTD ITSA (£30k+ gross) take effect.
END:VEVENT
BEGIN:VEVENT
UID:prs-wave3@landlordready-uk
DTSTAMP:20261222T000000Z
DTSTART;VALUE=DATE:20270514
SUMMARY:England PRS Landlord Database Deadline — East Midlands
DESCRIPTION:Wave 3 registration deadline (£65/property).
END:VEVENT
BEGIN:VEVENT
UID:prs-wave4@landlordready-uk
DTSTAMP:20261222T000000Z
DTSTART;VALUE=DATE:20270614
SUMMARY:England PRS Landlord Database Deadline — North West
DESCRIPTION:Wave 4 registration deadline (£65/property).
END:VEVENT
BEGIN:VEVENT
UID:prs-wave5@landlordready-uk
DTSTAMP:20261222T000000Z
DTSTART;VALUE=DATE:20270630
SUMMARY:England PRS Landlord Database Deadline — Yorkshire & Humber
DESCRIPTION:Wave 5 registration deadline (£65/property).
END:VEVENT
BEGIN:VEVENT
UID:sa-poa2-2027@landlordready-uk
DTSTAMP:20261222T000000Z
DTSTART;VALUE=DATE:20270731
SUMMARY:HMRC 2nd Payment on Account (2026/27) & East of England PRS Deadline
DESCRIPTION:Self Assessment second payment on account due; East of England PRS Database deadline.
END:VEVENT
BEGIN:VEVENT
UID:mtd-q1-2027@landlordready-uk
DTSTAMP:20261222T000000Z
DTSTART;VALUE=DATE:20270807
SUMMARY:HMRC MTD ITSA Q1 Update Due (£30k+ Landlords)
DESCRIPTION:First quarterly update covering 6 April 2027 to 5 July 2027.
END:VEVENT
BEGIN:VEVENT
UID:prs-wave7@landlordready-uk
DTSTAMP:20261222T000000Z
DTSTART;VALUE=DATE:20270831
SUMMARY:England PRS Landlord Database Deadline — South West
DESCRIPTION:Wave 7 registration deadline (£65/property).
END:VEVENT
BEGIN:VEVENT
UID:prs-wave8@landlordready-uk
DTSTAMP:20261222T000000Z
DTSTART;VALUE=DATE:20270930
SUMMARY:England PRS Landlord Database Deadline — South East
DESCRIPTION:Wave 8 registration deadline (£65/property).
END:VEVENT
BEGIN:VEVENT
UID:prs-wave9@landlordready-uk
DTSTAMP:20261222T000000Z
DTSTART;VALUE=DATE:20271031
SUMMARY:England PRS Landlord Database Deadline — London
DESCRIPTION:Wave 9 registration deadline (£65/property).
END:VEVENT
BEGIN:VEVENT
UID:mtd-q2-2027@landlordready-uk
DTSTAMP:20261222T000000Z
DTSTART;VALUE=DATE:20271107
SUMMARY:HMRC MTD ITSA Q2 Update Due
DESCRIPTION:Second quarterly update covering 6 July 2027 to 5 October 2027.
END:VEVENT
END:VCALENDAR
`;
writeOut("downloads/uk-landlord-2027-deadlines.ics", icsContent);

const sitemapEntries = [];
const registerPage = (routePath, html, { priority = "0.7", changefreq = "monthly" } = {}) => {
  const norm = routePath === "/" ? "/" : `/${routePath.replace(/^\/+|\/+$/g, "")}/`;
  const filePath = norm === "/" ? "index.html" : `${norm.slice(1)}index.html`;
  writeOut(filePath, html);
  sitemapEntries.push({ loc: `${siteUrl}${norm}`, lastmod: config.lastUpdated, changefreq, priority });
};

const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;

function amazonBookUrl(book) {
  const tag = (config.amazonAssociateTag || "").trim();
  if (!tag) return book.url;
  const sep = book.url.includes("?") ? "&" : "?";
  return `${book.url}${sep}tag=${encodeURIComponent(tag)}`;
}

function renderAmazonBooks() {
  const books = Array.isArray(config.amazonBooks) ? config.amazonBooks : [];
  if (books.length === 0) return "";
  return `<div style="margin-top:32px;">
  <h2 style="margin:0 0 8px;">Print Logbooks &amp; Landlord Safety Essentials (Amazon UK)</h2>
  <p style="font-size:0.9rem;color:var(--ink-soft);margin:0 0 16px;">Physical compliance registers, interlinked alarms, key safes, and fire safety gear for UK landlords and HMOs. As an Amazon Associate I earn from qualifying purchases.</p>
  <div class="aff-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:18px;">
${books
  .map(
    (b) => `<div class="card" style="display:flex;flex-direction:column;">
  <div class="mtd-pill" style="align-self:flex-start;margin-bottom:8px;">${esc(b.badge)}</div>
  <h3 style="margin:0 0 6px;">${esc(b.title)}</h3>
  <p style="font-size:0.93rem;margin:0 0 12px;">${esc(b.bestFor)}</p>
  <ul style="font-size:0.88rem;padding-left:18px;margin:0 0 16px;">${(b.highlights || []).map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
  <a class="btn btn-secondary btn-sm" style="margin-top:auto;" href="${esc(amazonBookUrl(b))}" target="_blank" rel="noopener noreferrer sponsored">${esc(b.ctaLabel || "Order paperback on Amazon UK")} &rarr;</a>
</div>`
  )
  .join("\n")}
  </div>
</div>`;
}

function renderAffiliates(filterVerticals = null) {
  const ordered = sortAffiliatesTrackedFirst(config.affiliates);
  const list = filterVerticals
    ? ordered.filter((a) => filterVerticals.includes(a.vertical))
    : ordered;
  return `<div class="aff-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:18px;">
${list
  .map(
    (a) => `<div class="card" style="display:flex;flex-direction:column;">
  <div class="mtd-pill" style="align-self:flex-start;margin-bottom:8px;">${esc(a.badge)}</div>
  <h3 style="margin:0 0 6px;">${esc(a.name)}</h3>
  <p style="font-size:0.86rem;color:var(--ink-soft);margin:0 0 10px;">${esc(a.priceNote)}</p>
  <p style="font-size:0.93rem;margin:0 0 12px;">${esc(a.bestFor)}</p>
  <ul style="font-size:0.88rem;padding-left:18px;margin:0 0 16px;">${a.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
  <a class="btn btn-secondary btn-sm" style="margin-top:auto;" href="${esc(a.url)}" target="_blank" rel="noopener sponsored"${partnerLinkAttrs(a)}>Check ${esc(a.name)} &rarr;</a>
</div>`
  )
  .join("\n")}
</div>`;
}

function renderHeader() {
  return `<header class="site-header">
  <div class="container nav-inner">
    <a class="brand" href="${url("/")}">
      <span class="brand-mark" style="border-bottom-color:#d97706;">LR</span>
      <span>${esc(config.brand)}</span>
    </a>
    <nav class="nav-links" aria-label="Main navigation">
      <a href="${url("/#councils")}">Councils (${councils.length})</a>
      <a href="${url("/audit/")}">Free PDF Audit</a>
      <a href="${url("/property-tax-2027/")}">24%/44%/49% Tax</a>
      <a href="${url("/prs-database/")}">PRS Database</a>
      <a href="${url("/spv-calculator/")}">SPV vs Personal</a>
      <a href="${url("/letting-agents/")}">Letting Agents</a>
      <a class="btn btn-primary btn-sm" href="${url("/toolkit/")}">Compliance Packs</a>
    </nav>
  </div>
</header>`;
}

function renderFooter() {
  const regions = councils.filter((c) => c.type === "region");
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div>
        <h4>${esc(config.brand)}</h4>
        <p style="margin:0 0 12px;color:#94a3b8;">Free, browser-only UK landlord compliance hub covering the England National Landlord Database (£7k–£40k fines), 6 April 2027 24%/44%/49% property tax rates, and SPV comparisons.</p>
        <p style="margin:0;"><a href="${asset("downloads/uk-landlord-2027-deadlines.ics")}" download>Download Free 2027 Deadlines .ics</a></p>
      </div>
      <div>
        <h4>Compliance Hubs</h4>
        <ul>
          <li><a href="${url("/")}">Property Tax &amp; SPV Calculator</a></li>
          <li><a href="${url("/property-tax-2027/")}">24% / 44% / 49% Property Tax Guide</a></li>
          <li><a href="${url("/prs-database/")}">England PRS Database Guide</a></li>
          <li><a href="${url("/spv-calculator/")}">Personal vs Ltd SPV Calculator</a></li>
          <li><a href="${url("/letting-agents/")}">Letting Agent White-Label Pack</a></li>
          <li><a href="${url("/toolkit/")}">Toolkits &amp; Bundles</a></li>
          <li><a href="${url("/partners/")}">Partners &amp; Sponsorships</a></li>
          <li><a href="${url("/embed/")}">Free Embeddable Widget</a></li>
        </ul>
      </div>
      <div>
        <h4>English Regions</h4>
        <ul>
          ${regions.slice(0, 6).map((r) => `<li><a href="${url(`/councils/${r.slug}/`)}">${esc(r.name)} (${esc(r.deadline)})</a></li>`).join("\n          ")}
        </ul>
      </div>
    </div>
    <div style="border-top:1px solid rgba(255,255,255,0.12);margin-top:20px;padding-top:14px;font-size:0.84rem;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;">
      <strong style="color:#e2e8f0;">Related free tools:</strong>
      <a href="https://quarterkituk.co.uk/" target="_blank" rel="noopener">QuarterKit UK</a>
      <a href="https://invoicemint-90u.pages.dev/" target="_blank" rel="noopener">InvoiceMint</a>
      <a href="https://payshift-uk.pages.dev/" target="_blank" rel="noopener">PayShift UK</a>
      <a href="https://damiensebc.github.io/stackaudit-hq/" target="_blank" rel="noopener">StackAudit HQ</a>
    </div>
    <div class="footer-legal">
      <p style="margin:0 0 6px;"><strong>Disclaimer:</strong> Informational estimates based on published UK 2026/27 &amp; confirmed 2027/28 property tax guidance and England PRS Database rollout schedules. Not regulated tax, mortgage, or legal advice. Some partner links may earn a commission at no extra cost to you.</p>
      <p style="margin:0;">&copy; ${new Date().getFullYear()} ${esc(config.brand)}. 100% client-side calculations — zero cookies, zero data stored.</p>
    </div>
  </div>
</footer>`;
}

function renderLayout({ title, description, canonicalPath, ldBlocks = [], body, isHome = false }) {
  const norm = canonicalPath === "/" ? "/" : `/${canonicalPath.replace(/^\/+|\/+$/g, "")}/`;
  const canonicalUrl = `${siteUrl}${norm}`;
  const cfAnalytics = config.cloudflareAnalyticsToken
    ? `\n  <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${esc(config.cloudflareAnalyticsToken)}"}'></script>`
    : "";
  const skimlinksScript = config.skimlinksPublisherId
    ? `\n<script defer src="https://s.skimresources.com/js/${esc(config.skimlinksPublisherId)}.skimlinks.js"></script>`
    : "";
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(canonicalUrl)}">
  <meta property="og:type" content="${isHome ? "website" : "article"}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canonicalUrl)}">
  <meta property="og:locale" content="en_GB">${config.gscVerification ? `\n  <meta name="google-site-verification" content="${esc(config.gscVerification)}">` : ""}
  <link rel="stylesheet" href="${asset("assets/styles.css")}">
  ${ldBlocks.map(jsonLd).join("\n  ")}${cfAnalytics}
</head>
<body>
${renderHeader()}
<main>
${body}
</main>
${renderFooter()}
${renderPartnerCaptureModal({
  brand: config.brand,
  leadFormAction: config.leadFormAction || "",
  toolkitUrl: url("/toolkit/"),
  toolkitLabel: `Landlord Compliance Pack (£${config.packTier1LaunchPriceGbp})`,
  livePartner: config.affiliates.find((a) => isTrackedAffiliateUrl(a.url)) || null,
})}
<script type="module" src="${asset("assets/calculator.js")}"></script>${skimlinksScript}
</body>
</html>`;
}

function renderCalculatorCard({ rent = 36000, exp = 6000, mort = 12000, other = 45000, count = 2, heading = "2027/28 Property Tax (24%/44%/49%) & SPV Calculator" } = {}) {
  return `<div class="card" data-landlord-calc id="calculator">
  <h2 style="margin-top:0;">${esc(heading)}</h2>
  <div class="btn-row" style="margin-bottom:14px;">
    <button type="button" class="btn btn-secondary btn-sm" data-preset='{"rent":18000,"exp":3500,"mort":7000,"other":40000,"count":1}'>1-Prop Accidental</button>
    <button type="button" class="btn btn-secondary btn-sm" data-preset='{"rent":42000,"exp":7500,"mort":15000,"other":52000,"count":3}'>3-Prop Higher Rate</button>
    <button type="button" class="btn btn-secondary btn-sm" data-preset='{"rent":96000,"exp":16000,"mort":38000,"other":65000,"count":6}'>6-Prop Portfolio</button>
  </div>
  <div class="two-col" style="margin-bottom:16px;">
    <div>
      <div class="field"><label for="lcRent">Gross Annual Rental Income (£)</label><div class="input-wrap"><span class="input-prefix">£</span><input id="lcRent" type="number" data-field="grossRent" value="${rent}" step="500"></div></div>
      <div class="field"><label for="lcExp">Allowable Property Expenses (excl. mortgage interest)</label><div class="input-wrap"><span class="input-prefix">£</span><input id="lcExp" type="number" data-field="allowableExpenses" value="${exp}" step="250"></div></div>
      <div class="field"><label for="lcMort">Annual Mortgage Interest (Section 24)</label><div class="input-wrap"><span class="input-prefix">£</span><input id="lcMort" type="number" data-field="mortgageInterest" value="${mort}" step="250"></div></div>
    </div>
    <div>
      <div class="field"><label for="lcOther">Other Taxable Income (PAYE / Pension / Self-Emp)</label><div class="input-wrap"><span class="input-prefix">£</span><input id="lcOther" type="number" data-field="otherIncome" value="${other}" step="1000"></div></div>
      <div class="field"><label for="lcCount">Number of Rental Properties (England)</label><div class="input-wrap"><input id="lcCount" type="number" data-field="propertyCount" value="${count}" min="1" max="200"></div></div>
      <label style="display:flex;align-items:center;gap:8px;font-size:0.9rem;margin-top:12px;cursor:pointer;"><input type="checkbox" data-field="usePropertyAllowance"> Use £1,000 Property Allowance instead of expenses</label>
    </div>
  </div>
  <div data-out="mtdBanner" class="mtd-banner tone-warning" style="margin-bottom:16px;"></div>
  <div class="kpi-grid" style="grid-template-columns:repeat(auto-fit,minmax(165px,1fr));margin-bottom:14px;">
    <div class="kpi-box"><div class="kpi-label">2026/27 Property Tax</div><div class="kpi-value" data-out="tax2026">£0</div><div style="font-size:0.78rem;color:var(--ink-soft);">20% / 40% / 45%</div></div>
    <div class="kpi-box highlight"><div class="kpi-label">2027/28 Property Tax</div><div class="kpi-value" data-out="tax2027">£0</div><div style="font-size:0.78rem;color:var(--ink-soft);">24% / 44% / 49%</div></div>
    <div class="kpi-box"><div class="kpi-label">Extra 2027/28 Tax Bill</div><div class="kpi-value" data-out="extraTax2027">£0</div><div style="font-size:0.78rem;color:var(--ink-soft);">Sec. 24 Credit: <span data-out="sec24Credit">£0</span></div></div>
    <div class="kpi-box"><div class="kpi-label">Ltd SPV Corp Tax</div><div class="kpi-value" data-out="spvCorpTax">£0</div><div style="font-size:0.78rem;color:var(--ink-soft);" data-out="spvBand">19%</div></div>
  </div>
  <div data-out="spvBanner" class="mtd-banner tone-safe" style="margin-bottom:0;"></div>
</div>`;
}

// 1. Homepage
registerPage(
  "/",
  renderLayout({
    isHome: true,
    title: `LandlordReady UK — 2027 Property Tax (24%/44%/49%) & PRS Database Deadlines`,
    description:
      "Free UK landlord calculator for the 6 April 2027 24%/44%/49% property income tax hike, Section 24 vs Ltd SPV comparison, and England National Landlord Database regional deadlines.",
    canonicalPath: "/",
    ldBlocks: [
      buildDatasetJsonLd({
        config,
        siteUrl,
        name: "UK Landlord 2027 Property Tax (24%/44%/49%) & England PRS Database Dataset",
        description: "England council PRS compliance coverage, Section 24 vs Ltd SPV comparisons, and April 2027 +4% property tax bands.",
        keywords: ["UK Landlord Tax 2027", "England PRS Database", "Section 24", "SPV Calculator"],
      }),
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "LandlordReady UK 2027 Property Tax & PRS Database Checker",
        url: `${siteUrl}/`,
        applicationCategory: "FinanceApplication",
        operatingSystem: "All",
        offers: { "@type": "Offer", price: "0", priceCurrency: "GBP" },
      },
    ],
    body: `
<section class="hero">
  <div class="container">
    <div class="eyebrow">England PRS Database LIVE (Dec 2026) &bull; 24%/44%/49% Tax (Apr 2027)</div>
    <h1>UK Landlord 2027 Tax &amp; Registration Deadline Checker</h1>
    <p class="lead">Avoid £7,000–£40,000 England PRS Database fines and calculate your exact April 2027 property tax increase (24% / 44% / 49%) vs a Limited Company SPV — 100% free in your browser.</p>
    <div class="btn-row">
      <a class="btn btn-primary" href="${url("/audit/")}">Start Free PDF Audit</a>
      <a class="btn btn-secondary" href="#calculator">Run 2027 Tax Check</a>
      <a class="btn btn-secondary" href="${url("/toolkit/")}">Get 2027 Compliance Pack (£${config.packTier1LaunchPriceGbp})</a>
      <a class="btn btn-secondary" href="${asset("downloads/uk-landlord-2027-deadlines.ics")}" download>Free .ics Calendar</a>
    </div>
  </div>
</section>
<section class="section">
  <div class="container">
    ${renderCalculatorCard()}
  </div>
</section>
<section class="section" id="councils" style="padding-top:0;">
  <div class="container">
    <h2>England PRS National Landlord Database Deadlines (${councils.length} Regions &amp; Councils)</h2>
    <p style="color:var(--ink-muted);margin-top:0;">Registration costs £${PRS_DB_FEE_PER_PROPERTY} per property per year. Each English region has a strict 3-month compliance window before council enforcement begins.</p>
    <input type="search" data-dir-search placeholder="Search city, borough or region (e.g. Birmingham, London, Leeds)..." style="width:100%;max-width:520px;padding:12px 14px;border:1px solid var(--border-strong);border-radius:var(--radius-sm);font-size:0.98rem;margin-bottom:8px;">
    <p data-dir-count style="font-size:0.85rem;color:var(--ink-soft);margin:0 0 18px;">Showing ${councils.length} of ${councils.length} regions &amp; councils</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;">
      ${councils
        .map(
          (c) => `<a class="card" data-dir-card data-search="${esc(c.name + " " + c.region + " " + c.phase)}" href="${url(`/councils/${c.slug}/`)}" style="padding:16px;display:block;">
        <div class="mtd-pill" style="margin-bottom:6px;">${esc(c.phase)}</div>
        <div style="font-weight:700;color:var(--navy);margin-bottom:4px;">${esc(c.name)}</div>
        <div style="font-size:0.84rem;color:var(--ink-muted);">Opens: ${esc(c.openDate)} &bull; Due: <strong>${esc(c.deadline)}</strong></div>
      </a>`
        )
        .join("\n      ")}
    </div>
  </div>
</section>
<section class="section">
  <div class="container">
    <div class="card" style="border-left:4px solid var(--emerald);">
      <div class="mtd-pill" style="margin-bottom:8px;">Free Matching &amp; Checklist</div>
      <h2 style="margin:0 0 6px;">Landlord Specialist Quote &amp; Free PRS Database Checklist</h2>
      <p style="margin:0 0 14px;color:var(--ink-muted);font-size:0.93rem;">Get an instant 2027 compliance checklist or request matched UK landlord insurance &amp; SPV accountant quotes.</p>
      <form data-lead-form data-action="${esc(config.leadFormAction || "")}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;align-items:end;">
        <div class="field" style="margin:0;"><label for="lrEmail">Email address</label><input id="lrEmail" name="email" type="email" required placeholder="you@landlord.co.uk" style="width:100%;padding:10px 12px;border:1px solid var(--border-strong);border-radius:var(--radius-sm);"></div>
        <div class="field" style="margin:0;"><label for="lrSeg">Portfolio size</label><select id="lrSeg" name="segment" style="width:100%;padding:10px 12px;border:1px solid var(--border-strong);border-radius:var(--radius-sm);"><option>1–2 properties (personal)</option><option>3–5 properties</option><option>6+ properties / HMO</option><option>Ltd SPV Landlord</option></select></div>
        <div class="field" style="margin:0;"><label for="lrGoal">What do you need?</label><select id="lrGoal" name="goal" style="width:100%;padding:10px 12px;border:1px solid var(--border-strong);border-radius:var(--radius-sm);"><option>Free PRS Database Checklist</option><option>Matched SPV Accountant Quote</option><option>Landlord Insurance Quote</option></select></div>
        <div><button type="submit" class="btn btn-primary" style="width:100%;">Get Instant Checklist &rarr;</button></div>
      </form>
      <div data-lead-out class="mtd-banner tone-safe" style="display:none;margin:14px 0 0;"></div>
    </div>
  </div>
</section>
<section class="section" style="background:var(--surface-alt);">
  <div class="container">
    <h2>Essential UK Landlord Partners (Insurance, SPV &amp; MTD Software)</h2>
    ${renderAffiliates(["insurance", "spv", "accounting"])}
    ${renderAmazonBooks()}
  </div>
</section>`,
  }),
  { priority: "1.0", changefreq: "weekly" }
);

// 2. Programmatic Council & Region Pages
for (const c of councils) {
  const annualRent = c.avgRent * 12;
  const est = calculateLandlordComparison({
    grossRent: annualRent,
    allowableExpenses: Math.round(annualRent * 0.16),
    mortgageInterest: Math.round(annualRent * 0.32),
    otherIncome: 45000,
    propertyCount: 1,
  });
  registerPage(
    `/councils/${c.slug}/`,
    renderLayout({
      title: `${c.name} Landlord Database Deadline (${c.deadline}) & 2027 Tax | ${config.brand}`,
      description: `Complete ${c.name} (${c.region}) landlord compliance guide: PRS Database opens ${c.openDate}, deadline ${c.deadline}, £65/property fee, selective licensing & 24%/44%/49% property tax estimator.`,
      canonicalPath: `/councils/${c.slug}/`,
      ldBlocks: [
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: `When is the ${c.name} National Landlord Database registration deadline?`,
              acceptedAnswer: {
                "@type": "Answer",
                text: `${c.name} falls in ${c.region} (${c.phase}). Registration opens ${c.openDate} and closes ${c.deadline} (£65 per property per year).`,
              },
            },
            {
              "@type": "Question",
              name: `What is the penalty for failing to register in ${c.name}?`,
              acceptedAnswer: {
                "@type": "Answer",
                text: "Unregistered landlords face local civil penalties up to £7,000, rising to £40,000 for repeated or severe breaches.",
              },
            },
          ],
        },
      ],
      body: `
<section class="hero hero-compact">
  <div class="container">
    <div class="eyebrow">${esc(c.region)} &bull; ${esc(c.phase)}</div>
    <h1>${esc(c.name)} Landlord Compliance &amp; 2027 Tax Guide</h1>
    <p class="lead">PRS Database registration opens <strong>${esc(c.openDate)}</strong> with a hard deadline of <strong>${esc(c.deadline)}</strong> (£${PRS_DB_FEE_PER_PROPERTY}/property/yr). Check your local licensing rules and 2027/28 property tax hike below.</p>
  </div>
</section>
<section class="section">
  <div class="container">
    <div class="kpi-grid" style="grid-template-columns:repeat(auto-fit,minmax(175px,1fr));margin-bottom:24px;">
      <div class="kpi-box"><div class="kpi-label">Window Opens</div><div class="kpi-value">${esc(c.openDate)}</div></div>
      <div class="kpi-box highlight"><div class="kpi-label">Registration Deadline</div><div class="kpi-value">${esc(c.deadline)}</div></div>
      <div class="kpi-box"><div class="kpi-label">Database Fee</div><div class="kpi-value">£${PRS_DB_FEE_PER_PROPERTY}/yr</div><div style="font-size:0.78rem;color:var(--ink-soft);">Per property</div></div>
      <div class="kpi-box"><div class="kpi-label">Max Non-Compliance Fine</div><div class="kpi-value">£7k–£40k</div></div>
    </div>
    <div class="card" style="margin-bottom:24px;">
      <h2 style="margin-top:0;">Local Licensing &amp; Avg. Rental Tax Snapshot</h2>
      <ul>
        <li><strong>Local Licensing Note:</strong> ${esc(c.selectiveLicensing)}.</li>
        <li><strong>Benchmark Local Rent:</strong> ~${fmtGbp(c.avgRent)}/month (~${fmtGbp(annualRent)}/year gross).</li>
        <li><strong>Est. 2027/28 Extra Property Tax (at £45k other income):</strong> <strong>+${fmtGbp(est.extraTax2027)}/yr</strong> from 6 April 2027.</li>
      </ul>
    </div>
    ${renderCalculatorCard({
      rent: annualRent,
      exp: Math.round(annualRent * 0.16),
      mort: Math.round(annualRent * 0.32),
      other: 45000,
      count: 1,
      heading: `${c.name} Property Tax & SPV Calculator`,
    })}
    <div style="margin-top:28px;">
      <h2>Recommended Tools for ${esc(c.name)} Landlords</h2>
      ${renderAffiliates(["insurance", "spv", "accounting"])}
    </div>
  </div>
</section>`,
    }),
    { priority: c.type === "region" ? "0.9" : "0.8", changefreq: "monthly" }
  );
}

// 3. Core Hubs
registerPage(
  "/property-tax-2027/",
  renderLayout({
    title: `UK 2027/28 Property Income Tax Rates (24% / 44% / 49%) Explained | ${config.brand}`,
    description:
      "How the 6 April 2027 property income tax rates (24%, 44%, 49%) and Personal Allowance ordering affect UK landlords, plus calculator.",
    canonicalPath: "/property-tax-2027/",
    ldBlocks: [{ "@context": "https://schema.org", "@type": "Article", headline: "UK 2027/28 Property Income Tax Rates (24%/44%/49%)" }],
    body: `<section class="hero hero-compact"><div class="container"><div class="eyebrow">6 April 2027 Tax Shift</div><h1>UK Property Income Tax: 24% / 44% / 49% Bands</h1><p class="lead">From 6 April 2027, England, Wales &amp; Northern Ireland landlords pay 4 percentage points more on every band of rental profit — and must apply the Personal Allowance to PAYE/pension income first.</p></div></section>
<section class="section"><div class="container">
<div class="card" style="margin-bottom:24px;"><table style="width:100%;border-collapse:collapse;"><thead><tr style="text-align:left;border-bottom:2px solid var(--border);"><th>Tax Band</th><th>2026/27 Rate</th><th>2027/28 Rate</th><th>Change</th></tr></thead><tbody><tr style="border-bottom:1px solid var(--border);"><td>Basic Rate (£12,571–£50,270)</td><td>20%</td><td><strong>24%</strong></td><td>+4%</td></tr><tr style="border-bottom:1px solid var(--border);"><td>Higher Rate (£50,271–£125,140)</td><td>40%</td><td><strong>44%</strong></td><td>+4%</td></tr><tr><td>Additional Rate (£125,140+)</td><td>45%</td><td><strong>49%</strong></td><td>+4%</td></tr></tbody></table></div>
${renderCalculatorCard({ rent: 42000, exp: 7000, mort: 14000, other: 50000, count: 2 })}
<div style="margin-top:24px;">${renderAffiliates(["spv", "pension", "accounting"])}</div>
</div></section>`,
  }),
  { priority: "0.95", changefreq: "weekly" }
);

registerPage(
  "/prs-database/",
  renderLayout({
    title: `England National Landlord Database (PRS) 2026–2027 Rollout Schedule | ${config.brand}`,
    description:
      "Full wave-by-wave rollout dates, £65/property registration fee, document checklist and £7,000–£40,000 penalty rules for England's Private Rented Sector Database.",
    canonicalPath: "/prs-database/",
    ldBlocks: [{ "@context": "https://schema.org", "@type": "Article", headline: "England PRS National Landlord Database 2026-2027 Schedule" }],
    body: `<section class="hero hero-compact"><div class="container"><div class="eyebrow">Rolling Out Dec 2026 – Oct 2027</div><h1>England National Landlord Database (PRS) Schedule</h1><p class="lead">Every private landlord in England must register themselves and each let property within their region's 3-month launch window (£65/property/year).</p></div></section>
<section class="section"><div class="container">
<div class="card" style="margin-bottom:24px;overflow-x:auto;"><table style="width:100%;border-collapse:collapse;"><thead><tr style="text-align:left;border-bottom:2px solid var(--border);"><th>Wave</th><th>Region</th><th>Opens</th><th>Hard Deadline</th></tr></thead><tbody>
${councils.filter((c) => c.type === "region").map((r) => `<tr style="border-bottom:1px solid var(--border);"><td>${esc(r.phase)}</td><td><a href="${url(`/councils/${r.slug}/`)}">${esc(r.name)}</a></td><td>${esc(r.openDate)}</td><td><strong>${esc(r.deadline)}</strong></td></tr>`).join("\n")}
</tbody></table></div>
<div class="card" style="margin-bottom:24px;"><h2 style="margin-top:0;">Required Documents Before Registering</h2><ul><li>Valid Gas Safety Certificate (CP12) &amp; Electrical Safety Report (EICR)</li><li>EPC certificate (minimum compliant rating)</li><li>Landlord buildings/liability insurance policy details</li><li>Local council selective/HMO licence reference (where applicable)</li></ul><a class="btn btn-primary" href="${url("/toolkit/")}">Download Ready-Made Compliance Tracker (£${config.packTier1LaunchPriceGbp})</a></div>
</div></section>`,
  }),
  { priority: "0.95", changefreq: "weekly" }
);

registerPage(
  "/spv-calculator/",
  renderLayout({
    title: `UK Buy-to-Let SPV Ltd vs Personal Name Calculator (2027/28) | ${config.brand}`,
    description:
      "Compare holding rental properties in your personal name (24%/44%/49% + Section 24) vs a UK Limited Company SPV (19%–25% Corporation Tax with full mortgage interest deduction).",
    canonicalPath: "/spv-calculator/",
    ldBlocks: [{ "@context": "https://schema.org", "@type": "WebApplication", name: "UK SPV vs Personal Landlord Tax Calculator", url: `${siteUrl}/spv-calculator/` }],
    body: `<section class="hero hero-compact"><div class="container"><div class="eyebrow">Section 24 &amp; 2027 Rates</div><h1>Personal Name vs Limited Company SPV Calculator</h1><p class="lead">Model whether retaining rental profit inside a UK SPV (SIC 68209) beats the 44%/49% personal property tax rates taking effect on 6 April 2027.</p></div></section>
<section class="section"><div class="container">
${renderCalculatorCard({ rent: 64000, exp: 10000, mort: 28000, other: 60000, count: 4 })}
<div style="margin-top:24px;"><h2>Start or Manage Your UK SPV</h2>${renderAffiliates(["spv", "banking", "accounting"])}</div>
</div></section>`,
  }),
  { priority: "0.9", changefreq: "monthly" }
);

registerPage(
  "/letting-agents/",
  renderLayout({
    title: `White-Label 2027 Landlord Compliance Pack for Letting Agents | ${config.brand}`,
    description:
      "Unlimited-landlord white-label Excel trackers, PRS Database audit checklists & 5 ready-to-send landlord email templates for UK letting agents and property managers.",
    canonicalPath: "/letting-agents/",
    ldBlocks: [{
      "@context": "https://schema.org",
      "@type": "Product",
      name: config.packTier3Name,
      description: "Unlimited-landlord white-label Excel trackers, PRS Database audit checklists & 5 ready-to-send landlord email templates for UK letting agents and property managers.",
      image: [`${siteUrl}/assets/og-product.png`],
      sku: "LLREADY-AGENT-PACK",
      brand: { "@type": "Brand", name: config.brand },
      offers: buildDigitalOffer({
        name: config.packTier3Name,
        price: config.packTier3LaunchPriceGbp,
        url: config.packTier3CheckoutUrl || config.payhipStoreUrl,
        sku: "LLREADY-AGENT-PACK",
        country: "GB",
      }),
    }],
    body: `<section class="hero hero-compact"><div class="container"><div class="eyebrow">B2B Unlimited-Client Licence</div><h1>White-Label 2027 Compliance Pack for Letting Agents</h1><p class="lead">Retain every managed landlord through the England PRS Database launch and April 2027 MTD/tax overhaul — rebrand our Excel trackers, checklists &amp; client emails in minutes.</p><div class="btn-row"><a class="btn btn-primary" href="${esc(config.packTier3CheckoutUrl)}" target="_blank" rel="noopener">Buy Practice Licence — £${config.packTier3LaunchPriceGbp} (RRP £${config.packTier3PriceGbp})</a></div></div></section>
<section class="section"><div class="container"><div class="two-col"><div class="card"><h3 style="margin-top:0;">Unbranded Workbooks</h3><ul><li>Client PRS Database &amp; Cert Renewal Tracker (.xlsx)</li><li>Client Landlord SA105 &amp; 2027 Tax Planner (.xlsx)</li><li>Client Personal vs SPV Comparison Model (.xlsx)</li></ul></div><div class="card"><h3 style="margin-top:0;">Done-for-You Comms</h3><ul><li>5 ready-to-send landlord warning emails (Markdown/TXT)</li><li>Rebrandable HTML/PDF Compliance Checklist</li><li>Unlimited-client agency licence (.txt)</li></ul></div></div></div></section>`,
  }),
  { priority: "0.9", changefreq: "monthly" }
);

registerPage(
  "/audit/",
  renderLayout({
    title: `Free UK Landlord 2027 Compliance Audit & PDF Report | ${config.brand}`,
    description:
      "Run a 2-minute 10-point UK landlord diagnostic covering England PRS Database fines (£7k–£40k), Gas Safe, EICR, HMO licensing, MTD 2027 & 24%/44%/49% property tax. Print as PDF.",
    canonicalPath: "/audit/",
    ldBlocks: [
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "LandlordReady UK 2027 Diagnostic PDF Audit",
        url: `${siteUrl}/audit/`,
        applicationCategory: "FinanceApplication",
        offers: { "@type": "Offer", price: "0", priceCurrency: "GBP" },
      },
    ],
    body: `<style>
@media print {
  header.site-header, footer.site-footer, .no-print { display: none !important; }
  body { background: #fff !important; }
  .section { padding: 0 !important; }
  .audit-report-sheet { border: none !important; box-shadow: none !important; padding: 0 !important; }
}
.audit-q { border-bottom: 1px solid var(--border); padding: 14px 0; }
.audit-q:last-child { border-bottom: none; }
.audit-opts { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 8px; font-size: 0.9rem; }
.audit-opts label { display: flex; align-items: center; gap: 5px; cursor: pointer; }
</style>
<section class="hero hero-compact no-print"><div class="container">
  <div class="eyebrow">Instant Diagnostic &bull; Print-Ready A4 PDF &bull; Zero Data Stored</div>
  <h1>UK Landlord 2027 Compliance &amp; Tax Audit</h1>
  <p class="lead">Check your portfolio across 10 statutory risks — PRS Database, Gas Safe, EICR, deposits, MTD April 2027, and 24%/44%/49% tax — and download a printable Executive PDF Action Plan.</p>
</div></section>
<section class="section"><div class="container" data-landlord-audit>
  <form class="card no-print" data-audit-form style="margin-bottom:24px;">
    <h2 style="margin-top:0;">1. Portfolio Profile</h2>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-bottom:14px;">
      <div class="field"><label for="laOwner">Landlord / Portfolio Name</label><input id="laOwner" name="owner" type="text" placeholder="Smith Properties" style="width:100%;padding:10px;border:1px solid var(--border-strong);border-radius:var(--radius-sm);"></div>
      <div class="field"><label for="laCount">Number of England Properties</label><input id="laCount" name="propCount" type="number" min="1" max="200" value="2" style="width:100%;padding:10px;border:1px solid var(--border-strong);border-radius:var(--radius-sm);"></div>
      <div class="field"><label for="laRent">Annual Gross Rent (£)</label><input id="laRent" name="grossRent" type="number" step="1000" value="36000" style="width:100%;padding:10px;border:1px solid var(--border-strong);border-radius:var(--radius-sm);"></div>
    </div>

    <h2 style="margin:10px 0 6px;">2. 10-Point Compliance &amp; Tax Check</h2>
    ${[
      ["q1_prs_db", "1. England PRS Landlord Database Registration", "Property details, safety cert dates, and contact records organised for the mandatory 2027 PRS Database (£65/unit)?"],
      ["q2_gas_cp12", "2. Gas Safety Certificate (CP12)", "Valid annual Gas Safe CP12 issued within last 12 months and copies served to tenants?"],
      ["q3_eicr", "3. Electrical Installation Condition Report (EICR)", "Satisfactory EICR (<5 yrs old) with any C1/C2/FI remedial works signed off within 28 days?"],
      ["q4_epc", "4. EPC Rating & Minimum Efficiency Plan", "In-date EPC (10 yrs), Band E minimum, with plan budgeted for future Band C rules?"],
      ["q5_alarms", "5. Smoke & Carbon Monoxide Alarms", "Compliant smoke alarms on every storey, CO alarms in fixed-combustion rooms & start-of-tenancy test logs?"],
      ["q6_deposit", "6. Deposit Protection & Prescribed Information", "Every deposit protected (DPS/TDS/MyDeposits) and Prescribed Info served within 30 days?"],
      ["q7_rtr", "7. Right to Rent & Onboarding Docs", "Dated Right to Rent checks, signed tenancy agreements & How to Rent guide stored per tenancy?"],
      ["q8_hmo", "8. HMO / Selective Licensing Check", "Confirmed whether any unit requires local council HMO, Additional, or Selective Licensing?"],
      ["q9_mtd", "9. HMRC MTD April 2027 Digital Records", "If gross rent (+ sole trader) >£30k (£50k now), SA105 records already tracked digitally for quarterly updates?"],
      ["q10_spv", "10. April 2027 Property Tax (24%/44%/49%) & SPV Review", "Modelled the +4% property tax hike (24%/44%/49% vs 20%/40%/45%) from 6 Apr 2027 and compared personal ownership vs UK SPV Ltd?"],
    ].map(([id, title, desc], idx) => `<div class="audit-q">
      <strong>${esc(title)}</strong>
      <p style="margin:3px 0 0;font-size:0.86rem;color:var(--ink-muted);">${esc(desc)}</p>
      <div class="audit-opts">
        <label><input type="radio" name="${id}" value="yes"${idx === 1 || idx === 5 ? " checked" : ""}> Yes</label>
        <label><input type="radio" name="${id}" value="partial"${idx === 2 || idx === 3 || idx === 8 ? " checked" : ""}> Partial</label>
        <label><input type="radio" name="${id}" value="no"${[0, 4, 6, 7, 9].includes(idx) ? " checked" : ""}> No / Unsure</label>
        <label><input type="radio" name="${id}" value="na"> N/A</label>
      </div>
    </div>`).join("\n    ")}

    <div class="btn-row" style="margin-top:18px;">
      <button type="button" class="btn btn-primary" data-audit-print>Download / Print Personalized Audit PDF &rarr;</button>
      <a class="btn btn-secondary" href="${esc(config.packTier1CheckoutUrl)}" target="_blank" rel="noopener">Get 2027 Compliance Pack (£${config.packTier1LaunchPriceGbp})</a>
    </div>
  </form>

  <div data-audit-results></div>

  <div class="card no-print" style="margin-top:24px;background:linear-gradient(135deg,#0f172a,#1e293b);color:#fff;">
    <div class="eyebrow" style="margin-bottom:8px;">Fix Every Gap Before Regional Enforcement Hits</div>
    <h2 style="color:#fff;margin-top:0;">Ready-to-Use PRS Trackers, SA105 Tax Planners &amp; SPV Models</h2>
    <p style="color:#cbd5e1;max-width:68ch;">Replace scattered spreadsheets and avoid £7k–£40k council fines with our audited Excel workbooks, renewal trackers, and 2027 .ics deadline calendar.</p>
    <div class="btn-row">
      <a class="btn btn-primary" href="${esc(config.packTier1CheckoutUrl)}" target="_blank" rel="noopener">Tier 1 Pack &mdash; £${config.packTier1LaunchPriceGbp}</a>
      <a class="btn btn-secondary" href="${esc(config.packTier2CheckoutUrl)}" target="_blank" rel="noopener">Portfolio &amp; SPV Suite &mdash; £${config.packTier2LaunchPriceGbp}</a>
      <a class="btn btn-secondary" href="${esc(config.packTier3CheckoutUrl)}" target="_blank" rel="noopener">Letting Agent White-Label &mdash; £${config.packTier3LaunchPriceGbp}</a>
    </div>
  </div>
</div></section>
<script type="module" src="${asset("assets/audit.js")}"></script>`,
  }),
  { priority: "0.95", changefreq: "weekly" }
);

registerPage(
  "/toolkit/",
  renderLayout({
    title: `LandlordReady UK Digital Toolkits & Compliance Packs (2026–2027) | ${config.brand}`,
    description:
      "Formula-driven Excel trackers, SPV calculators, PRS Database checklists & .ics deadline calendars. One-off download, zero subscriptions.",
    canonicalPath: "/toolkit/",
    ldBlocks: [{ "@context": "https://schema.org", "@type": "OfferCatalog", name: "LandlordReady UK Digital Packs" }],
    body: `<section class="hero hero-compact"><div class="container"><div class="eyebrow">One-Off Download &bull; Zero Subscriptions</div><h1>LandlordReady UK Compliance Packs &amp; Bundles</h1><p class="lead">Replace messy spreadsheets and last-minute fines with audited Excel models, certification trackers, and ready-to-import 2027 calendar reminders.</p></div></section>
<section class="section"><div class="container"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:20px;">
<div class="card"><div class="mtd-pill">Tier 1 &bull; Individual Landlords</div><h2>£${config.packTier1LaunchPriceGbp} <span style="font-size:0.9rem;color:var(--ink-soft);text-decoration:line-through;">£${config.packTier1PriceGbp}</span></h2><h3>${esc(config.packTier1Name)}</h3><ul><li>PRS Database &amp; Certificate Tracker (.xlsx)</li><li>2026/27 vs 2027/28 Property Tax Planner (.xlsx)</li><li>2027 Compliance Checklist Guide (HTML/PDF)</li><li>UK Landlord 2027 Deadlines (.ics)</li></ul><a class="btn btn-primary" href="${esc(config.packTier1CheckoutUrl)}" target="_blank" rel="noopener">Get Tier 1 Pack &rarr;</a></div>
<div class="card" style="border:2px solid var(--emerald);"><div class="mtd-pill">Tier 2 &bull; Most Popular</div><h2>£${config.packTier2LaunchPriceGbp} <span style="font-size:0.9rem;color:var(--ink-soft);text-decoration:line-through;">£${config.packTier2PriceGbp}</span></h2><h3>${esc(config.packTier2Name)}</h3><ul><li>Everything in Tier 1</li><li>Multi-Property Portfolio &amp; Yield Tracker (.xlsx)</li><li>Personal vs Ltd SPV 5-Year Modeller (.xlsx)</li><li>MTD ITSA Quarterly Cashflow Log (.xlsx)</li></ul><a class="btn btn-primary" href="${esc(config.packTier2CheckoutUrl)}" target="_blank" rel="noopener">Get Tier 2 Suite &rarr;</a></div>
<div class="card"><div class="mtd-pill">Tier 3 &bull; Letting Agents &amp; Advisors</div><h2>£${config.packTier3LaunchPriceGbp} <span style="font-size:0.9rem;color:var(--ink-soft);text-decoration:line-through;">£${config.packTier3PriceGbp}</span></h2><h3>${esc(config.packTier3Name)}</h3><ul><li>Unlimited-client white-label licence</li><li>3 unbranded agency Excel templates</li><li>5 landlord outreach email templates</li><li>Rebrandable PDF compliance checklist</li></ul><a class="btn btn-secondary" href="${esc(config.packTier3CheckoutUrl)}" target="_blank" rel="noopener">Get Agency Licence &rarr;</a></div>
</div>${renderAmazonBooks()}</div></section>`,
  }),
  { priority: "0.95", changefreq: "weekly" }
);

registerPage(
  "/embed/",
  renderLayout({
    title: `Free Embeddable UK Landlord 2027 Tax Widget | ${config.brand}`,
    description:
      "Embed our free, zero-cookie 2027/28 property tax hike & PRS fee widget on your landlord blog, letting agent site, or property forum.",
    canonicalPath: "/embed/",
    ldBlocks: [{ "@context": "https://schema.org", "@type": "WebPage", name: "Free Embeddable Landlord 2027 Widget" }],
    body: `<section class="hero hero-compact"><div class="container"><div class="eyebrow">Free Utility &bull; Zero Cookies</div><h1>Embed the UK Landlord 2027 Tax Widget</h1><p class="lead">Copy-paste this iframe snippet onto WordPress, Webflow, Squarespace, or any HTML site.</p></div></section>
<section class="section"><div class="container"><div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><h2 style="margin:0;">Embed Code</h2><button type="button" class="btn btn-primary btn-sm" data-copy-target="embedCode">Copy Snippet</button></div>
<pre class="code-box" id="embedCode">&lt;iframe src="${esc(siteUrl)}/embed/widget/" width="100%" height="360" style="border:1px solid #cbd5e1;border-radius:12px;" title="UK Landlord 2027 Tax Checker" loading="lazy"&gt;&lt;/iframe&gt;&lt;p style="font-size:12px;color:#64748b;margin:4px 0 0;"&gt;Powered by &lt;a href="${esc(siteUrl)}/" target="_blank" rel="noopener"&gt;LandlordReady UK&lt;/a&gt;&lt;/p&gt;</pre></div></div></section>`,
  }),
  { priority: "0.7", changefreq: "monthly" }
);

writeOut(
  "embed/widget/index.html",
  `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>UK Landlord 2027 Mini Checker</title><meta name="description" content="Embeddable UK landlord 2027 property tax checker widget."><link rel="stylesheet" href="${asset("assets/styles.css")}"><script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "WebApplication", name: "Landlord 2027 Mini Widget" })}</script></head><body style="background:#fff;padding:12px;"><div class="card" data-landlord-calc style="box-shadow:none;padding:14px;"><h2 style="margin:0 0 8px;font-size:1.05rem;">2027 Property Tax Hike Checker</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><div class="field" style="margin:0;"><label for="wRent">Annual Rent</label><div class="input-wrap"><span class="input-prefix">£</span><input id="wRent" type="number" data-field="grossRent" value="30000"></div></div><div class="field" style="margin:0;"><label for="wOther">Other Income</label><div class="input-wrap"><span class="input-prefix">£</span><input id="wOther" type="number" data-field="otherIncome" value="45000"></div></div></div><div data-out="mtdBanner" class="mtd-banner tone-warning" style="margin:10px 0;"></div><div style="font-size:0.84rem;display:flex;justify-content:space-between;"><span>Extra Tax: <strong data-out="extraTax2027">£0</strong></span><a href="${esc(siteUrl)}/" target="_blank" rel="noopener">Full Checker &rarr;</a></div></div><script type="module" src="${asset("assets/calculator.js")}"></script></body></html>`
);
sitemapEntries.push({ loc: `${siteUrl}/embed/widget/`, lastmod: config.lastUpdated, changefreq: "monthly", priority: "0.4" });

registerPage(
  "/partners/",
  renderLayout({
    title: `Partners, Direct Sponsorships & 40% Affiliates | ${config.brand}`,
    description:
      "Partner with LandlordReady UK: sponsor England PRS Database & 2027 property tax pages, license our letting agent white-label pack, or earn 40% Payhip affiliate commissions.",
    canonicalPath: "/partners/",
    ldBlocks: [{ "@context": "https://schema.org", "@type": "WebPage", name: "LandlordReady UK Partners & Sponsorships", url: `${siteUrl}/partners/` }],
    body: `<section class="hero hero-compact"><div class="container"><div class="eyebrow">Direct B2B Sponsorships &bull; White-Label &bull; 40% Affiliate</div><h1>Partner With ${esc(config.brand)}</h1><p class="lead">Reach UK residential, HMO, and SPV landlords actively preparing for the England PRS Database and 2027/28 24%/44%/49% property tax changes.</p></div></section>
<section class="section"><div class="container"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px;">
<div class="card"><h3>Direct B2B Sponsorships</h3><p>Place your landlord insurance, SPV accountancy, or mortgage broker offer directly across all ${councils.length} council &amp; region compliance pages.</p><p style="font-weight:700;color:var(--navy);">From £499/mo &bull; Direct invoice</p>${config.contactEmail ? `<a class="btn btn-primary btn-sm" href="mailto:${esc(config.contactEmail)}?subject=LandlordReady%20UK%20Sponsorship">Enquire Now &rarr;</a>` : `<a class="btn btn-secondary btn-sm" href="${url("/toolkit/")}">View Live Packs &rarr;</a>`}</div>
<div class="card"><h3>Letting Agent White-Label</h3><p>Send unbranded PRS Database checklists and 2027 tax planners to unlimited landlord clients under your agency logo.</p><p style="font-weight:700;color:var(--navy);">£${config.packTier3LaunchPriceGbp} one-off &bull; Unlimited clients</p><a class="btn btn-secondary btn-sm" href="${url("/letting-agents/")}">View Agency Pack &rarr;</a></div>
<div class="card"><h3>40% Payhip Affiliate Program</h3><p>Share LandlordReady UK packs (£${config.packTier1LaunchPriceGbp}–£${config.packTier3LaunchPriceGbp}) with your property YouTube, newsletter, or landlord group and earn 40% per sale.</p><p style="font-weight:700;color:var(--navy);">£0 to join &bull; Monthly payouts</p><a class="btn btn-primary btn-sm" href="${esc(config.payhipAffiliateUrl || config.payhipStoreUrl)}" target="_blank" rel="noopener">Open Payhip Store &rarr;</a></div>
</div></div></section>`,
  }),
  { priority: "0.6", changefreq: "monthly" }
);

// sitemap, robots, IndexNow key
writeOut(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries
    .map((e) => `  <url><loc>${esc(e.loc)}</loc><lastmod>${e.lastmod}</lastmod><changefreq>${e.changefreq}</changefreq><priority>${e.priority}</priority></url>`)
    .join("\n")}\n</urlset>\n`
);
const { llmsTxt, llmsFullTxt } = buildGeoFiles({
  config,
  siteUrl,
  summary: "Free UK landlord calculator for the 6 April 2027 24%/44%/49% property tax bands, Section 24 vs Ltd SPV comparisons, and England National Landlord Database regional deadlines.",
  facts: [
    "From 6 April 2027, UK property income tax rates rise +4 percentage points to 24% (basic), 44% (higher), and 49% (additional).",
    `Indicative England PRS Database registration fee modeled: £${PRS_DB_FEE_PER_PROPERTY} per property.`,
    "Non-registration carries £7,000–£40,000 civil penalty exposure under Renters' Rights enforcement.",
  ],
  tablesMd: [
    "## Personal vs 2027/28 Tax Drag Benchmark (£36k Rent, £6k Exp, £12k Finance)",
    "| Pre-Tax Salary | 2026/27 Tax | 2027/28 Tax (+4%) | Extra Tax |",
    "| :--- | :--- | :--- | :--- |",
    ...[30000, 50000, 80000].map((sal) => {
      const c = calculateLandlordComparison({ grossRent: 36000, allowableExpenses: 6000, mortgageInterest: 12000, otherIncome: sal });
      return `| £${sal.toLocaleString("en-GB")} | £${Math.round(c.tax2026 || 0).toLocaleString("en-GB")} | £${Math.round(c.tax2027 || 0).toLocaleString("en-GB")} | £${Math.round(c.extraTax2027 || 0).toLocaleString("en-GB")} |`;
    }),
  ].join("\n"),
  sections: [
    {
      heading: "Core Hubs",
      items: [
        { label: "2027 Property Tax Calculator", url: `${siteUrl}/`, desc: "24%/44%/49% band comparison & PRS fee estimator." },
        { label: "Free 10-Point Landlord PDF Audit", url: `${siteUrl}/audit/`, desc: "Printable A4 compliance readiness report." },
        { label: "SPV vs Personal Calculator", url: `${siteUrl}/spv-calculator/`, desc: "Compare Ltd SPV Corporation Tax vs personal Section 24." },
        { label: "PRS Database Deadlines", url: `${siteUrl}/prs-database/`, desc: `Regional overview covering ${councils.length} councils and regions.` },
      ],
    },
  ],
});
writeOut("llms.txt", llmsTxt);
writeOut("llms-full.txt", llmsFullTxt);
writeOut("robots.txt", `User-agent: *\nAllow: /\nAllow: ${basePath}/llms.txt\nAllow: ${basePath}/llms-full.txt\n\nSitemap: ${siteUrl}/sitemap.xml\n`);
if (config.indexNowKey) writeOut(`${config.indexNowKey}.txt`, `${config.indexNowKey}\n`);

console.log(`Built ${sitemapEntries.length} pages + sitemap.xml + robots.txt + .ics into dist/.`);
