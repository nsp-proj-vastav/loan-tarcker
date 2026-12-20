(function () {
  "use strict";

  var E = window.EmiEngine;
  if (!E) return;

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var IST_TIME_ZONE = "Asia/Kolkata";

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
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  /* ---------- Dynamic next EMI dates (recurring due day) ---------- */

  /**
   * Loans that carry only a recurring due day (emiDay) get their next upcoming
   * date from today's IST date. Explicit nextEmiDate / firstEmiDate / schedules
   * are passed through untouched. Runs on every render, so when the nearest
   * upcoming date changes the Home featured group updates automatically.
   */
  function withResolvedNextDates(rawLoans, today) {
    return rawLoans.map(function (loan) {
      if (!loan || typeof loan !== "object") return loan;
      var hasSchedule = Array.isArray(loan.remainingSchedule) && loan.remainingSchedule.length > 0;
      if (hasSchedule || loan.nextEmiDate || loan.firstEmiDate || loan.startDate) return loan;
      var day = typeof loan.emiDay === "number" ? loan.emiDay : parseInt(loan.emiDay, 10);
      var next = E.nextOccurrenceISO(day, today);
      if (!next) return loan;
      var copy = {};
      Object.keys(loan).forEach(function (key) {
        copy[key] = loan[key];
      });
      copy.nextEmiDate = next;
      return copy;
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

  function renderHomeEmpty(rawCount) {
    var el = $("empty-state");
    if (rawCount === 0) {
      el.innerHTML =
        '<div class="empty-icon" aria-hidden="true">₹</div>' +
        "<h3>No loan data loaded yet</h3>" +
        "<p>Share or paste the company loan datasheet and the loans will be added to <code>js/loans-data.js</code>. Cards, next due dates and totals are calculated automatically.</p>";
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

    return (
      '<article class="breakdown-card">' +
      '<div class="breakdown-top">' +
      '<div class="breakdown-title">' +
      '<div class="bank">' + escapeHtml(loan.bank || "Lender not specified") + "</div>" +
      '<div class="loan-name">' + escapeHtml(loan.loanName || "Loan name not specified") + "</div>" +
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

    $("breakdown-count").textContent = validLoans.length === 1 ? "1 loan" : validLoans.length + " loans";
    $("breakdown-list").innerHTML = validLoans.map(breakdownCardHtml).join("");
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
    var resolvedLoans = withResolvedNextDates(rawData, today);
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
      renderHomeEmpty(rawData.length);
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

    /* Footer notes */
    var notes = [];
    if (totals.completedLoans > 0) {
      notes.push(totals.completedLoans === 1 ? "1 fully paid loan counted in Total" : totals.completedLoans + " fully paid loans counted in Total");
    }
    if (totals.invalidLoans > 0) {
      notes.push(totals.invalidLoans === 1 ? "1 loan needs data fixes" : totals.invalidLoans + " loans need data fixes");
    }
    var extra = $("footer-extra");
    if (notes.length) {
      extra.textContent = notes.join(" · ");
      extra.hidden = false;
    } else {
      extra.hidden = true;
      extra.textContent = "";
    }
  }

  /* ---------- Bottom navigation (exactly two tabs: Home, Total) ---------- */

  var navInner = document.querySelector(".bottom-nav__inner");
  var navItems = Array.prototype.slice.call(document.querySelectorAll(".nav-item"));
  var views = { home: $("view-home"), total: $("view-total") };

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
    var note = $("footer-note");
    if (note) {
      note.textContent =
        tab === "total"
          ? "Summary covers every valid loan — active and fully paid."
          : "Nearest due EMIs featured first, then all other upcoming EMIs by date.";
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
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
})();
