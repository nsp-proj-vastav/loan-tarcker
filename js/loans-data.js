/*
 * COMPANY LOAN DATASHEET
 * ----------------------
 * Source of truth: "LOAN STATEMENT FINAL (1).xlsx"
 *   - Master sheet: "EMI FINAL " (29 loans, S.No 1–29)
 *   - Reconciled with "EMI Reminders" (same 29 EMIs, same amounts and due days)
 *
 * Every loan below is a separate account (no rows merged). Lenders, EMI amounts,
 * total tenure, paid EMIs and due days are exactly as in the workbook. Loan names
 * follow the approved company naming list; repeated names are numbered (2), (3)…
 *
 * Next EMI dates are NOT stored here. Each loan carries only its recurring
 * `emiDay` (from the Remarks column, e.g. "2nd of every month" → 2). The app
 * calculates the next upcoming occurrence from the live IST date each time it
 * renders, then EmiEngine builds the remaining schedule from that date. This is
 * why the featured "immediate upcoming" group updates automatically when the
 * nearest due date changes.
 *
 * Field reference:
 *   id         unique internal id (not displayed)
 *   bank       lender / financer, exactly as in the workbook
 *   loanName   approved display name of the loan
 *   emiAmount  EMI amount in rupees
 *   totalEmis  Total EMI Tenure
 *   paidEmis   EMI Paid
 *   emiDay     recurring due day of month (1–31)
 *   frequency  "monthly"
 *
 * Remaining EMIs and all totals are derived by js/emi-engine.js
 * (remaining = totalEmis − paidEmis; remaining schedule = remaining × emiAmount).
 * Loan Amount / POS (principal) from the workbook are intentionally not mixed
 * into EMI totals.
 */

window.LOANS_DATA = [
  /* ---------- 1st of every month (2 loans) ---------- */
  { id: "flexi-business", bank: "Flexi Loans", loanName: "Flexi Business Loan", emiAmount: 77079, totalEmis: 24, paidEmis: 21, emiDay: 1, frequency: "monthly" },
  { id: "kotak-business", bank: "Kotak Mahindra Bank Ltd", loanName: "Kotak Business", emiAmount: 123006, totalEmis: 24, paidEmis: 7, emiDay: 1, frequency: "monthly" },

  /* ---------- 2nd of every month (9 loans) ---------- */
  { id: "yes-bank-asset-1", bank: "Yes Bank", loanName: "Yes Bank Asset", emiAmount: 138650, totalEmis: 46, paidEmis: 2, emiDay: 2, frequency: "monthly" },
  { id: "yes-bank-asset-2", bank: "Yes Bank", loanName: "Yes Bank Asset (2)", emiAmount: 138650, totalEmis: 46, paidEmis: 2, emiDay: 2, frequency: "monthly" },
  { id: "clix-business-1", bank: "Clix Capital Loan", loanName: "Clix Business", emiAmount: 29882, totalEmis: 36, paidEmis: 21, emiDay: 2, frequency: "monthly" },
  { id: "clix-business-2", bank: "Clix Capital Loan", loanName: "Clix Business (2)", emiAmount: 125086, totalEmis: 36, paidEmis: 7, emiDay: 2, frequency: "monthly" },
  { id: "tata-motors-tm-1", bank: "Tata Motor Finance Limited", loanName: "Tata Motors TM", emiAmount: 85282, totalEmis: 58, paidEmis: 22, emiDay: 2, frequency: "monthly" },
  { id: "tata-motors-tm-2", bank: "Tata Motor Finance Limited", loanName: "Tata Motors TM (2)", emiAmount: 85282, totalEmis: 58, paidEmis: 22, emiDay: 2, frequency: "monthly" },
  { id: "tata-motors-tm-3", bank: "Tata Motor Finance Limited", loanName: "Tata Motors TM (3)", emiAmount: 85282, totalEmis: 58, paidEmis: 22, emiDay: 2, frequency: "monthly" },
  { id: "tata-motors-tm-4", bank: "Tata Motor Finance Limited", loanName: "Tata Motors TM (4)", emiAmount: 85282, totalEmis: 58, paidEmis: 22, emiDay: 2, frequency: "monthly" },
  { id: "tata-motors-tm-5", bank: "Tata Motor Finance Limited", loanName: "Tata Motors TM (5)", emiAmount: 85282, totalEmis: 58, paidEmis: 22, emiDay: 2, frequency: "monthly" },

  /* ---------- 3rd of every month (2 loans) ---------- */
  { id: "godrej-business", bank: "Godrej Finance", loanName: "Godrej Business", emiAmount: 123306, totalEmis: 24, paidEmis: 7, emiDay: 3, frequency: "monthly" },
  { id: "lnt-business", bank: "L&T Finance", loanName: "L&T Business", emiAmount: 175499, totalEmis: 36, paidEmis: 7, emiDay: 3, frequency: "monthly" },

  /* ---------- 4th of every month (2 loans) ---------- */
  { id: "indus-business", bank: "INDUS BANK", loanName: "Indus Business", emiAmount: 88511, totalEmis: 38, paidEmis: 8, emiDay: 4, frequency: "monthly" },
  { id: "yes-bank-business", bank: "Yes Bank", loanName: "Yes Bank Business", emiAmount: 147248, totalEmis: 24, paidEmis: 7, emiDay: 4, frequency: "monthly" },

  /* ---------- 5th of every month (6 loans) ---------- */
  { id: "idfc-business", bank: "IDFC BANK", loanName: "IDFC Business", emiAmount: 265296, totalEmis: 36, paidEmis: 7, emiDay: 5, frequency: "monthly" },
  { id: "mahindra-bolero", bank: "Mahindra and Mahindra Financial Services Limited", loanName: "Mahindra Bolero", emiAmount: 21989, totalEmis: 60, paidEmis: 13, emiDay: 5, frequency: "monthly" },
  { id: "mahindra-bolero-camper", bank: "Mahindra and Mahindra Financial Services Limited", loanName: "Mahindra Bolero Camper", emiAmount: 20060, totalEmis: 60, paidEmis: 13, emiDay: 5, frequency: "monthly" },
  { id: "kotak-2", bank: "Kotak Mahindra Bank Ltd", loanName: "Kotak (2)", emiAmount: 49280, totalEmis: 35, paidEmis: 23, emiDay: 5, frequency: "monthly" },
  { id: "kotak-3", bank: "Kotak Mahindra Bank Ltd", loanName: "Kotak (3)", emiAmount: 49280, totalEmis: 35, paidEmis: 23, emiDay: 5, frequency: "monthly" },
  { id: "icici-business", bank: "ICICI Bank", loanName: "ICICI Business", emiAmount: 173833, totalEmis: 36, paidEmis: 7, emiDay: 5, frequency: "monthly" },

  /* ---------- 6th of every month (1 loan) ---------- */
  { id: "hdfc-business", bank: "HDFC Bank", loanName: "HDFC Business", emiAmount: 216703, totalEmis: 18, paidEmis: 7, emiDay: 6, frequency: "monthly" },

  /* ---------- 15th of every month (4 loans) ---------- */
  { id: "mahindra-jcb-1", bank: "Mahindra and Mahindra Financial Services Limited", loanName: "Mahindra JCB", emiAmount: 72050, totalEmis: 35, paidEmis: 21, emiDay: 15, frequency: "monthly" },
  { id: "mahindra-jcb-2", bank: "Mahindra and Mahindra Financial Services Limited", loanName: "Mahindra JCB (2)", emiAmount: 78900, totalEmis: 35, paidEmis: 21, emiDay: 15, frequency: "monthly" },
  { id: "mahindra-jcb-3", bank: "Mahindra and Mahindra Financial Services Limited", loanName: "Mahindra JCB (3)", emiAmount: 78900, totalEmis: 35, paidEmis: 21, emiDay: 15, frequency: "monthly" },
  { id: "mahindra-jcb-4", bank: "Mahindra and Mahindra Financial Services Limited", loanName: "Mahindra JCB (4)", emiAmount: 78900, totalEmis: 35, paidEmis: 21, emiDay: 15, frequency: "monthly" },

  /* ---------- 20th of every month (3 loans) ---------- */
  { id: "kotak-batching-plant", bank: "Kotak Mahindra Bank Ltd", loanName: "Kotak Batching Plant", emiAmount: 132350, totalEmis: 40, paidEmis: 24, emiDay: 20, frequency: "monthly" },
  { id: "kotak-jcb", bank: "Kotak Mahindra Bank Ltd", loanName: "Kotak JCB", emiAmount: 97000, totalEmis: 37, paidEmis: 13, emiDay: 20, frequency: "monthly" },
  { id: "axis-business", bank: "Axis Bank", loanName: "Axis Business", emiAmount: 169703, totalEmis: 24, paidEmis: 8, emiDay: 20, frequency: "monthly" }
];
