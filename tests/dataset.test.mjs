import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const E = require("../js/emi-engine.js");
const D = (iso) => E.parseISODate(iso);
const HERE = path.dirname(fileURLToPath(import.meta.url));

function loadLoansData() {
  const file = path.join(HERE, "..", "js", "loans-data.js");
  const code = fs.readFileSync(file, "utf8");
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox, { filename: "loans-data.js" });
  /* Copy into this realm so deepEqual compares plain objects/arrays. */
  return JSON.parse(JSON.stringify(sandbox.window.LOANS_DATA));
}

/** Mirrors app.js: loans with only a recurring emiDay get their next occurrence from today. */
function resolveNextDates(loans, today) {
  return loans.map((loan) =>
    Object.assign({}, loan, {
      nextEmiDate: E.nextOccurrenceISO(loan.emiDay, today)
    })
  );
}

function portfolioOn(loans, iso) {
  const today = D(iso);
  return E.buildPortfolio(resolveNextDates(loans, today), today);
}

function featuredNames(portfolio) {
  const nearest = portfolio.active[0].nextDueDate;
  return portfolio.active.filter((l) => l.nextDueDate === nearest).map((l) => l.loanName);
}

const LOANS = loadLoansData();

/* [bank, loanName, emiAmount, totalEmis, paidEmis, emiDay] — verified against the workbook + approved naming. */
const EXPECTED = [
  ["Flexi Loans", "Flexi Business Loan", 77079, 24, 21, 1],
  ["Kotak Mahindra Bank Ltd", "Kotak Business", 123006, 24, 7, 1],
  ["Yes Bank", "Yes Bank Asset", 138650, 46, 2, 2],
  ["Yes Bank", "Yes Bank Asset (2)", 138650, 46, 2, 2],
  ["Clix Capital Loan", "Clix Business", 29882, 36, 21, 2],
  ["Clix Capital Loan", "Clix Business (2)", 125086, 36, 7, 2],
  ["Tata Motor Finance Limited", "Tata Motors TM", 85282, 58, 22, 2],
  ["Tata Motor Finance Limited", "Tata Motors TM (2)", 85282, 58, 22, 2],
  ["Tata Motor Finance Limited", "Tata Motors TM (3)", 85282, 58, 22, 2],
  ["Tata Motor Finance Limited", "Tata Motors TM (4)", 85282, 58, 22, 2],
  ["Tata Motor Finance Limited", "Tata Motors TM (5)", 85282, 58, 22, 2],
  ["Godrej Finance", "Godrej Business", 123306, 24, 7, 3],
  ["L&T Finance", "L&T Business", 175499, 36, 7, 3],
  ["INDUS BANK", "Indus Business", 88511, 38, 8, 4],
  ["Yes Bank", "Yes Bank Business", 147248, 24, 7, 4],
  ["IDFC BANK", "IDFC Business", 265296, 36, 7, 5],
  ["Mahindra and Mahindra Financial Services Limited", "Mahindra Bolero", 21989, 60, 13, 5],
  ["Mahindra and Mahindra Financial Services Limited", "Mahindra Bolero Camper", 20060, 60, 13, 5],
  ["Kotak Mahindra Bank Ltd", "Kotak (2)", 49280, 35, 23, 5],
  ["Kotak Mahindra Bank Ltd", "Kotak (3)", 49280, 35, 23, 5],
  ["ICICI Bank", "ICICI Business", 173833, 36, 7, 5],
  ["HDFC Bank", "HDFC Business", 216703, 18, 7, 6],
  ["Mahindra and Mahindra Financial Services Limited", "Mahindra JCB", 72050, 35, 21, 15],
  ["Mahindra and Mahindra Financial Services Limited", "Mahindra JCB (2)", 78900, 35, 21, 15],
  ["Mahindra and Mahindra Financial Services Limited", "Mahindra JCB (3)", 78900, 35, 21, 15],
  ["Mahindra and Mahindra Financial Services Limited", "Mahindra JCB (4)", 78900, 35, 21, 15],
  ["Kotak Mahindra Bank Ltd", "Kotak Batching Plant", 132350, 40, 24, 20],
  ["Kotak Mahindra Bank Ltd", "Kotak JCB", 97000, 37, 13, 20],
  ["Axis Bank", "Axis Business", 169703, 24, 8, 20]
];

test("dataset has 29 distinct loans matching the workbook and approved names", () => {
  assert.equal(LOANS.length, 29);
  assert.equal(new Set(LOANS.map((l) => l.id)).size, 29, "ids must be unique");
  assert.equal(new Set(LOANS.map((l) => l.bank + " | " + l.loanName)).size, 29, "bank + loan name must be unique");
  assert.deepEqual(
    LOANS.map((l) => [l.bank, l.loanName, l.emiAmount, l.totalEmis, l.paidEmis, l.emiDay]),
    EXPECTED
  );
  LOANS.forEach((loan) => {
    assert.equal(loan.frequency, "monthly");
    assert.equal(loan.nextEmiDate, undefined, "next dates come from the live IST date, never stored");
    assert.equal(loan.firstEmiDate, undefined);
    assert.equal(loan.remainingSchedule, undefined);
  });
});

test("no Yes Bank loan is labelled JCB", () => {
  const yesBank = LOANS.filter((l) => l.bank === "Yes Bank");
  assert.equal(yesBank.length, 3);
  yesBank.forEach((l) => assert.doesNotMatch(l.loanName, /JCB/i));
  assert.deepEqual(
    yesBank.map((l) => l.loanName),
    ["Yes Bank Asset", "Yes Bank Asset (2)", "Yes Bank Business"]
  );
});

test("due-day groups match the workbook (1st:2, 2nd:9, 3rd:2, 4th:2, 5th:6, 6th:1, 15th:4, 20th:3)", () => {
  const counts = {};
  LOANS.forEach((l) => {
    counts[l.emiDay] = (counts[l.emiDay] || 0) + 1;
  });
  assert.deepEqual(counts, { 1: 2, 2: 9, 3: 2, 4: 2, 5: 6, 6: 1, 15: 4, 20: 3 });
});

test("company totals stay exact on any date", () => {
  const dates = ["2026-12-19", "2026-12-20", "2026-12-21", "2026-12-31", "2027-01-01", "2027-01-02", "2027-02-28", "2028-02-29"];
  dates.forEach((iso) => {
    const p = portfolioOn(LOANS, iso);
    assert.equal(p.invalid.length, 0, iso + " must have no invalid loans");
    assert.equal(p.active.length, 29, iso);
    assert.equal(p.completed.length, 0, iso);
    assert.equal(p.totals.totalEmisCount, 1145, iso);
    assert.equal(p.totals.paidEmisCount, 421, iso);
    assert.equal(p.totals.remainingEmisCount, 724, iso);
    assert.equal(p.totals.totalEmiAmount, 113487106, iso);
    assert.equal(p.totals.paidEmiAmount, 37432019, iso);
    assert.equal(p.totals.remainingEmiAmount, 76055087, iso);
    assert.equal(p.totals.totalEmiAmount, p.totals.paidEmiAmount + p.totals.remainingEmiAmount, iso);
    p.active.forEach((loan) => {
      assert.equal(loan.schedule.length, loan.totalEmis - loan.paidEmis, loan.loanName + " " + iso);
      assert.ok(loan.nextDueDate >= iso, loan.loanName + " next due must not be in the past on " + iso);
    });
  });
});

test("19 Dec 2026: all three EMIs due on 20 Dec are featured, including the lowest EMI", () => {
  const p = portfolioOn(LOANS, "2026-12-19");
  assert.equal(p.active[0].nextDueDate, "2026-12-20");
  assert.deepEqual(featuredNames(p), ["Axis Business", "Kotak Batching Plant", "Kotak JCB"]);
  assert.deepEqual(
    p.active.slice(0, 3).map((l) => l.nextEmiAmount),
    [169703, 132350, 97000]
  );
  assert.equal(p.active[3].nextDueDate, "2027-01-01");
  assert.equal(p.active.filter((l) => l.nextDueDate === "2026-12-20").length, 3);
  assert.equal(p.active.length, 29);
});

test("due today still counts as the nearest upcoming date (20 Dec 2026)", () => {
  const p = portfolioOn(LOANS, "2026-12-20");
  assert.equal(p.active[0].nextDueDate, "2026-12-20");
  assert.deepEqual(featuredNames(p), ["Axis Business", "Kotak Batching Plant", "Kotak JCB"]);
});

test("21 Dec 2026: the 20th-due loans roll to 20 Jan; the 1st-due loans become featured", () => {
  const p = portfolioOn(LOANS, "2026-12-21");
  assert.equal(p.active[0].nextDueDate, "2027-01-01");
  assert.deepEqual(featuredNames(p), ["Kotak Business", "Flexi Business Loan"]);
  const rolled = p.active.filter((l) => l.emiDay === 20);
  rolled.forEach((l) => assert.equal(l.nextDueDate, "2027-01-20"));
  assert.equal(p.active.length, 29);
});

test("2 Jan 2027: all nine EMIs due on the 2nd are in the featured group", () => {
  const p = portfolioOn(LOANS, "2027-01-02");
  const featured = p.active.filter((l) => l.nextDueDate === "2027-01-02");
  assert.equal(featured.length, 9);
  assert.deepEqual(featuredNames(p), [
    "Yes Bank Asset",
    "Yes Bank Asset (2)",
    "Clix Business (2)",
    "Tata Motors TM",
    "Tata Motors TM (2)",
    "Tata Motors TM (3)",
    "Tata Motors TM (4)",
    "Tata Motors TM (5)",
    "Clix Business"
  ]);
});

test("each loan's remaining schedule is generated from its own recurring due day", () => {
  const p = portfolioOn(LOANS, "2026-12-19");
  const byName = Object.fromEntries(p.active.map((l) => [l.loanName, l]));
  assert.equal(byName["Flexi Business Loan"].nextDueDate, "2027-01-01");
  assert.equal(byName["Yes Bank Asset"].nextDueDate, "2027-01-02");
  assert.equal(byName["Yes Bank Business"].nextDueDate, "2027-01-04");
  assert.equal(byName["Kotak (2)"].nextDueDate, "2027-01-05");
  assert.equal(byName["Kotak (3)"].nextDueDate, "2027-01-05");
  assert.equal(byName["HDFC Business"].nextDueDate, "2027-01-06");
  assert.equal(byName["Mahindra JCB (4)"].nextDueDate, "2027-01-15");
  assert.equal(byName["Kotak Batching Plant"].nextDueDate, "2026-12-20");
  assert.equal(byName["Kotak JCB"].nextDueDate, "2026-12-20");
  assert.equal(byName["Axis Business"].nextDueDate, "2026-12-20");
  assert.equal(byName["Axis Business"].outstandingEmiAmount, 16 * 169703);
  assert.equal(byName["Flexi Business Loan"].outstandingEmiAmount, 3 * 77079);
});
