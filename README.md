# Loan EMI Tracker

Company Loan EMI Tracker — HTML, CSS and vanilla JavaScript. No backend, no external libraries. Open `index.html` directly in a browser, or serve the folder locally. The interface is built for mobile only (360–430 px, single column).

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Home + Total screens and the fixed two-tab bottom navigation |
| `css/styles.css` | Mobile-first dark navy dashboard theme (360 px+) |
| `js/emi-engine.js` | Pure logic: remaining EMI schedule, totals, sorting, validation, next-occurrence helper (browser + Node) |
| `js/loans-data.js` | **Loan datasheet** — 29 loans from `LOAN STATEMENT FINAL (1).xlsx` |
| `js/app.js` | Live IST date, dynamic next due dates, featured group, rendering, tab switching, formatting |
| `tests/engine.test.mjs` | Engine tests: dates, month-ends, sorting, validation, Total summary, next-occurrence helper |
| `tests/dataset.test.mjs` | Verifies every one of the 29 records, due-day groups, totals and featured-group rollover |

## Data source

`js/loans-data.js` is populated from **`LOAN STATEMENT FINAL (1).xlsx`**:

- Master sheet **`EMI FINAL `** (S.No 1–29): Financer, Name Of Asset, Loan Amount, Total EMI Tenure, EMI Paid, EMI Balance, EMI Amount, Remarks (due day).
- Reconciled with **`EMI Reminders`**: the same 29 EMIs grouped by due day with identical amounts and due days.
- **29 separate loans** — repeated names are kept as separate records and numbered `(2)`, `(3)`, `(4)`… (e.g. `Tata Motors TM (5)`, `Mahindra JCB (4)`, `Yes Bank Asset (2)`).
- Loan names follow the approved company naming list; lenders keep the workbook names. No Yes Bank loan is labelled JCB.
- EMI amounts, total tenure, paid counts and due days are exactly as in the workbook. Loan Amount / hidden POS are principal figures and are never mixed into EMI totals.

### Snapshot of the workbook (dynamic in the app)

| Metric | EMIs | Amount |
| --- | --- | --- |
| Total scheduled | 1,145 | ₹11,34,87,106 |
| Paid | 421 | ₹3,74,32,019 |
| Remaining | 724 | ₹7,60,55,087 |
| Active loans | 29 | Monthly outflow ₹30,97,571 |

## Next EMI dates (live IST)

The workbook gives only the recurring due day (e.g. *"2nd of every month"*), so dates are **not stored** in `loans-data.js`.

On every render the app reads today's calendar date in **Asia/Kolkata (IST)** and resolves the next upcoming occurrence of each loan's `emiDay` (today included if it is the due day). `EmiEngine.buildPortfolio` then builds the remaining schedule from that date. The page checks every minute and on returning to the tab, so when the IST calendar day changes, next due dates — and the Home featured group — update automatically.

Example on 19 Dec 2026: loans due on the 20th are next due **20 Dec 2026** (3 featured EMIs), the 1st–6th due dates fall on **1–6 Jan 2027**, and the 15th falls on **15 Jan 2027**.

## Screens

**Home**
- **Immediate upcoming** — every loan whose next due date equals the nearest upcoming date is shown as a large featured card. Cards show the EMI amount (largest text), lender, loan name, EMI due date and a simple due-in indicator. Same-date EMIs are ordered higher amount first.
- **Other upcoming EMIs** — all remaining active loans as short, compact cards in ascending due-date order. Each compact card shows only EMI amount, lender, loan name, due date and due-in indicator (no outstanding totals, counts or extra statistics).
- When the nearest date has only one loan, that one card is featured; when several share the date, all of them are featured.

**Total**
- Total EMIs (paid + remaining), with the total scheduled EMI amount
- Paid EMIs and amount already paid
- Remaining EMIs and remaining amount
- Paid-versus-remaining progress bar (by amount)
- Number of active loans, fully paid count (when present), next EMI due date
- Per-loan breakdown: lender, loan name, paid count, remaining count, remaining amount, status

Totals are calculated from actual EMIs: paid = `paidEmis × emiAmount`, remaining = sum of the actual remaining schedule, total = paid + remaining. Fully paid loans are included in Total; invalid loans are excluded and reported in Data checks.

## Mobile UI

- Single-row header with a compact `Today · 19 Dec` chip (full date kept in `title` / `aria-label`).
- Fixed dark-glass bottom nav with **exactly two tabs** (Home, Total) and a sliding active pill; respects safe-area insets on all sides.
- Content bottom padding keeps the last card and footer clear of the nav at every width.
- Featured and compact EMI amounts auto-scale for long values (`is-long`, `is-xlong`) so nothing clips at 360 px.
- Verified at 360, 375, 390, 412 and 430 px: no horizontal scrolling, no clipped values.

## Updating the datasheet

Edit only `js/loans-data.js`. Each loan is an object:

```js
{
  id: "hdfc-business",             // optional unique id
  bank: "HDFC Bank",               // lender
  loanName: "HDFC Business",       // loan name
  emiAmount: 216703,               // EMI amount in rupees
  totalEmis: 18,                   // Total EMI Tenure
  paidEmis: 7,                     // EMI Paid
  emiDay: 6,                       // recurring due day (1–31)
  frequency: "monthly",
  // nextEmiDate: "2027-01-06"     // optional explicit override; otherwise derived from emiDay + IST today
  // firstEmiDate: "2025-07-06",   // alternative anchor
  // remainingSchedule: ["2027-01-06", { date: "2027-02-06", amount: 216703 }]
}
```

Schedule resolution order:

1. `remainingSchedule` — actual remaining dates/amounts are used as-is.
2. `nextEmiDate` — explicit first remaining date, then monthly using `emiDay`.
3. `firstEmiDate` — monthly from `paidEmis` months after the first EMI using `emiDay`.
4. For loans with only `emiDay` (the current dataset), `js/app.js` sets `nextEmiDate` to the next IST occurrence before the engine runs.

## Rules implemented

- Each loan is calculated independently; identical rows are never merged.
- The featured group is every active loan tied on the earliest `nextDueDate` — never chosen by EMI amount.
- Other cards are sorted by next due date ascending; same date → higher EMI first.
- Month-end due days clamp correctly (31st → 28/29 Feb, 30 Apr, back to 31 May).
- Missing or contradictory data is never invented; it appears in the **Data checks** panel.
- Outstanding principal / Loan Amount / POS never leak into EMI totals.

## Tests

```powershell
node --test tests/engine.test.mjs tests/dataset.test.mjs
```
