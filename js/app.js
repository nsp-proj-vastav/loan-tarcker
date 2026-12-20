(function () {
  "use strict";

  var E = window.EmiEngine;
  if (!E) return;

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var IST_TIME_ZONE = "Asia/Kolkata";
  var BASELINE = window.LOANS_BASELINE || {
    date: "2026-12-19",
    label: "19 December 2026",
    sourceFile: "Spreadsheet/Company_Loan_EMI_Data.xlsx",
    sheet: "EMI FINAL "
  };
  var BASELINE_ISO = BASELINE.date || "2026-12-19";

  var inr0 = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });
  var inr2 = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  var lastRenderedDay = null;
  var currentTab = "home";

  /* ---------- Live IST calendar date ---------- */

  var istFormatter = null;
  try {
    istFormatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: IST_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    });
  } catch (err) {
    istFormatter = null;
  }

  /**
   * Today's calendar date in India Standard Time, returned as a local-midnight
   * Date carrying the IST year / month / day. The engine only reads those three
   * calendar parts, so "today" is always the live IST date on any device.
   */
  function todayInIST() {
    if (istFormatter) {
      try {
        var parts = istFormatter.formatToParts(new Date());
        var year = 0;
        var month = 0;
        var day = 0;
        for (var i = 0; i < parts.length; i++) {
          if (parts[i].type === "year") year = Number(parts[i].value);
          else if (parts[i].type === "month") month = Number(parts[i].value);
          else if (parts[i].type === "day") day = Number(parts[i].value);
        }
        if (year && month && day) return new Date(year, month - 1, day);
      } catch (err) {
        /* fall through to the device's local date */
      }
    }
    /*
     * Fallback that does not depend on the device timezone: shift the UTC
     * instant by +05:30 and read the UTC calendar parts (IST has no DST).
     */
    var now = new Date();
    var ist = new Date(now.getTime() + 330 * 60000);
    return new Date(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate());
  }

  /* ---------- Baseline → live EMI position ---------- */

  /**
   * Projects every loan from its immutable 19 Dec 2026 baseline to the live
   * IST date, then gives it the next upcoming due date. Explicit schedules /
   * dates are passed through untouched, preserving the engine's existing
   * override behaviour. Runs on every render, so paid counts, balances, the
   * featured group and every total move forward automatically.
   */
  function withLivePosition(rawLoans, today) {
    var todayISO = E.toISODate(today);
    return rawLoans.map(function (loan) {
      if (!loan || typeof loan !== "object") return loan;

      var hasSchedule = Array.isArray(loan.remainingSchedule) && loan.remainingSchedule.length > 0;
      if (hasSchedule || loan.nextEmiDate || loan.firstEmiDate || loan.startDate) return loan;

      var projected = E.applyEmiProgression(loan, BASELINE_ISO, todayISO);
      var day = typeof projected.emiDay === "number" ? projected.emiDay : parseInt(projected.emiDay, 10);
      var total = Number(projected.totalEmis);
      var paid = Number(projected.paidEmis);

      if (isFinite(total) && isFinite(paid) && paid < total) {
        var next = E.nextOccurrenceISO(day, today);
        if (next) projected.nextEmiDate = next;
      }
      return projected;
    });
  }

  function $(id) {
    return document.getElementById(id);
  }

  function formatINR(value) {
    if (typeof value !== "number" || !isFinite(value)) return "—";
    return Number.isInteger(value) ? inr0.format(value) : inr2.format(value);
  }

  function formatDate(iso) {
    var d = E.parseISODate(iso);
    if (!d) return "—";
    return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }

  function formatDateShort(iso) {
    var d = E.parseISODate(iso);
    if (!d) return "—";
    return d.getDate() + " " + MONTHS[d.getMonth()];
  }

  function amountSizeClass(text, longAt, xlongAt) {
    var len = String(text).length;
    if (len > xlongAt) return " is-xlong";
    if (len > longAt) return " is-long";
    return "";
  }

  function ordinal(value) {
    var n = Number(value);
    if (!isFinite(n) || Math.floor(n) !== n || n < 1) return "";
    var rem100 = n % 100;
    if (rem100 >= 11 && rem100 <= 13) return n + "th";
    var rem10 = n % 10;
    if (rem10 === 1) return n + "st";
    if (rem10 === 2) return n + "nd";
    if (rem10 === 3) return n + "rd";
    return n + "th";
  }

  /** Recurring due text for the Total breakdown, sourced from the sheet's Remarks day. */
  function recurringDueText(loan) {
    var day = Number(loan.emiDay);
    if (!isFinite(day) || Math.floor(day) !== day || day < 1) return "";
    return "EMI Due: Every " + ordinal(day) + " of the month";
  }

  function numberText(value) {
    if (typeof value !== "number" || !isFinite(value)) return "—";
    return value.toLocaleString("en-IN");
  }

  function escapeHtml(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function dueLabel(days) {
    if (days === null) return "";
    if (days < 0) {
      var over = Math.abs(days);
      return "Overdue by " + over + (over === 1 ? " day" : " days");
    }
    if (days === 0) return "Due today";
    if (days === 1) return "Due tomorrow";
    return "Due in " + days + " days";
  }

  function urgencyOf(days) {
    if (days < 0) return "overdue";
    if (days <= 7) return "soon";
    return "normal";
  }

  function loanLabel(loan) {
    if (loan.bank && loan.loanName) return loan.bank + " — " + loan.loanName;
    if (loan.bank) return loan.bank;
    if (loan.loanName) return loan.loanName;
    return loan.id;
  }

  /* ---------- Home: featured cards (every EMI on the nearest upcoming date) ---------- */

  function featuredCardHtml(loan, today) {
    var dueDate = E.parseISODate(loan.nextDueDate);
    var days = E.dayDiff(today, dueDate);
    var urgency = urgencyOf(days);
    var amountText = formatINR(loan.nextEmiAmount);
    var longClass = amountSizeClass(amountText, 9, 11);

    return (
      '<article class="featured-card urgency-' + urgency + '">' +
      '<div class="featured-top">' +
      '<span class="featured-badge"><i aria-hidden="true"></i>Nearest upcoming</span>' +
      '<span class="due-pill is-' + urgency + '">' + escapeHtml(dueLabel(days)) + "</span>" +
      "</div>" +
      '<div class="featured-amount' + longClass + '">' + escapeHtml(amountText) + "</div>" +
      '<div class="featured-lender">' +
      '<div class="bank">' + escapeHtml(loan.bank || "Lender not specified") + "</div>" +
      '<div class="loan-name">' + escapeHtml(loan.loanName || "Loan name not specified") + "</div>" +
      "</div>" +
      '<div class="featured-due">' +
      '<svg class="featured-due-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>' +
      '<span class="featured-due-label">EMI due date</span>' +
      '<strong class="featured-due-date">' + escapeHtml(formatDate(loan.nextDueDate)) + "</strong>" +
      "</div>" +
      "</article>"
    );
  }

  /* ---------- Home: compact cards (amount, bank, loan name, due date, due-in) ---------- */

  function compactCardHtml(loan, today) {
    var dueDate = E.parseISODate(loan.nextDueDate);
    var days = E.dayDiff(today, dueDate);
    var urgency = urgencyOf(days);
    var amountText = formatINR(loan.nextEmiAmount);

    return (
      '<article class="loan-card loan-card--compact urgency-' + urgency + '">' +
      '<div class="compact-main">' +
      '<div class="compact-amount' + amountSizeClass(amountText, 8, 10) + '">' + escapeHtml(amountText) + "</div>" +
      '<div class="bank">' + escapeHtml(loan.bank || "Lender not specified") + "</div>" +
      '<div class="loan-name">' + escapeHtml(loan.loanName || "Loan name not specified") + "</div>" +
      "</div>" +
      '<div class="compact-due">' +
      '<span class="due-pill is-' + urgency + '">' + escapeHtml(dueLabel(days)) + "</span>" +
      '<span class="compact-date">' + escapeHtml(formatDate(loan.nextDueDate)) + "</span>" +
      "</div>" +
      "</article>"
    );
  }

  function renderHomeEmpty(rawCount, completedCount) {
    var el = $("empty-state");
    if (rawCount === 0) {
      el.innerHTML =
        '<div class="empty-icon" aria-hidden="true">₹</div>' +
        "<h3>No loan data loaded yet</h3>" +
        "<p>The bundled company loan spreadsheet could not be loaded. Cards, next due dates and totals are calculated automatically once it is available.</p>";
    } else if (completedCount === rawCount) {
      el.innerHTML =
        '<div class="empty-icon" aria-hidden="true">₹</div>' +
        "<h3>All EMIs are fully paid</h3>" +
        "<p>Every loan has reached the end of its tenure. Open Total to see the complete paid summary and loan breakdown.</p>";
    } else {
      el.innerHTML =
        '<div class="empty-icon" aria-hidden="true">₹</div>' +
        "<h3>No active EMIs to display</h3>" +
        "<p>All loaded loans are either fully paid or have data issues. Check the data checks section below.</p>";
    }
    el.hidden = false;
  }

  /* ---------- Total: company loan summary ---------- */

  function breakdownCardHtml(loan) {
    var isCompleted = loan.status === "completed";
    var paidPct = loan.totalEmiAmount > 0 ? (loan.paidEmiAmount / loan.totalEmiAmount) * 100 : 0;
    paidPct = Math.max(0, Math.min(100, paidPct));
    var dueText = recurringDueText(loan);

    return (
      '<article class="breakdown-card">' +
      '<div class="breakdown-top">' +
      '<div class="breakdown-title">' +
      '<div class="bank">' + escapeHtml(loan.bank || "Lender not specified") + "</div>" +
      '<div class="loan-name">' + escapeHtml(loan.loanName || "Loan name not specified") + "</div>" +
      (dueText
        ? '<div class="breakdown-due">' +
          '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
          "<span>" + escapeHtml(dueText) + "</span>" +
          "</div>"
        : "") +
      "</div>" +
      '<span class="status-tag ' + (isCompleted ? "is-completed" : "is-active") + '">' + (isCompleted ? "Paid off" : "Active") + "</span>" +
      "</div>" +
      '<div class="breakdown-bar" aria-hidden="true"><span style="width:' + paidPct.toFixed(1) + '%"></span></div>' +
      '<dl class="breakdown-meta">' +
      '<div><dt>Paid EMIs</dt><dd>' + loan.paidCount + "<small> / " + loan.totalCount + "</small></dd></div>" +
      '<div><dt>Remaining</dt><dd>' + loan.remainingCount + "<small> EMIs</small></dd></div>" +
      '<div><dt>Remaining amount</dt><dd>' + escapeHtml(formatINR(loan.outstandingEmiAmount)) + "</dd></div>" +
      "</dl>" +
      "</article>"
    );
  }

  function renderTotal(portfolio, rawCount) {
    var totals = portfolio.totals;
    var validLoans = portfolio.summaryLoans || [];
    var content = $("total-content");
    var empty = $("total-empty");

    if (validLoans.length === 0) {
      content.hidden = true;
      empty.hidden = false;
      if (rawCount === 0) {
        empty.innerHTML =
          '<div class="empty-icon" aria-hidden="true">₹</div>' +
          "<h3>No loan data to summarise yet</h3>" +
          "<p>Once the company loan datasheet is added to <code>js/loans-data.js</code>, the full EMI summary and loan breakdown will appear here.</p>";
      } else {
        empty.innerHTML =
          '<div class="empty-icon" aria-hidden="true">₹</div>' +
          "<h3>No valid loans to summarise</h3>" +
          "<p>The loaded loans have data issues. Check the data checks section below.</p>";
      }
      return;
    }

    content.hidden = false;
    empty.hidden = true;
    empty.innerHTML = "";

    $("total-emis-count").textContent = String(totals.totalEmisCount);
    $("total-emis-amount").textContent = formatINR(totals.totalEmiAmount);
    $("paid-emis-count").textContent = String(totals.paidEmisCount);
    $("paid-emis-amount").textContent = formatINR(totals.paidEmiAmount);
    $("remaining-emis-count").textContent = String(totals.remainingEmisCount);
    $("remaining-emis-amount").textContent = formatINR(totals.remainingEmiAmount);

    var pctPaid = totals.totalEmiAmount > 0 ? (totals.paidEmiAmount / totals.totalEmiAmount) * 100 : 0;
    pctPaid = Math.max(0, Math.min(100, pctPaid));
    var pctRounded = Math.round(pctPaid);
    $("progress-pct").textContent = pctRounded + "% paid";
    $("progress-fill").style.width = pctPaid.toFixed(1) + "%";
    $("progress-track").setAttribute("aria-valuenow", String(pctRounded));
    $("legend-paid").textContent = formatINR(totals.paidEmiAmount);
    $("legend-remaining").textContent = formatINR(totals.remainingEmiAmount);

    var items = [];
    items.push('<div class="overview-item"><span>Active loans</span><strong>' + totals.activeLoans + "</strong></div>");
    if (totals.completedLoans > 0) {
      items.push('<div class="overview-item"><span>Fully paid</span><strong>' + totals.completedLoans + "</strong></div>");
    }
    items.push('<div class="overview-item"><span>Next EMI due</span><strong>' + escapeHtml(totals.nextDueDate ? formatDate(totals.nextDueDate) : "—") + "</strong></div>");
    $("overview-strip").innerHTML = items.join('<span class="overview-divider" aria-hidden="true"></span>');

    var note = $("total-note");
    if (note) {
      note.textContent =
        "Date-based projection from the " +
        BASELINE.label +
        " baseline · not bank-verified";
    }

    $("breakdown-count").textContent = validLoans.length === 1 ? "1 loan" : validLoans.length + " loans";
    $("breakdown-list").innerHTML = validLoans.map(breakdownCardHtml).join("");
  }

  /* ---------- About page + in-app spreadsheet viewer ---------- */

  function showAboutPage() {
    var about = $("about-page");
    var sheet = $("sheet-page");
    if (about) about.hidden = false;
    if (sheet) sheet.hidden = true;
  }

  function showSheetPage() {
    var about = $("about-page");
    var sheet = $("sheet-page");
    if (about) about.hidden = true;
    if (sheet) sheet.hidden = false;
    var scroller = $("sheet-scroll");
    if (scroller) scroller.scrollLeft = 0;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }

  /**
   * Builds the spreadsheet table from the same window.LOANS_DATA used by Home
   * and Total. Values are shown as they appear in the workbook (no records
   * merged, no numbers altered); the table scrolls horizontally inside its box.
   */
  function renderSpreadsheet() {
    var table = $("sheet-table");
    if (!table) return;

    var rawData = Array.isArray(window.LOANS_DATA) ? window.LOANS_DATA.slice() : [];
    rawData.sort(function (a, b) {
      return (Number(a.sno) || 0) - (Number(b.sno) || 0);
    });

    var sheetName = String(BASELINE.sheet || "EMI FINAL").trim();
    var sumLoanAmount = 0;
    var sumTotal = 0;
    var sumPaid = 0;
    var sumBalance = 0;
    var sumEmi = 0;
    var mismatchCount = 0;

    var rows = rawData
      .map(function (loan) {
        var total = Number(loan.totalEmis) || 0;
        var paid = Number(loan.paidEmis) || 0;
        var hasBaselineBalance =
          typeof loan.balanceEmis === "number" && isFinite(loan.balanceEmis);
        var balance = hasBaselineBalance ? loan.balanceEmis : Math.max(total - paid, 0);
        var balanceMismatch = hasBaselineBalance && balance !== total - paid;
        if (balanceMismatch) mismatchCount += 1;
        var loanAmount = Number(loan.loanAmount) || 0;
        var emi = Number(loan.emiAmount) || 0;
        sumLoanAmount += loanAmount;
        sumTotal += total;
        sumPaid += paid;
        sumBalance += balance;
        sumEmi += emi;

        return (
          "<tr>" +
          '<td class="sheet-sno">' + escapeHtml(loan.sno) + "</td>" +
          '<td class="sheet-text">' + escapeHtml(loan.bank) + "</td>" +
          '<td class="sheet-text">' + escapeHtml(loan.loanName) + "</td>" +
          '<td class="num">' + escapeHtml(formatINR(loanAmount)) + "</td>" +
          '<td class="num">' + escapeHtml(numberText(total)) + "</td>" +
          '<td class="num">' + escapeHtml(numberText(paid)) + "</td>" +
          '<td class="num' + (balanceMismatch ? " is-mismatch" : "") + '"' +
          (balanceMismatch ? ' title="EMI Balance does not equal Total EMI Tenure − EMI Paid"' : "") +
          ">" + escapeHtml(numberText(balance)) + "</td>" +
          '<td class="num">' + escapeHtml(formatINR(emi)) + "</td>" +
          '<td class="sheet-text sheet-remarks">' + escapeHtml(loan.remarks || "") + "</td>" +
          "</tr>"
        );
      })
      .join("");

    table.innerHTML =
      '<caption class="sr-only">Company loan spreadsheet: ' +
      rawData.length +
      " baseline loan records from the " +
      escapeHtml(sheetName) +
      " sheet (" +
      escapeHtml(BASELINE.label) +
      ")</caption>" +
      "<colgroup>" +
      '<col class="col-sno" /><col class="col-bank" /><col class="col-asset" />' +
      '<col class="col-amount" /><col class="col-tenure" /><col class="col-paid" />' +
      '<col class="col-balance" /><col class="col-emi" /><col class="col-remarks" />' +
      "</colgroup>" +
      "<thead><tr>" +
      '<th scope="col" class="sheet-sno">S.No</th>' +
      '<th scope="col">Financer</th>' +
      '<th scope="col">Name Of Asset</th>' +
      '<th scope="col" class="num">Loan Amount</th>' +
      '<th scope="col" class="num">Total EMI Tenure</th>' +
      '<th scope="col" class="num">EMI Paid</th>' +
      '<th scope="col" class="num">EMI Balance</th>' +
      '<th scope="col" class="num">EMI Amount</th>' +
      '<th scope="col">Remarks</th>' +
      "</tr></thead>" +
      "<tbody>" + rows + "</tbody>" +
      "<tfoot><tr>" +
      '<td class="sheet-sno">TOTAL</td>' +
      "<td></td><td></td>" +
      '<td class="num">' + escapeHtml(formatINR(sumLoanAmount)) + "</td>" +
      '<td class="num">' + escapeHtml(numberText(sumTotal)) + "</td>" +
      '<td class="num">' + escapeHtml(numberText(sumPaid)) + "</td>" +
      '<td class="num">' + escapeHtml(numberText(sumBalance)) + "</td>" +
      '<td class="num">' + escapeHtml(formatINR(sumEmi)) + "</td>" +
      "<td></td>" +
      "</tr></tfoot>";

    var sub = $("sheet-sub");
    if (sub) {
      sub.innerHTML =
        "Source sheet <strong>" +
        escapeHtml(sheetName) +
        "</strong> · baseline <strong>" +
        escapeHtml(BASELINE.label) +
        "</strong> — swipe the table sideways to see every column.";
    }

    var count = rawData.length;
    if ($("sheet-count")) $("sheet-count").textContent = count + (count === 1 ? " loan" : " loans");
    if ($("sheet-note")) {
      var noteText =
        "Baseline values from " +
        BASELINE.label +
        ". The TOTAL row matches the sheet: Loan Amount, Total EMI Tenure, EMI Paid, EMI Balance and the sum of the monthly EMI Amount column (" +
        formatINR(sumEmi) +
        "). Home and Total project the live paid and remaining figures from this same baseline; they are not bank-verified payments.";
      if (mismatchCount > 0) {
        noteText =
          mismatchCount +
          (mismatchCount === 1 ? " row is" : " rows are") +
          " flagged because EMI Balance does not equal Total EMI Tenure − EMI Paid (original values kept). " +
          noteText;
      }
      $("sheet-note").textContent = noteText;
    }
  }

  /* ---------- Data checks ---------- */

  function renderIssues(issues) {
    var el = $("issues");
    if (!issues.length) {
      el.hidden = true;
      el.innerHTML = "";
      return;
    }
    el.hidden = false;
    el.innerHTML =
      '<div class="issues-title">Data checks <span class="issues-count">' + issues.length + "</span></div>" +
      '<ul class="issues-list">' +
      issues
        .map(function (it) {
          return (
            '<li class="issue issue--' + it.severity + '">' +
            '<span class="issue-dot" aria-hidden="true"></span>' +
            "<span><strong>" + escapeHtml(it.label) + "</strong> — " + escapeHtml(it.msg) + "</span>" +
            "</li>"
          );
        })
        .join("") +
      "</ul>";
  }

  /* ---------- Main render ---------- */

  function render() {
    var rawData = Array.isArray(window.LOANS_DATA) ? window.LOANS_DATA : [];
    var today = todayInIST();
    var resolvedLoans = withLivePosition(rawData, today);
    var portfolio = E.buildPortfolio(resolvedLoans, today);
    today = E.parseISODate(portfolio.asOf);
    var totals = portfolio.totals;
    var active = portfolio.active;

    lastRenderedDay = portfolio.asOf;

    $("today-chip").textContent = "Today · " + formatDateShort(portfolio.asOf);
    $("today-chip").setAttribute("aria-label", "Today is " + formatDate(portfolio.asOf));
    $("today-chip").setAttribute("title", formatDate(portfolio.asOf));
    $("list-count").textContent = totals.activeLoans === 1 ? "1 loan" : totals.activeLoans + " loans";

    /* Home */
    var featuredSection = $("featured-section");
    var featuredSlot = $("featured-slot");
    var featuredCount = $("featured-count");
    var otherSection = $("other-section");
    var otherList = $("other-list");
    var otherCount = $("other-count");
    var emptyEl = $("empty-state");

    if (active.length === 0) {
      featuredSection.hidden = true;
      featuredSlot.innerHTML = "";
      featuredCount.textContent = "";
      otherSection.hidden = true;
      otherList.innerHTML = "";
      otherCount.textContent = "";
      renderHomeEmpty(rawData.length, portfolio.completed.length);
    } else {
      emptyEl.hidden = true;
      emptyEl.innerHTML = "";

      /* active[] is already sorted: nearest due date first, higher EMI first on ties */
      var nearestDate = active[0].nextDueDate;
      var featuredLoans = active.filter(function (loan) {
        return loan.nextDueDate === nearestDate;
      });
      var otherLoans = active.filter(function (loan) {
        return loan.nextDueDate !== nearestDate;
      });

      featuredSection.hidden = false;
      featuredCount.textContent = featuredLoans.length + (featuredLoans.length === 1 ? " EMI" : " EMIs") + " · " + formatDate(nearestDate);
      featuredSlot.innerHTML = featuredLoans
        .map(function (loan) {
          return featuredCardHtml(loan, today);
        })
        .join("");

      if (otherLoans.length > 0) {
        otherSection.hidden = false;
        otherCount.textContent = otherLoans.length === 1 ? "1 loan" : otherLoans.length + " loans";
        otherList.innerHTML = otherLoans
          .map(function (loan) {
            return compactCardHtml(loan, today);
          })
          .join("");
      } else {
        otherSection.hidden = true;
        otherList.innerHTML = "";
        otherCount.textContent = "";
      }
    }

    /* Total */
    renderTotal(portfolio, rawData.length);

    /* Data checks */
    var issues = [];

    /* Workbook baseline check: EMI Balance must equal Total − Paid. Report, never alter. */
    E.baselineDiscrepancies(rawData).forEach(function (item) {
      var label = item.bank || "Lender";
      if (item.loanName) label += " — " + item.loanName;
      issues.push({
        severity: "warning",
        label: label,
        msg:
          "Baseline EMI Balance (" +
          item.balanceEmis +
          ") does not equal Total EMI Tenure − EMI Paid (" +
          item.expectedBalance +
          "). The original baseline values are kept unchanged; live figures use Total − Paid."
      });
    });

    portfolio.loans.forEach(function (loan) {
      var label = loanLabel(loan);
      loan.errors.forEach(function (msg) {
        issues.push({ severity: "error", label: label, msg: msg });
      });
      loan.warnings.forEach(function (msg) {
        issues.push({ severity: "warning", label: label, msg: msg });
      });
    });
    renderIssues(issues);

    /* In-app spreadsheet viewer (About → View Loan Data) */
    renderSpreadsheet();

    /* About page metadata */
    var aboutBaseline = $("about-baseline");
    if (aboutBaseline) aboutBaseline.textContent = BASELINE.label;
    var aboutSourceFile = $("about-source-file");
    if (aboutSourceFile) aboutSourceFile.textContent = BASELINE.sourceFile || "Spreadsheet/Company_Loan_EMI_Data.xlsx";
  }

  /* ---------- Bottom navigation (exactly three tabs: Home, Total, About) ---------- */

  var navInner = document.querySelector(".bottom-nav__inner");
  var navItems = Array.prototype.slice.call(document.querySelectorAll(".nav-item"));
  var views = { home: $("view-home"), total: $("view-total"), about: $("view-about") };

  function setTab(tab) {
    if (!views[tab]) tab = "home";
    currentTab = tab;
    if (navInner) navInner.setAttribute("data-active", tab);
    navItems.forEach(function (btn) {
      var selected = btn.getAttribute("data-tab") === tab;
      btn.classList.toggle("is-active", selected);
      btn.setAttribute("aria-selected", String(selected));
      btn.tabIndex = selected ? 0 : -1;
    });
    Object.keys(views).forEach(function (name) {
      views[name].hidden = name !== tab;
    });
    if (tab === "about") showAboutPage();
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }

  var viewDataBtn = $("btn-view-data");
  if (viewDataBtn) {
    viewDataBtn.addEventListener("click", function () {
      showSheetPage();
    });
  }

  var backAboutBtn = $("btn-back-about");
  if (backAboutBtn) {
    backAboutBtn.addEventListener("click", function () {
      showAboutPage();
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    });
  }

  navItems.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setTab(btn.getAttribute("data-tab"));
    });
    btn.addEventListener("keydown", function (evt) {
      if (evt.key !== "ArrowLeft" && evt.key !== "ArrowRight") return;
      evt.preventDefault();
      var idx = navItems.indexOf(btn);
      var next = navItems[(idx + (evt.key === "ArrowRight" ? 1 : navItems.length - 1)) % navItems.length];
      next.focus();
      setTab(next.getAttribute("data-tab"));
    });
  });

  render();
  setTab(currentTab);

  /* Refresh automatically when the IST calendar day changes, so next due dates
     and the featured "immediate upcoming" group stay accurate. */
  function refreshIfDayChanged() {
    if (E.toISODate(todayInIST()) !== lastRenderedDay) render();
  }
  setInterval(refreshIfDayChanged, 60000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) refreshIfDayChanged();
  });
  window.addEventListener("focus", refreshIfDayChanged);
  window.addEventListener("pageshow", refreshIfDayChanged);
})();
