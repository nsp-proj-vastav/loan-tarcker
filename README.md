# Company Loan EMI Tracker

Mobile-first offline web app (HTML, CSS, vanilla JavaScript) that tracks company loan EMIs against a fixed **19 December 2026** spreadsheet baseline and automatically projects the live paid / remaining position forward using the device's live **IST (Asia/Kolkata)** calendar date. No backend, no external libraries, no network calls, no file picker.

Open `index.html` directly in a browser (for example double-clicking it), or serve the folder locally. Designed for mobile widths 360–430 px in a single column.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Home, Total, About + spreadsheet viewer, fixed three-tab bottom navigation, developer credit footer |
| `css/styles.css` | Mobile-first dark navy dashboard theme (360 px+) |
| `js/emi-engine.js` | Pure logic: baseline-to-date EMI progression, remaining schedule, totals, sorting, validation, date helpers (browser + Node) |
| `js/loans-data.js` | Bundled baseline datasheet generated 1:1 from `Spreadsheet/Company_Loan_EMI_Data.xlsx` (29 loans, frozen) |
| `js/app.js` | Live IST date, projection wiring, featured group, Total breakdown, About / spreadsheet viewer, formatting |
| `Spreadsheet/Company_Loan_EMI_Data.xlsx` | Authoritative company loan workbook (sheet `EMI FINAL `, dated 19 Dec 2026) |
| `README.md` | This document |

## Offline data design

Browsers cannot reliably read a local `.xlsx` file from a static `file://` app without a server, CORS, or a file picker, and an offline app must not ask for a file on every launch. Therefore:

- The authoritative workbook is kept in `Spreadsheet/Company_Loan_EMI_Data.xlsx`.
- Its values are compiled 1:1 into `js/loans-data.js` (`window.LOANS_DATA` and `window.LOANS_BASELINE`), so the app has all data bundled and works fully offline with zero network requests.
- The workbook is **not** parsed at runtime and there is no upload / file-picker step.
- `LOANS_DATA`, every loan record and `LOANS_BASELINE` are frozen. Baseline `paidEmis` / `balanceEmis` are never edited for later dates; projection only reads them and returns copies.

## Baseline and live projection

The spreadsheet is the permanent baseline dated **19 December 2026**:

- **29 separate loans** (S.No 1–29). Legitimate duplicates stay separate and are never merged.
- **Bank** comes from the `Financer` column; **loan name** comes from `Name Of Asset`. They are kept separate and use the workbook spelling.
- Each record stores `sno`, `id`, `bank`, `loanName`, `loanAmount`, `emiAmount`, `totalEmis`, `paidEmis`, `balanceEmis`, `emiDay`, `remarks` and `frequency`.
- `balanceEmis` is the workbook's EMI Balance at the baseline. Rows where `balanceEmis !== totalEmis − paidEmis` are flagged as warnings and shown highlighted in the spreadsheet viewer; values are reported, never silently corrected. (All 29 current rows reconcile.)
- Loan Amount is principal reference only and never enters EMI totals.

### Date-based projection rules

Every render starts from the frozen baseline and projects to today's IST date:

1. For each loan, count its recurring due dates (`emiDay`, from `Remarks`) that fall **strictly after** 19 Dec 2026 and **strictly before** today's IST date. The baseline date itself is already reflected in the workbook and is not counted again.
2. A due date counts only **after** its scheduled day has passed: on the due day itself the loan is still at the previous count and moves forward the next day. Example: a “20th of every month” loan is at baseline on 19 Dec and 20 Dec 2026; it advances by 1 on 21 Dec 2026.
3. Calendar months are stepped one by one, so month lengths, month-end clamping (31st → 28/29 Feb, 30 Apr, etc.), leap years and December→January rollover are exact. There is no 30-day approximation and an installment can only be counted once per calendar month.
4. Effective paid count = `min(totalEmis, paidEmis + countedDueDates)`; remaining count = `totalEmis − effectivePaid`. A loan becomes fully paid / “Paid off” when remaining reaches 0 and automatically drops out of the active list.
5. All Home, Total, breakdown and overview figures are derived from the same projected portfolio, so they always agree (paid + remaining = total count and total amount).
6. The page recomputes on load, every minute, and when the app returns to the foreground (`visibilitychange`, `focus`, `pageshow`).

**Payment-status limitation:** this is a **date-based projection** from the workbook baseline, **not** verified bank payments. The app shows this note on Total, in About, and in the spreadsheet viewer.

### Baseline snapshot and projected examples

Baseline (19 and 20 Dec 2026):

| Metric | EMIs | Amount |
| --- | --- | --- |
| Total scheduled | 1,145 | ₹11,34,87,106 |
| Paid | 421 | ₹3,74,32,019 |
| Remaining | 724 | ₹7,60,55,087 |
| Active loans | 29 | Monthly EMI total ₹30,97,571 |
| Loan Amount total (sheet E31) | — | ₹9,22,75,132 |

Projected examples (verified against the engine):

| IST date | Paid EMIs | Remaining EMIs | Paid amount | Remaining amount | Active / Paid off |
| --- | --- | --- | --- | --- | --- |
| 19–20 Dec 2026 | 421 | 724 | ₹3,74,32,019 | ₹7,60,55,087 | 29 / 0 |
| 21 Dec 2026 | 424 | 721 | ₹3,78,31,072 | ₹7,56,56,034 | 29 / 0 |
| 2 Jan 2027 | 426 | 719 | ₹3,80,31,157 | ₹7,54,55,949 | 29 / 0 |
| 3 Jan 2027 | 435 | 710 | ₹3,88,89,835 | ₹7,45,97,271 | 29 / 0 |
| 2 Mar 2027 | 484 | 661 | ₹4,42,26,299 | ₹6,92,60,807 | 28 / 1 |
| 29 Feb 2028 (leap day) | 812 | 333 | ₹7,95,01,968 | ₹3,39,85,138 | 21 / 8 |
| 1 Jan 2032 | 1,145 | 0 | ₹11,34,87,106 | ₹0 | 0 / 29 |

## Screens

**Home**
- **Immediate upcoming** — every active loan whose next due date equals the nearest upcoming date is shown as a large featured card (EMI amount, lender, loan name, due date, due-in indicator). Same-date EMIs are ordered higher amount first.
- **Other upcoming EMIs** — remaining active loans as compact cards in ascending due-date order (EMI amount, lender, loan name, due date, due-in indicator).
- When every loan is fully paid, Home shows an “All EMIs are fully paid” state instead of cards.

**Total**
- Total EMIs and total scheduled EMI amount; paid EMIs and amount; remaining EMIs and amount
- Payment progress bar, active loan count, fully-paid count when any, next EMI due date
- The projection disclaimer: “Date-based projection from the 19 December 2026 baseline · not bank-verified”
- **Loan breakdown** — 29 cards, each showing bank (Financer), loan name (Name Of Asset), recurring due line **“EMI Due: Every 20th of the month”** (from Remarks), paid / total, remaining EMIs and remaining amount, plus an Active or Paid off tag
- Paid amount = effective paid count × EMI amount; remaining = remaining count × EMI amount; total = paid + remaining

**About**
- Application name, purpose, data source, source file (`Spreadsheet/Company_Loan_EMI_Data.xlsx`), baseline (19 December 2026), date system (IST), payment status (date-based projection, not bank-verified)
- Developer information: *Design and Build by Yeluri Srivastav Sai*
- **View Loan Data** button opens the in-app spreadsheet viewer

**Spreadsheet viewer** (About → View Loan Data)
- Table of all 29 loans from `EMI FINAL`: S.No, Financer, Name Of Asset, Loan Amount, Total EMI Tenure, EMI Paid, EMI Balance, EMI Amount, Remarks
- Shows the **original baseline values** (with a note explaining this and the TOTAL row matching the workbook); Home and Total show the live projected position from the same baseline
- Rows where EMI Balance does not equal Total − Paid would be highlighted
- Table scrolls inside its own box (horizontally and vertically) with sticky header row, sticky S.No column and sticky TOTAL row
- Back to About returns without reloading; tapping the About tab also returns to About

## Date handling (IST)

- `todayInIST()` reads the calendar date in `Asia/Kolkata` via `Intl.DateTimeFormat` (no UTC date shift).
- A UTC-offset fallback guarantees IST date parts even if `Intl` time zone data is unavailable.
- The header chip shows the live IST date (`Today · 20 Dec`, full date in `title` / `aria-label`).

## Bottom navigation

Exactly three tabs in a fixed 40% / 40% / 20% split: **Home 40%**, **Total 40%**, **About 20%**. Fixed at the bottom, respects safe-area insets, dark glass styling with a sliding active pill. No extra tabs or menus.

## Footer

Every page (Home, Total, About, spreadsheet viewer) ends with the same subtle credit:

`Developed by Yeluri Srivastav Sai`

## Mobile UI

- Single-row header with compact `Today · 20 Dec` chip.
- Featured and compact EMI amounts auto-scale for long values (`is-long`, `is-xlong`) so nothing clips at 360 px.
- No horizontal scrolling across the app; only the spreadsheet table scrolls inside its own container.
- Verified at 360, 375, 390, 412 and 430 px.

## Workbook notes

- `EMI FINAL ` (source of truth) spells the two Yes Bank 2nd-of-month assets **Assett Loan**; `EMI Reminders` says “JCB”. The app follows `EMI FINAL`; no Yes Bank loan is labelled JCB.
- `EMI FINAL ` uses **INDUS BANK** while `EMI Reminders` says “Indus Bank”. Exact `EMI FINAL ` casing is used.
- Sheet name includes the trailing space (`"EMI FINAL "`).

## Maintaining the baseline

The baseline is fixed — to keep the app's figures consistent, do not edit `paidEmis` or `balanceEmis` in `js/loans-data.js` for passing months, and do not edit the workbook's historical columns. If a new company workbook is issued:

1. Replace `Spreadsheet/Company_Loan_EMI_Data.xlsx` with the new workbook.
2. Regenerate `js/loans-data.js` from the new workbook's `EMI FINAL ` rows 2–30, copying each row 1:1 and updating `LOANS_BASELINE` (`date`, `label`, `sha256`, `recordCount`). Keep `LOANS_DATA`, each record and `LOANS_BASELINE` frozen.
3. Ensure every record has `emiDay` parsed from `Remarks`, `balanceEmis` from the workbook, and `frequency: "monthly"`.

Record shape:

```js
{
  sno: 22,                         // S.No in EMI FINAL
  id: "hdfc-business",             // internal unique id
  bank: "HDFC Bank",               // Financer
  loanName: "Business Loan",       // Name Of Asset (exact)
  loanAmount: 3500000,             // Loan Amount (reference only)
  emiAmount: 216703,               // EMI Amount
  totalEmis: 18,                   // Total EMI Tenure
  paidEmis: 7,                     // EMI Paid at the baseline (frozen)
  balanceEmis: 11,                 // EMI Balance at the baseline (frozen)
  emiDay: 6,                       // recurring due day parsed from Remarks (1–31)
  remarks: "6th of every month",   // Remarks column
  frequency: "monthly"
}
```

The engine still supports optional explicit `nextEmiDate`, `firstEmiDate` or `remainingSchedule` overrides for non-workbook data; loans carrying only `emiDay` use the automatic baseline projection.
