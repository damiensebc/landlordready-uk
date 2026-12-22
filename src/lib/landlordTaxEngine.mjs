/**
 * UK Landlord Property Income Tax Engine (England, Wales & NI)
 * Compares 2026/27 (20% / 40% / 45%) vs 2027/28 (24% / 44% / 49% Property Tax Bands)
 * with Section 24 20% finance cost tax credit and Ltd SPV Corporation Tax comparison.
 */

export const PERSONAL_ALLOWANCE = 12570;
export const BASIC_RATE_LIMIT = 50270;
export const HIGHER_RATE_LIMIT = 125140;
export const PA_TAPER_START = 100000;
export const PROPERTY_ALLOWANCE = 1000;
export const PRS_DB_FEE_PER_PROPERTY = 65;

export function getPersonalAllowance(adjustedNetIncome) {
  if (adjustedNetIncome <= PA_TAPER_START) return PERSONAL_ALLOWANCE;
  const reduction = Math.floor((adjustedNetIncome - PA_TAPER_START) / 2);
  return Math.max(0, PERSONAL_ALLOWANCE - reduction);
}

/**
 * Taxes non-property income first (20/40/45%), then stacks property profit on top
 * at the specified property band rates. This reflects the April 2027 ordering rule
 * where Personal Allowance is consumed by PAYE/pension income before rental profit.
 */
export function computeLayeredTax({ otherIncome, propertyProfit, propRates }) {
  const other = Math.max(0, Number(otherIncome) || 0);
  const prop = Math.max(0, Number(propertyProfit) || 0);
  const totalIncome = other + prop;
  const pa = getPersonalAllowance(totalIncome);

  const basicBandSize = BASIC_RATE_LIMIT - PERSONAL_ALLOWANCE; // 37,700
  const higherBandSize = HIGHER_RATE_LIMIT - BASIC_RATE_LIMIT; // 74,870

  // 1) Allocate PA, Basic, Higher, Additional to non-property income first
  let rem = other;
  const otherPa = Math.min(rem, pa);
  rem -= otherPa;
  const paLeft = pa - otherPa;

  const otherBasic = Math.min(rem, basicBandSize);
  rem -= otherBasic;
  const basicLeft = basicBandSize - otherBasic;

  const otherHigher = Math.min(rem, higherBandSize);
  rem -= otherHigher;
  const higherLeft = higherBandSize - otherHigher;

  const otherAdd = rem;
  const otherTax = otherBasic * 0.2 + otherHigher * 0.4 + otherAdd * 0.45;

  // 2) Stack property profit on remaining bands
  let pRem = prop;
  const propPa = Math.min(pRem, paLeft);
  pRem -= propPa;

  const propBasic = Math.min(pRem, basicLeft);
  pRem -= propBasic;

  const propHigher = Math.min(pRem, higherLeft);
  pRem -= propHigher;

  const propAdd = pRem;
  const propTaxGross =
    propBasic * propRates.basic +
    propHigher * propRates.higher +
    propAdd * propRates.additional;

  return {
    personalAllowance: pa,
    otherTax,
    propTaxGross,
    propBreakdown: { propPa, propBasic, propHigher, propAdd },
  };
}

export function calculateCorporationTax(profit) {
  const p = Math.max(0, Number(profit) || 0);
  if (p <= 50000) return { tax: p * 0.19, band: "Small profits rate (19%)" };
  if (p >= 250000) return { tax: p * 0.25, band: "Main rate (25%)" };
  const marginalTax = p * 0.25 - (250000 - p) * (3 / 200);
  return { tax: marginalTax, band: "Marginal relief (19%–25%)" };
}

export function calculateLandlordComparison({
  grossRent = 0,
  allowableExpenses = 0,
  mortgageInterest = 0,
  otherIncome = 0,
  propertyCount = 1,
  usePropertyAllowance = false,
} = {}) {
  const rent = Math.max(0, Number(grossRent) || 0);
  const exp = Math.max(0, Number(allowableExpenses) || 0);
  const mort = Math.max(0, Number(mortgageInterest) || 0);
  const other = Math.max(0, Number(otherIncome) || 0);
  const count = Math.max(1, Math.round(Number(propertyCount) || 1));

  // Section 24: mortgage interest is NOT deducted from taxable rental profit personally;
  // instead a 20% tax credit applies (capped at 20% of property profit or lower of interest/profit/taxable income).
  const personalDeductedExp = usePropertyAllowance ? Math.min(PROPERTY_ALLOWANCE, rent) : exp;
  const personalProfit = Math.max(0, rent - personalDeductedExp);
  const cashProfit = rent - exp - mort;

  // 2026/27 rates (20/40/45%)
  const t26 = computeLayeredTax({
    otherIncome: other,
    propertyProfit: personalProfit,
    propRates: { basic: 0.2, higher: 0.4, additional: 0.45 },
  });
  const sec24Credit = usePropertyAllowance ? 0 : Math.min(mort, personalProfit) * 0.2;
  const tax2026 = Math.max(0, t26.propTaxGross - sec24Credit);

  // 2027/28 rates (24/44/49%)
  const t27 = computeLayeredTax({
    otherIncome: other,
    propertyProfit: personalProfit,
    propRates: { basic: 0.24, higher: 0.44, additional: 0.49 },
  });
  const tax2027 = Math.max(0, t27.propTaxGross - sec24Credit);

  // SPV Ltd Company (full mortgage interest deduction + Corporation Tax, retained in company)
  const spvProfit = Math.max(0, rent - exp - mort);
  const spvCorp = calculateCorporationTax(spvProfit);
  const spvRetainedNet = spvProfit - spvCorp.tax;

  const extraTax2027 = Math.max(0, tax2027 - tax2026);
  const spvSavingVs2027 = tax2027 - spvCorp.tax; // retained vs personal tax before extraction
  const prsAnnualFee = count * PRS_DB_FEE_PER_PROPERTY;

  const mtdPhase =
    rent > 50000
      ? { badge: "MTD Mandatory (Since Apr 2026)", tone: "danger", hint: "Gross rent over £50k requires quarterly HMRC MTD ITSA submissions now." }
      : rent > 30000
        ? { badge: "MTD Mandatory From 6 Apr 2027", tone: "warning", hint: "Gross rent over £30k triggers HMRC MTD ITSA quarterly filing (Q1 due 7 Aug 2027)." }
        : rent > 20000
          ? { badge: "MTD Wave 3 (Expected Apr 2028)", tone: "info", hint: "Gross rent £20k–£30k is scheduled for April 2028 MTD rollout." }
          : { badge: "Below £20k MTD Threshold", tone: "safe", hint: "Keep digital records ready as HMRC expands reporting; PRS registration still applies in England." };

  return {
    inputs: { rent, exp, mort, other, count, usePropertyAllowance },
    personalProfit,
    cashProfit,
    sec24Credit,
    tax2026,
    tax2027,
    extraTax2027,
    netPersonal2026: cashProfit - tax2026,
    netPersonal2027: cashProfit - tax2027,
    spv: {
      profit: spvProfit,
      corpTax: spvCorp.tax,
      band: spvCorp.band,
      retainedNet: spvRetainedNet,
      savingVs2027Retained: spvSavingVs2027,
    },
    prsAnnualFee,
    prsMaxFineLocal: 7000,
    prsMaxFineSevere: 40000,
    mtdPhase,
  };
}
