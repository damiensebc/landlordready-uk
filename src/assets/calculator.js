import { calculateLandlordComparison } from "./landlordTaxEngine.mjs";

const fmtGbp = (val) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);

const fmtGbpExact = (val) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(val) || 0);

function esc(str) {
  return String(str).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function initLandlordCalc(root) {
  const getField = (name) => root.querySelector(`[data-field="${name}"]`);
  const setOut = (name, val) => {
    const el = root.querySelector(`[data-out="${name}"]`);
    if (el) el.textContent = val;
  };

  const rentEl = getField("grossRent");
  const expEl = getField("allowableExpenses");
  const mortEl = getField("mortgageInterest");
  const otherEl = getField("otherIncome");
  const countEl = getField("propertyCount");
  const allowEl = getField("usePropertyAllowance");

  function render() {
    const res = calculateLandlordComparison({
      grossRent: Number(rentEl?.value || 0),
      allowableExpenses: Number(expEl?.value || 0),
      mortgageInterest: Number(mortEl?.value || 0),
      otherIncome: Number(otherEl?.value || 0),
      propertyCount: Number(countEl?.value || 1),
      usePropertyAllowance: Boolean(allowEl?.checked),
    });

    setOut("tax2026", fmtGbpExact(res.tax2026));
    setOut("tax2027", fmtGbpExact(res.tax2027));
    setOut("extraTax2027", fmtGbpExact(res.extraTax2027));
    setOut("sec24Credit", fmtGbpExact(res.sec24Credit));
    setOut("spvCorpTax", fmtGbpExact(res.spv.corpTax));
    setOut("spvBand", res.spv.band);
    setOut("spvProfit", fmtGbpExact(res.spv.profit));
    setOut("spvSaving", fmtGbpExact(Math.max(0, res.spv.savingVs2027Retained)));
    setOut("prsFee", fmtGbp(res.prsAnnualFee));
    setOut("net2027", fmtGbpExact(res.netPersonal2027));

    const banner = root.querySelector('[data-out="mtdBanner"]');
    if (banner) {
      banner.className = `mtd-banner tone-${res.mtdPhase.tone}`;
      banner.innerHTML = `<div class="mtd-pill">${escapeBanner(res.mtdPhase.badge)}</div><p>${escapeBanner(res.mtdPhase.hint)}</p><p class="mtd-action">Estimated 2027/28 Tax Hike: <strong>+${fmtGbpExact(res.extraTax2027)}/yr</strong> &bull; PRS Database Fee: <strong>${fmtGbp(res.prsAnnualFee)}/yr</strong></p>`;
    }

    const spvBanner = root.querySelector('[data-out="spvBanner"]');
    if (spvBanner) {
      const save = res.spv.savingVs2027Retained;
      spvBanner.className = `mtd-banner tone-${save > 1000 ? "safe" : "info"}`;
      spvBanner.innerHTML =
        save > 1000
          ? `<div class="mtd-pill">Ltd SPV Advantage (Retained)</div><p>Retaining profits inside a UK Ltd SPV saves <strong>${fmtGbpExact(save)}/yr</strong> vs 2027/28 personal tax (before personal dividend extraction).</p>`
          : `<div class="mtd-pill">Review Incorporation Costs</div><p>Personal vs Ltd SPV retained difference is <strong>${fmtGbpExact(save)}/yr</strong>. Factor in SDLT, remortgage &amp; accountancy fees before incorporating.</p>`;
    }
  }

  function escapeBanner(s) {
    return esc(s);
  }

  [rentEl, expEl, mortEl, otherEl, countEl, allowEl].forEach((el) => {
    if (!el) return;
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  });

  root.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = JSON.parse(btn.dataset.preset || "{}");
      if (rentEl && "rent" in p) rentEl.value = String(p.rent);
      if (expEl && "exp" in p) expEl.value = String(p.exp);
      if (mortEl && "mort" in p) mortEl.value = String(p.mort);
      if (otherEl && "other" in p) otherEl.value = String(p.other);
      if (countEl && "count" in p) countEl.value = String(p.count);
      render();
    });
  });

  render();
}

function initCouncilFilter() {
  const input = document.querySelector("[data-dir-search]");
  const cards = document.querySelectorAll("[data-dir-card]");
  const countEl = document.querySelector("[data-dir-count]");
  if (!cards.length || !input) return;

  const filter = () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    cards.forEach((c) => {
      const match = !q || (c.dataset.search || "").toLowerCase().includes(q);
      c.classList.toggle("hidden", !match);
      if (match) shown += 1;
    });
    if (countEl) countEl.textContent = `Showing ${shown} of ${cards.length} regions & councils`;
  };
  input.addEventListener("input", filter);
  filter();
}

function initCopyButtons() {
  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent || "");
      } catch {
        const ta = document.createElement("textarea");
        ta.value = target.textContent || "";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      const orig = btn.textContent;
      btn.textContent = "Copied!";
      setTimeout(() => { btn.textContent = orig; }, 1500);
    });
  });
}

function initLeadForms() {
  document.querySelectorAll("[data-lead-form]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = (form.querySelector('[name="email"]')?.value || "").trim();
      const segment = form.querySelector('[name="segment"]')?.value || "";
      const goal = form.querySelector('[name="goal"]')?.value || "Free PRS Database Checklist";
      const out = form.querySelector("[data-lead-out]");
      const btn = form.querySelector('button[type="submit"]');
      if (!email || !email.includes("@")) {
        if (out) { out.style.display = "block"; out.innerHTML = `<p style="margin:0;color:#b91c1c;">Please enter a valid email address.</p>`; }
        return;
      }
      const action = (form.dataset.action || "").trim();
      const payload = { email, segment, goal, source: window.location.href, submittedAt: new Date().toISOString() };
      if (action) {
        if (btn) btn.disabled = true;
        try {
          const resp = await fetch(action, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload),
          });
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          if (out) {
            out.style.display = "block";
            out.innerHTML = `<div class="mtd-pill">Request Received</div><p style="margin:6px 0 0;">Thanks! We received your request for <strong>${esc(goal)}</strong> (${esc(segment)}).</p>`;
          }
          form.reset();
        } catch {
          if (out) {
            out.style.display = "block";
            out.innerHTML = `<p style="margin:0;color:#b91c1c;">Could not submit right now. Please try again shortly.</p>`;
          }
        } finally {
          if (btn) btn.disabled = false;
        }
        return;
      }
      const text = `LandlordReady UK — 2027 PRS & Property Tax Checklist\nGoal: ${goal}\nPortfolio: ${segment}\n1. Budget £65/property/year for England PRS Database registration.\n2. Confirm Gas Safety, EICR & EPC certificates are in date.\n3. Compare personal 24%/44%/49% tax vs Ltd SPV (SIC 68209).\n4. Check MTD quarterly cohort dates (April 2026 / 2027 / 2028).`;
      if (out) {
        out.style.display = "block";
        out.innerHTML = `<div class="mtd-pill">Instant Checklist Ready</div><ul style="margin:6px 0 10px;padding-left:18px;font-size:0.9rem;"><li>Budget £65/property/yr for England PRS Database registration.</li><li>Verify Gas Safety, EICR &amp; EPC certificates before your council window closes.</li><li>Compare 2027/28 24%/44%/49% personal tax vs Ltd SPV (SIC 68209).</li></ul><button type="button" class="btn btn-secondary btn-sm" data-copy-lead>Copy Checklist</button>`;
        const copyBtn = out.querySelector("[data-copy-lead]");
        if (copyBtn) {
          copyBtn.addEventListener("click", async () => {
            try { await navigator.clipboard.writeText(text); } catch {}
            copyBtn.textContent = "Copied!";
            setTimeout(() => { copyBtn.textContent = "Copy Checklist"; }, 1600);
          });
        }
      }
    });
  });
}

document.querySelectorAll("[data-landlord-calc]").forEach(initLandlordCalc);
initCouncilFilter();
initCopyButtons();
initLeadForms();
