import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateLandlordComparison,
  calculateCorporationTax,
  getPersonalAllowance,
} from "../src/lib/landlordTaxEngine.mjs";

test("Personal allowance tapers correctly above £100k", () => {
  assert.equal(getPersonalAllowance(50000), 12570);
  assert.equal(getPersonalAllowance(110000), 7570);
  assert.equal(getPersonalAllowance(125140), 0);
});

test("2027/28 property tax bands (24/44/49%) add exactly 4% on taxable rental profit", () => {
  const res = calculateLandlordComparison({
    grossRent: 36000,
    allowableExpenses: 6000,
    mortgageInterest: 0,
    otherIncome: 40000,
    propertyCount: 2,
  });
  // Rental profit = 30,000, all taxed above PA
  assert.equal(res.personalProfit, 30000);
  assert.ok(Math.abs(res.extraTax2027 - 30000 * 0.04) < 0.01);
  assert.equal(res.prsAnnualFee, 130);
});

test("Section 24 20% credit reduces personal tax and SPV deducts full mortgage interest", () => {
  const res = calculateLandlordComparison({
    grossRent: 48000,
    allowableExpenses: 8000,
    mortgageInterest: 20000,
    otherIncome: 60000,
    propertyCount: 2,
  });
  assert.equal(res.sec24Credit, 4000);
  assert.equal(res.spv.profit, 20000);
  assert.equal(res.spv.corpTax, 3800); // 19%
  assert.ok(res.tax2027 > res.spv.corpTax);
});

test("Corporation tax marginal relief band computes smoothly", () => {
  const low = calculateCorporationTax(50000);
  const mid = calculateCorporationTax(150000);
  const high = calculateCorporationTax(250000);
  assert.equal(low.tax, 9500);
  assert.ok(mid.tax > 28000 && mid.tax < 37500);
  assert.equal(high.tax, 62500);
});

test("MTD cohort triggers correctly at £30k and £50k gross rent", () => {
  assert.equal(calculateLandlordComparison({ grossRent: 18000 }).mtdPhase.tone, "safe");
  assert.equal(calculateLandlordComparison({ grossRent: 25000 }).mtdPhase.tone, "info");
  assert.equal(calculateLandlordComparison({ grossRent: 35000 }).mtdPhase.tone, "warning");
  assert.equal(calculateLandlordComparison({ grossRent: 55000 }).mtdPhase.tone, "danger");
});
