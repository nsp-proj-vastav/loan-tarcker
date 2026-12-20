import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const E = require("../js/emi-engine.js");

const D = (iso) => E.parseISODate(iso);

test("example from brief: 24 EMIs, 21 paid, 3 remain worth 60,000", () => {
  const p = E.buildPortfolio(
    [
      {
        bank: "HDFC Bank",
        loanName: "Business Expansion Loan",
        emiAmount: 20000,
        totalEmis: 24,
        paidEmis: 21,
        emiDay: 3,
        nextEmiDate: "2026-10-03"
      }
    ],
    D("2026-09-19")
  );
  assert.equal(p.active.length, 1);
  const loan = p.active[0];
  assert.equal(loan.remainingCount, 3);
  assert.equal(loan.outstandingEmiAmount, 60000);
  assert.deepEqual(
    loan.schedule.map((x) => x.date),
    ["2026-10-03", "2026-11-03", "2026-12-03"]
  );
  assert.equal(loan.schedule.length, 3, "paid EMIs must not appear in the schedule");
  assert.equal(loan.nextDueDate, "2026-10-03");
  assert.equal(loan.totalEmis, 24);
  assert.equal(loan.paidEmis, 21);
});

test("firstEmiDate + paid offset generates the correct remaining months", () => {
  const p = E.buildPortfolio(
    [
      {
        bank: "ICICI Bank",
        loanName: "Machinery Loan",
        emiAmount: 30000,
        totalEmis: 24,
        paidEmis: 21,
        emiDay: 15,
        firstEmiDate: "2025-01-15"
      }
    ],
    D("2026-09-19")
  );
  const loan = p.active[0];
  assert.deepEqual(
    loan.schedule.map((x) => x.date),
    ["2026-10-15", "2026-11-15", "2026-12-15"]
  );
  assert.equal(loan.outstandingEmiAmount, 90000);
});

test("cards sort ascending by next due date, not by input order", () => {
  const p = E.buildPortfolio(
    [
      { id: "c", bank: "C", loanName: "Late", emiAmount: 10000, totalEmis: 5, paidEmis: 1, emiDay: 15, nextEmiDate: "2027-03-15" },
      { id: "a", bank: "A", loanName: "Nearest", emiAmount: 10000, totalEmis: 5, paidEmis: 1, emiDay: 2, nextEmiDate: "2027-01-02" },
      { id: "b", bank: "B", loanName: "Middle", emiAmount: 10000, totalEmis: 5, paidEmis: 1, emiDay: 5, nextEmiDate: "2027-02-05" }
    ],
    D("2026-12-19")
  );
  assert.deepEqual(
    p.active.map((l) => l.id),
    ["a", "b", "c"]
  );
  assert.equal(p.totals.nextDueDate, "2027-01-02");
});

test("same due date: higher EMI amount comes first", () => {
  const p = E.buildPortfolio(
    [
      { id: "small", bank: "S", loanName: "Small", emiAmount: 20000, totalEmis: 4, paidEmis: 1, emiDay: 5, nextEmiDate: "2027-02-05" },
      { id: "big", bank: "B", loanName: "Big", emiAmount: 45000, totalEmis: 4, paidEmis: 1, emiDay: 5, nextEmiDate: "2027-02-05" },
      { id: "mid", bank: "M", loanName: "Mid", emiAmount: 30000, totalEmis: 4, paidEmis: 1, emiDay: 5, nextEmiDate: "2027-02-05" }
    ],
    D("2026-12-19")
  );
  assert.deepEqual(
    p.active.map((l) => l.id),
    ["big", "mid", "small"]
  );
});

test("sorting follows the current date (overdue loan moves to the top)", () => {
  const data = [
    { id: "mar", bank: "M", loanName: "March", emiAmount: 10000, totalEmis: 5, paidEmis: 1, emiDay: 10, nextEmiDate: "2027-03-10" },
    { id: "jan", bank: "J", loanName: "January", emiAmount: 10000, totalEmis: 5, paidEmis: 1, emiDay: 10, nextEmiDate: "2027-01-10" }
  ];
  const dec = E.buildPortfolio(data, D("2026-12-19"));
  assert.deepEqual(dec.active.map((l) => l.id), ["jan", "mar"]);
  assert.equal(dec.active[0].daysUntilNext, 22);

  const feb = E.buildPortfolio(data, D("2027-02-01"));
  assert.deepEqual(feb.active.map((l) => l.id), ["jan", "mar"]);
  assert.equal(feb.active[0].daysUntilNext, -22, "unpaid past EMI is flagged as overdue, not hidden");
});

test("month-end clamping: 31st → Feb 28, Apr 30, then back to 31 in May", () => {
  const p = E.buildPortfolio(
    [{ bank: "X", loanName: "Month end", emiAmount: 1000, totalEmis: 5, paidEmis: 1, emiDay: 31, nextEmiDate: "2027-01-31" }],
    D("2027-01-01")
  );
  assert.deepEqual(
    p.active[0].schedule.map((x) => x.date),
    ["2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30"]
  );
});

test("leap year: 31st → Feb 29 in 2028", () => {
  const p = E.buildPortfolio(
    [{ bank: "X", loanName: "Leap", emiAmount: 1000, totalEmis: 5, paidEmis: 1, emiDay: 31, nextEmiDate: "2028-01-31" }],
    D("2028-01-01")
  );
  assert.deepEqual(
    p.active[0].schedule.map((x) => x.date),
    ["2028-01-31", "2028-02-29", "2028-03-31", "2028-04-30"]
  );
});

test("firstEmiDate at month end with 31st due day handles leap and non-leap years", () => {
  const leap = E.buildPortfolio(
    [{ bank: "X", loanName: "L", emiAmount: 500, totalEmis: 3, paidEmis: 1, emiDay: 31, firstEmiDate: "2024-01-31" }],
    D("2024-01-01")
  );
  assert.deepEqual(
    leap.active[0].schedule.map((x) => x.date),
    ["2024-02-29", "2024-03-31"]
  );
  const nonLeap = E.buildPortfolio(
    [{ bank: "X", loanName: "L", emiAmount: 500, totalEmis: 3, paidEmis: 1, emiDay: 31, firstEmiDate: "2025-01-31" }],
    D("2025-01-01")
  );
  assert.deepEqual(
    nonLeap.active[0].schedule.map((x) => x.date),
    ["2025-02-28", "2025-03-31"]
  );
});

test("explicit remainingSchedule is used instead of a generated schedule", () => {
  const p = E.buildPortfolio(
    [
      {
        bank: "SBI",
        loanName: "Term Loan",
        emiAmount: 25000,
        totalEmis: 24,
        paidEmis: 21,
        emiDay: 3,
        nextEmiDate: "2027-01-03",
        remainingSchedule: ["2027-01-07", "2027-02-07", { date: "2027-03-07", amount: 27500 }]
      }
    ],
    D("2026-12-19")
  );
  const loan = p.active[0];
  assert.deepEqual(
    loan.schedule.map((x) => x.date),
    ["2027-01-07", "2027-02-07", "2027-03-07"]
  );
  assert.equal(loan.outstandingEmiAmount, 77500);
  assert.equal(loan.remainingCount, 3);
  assert.equal(loan.nextEmiAmount, 25000);
});

test("fully paid loan is completed and excluded from the active list", () => {
  const p = E.buildPortfolio(
    [
      { bank: "A", loanName: "Done", emiAmount: 10000, totalEmis: 24, paidEmis: 24, emiDay: 3, nextEmiDate: "2027-01-03" },
      { bank: "B", loanName: "Live", emiAmount: 20000, totalEmis: 24, paidEmis: 22, emiDay: 5, nextEmiDate: "2027-01-05" }
    ],
    D("2026-12-19")
  );
  assert.deepEqual(p.active.map((l) => l.loanName), ["Live"]);
  assert.equal(p.completed.length, 1);
  assert.equal(p.completed[0].status, "completed");
  assert.equal(p.completed[0].remainingCount, 0);
  assert.equal(p.active[0].remainingCount, 2);
});

test("totals aggregate only active loans", () => {
  const p = E.buildPortfolio(
    [
      { bank: "A", loanName: "One", emiAmount: 45000, totalEmis: 10, paidEmis: 8, emiDay: 3, nextEmiDate: "2027-01-03" },
      { bank: "B", loanName: "Two", emiAmount: 20000, totalEmis: 24, paidEmis: 21, emiDay: 5, nextEmiDate: "2027-01-05" },
      { bank: "C", loanName: "Done", emiAmount: 99999, totalEmis: 5, paidEmis: 5 }
    ],
    D("2026-12-19")
  );
  assert.equal(p.totals.activeLoans, 2);
  assert.equal(p.totals.remainingEmis, 5);
  assert.equal(p.totals.outstandingEmiAmount, 45000 * 2 + 20000 * 3);
  assert.equal(p.totals.completedLoans, 1);
  assert.equal(p.totals.invalidLoans, 0);
});

test("validation: missing EMI amount or anchor date is flagged, not invented", () => {
  const p = E.buildPortfolio(
    [
      { bank: "A", loanName: "No EMI", totalEmis: 10, paidEmis: 8, emiDay: 3, nextEmiDate: "2027-01-03" },
      { bank: "B", loanName: "No anchor", emiAmount: 5000, totalEmis: 10, paidEmis: 8, emiDay: 3 },
      { bank: "C", loanName: "Paid too many", emiAmount: 5000, totalEmis: 10, paidEmis: 12, emiDay: 3, nextEmiDate: "2027-01-03" },
      { bank: "D", loanName: "Bad date", emiAmount: 5000, totalEmis: 10, paidEmis: 8, nextEmiDate: "2027-02-30" },
      { bank: "E", loanName: "Bad schedule", emiAmount: 5000, totalEmis: 10, paidEmis: 8, remainingSchedule: ["not-a-date"] }
    ],
    D("2026-12-19")
  );
  assert.equal(p.active.length, 0);
  assert.equal(p.invalid.length, 5);
  assert.match(p.invalid[0].errors[0], /EMI amount/);
  assert.match(p.invalid[1].errors[0], /Cannot build the remaining schedule/);
  assert.match(p.invalid[2].errors[0], /exceed total EMIs/);
  assert.match(p.invalid[3].errors[0], /not a valid YYYY-MM-DD/);
  assert.match(p.invalid[4].errors.join(" "), /invalid date/);
});

test("amount strings with currency symbols and commas are parsed", () => {
  const p = E.buildPortfolio(
    [{ bank: "A", loanName: "L", emiAmount: "₹45,000", totalEmis: "10", paidEmis: "8", emiDay: "3", nextEmiDate: "2027-01-03" }],
    D("2026-12-19")
  );
  const loan = p.active[0];
  assert.equal(loan.emiAmount, 45000);
  assert.equal(loan.outstandingEmiAmount, 90000);
  assert.equal(loan.remainingCount, 2);
});

test("remainingEmis mismatch produces a warning while total − paid wins", () => {
  const p = E.buildPortfolio(
    [{ bank: "A", loanName: "L", emiAmount: 1000, totalEmis: 10, paidEmis: 8, remainingEmis: 5, emiDay: 3, nextEmiDate: "2027-01-03" }],
    D("2026-12-19")
  );
  assert.equal(p.active[0].remainingCount, 2);
  assert.match(p.active[0].warnings[0], /does not match/);
});

test("month-end nextEmiDate without emiDay raises an assumption warning", () => {
  const p = E.buildPortfolio(
    [{ bank: "A", loanName: "L", emiAmount: 1000, totalEmis: 5, paidEmis: 1, nextEmiDate: "2027-02-28" }],
    D("2026-12-19")
  );
  assert.equal(p.active[0].remainingCount, 4);
  assert.match(p.active[0].warnings[0], /month end/);
});

test("parseISODate rejects impossible dates and accepts leap day", () => {
  assert.equal(E.parseISODate("2027-02-29"), null);
  assert.equal(E.parseISODate("2027-02-30"), null);
  assert.equal(E.parseISODate("2027-13-01"), null);
  assert.equal(E.parseISODate("03-02-2027"), null);
  assert.equal(E.toISODate(E.parseISODate("2028-02-29")), "2028-02-29");
});

test("empty data loads safely with zero totals", () => {
  const p = E.buildPortfolio([], D("2026-12-19"));
  assert.equal(p.active.length, 0);
  assert.equal(p.totals.outstandingEmiAmount, 0);
  assert.equal(p.totals.remainingEmis, 0);
  assert.equal(p.asOf, "2026-12-19");
});

test("Total summary matches the brief example: 72 total, 39 paid, 33 remaining", () => {
  const p = E.buildPortfolio(
    [
      { id: "a", bank: "Bank A", loanName: "Loan A", emiAmount: 20000, totalEmis: 24, paidEmis: 21, emiDay: 3, nextEmiDate: "2027-01-03" },
      { id: "b", bank: "Bank B", loanName: "Loan B", emiAmount: 15000, totalEmis: 36, paidEmis: 10, emiDay: 5, nextEmiDate: "2027-01-05" },
      { id: "c", bank: "Bank C", loanName: "Loan C", emiAmount: 10000, totalEmis: 12, paidEmis: 8, emiDay: 15, nextEmiDate: "2027-01-15" }
    ],
    D("2026-12-19")
  );
  const t = p.totals;
  assert.equal(t.totalEmisCount, 72);
  assert.equal(t.paidEmisCount, 39);
  assert.equal(t.remainingEmisCount, 33);
  /* Amounts are computed from the actual EMIs: 21x20k + 10x15k + 8x10k = 6,50,000 paid,
     3x20k + 26x15k + 4x10k = 4,90,000 remaining, 11,40,000 total. */
  assert.equal(t.paidEmiAmount, 650000);
  assert.equal(t.remainingEmiAmount, 490000);
  assert.equal(t.totalEmiAmount, 1140000);
  assert.equal(t.activeLoans, 3);
  assert.equal(t.completedLoans, 0);
  assert.equal(t.totalEmiAmount, t.paidEmiAmount + t.remainingEmiAmount);
});

test("Total summary includes fully paid loans and uses actual remaining schedule amounts", () => {
  const p = E.buildPortfolio(
    [
      {
        bank: "Active Bank",
        loanName: "Active Loan",
        emiAmount: 10000,
        totalEmis: 7,
        paidEmis: 4,
        emiDay: 9,
        nextEmiDate: "2027-01-09",
        remainingSchedule: ["2027-01-09", "2027-02-09", { date: "2027-03-09", amount: 12000 }],
        outstandingPrincipal: 9999999
      },
      { bank: "Done Bank", loanName: "Paid Loan", emiAmount: 1000, totalEmis: 5, paidEmis: 5, emiDay: 12, nextEmiDate: "2027-01-12" }
    ],
    D("2026-12-19")
  );
  const t = p.totals;
  assert.equal(p.summaryLoans.length, 2);
  assert.equal(t.activeLoans, 1);
  assert.equal(t.completedLoans, 1);
  assert.equal(t.totalEmisCount, 12);
  assert.equal(t.paidEmisCount, 9);
  assert.equal(t.remainingEmisCount, 3);
  assert.equal(t.paidEmiAmount, 45000);
  assert.equal(t.remainingEmiAmount, 32000);
  assert.equal(t.totalEmiAmount, 77000, "outstanding principal must not leak into EMI totals");

  const activeLoan = p.summaryLoans.find((l) => l.loanName === "Active Loan");
  assert.equal(activeLoan.paidCount, 4);
  assert.equal(activeLoan.totalCount, 7);
  assert.equal(activeLoan.paidEmiAmount, 40000);
  assert.equal(activeLoan.totalEmiAmount, 72000);

  const completedLoan = p.summaryLoans.find((l) => l.loanName === "Paid Loan");
  assert.equal(completedLoan.paidCount, 5);
  assert.equal(completedLoan.totalCount, 5);
  assert.equal(completedLoan.paidEmiAmount, 5000);
  assert.equal(completedLoan.totalEmiAmount, 5000);
  assert.equal(completedLoan.status, "completed");
});

test("nextOccurrenceISO resolves a recurring due day to the next upcoming date", () => {
  const today = D("2026-12-19");
  assert.equal(E.nextOccurrenceISO(2, today), "2027-01-02");
  assert.equal(E.nextOccurrenceISO(20, today), "2026-12-20");
  assert.equal(E.nextOccurrenceISO(15, today), "2027-01-15");
  assert.equal(E.nextOccurrenceISO(1, today), "2027-01-01");
  assert.equal(E.nextOccurrenceISO(6, today), "2027-01-06");
  assert.equal(E.nextOccurrenceISO(19, today), "2026-12-19", "due today counts as the next upcoming occurrence");
});

test("nextOccurrenceISO clamps month ends and rolls over years", () => {
  assert.equal(E.nextOccurrenceISO(31, D("2027-01-31")), "2027-01-31");
  assert.equal(E.nextOccurrenceISO(31, D("2027-02-01")), "2027-02-28");
  assert.equal(E.nextOccurrenceISO(31, D("2028-02-01")), "2028-02-29");
  assert.equal(E.nextOccurrenceISO(30, D("2027-01-31")), "2027-02-28");
  assert.equal(E.nextOccurrenceISO(5, D("2026-12-20")), "2027-01-05");
  assert.equal(E.nextOccurrenceISO(0, D("2026-12-19")), null);
  assert.equal(E.nextOccurrenceISO(32, D("2026-12-19")), null);
  assert.equal(E.nextOccurrenceISO(2.5, D("2026-12-19")), null);
});

test("all loans tied on the nearest due date form the featured group", () => {
  const today = D("2026-12-19");
  const raw = [
    { id: "b", bank: "B", loanName: "L", emiAmount: 30000, totalEmis: 10, paidEmis: 2, emiDay: 20 },
    { id: "a", bank: "A", loanName: "L", emiAmount: 45000, totalEmis: 10, paidEmis: 2, emiDay: 20 },
    { id: "c", bank: "C", loanName: "L", emiAmount: 90000, totalEmis: 10, paidEmis: 2, emiDay: 2 },
    { id: "d", bank: "D", loanName: "L", emiAmount: 99000, totalEmis: 10, paidEmis: 2, emiDay: 1 }
  ].map((l) => Object.assign({}, l, { nextEmiDate: E.nextOccurrenceISO(l.emiDay, today) }));
  const p = E.buildPortfolio(raw, today);
  assert.deepEqual(p.active.map((l) => l.id), ["a", "b", "d", "c"]);
  const nearest = p.active[0].nextDueDate;
  assert.equal(nearest, "2026-12-20");
  assert.deepEqual(
    p.active.filter((l) => l.nextDueDate === nearest).map((l) => l.id),
    ["a", "b"]
  );
});

test("Total summary ignores invalid loans and keeps existing Home totals intact", () => {
  const p = E.buildPortfolio(
    [
      { bank: "Good Bank", loanName: "Good Loan", emiAmount: 20000, totalEmis: 5, paidEmis: 3, emiDay: 4, nextEmiDate: "2027-01-04" },
      { bank: "Broken Bank", loanName: "Broken Loan", totalEmis: 5, paidEmis: 3, emiDay: 4, nextEmiDate: "2027-01-04" }
    ],
    D("2026-12-19")
  );
  assert.equal(p.totals.activeLoans, 1);
  assert.equal(p.totals.invalidLoans, 1);
  assert.equal(p.totals.totalEmisCount, 5);
  assert.equal(p.totals.paidEmisCount, 3);
  assert.equal(p.totals.remainingEmisCount, 2);
  assert.equal(p.totals.totalEmiAmount, 100000);
  assert.equal(p.totals.paidEmiAmount, 60000);
  assert.equal(p.totals.remainingEmiAmount, 40000);
  assert.equal(p.summaryLoans.length, 1);
});
