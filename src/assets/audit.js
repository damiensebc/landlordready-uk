/**
 * LandlordReady UK — Interactive 10-Question 2027 Compliance & Tax Diagnostic Audit
 * + Print-Ready Executive PDF Report (100% client-side, £0 server cost).
 */

const QUESTIONS = [
  {
    id: "q1_prs_db",
    label: "England PRS Landlord Database Registration",
    ref: "£65/property • Fines £7k–£40k",
    prompt: "Are your property details, safety cert dates, and contact records organised for the mandatory 2027 England PRS Landlord Database?",
    weight: 14,
    critical: true,
    remediation: "Prepare a central PRS Database tracker sheet with exact address, EPC, CP12, and EICR expiry dates — missing your regional wave risks £7,000–£40,000 penalties.",
  },
  {
    id: "q2_gas_cp12",
    label: "Gas Safety Certificate (CP12)",
    ref: "Annual Statutory",
    prompt: "Does every gas-supplied property have a current Gas Safe CP12 certificate issued within the last 12 months and provided to tenants?",
    weight: 12,
    critical: true,
    remediation: "Book a Gas Safe engineer immediately for any overdue unit and log the certificate issue date + tenant service confirmation.",
  },
  {
    id: "q3_eicr",
    label: "Electrical Installation Condition Report (EICR)",
    ref: "Every 5 Years",
    prompt: "Do all properties hold a valid satisfactory EICR (<5 years old) with any C1/C2/FI remedial actions signed off within 28 days?",
    weight: 12,
    critical: true,
    remediation: "Schedule a 5-year EICR inspection and keep written contractor sign-off for any remedial works.",
  },
  {
    id: "q4_epc",
    label: "EPC Rating & Minimum Efficiency Plan",
    ref: "Band E min / Band C target",
    prompt: "Are all EPC certificates in date (10 years), at Band E or above, and budgeted for future Band C upgrades where required?",
    weight: 8,
    critical: false,
    remediation: "Check expiry dates on gov.uk and obtain upgrade cost quotes ahead of tightening minimum energy efficiency standards.",
  },
  {
    id: "q5_alarms",
    label: "Smoke & Carbon Monoxide Alarms",
    ref: "Smoke/CO Regs",
    prompt: "Are smoke alarms on every storey, CO alarms in rooms with fixed combustion appliances, and start-of-tenancy test logs recorded?",
    weight: 8,
    critical: false,
    remediation: "Fit compliant alarms and log start-of-tenancy test dates (plus weekly tests if managing an HMO).",
  },
  {
    id: "q6_deposit",
    label: "Deposit Protection & Prescribed Information",
    ref: "Within 30 Days",
    prompt: "Are all tenant deposits protected in a government-approved scheme (DPS/TDS/MyDeposits) with Prescribed Information served within 30 days?",
    weight: 10,
    critical: true,
    remediation: "Verify scheme certificate IDs and proof of service — breaches trigger 1×–3× deposit penalties.",
  },
  {
    id: "q7_rtr",
    label: "Right to Rent & Onboarding Docs",
    ref: "Home Office / Compliance",
    prompt: "Have you stored dated Right to Rent checks, signed tenancy agreements, and How to Rent / statutory notices for every tenant?",
    weight: 8,
    critical: false,
    remediation: "Backfill missing onboarding evidence into one encrypted digital folder per property.",
  },
  {
    id: "q8_hmo",
    label: "HMO / Selective Licensing Check",
    ref: "Local Council Rules",
    prompt: "Have you confirmed whether any property falls inside a local council HMO, Additional, or Selective Licensing zone (with active licence)?",
    weight: 8,
    critical: false,
    remediation: "Check your local council licensing map — unlicensed properties risk Rent Repayment Orders and up to £30,000+ fines.",
  },
  {
    id: "q9_mtd",
    label: "HMRC MTD April 2027 Digital Records",
    ref: "£30k+ Gross Rent",
    prompt: "If gross rental (+ sole trader) turnover exceeds £30k (or £50k now), are your SA105 records already tracked digitally for quarterly MTD updates?",
    weight: 10,
    critical: false,
    remediation: "Move receipts and rent ledgers into an SA105-aligned MTD spreadsheet or compatible software (e.g. Hammock/FreeAgent) before Q1 due 7 Aug 2027.",
  },
  {
    id: "q10_spv",
    label: "April 2027 Property Tax (24%/44%/49%) & SPV Review",
    ref: "6 April 2027 Tax Shift",
    prompt: "Have you modelled the 6 April 2027 +2% property tax band hike (24%/44%/49%) and compared personal ownership vs a UK SPV Ltd?",
    weight: 10,
    critical: false,
    remediation: "Run the Personal vs SPV 5-year projection before 6 April 2027 to quantify the +4% property tax rate shift and Section 24 impact.",
  },
];

const fmtGbp = (n) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0,
  }).format(Number(n) || 0);

function esc(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function initLandlordAudit(root) {
  const form = root.querySelector("[data-audit-form]");
  const resultsWrap = root.querySelector("[data-audit-results]");
  const printBtn = root.querySelector("[data-audit-print]");
  if (!form || !resultsWrap) return;

  function render() {
    const owner = (form.querySelector('[name="owner"]')?.value || "Your Portfolio").trim() || "Your Portfolio";
    const propCount = Math.max(1, Math.floor(Number(form.querySelector('[name="propCount"]')?.value) || 1));
    const grossRent = Math.max(0, Number(form.querySelector('[name="grossRent"]')?.value) || 0);

    let score = 0;
    let totalWeight = 0;
    const gaps = [];
    const passed = [];
    let criticalCount = 0;

    for (const q of QUESTIONS) {
      totalWeight += q.weight;
      const val = form.querySelector(`[name="${q.id}"]:checked`)?.value || "no";
      if (val === "yes") {
        score += q.weight;
        passed.push(q);
      } else if (val === "partial") {
        score += q.weight * 0.5;
        gaps.push({ ...q, status: "Partial", pointsLost: q.weight * 0.5, severity: q.critical ? "HIGH" : "MEDIUM" });
      } else if (val === "na") {
        score += q.weight;
        passed.push({ ...q, na: true });
      } else {
        if (q.critical) criticalCount += 1;
        gaps.push({ ...q, status: "Missing", pointsLost: q.weight, severity: q.critical ? "CRITICAL" : "HIGH" });
      }
    }

    const pct = Math.round((score / totalWeight) * 100);
    gaps.sort((a, b) => (b.critical ? 10 : 0) + b.pointsLost - ((a.critical ? 10 : 0) + a.pointsLost));

    const prsFeeBudget = propCount * 65;
    const extraTaxEst2027 = Math.round(grossRent * 0.72 * 0.04); // indicative +4% band shift (24/44/49% vs 20/40/45%) on ~72% net margin
    const fineLow = criticalCount >= 2 ? 14000 : criticalCount === 1 ? 7000 : gaps.length > 0 ? 2500 : 0;
    const fineHigh = criticalCount >= 1 ? 40000 : gaps.length > 0 ? 7000 : 0;
    const fineText = fineHigh > 0 ? `${fmtGbp(fineLow)}–${fmtGbp(fineHigh)}` : "£0 (Low Risk)";

    let band = "Compliance Ready";
    let tone = "tone-safe";
    if (criticalCount >= 1 || pct < 45) {
      band = "High Fine Exposure";
      tone = "tone-urgent";
    } else if (pct < 75) {
      band = "Action Required Before 2027";
      tone = "tone-warning";
    } else if (pct < 92) {
      band = "Minor Gaps to Close";
      tone = "tone-info";
    }

    const today = new Date().toISOString().slice(0, 10);
    const gapsHtml =
      gaps.length === 0
        ? `<div class="mtd-banner tone-safe" style="margin:12px 0;"><strong>No compliance gaps flagged!</strong> Keep certificate expiry reminders active inside your tracker and calendar.</div>`
        : `<div style="display:grid;gap:10px;margin:12px 0;">
            ${gaps
              .map(
                (g, i) => `
              <div style="border:1px solid #cbd5e1;border-left:4px solid ${g.severity === "CRITICAL" ? "#dc2626" : g.severity === "HIGH" ? "#d97706" : "#059669"};border-radius:8px;padding:12px;background:#fff;">
                <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                  <strong>${i + 1}. ${esc(g.label)} (${esc(g.ref)})</strong>
                  <span style="font-size:0.75rem;font-weight:700;padding:2px 8px;border-radius:999px;background:${g.severity === "CRITICAL" ? "#fee2e2;color:#991b1b" : g.severity === "HIGH" ? "#fef3c7;color:#92400e" : "#d1fae5;color:#065f46"};">${esc(g.severity)} &bull; ${esc(g.status)}</span>
                </div>
                <p style="margin:0;font-size:0.88rem;color:#334155;">${esc(g.remediation)}</p>
              </div>`
              )
              .join("")}
          </div>`;

    resultsWrap.innerHTML = `
      <div class="card audit-report-sheet" style="border-top:5px solid #0f172a;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;border-bottom:1px solid #e2e8f0;padding-bottom:14px;margin-bottom:16px;">
          <div>
            <div style="font-size:0.75rem;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#059669;">LandlordReady UK Executive Diagnostic Report</div>
            <h2 style="margin:4px 0 4px;">2027 Compliance &amp; Tax Audit: ${esc(owner)}</h2>
            <div style="font-size:0.82rem;color:#64748b;">${propCount} property(ies) &bull; Generated locally on ${esc(today)} &bull; Zero server data stored</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:2.2rem;font-weight:800;line-height:1;color:#0f172a;">${pct}<span style="font-size:1rem;color:#64748b;">/100</span></div>
            <div style="font-size:0.78rem;font-weight:700;color:#475569;margin-top:4px;">${esc(band)}</div>
          </div>
        </div>

        <div class="mtd-banner ${tone}" style="margin-bottom:16px;">
          <strong>Overall Status: ${esc(band)}</strong> &mdash; ${gaps.length} gap(s) flagged (${passed.length}/10 checks confirmed or N/A).
        </div>

        <div class="kpi-grid" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr));margin-bottom:18px;">
          <div class="kpi-box"><div class="kpi-label">PRS DB Budget (£65/unit)</div><div class="kpi-value">${fmtGbp(prsFeeBudget)}</div><div style="font-size:0.75rem;color:#64748b;">${propCount} property(ies)</div></div>
          <div class="kpi-box highlight"><div class="kpi-label">Est. Fine Exposure</div><div class="kpi-value" style="font-size:1.25rem;">${esc(fineText)}</div><div style="font-size:0.75rem;color:#64748b;">${criticalCount} critical gap(s)</div></div>
          <div class="kpi-box"><div class="kpi-label">Indicative +4% Tax Drag</div><div class="kpi-value">${fmtGbp(extraTaxEst2027)}/yr</div><div style="font-size:0.75rem;color:#64748b;">From 6 Apr 2027</div></div>
        </div>

        <h3 style="margin:18px 0 8px;">Prioritised Landlord Action Plan</h3>
        ${gapsHtml}

        <div style="margin-top:18px;padding-top:14px;border-top:1px dashed #cbd5e1;font-size:0.78rem;color:#64748b;">
          <strong>Disclaimer:</strong> Informational self-assessment based on published UK guidance for 2026–2027. Not legal or regulated tax advice. Always verify certificates and council licensing rules directly.
        </div>
      </div>`;
  }

  form.addEventListener("change", render);
  form.addEventListener("input", render);
  if (printBtn) {
    printBtn.addEventListener("click", () => {
      render();
      window.print();
    });
  }
  render();
}

document.querySelectorAll("[data-landlord-audit]").forEach(initLandlordAudit);
