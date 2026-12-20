/*
 * COMPANY LOAN DATASHEET — BASELINE 19 DECEMBER 2026
 * -------------------------------------------------
 * Authoritative source: Spreadsheet/Company_Loan_EMI_Data.xlsx
 *   (sheet "EMI FINAL ", rows 2–30; S.No 1–29)
 * SHA-256: 264ACE4C4230800BB17C1A7C05BD3C5DDD9F8F3DAB528A7FF5CE4B5785333092
 *
 * Generated from the workbook; values are copied 1:1. The 29 rows stay
 * separate — legitimate duplicates are never merged.
 *   bank         = Financer
 *   loanName     = Name Of Asset (exact workbook spelling)
 *   loanAmount   = Loan Amount (principal reference only; never an EMI total)
 *   emiAmount    = EMI Amount
 *   totalEmis    = Total EMI Tenure
 *   paidEmis     = EMI Paid  — ORIGINAL baseline as of 19 Dec 2026
 *   balanceEmis  = EMI Balance — ORIGINAL baseline as of 19 Dec 2026
 *   emiDay       = recurring due day parsed from Remarks
 *   remarks      = Remarks column, e.g. "20th of every month"
 *
 * The baseline paidEmis / balanceEmis are immutable and are never edited
 * for later dates. js/emi-engine.js projects the live position from these
 * values and the live IST calendar date (counting due dates that have
 * passed since 19 Dec 2026).
 */

window.LOANS_BASELINE = Object.freeze({
  date: "2026-12-19",
  label: "19 December 2026",
  sourceFile: "Spreadsheet/Company_Loan_EMI_Data.xlsx",
  sheet: "EMI FINAL ",
  sha256: "264ACE4C4230800BB17C1A7C05BD3C5DDD9F8F3DAB528A7FF5CE4B5785333092",
  recordCount: 29
});

window.LOANS_DATA = [
  /* ---------- 1st of every month (2 loans) ---------- */
  Object.freeze({ sno: 1, id: "flexi-business", bank: "Flexi Loans", loanName: "Business Loan", loanAmount: 1500000, emiAmount: 77079, totalEmis: 24, paidEmis: 21, balanceEmis: 3, emiDay: 1, remarks: "1st of every month", frequency: "monthly" }),
  Object.freeze({ sno: 2, id: "kotak-business", bank: "Kotak Mahindra Bank Ltd", loanName: "Business Loan", loanAmount: 2500000, emiAmount: 123006, totalEmis: 24, paidEmis: 7, balanceEmis: 17, emiDay: 1, remarks: "1st of every month", frequency: "monthly" }),

  /* ---------- 2nd of every month (9 loans) ---------- */
  Object.freeze({ sno: 3, id: "yes-bank-asset-1", bank: "Yes Bank", loanName: "Assett Loan", loanAmount: 5260300, emiAmount: 138650, totalEmis: 46, paidEmis: 2, balanceEmis: 44, emiDay: 2, remarks: "2nd of every month", frequency: "monthly" }),
  Object.freeze({ sno: 4, id: "yes-bank-asset-2", bank: "Yes Bank", loanName: "Assett Loan", loanAmount: 5260300, emiAmount: 138650, totalEmis: 46, paidEmis: 2, balanceEmis: 44, emiDay: 2, remarks: "2nd of every month", frequency: "monthly" }),
  Object.freeze({ sno: 5, id: "clix-business-1", bank: "Clix Capital Loan", loanName: "Business Loan", loanAmount: 815187, emiAmount: 29882, totalEmis: 36, paidEmis: 21, balanceEmis: 15, emiDay: 2, remarks: "2nd of every month", frequency: "monthly" }),
  Object.freeze({ sno: 6, id: "clix-business-2", bank: "Clix Capital Loan", loanName: "Business Loan", loanAmount: 3533072, emiAmount: 125086, totalEmis: 36, paidEmis: 7, balanceEmis: 29, emiDay: 2, remarks: "2nd of every month", frequency: "monthly" }),
  Object.freeze({ sno: 7, id: "tata-motors-tm-1", bank: "Tata Motor Finance Limited", loanName: "TM Machine", loanAmount: 3900000, emiAmount: 85282, totalEmis: 58, paidEmis: 22, balanceEmis: 36, emiDay: 2, remarks: "2nd of every month", frequency: "monthly" }),
  Object.freeze({ sno: 8, id: "tata-motors-tm-2", bank: "Tata Motor Finance Limited", loanName: "TM Machine", loanAmount: 3900000, emiAmount: 85282, totalEmis: 58, paidEmis: 22, balanceEmis: 36, emiDay: 2, remarks: "2nd of every month", frequency: "monthly" }),
  Object.freeze({ sno: 9, id: "tata-motors-tm-3", bank: "Tata Motor Finance Limited", loanName: "TM Machine", loanAmount: 3900000, emiAmount: 85282, totalEmis: 58, paidEmis: 22, balanceEmis: 36, emiDay: 2, remarks: "2nd of every month", frequency: "monthly" }),
  Object.freeze({ sno: 10, id: "tata-motors-tm-4", bank: "Tata Motor Finance Limited", loanName: "TM Machine", loanAmount: 3900000, emiAmount: 85282, totalEmis: 58, paidEmis: 22, balanceEmis: 36, emiDay: 2, remarks: "2nd of every month", frequency: "monthly" }),
  Object.freeze({ sno: 11, id: "tata-motors-tm-5", bank: "Tata Motor Finance Limited", loanName: "TM Machine", loanAmount: 3900000, emiAmount: 85282, totalEmis: 58, paidEmis: 22, balanceEmis: 36, emiDay: 2, remarks: "2nd of every month", frequency: "monthly" }),

  /* ---------- 3rd of every month (2 loans) ---------- */
  Object.freeze({ sno: 12, id: "godrej-business", bank: "Godrej Finance", loanName: "Business Loan", loanAmount: 2500000, emiAmount: 123306, totalEmis: 24, paidEmis: 7, balanceEmis: 17, emiDay: 3, remarks: "3rd of every month", frequency: "monthly" }),
  Object.freeze({ sno: 13, id: "lnt-business", bank: "L&T Finance", loanName: "Business Loan", loanAmount: 5062648, emiAmount: 175499, totalEmis: 36, paidEmis: 7, balanceEmis: 29, emiDay: 3, remarks: "3rd of every month", frequency: "monthly" }),

  /* ---------- 4th of every month (2 loans) ---------- */
  Object.freeze({ sno: 14, id: "indus-business", bank: "INDUS BANK", loanName: "Business Loan", loanAmount: 2500000, emiAmount: 88511, totalEmis: 38, paidEmis: 8, balanceEmis: 30, emiDay: 4, remarks: "4th of every month", frequency: "monthly" }),
  Object.freeze({ sno: 15, id: "yes-bank-business", bank: "Yes Bank", loanName: "Business Loan", loanAmount: 3000000, emiAmount: 147248, totalEmis: 24, paidEmis: 7, balanceEmis: 17, emiDay: 4, remarks: "4th of every month", frequency: "monthly" }),

  /* ---------- 5th of every month (6 loans) ---------- */
  Object.freeze({ sno: 16, id: "idfc-business", bank: "IDFC BANK", loanName: "Business Loan", loanAmount: 7650000, emiAmount: 265296, totalEmis: 36, paidEmis: 7, balanceEmis: 29, emiDay: 5, remarks: "5th of every month", frequency: "monthly" }),
  Object.freeze({ sno: 17, id: "mahindra-bolero", bank: "Mahindra and Mahindra Financial Services Limited", loanName: "Bolero Camper", loanAmount: 970000, emiAmount: 21989, totalEmis: 60, paidEmis: 13, balanceEmis: 47, emiDay: 5, remarks: "5th of every month", frequency: "monthly" }),
  Object.freeze({ sno: 18, id: "mahindra-bolero-camper", bank: "Mahindra and Mahindra Financial Services Limited", loanName: "Bolero Camper", loanAmount: 899000, emiAmount: 20060, totalEmis: 60, paidEmis: 13, balanceEmis: 47, emiDay: 5, remarks: "5th of every month", frequency: "monthly" }),
  Object.freeze({ sno: 19, id: "kotak-2", bank: "Kotak Mahindra Bank Ltd", loanName: "Tipper1", loanAmount: 1449000, emiAmount: 49280, totalEmis: 35, paidEmis: 23, balanceEmis: 12, emiDay: 5, remarks: "5th of every month", frequency: "monthly" }),
  Object.freeze({ sno: 20, id: "kotak-3", bank: "Kotak Mahindra Bank Ltd", loanName: "Tipper2", loanAmount: 1449000, emiAmount: 49280, totalEmis: 35, paidEmis: 23, balanceEmis: 12, emiDay: 5, remarks: "5th of every month", frequency: "monthly" }),
  Object.freeze({ sno: 21, id: "icici-business", bank: "ICICI Bank", loanName: "Business Loan", loanAmount: 5000000, emiAmount: 173833, totalEmis: 36, paidEmis: 7, balanceEmis: 29, emiDay: 5, remarks: "5th of every month", frequency: "monthly" }),

  /* ---------- 6th of every month (1 loan) ---------- */
  Object.freeze({ sno: 22, id: "hdfc-business", bank: "HDFC Bank", loanName: "Business Loan", loanAmount: 3500000, emiAmount: 216703, totalEmis: 18, paidEmis: 7, balanceEmis: 11, emiDay: 6, remarks: "6th of every month", frequency: "monthly" }),

  /* ---------- 15th of every month (4 loans) ---------- */
  Object.freeze({ sno: 23, id: "mahindra-jcb-1", bank: "Mahindra and Mahindra Financial Services Limited", loanName: "JCB JS205 TRACKED EXCAVATOR", loanAmount: 2079000, emiAmount: 72050, totalEmis: 35, paidEmis: 21, balanceEmis: 14, emiDay: 15, remarks: "15th of every month", frequency: "monthly" }),
  Object.freeze({ sno: 24, id: "mahindra-jcb-2", bank: "Mahindra and Mahindra Financial Services Limited", loanName: "JCB JS205 TRACKED EXCAVATOR WITH ROCK BREAKER", loanAmount: 2277000, emiAmount: 78900, totalEmis: 35, paidEmis: 21, balanceEmis: 14, emiDay: 15, remarks: "15th of every month", frequency: "monthly" }),
  Object.freeze({ sno: 25, id: "mahindra-jcb-3", bank: "Mahindra and Mahindra Financial Services Limited", loanName: "JCB JS205 TRACKED EXCAVATOR WITH ROCK BREAKER", loanAmount: 2277000, emiAmount: 78900, totalEmis: 35, paidEmis: 21, balanceEmis: 14, emiDay: 15, remarks: "15th of every month", frequency: "monthly" }),
  Object.freeze({ sno: 26, id: "mahindra-jcb-4", bank: "Mahindra and Mahindra Financial Services Limited", loanName: "JCB JS205 TRACKED EXCAVATOR WITH ROCK BREAKER", loanAmount: 2277000, emiAmount: 78900, totalEmis: 35, paidEmis: 21, balanceEmis: 14, emiDay: 15, remarks: "15th of every month", frequency: "monthly" }),

  /* ---------- 20th of every month (3 loans) ---------- */
  Object.freeze({ sno: 27, id: "kotak-batching-plant", bank: "Kotak Mahindra Bank Ltd", loanName: "Batching Plant", loanAmount: 4416625, emiAmount: 132350, totalEmis: 40, paidEmis: 24, balanceEmis: 16, emiDay: 20, remarks: "20th of every month", frequency: "monthly" }),
  Object.freeze({ sno: 28, id: "kotak-jcb", bank: "Kotak Mahindra Bank Ltd", loanName: "JCB", loanAmount: 3100000, emiAmount: 97000, totalEmis: 37, paidEmis: 13, balanceEmis: 24, emiDay: 20, remarks: "20th of every month", frequency: "monthly" }),
  Object.freeze({ sno: 29, id: "axis-business", bank: "Axis Bank", loanName: "Business Loan", loanAmount: 3500000, emiAmount: 169703, totalEmis: 24, paidEmis: 8, balanceEmis: 16, emiDay: 20, remarks: "20th of every month", frequency: "monthly" })
];
Object.freeze(window.LOANS_DATA);
